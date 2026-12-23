"""Diagnostic pinhole fits to local references. Never change visitor cameras automatically."""
from pathlib import Path
import json, math
import cv2
import numpy as np
from scipy.optimize import linear_sum_assignment, least_squares

out=Path('reports/REFERENCE_RENDER_VALIDATION')
results={}
def standing_fit(obj, obs, eye, w, h, pose):
    """Refit the actual no-roll visitor camera at a fixed estimated eye level."""
    def residual(v):
        x,z,yaw,pitch,fov=v
        yaw_matrix=cv2.Rodrigues(np.array([0.,yaw,0.]))[0]
        pitch_matrix=cv2.Rodrigues(np.array([pitch,0.,0.]))[0]
        q=(obj-[x,eye,z])@yaw_matrix@pitch_matrix
        focal=.5*h/math.tan(math.radians(fov)*.5)
        pixels=[w/2,h/2]+q[:,:2]*[focal,-focal]/np.maximum(-q[:,2,None],.05)
        return (pixels-obs).ravel()
    x,_,z,yaw,pitch,fov=pose
    start=[x,z,yaw,pitch,fov]
    solution=least_squares(residual,start,bounds=([-np.inf]*3+[-math.pi/2,30],
                           [np.inf]*3+[math.pi/2,101]),loss='soft_l1',f_scale=5)
    x,z,yaw,pitch,fov=solution.x
    errors=np.linalg.norm(solution.fun.reshape(-1,2),axis=1)
    return dict(eyePose=np.round([x,eye,z,yaw,pitch,fov],5).tolist(),
                rmsPx=round(float(np.sqrt(np.mean(errors**2))),2),
                pointErrorsPx=errors.round(2).tolist())

def fit(photo,world,image,eye,note):
    h,w=cv2.imread(f'public/ref{photo}.jpg').shape[:2]
    obj=np.array(world,float)
    obs=np.array(image,float)
    candidates=[]
    for fov in np.arange(30,101,.5):
        f=.5*h/math.tan(math.radians(fov)*.5)
        K=np.array([[f,0,w/2],[0,f,h/2],[0,0,1.]])
        ok,r,t=cv2.solvePnP(obj,obs,K,None,flags=cv2.SOLVEPNP_SQPNP)
        if not ok:continue
        cv2.solvePnPRefineLM(obj,obs,K,None,r,t)
        R=cv2.Rodrigues(r)[0]
        if np.min((obj@R.T+t.ravel())[:,2])<=0 or R[1,1]>=0:continue
        residual=cv2.projectPoints(obj,r,t,K,None)[0][:,0]-obs
        rms=np.sqrt(np.mean(np.sum(residual**2,axis=1)))
        candidates.append((rms,fov,(-R.T@t).ravel(),R))
    result=dict(photo=photo,imageSize=[w,h],modelPoints=obj.round(4).tolist(),pixels=obs.tolist(),note=note)
    if candidates:
        rms,fov,c,R=min(candidates,key=lambda a:a[0])
        forward=R[2]
        pose=[*c,math.atan2(-forward[0],-forward[2]),math.asin(forward[1]),fov]
        result['standing']=standing_fit(obj,obs,eye,w,h,pose)
        result.update(candidate=np.round(pose,4).tolist(),rmsPx=round(rms,2),eyeOffsetM=round(c[1]-eye,3),
                      worldToOpenCV=R.round(6).tolist())
    result['status']='diagnostic only'
    results[photo]=result
    print(photo,result.get('candidate'),result.get('rmsPx'),result.get('eyeOffsetM'))

# The sign and case are on different planes, slightly ahead of the door jambs.
def entrance(t,s,y):
    return ((t+s)/math.sqrt(2),y,(t-s)/math.sqrt(2))
fit(22,[entrance(t,s,y) for t,s,y in [
    (25.34,-3.1,3.1),(25.34,3.1,3.1),(25.34,-3.1,0),(25.34,3.1,0),
    (25.41,4.025,2.525),(25.41,5.275,2.525),(25.41,4.025,1.375),(25.41,5.275,1.375),
    (25.92,-3.72,2.43),(25.92,-3.72,.83)]],
    [[223,351],[745,337],[226,608],[754,603],[813,409],[915,405],[815,496],[914,494],[171,420],[174,554]],1.65,
    'Opening, plaque and poster case. The sill is close to the image boundary.')
def plan(u,v,y):return ((u-800)/8.8,y,(v-250)/8.8)
fit(9501,[plan(u,v,y) for y in [-1.8,2.35] for u,v in [(350,638),(378,612),(410,612),(436.5,638)]],
    [[40,375],[257,344],[717,345],[920,376],[40,234],[257,209],[717,209],[920,234]],-.15,
    'Gallery 5 panorama. Hypothesis of four pier centre lines under the cross beams. A single pinhole may not describe a stitched panorama.')
# Only one far corner is clearly visible. Treat the other far edge and front
# corners as extensions of the visible edges, not surveyed corner points.
fit(114,[[3.04,-3.818,-3.04],[3.04,-3.818,3.04],[-3.04,-3.818,-3.04],[-3.04,-3.818,3.04],
         [-4.49,-4,-1.16],[-4.49,-4,1.16]],
    [[277,644],[865,629],[275,705],[955,683],[230,810],[1000,811]],-2.35,
    'Oil hall. Partial mirror edges and foreground pier bases. Occlusion makes corner assignments uncertain.')
# Reuse the earlier failed fit only to associate ambiguous ring and basin points.
points=json.loads((out/'points-15.json').read_text())
a=np.linspace(.36,2*np.pi,1440)
ring=np.stack([-8.94*np.cos(a),np.full_like(a,.94),-8.94*np.sin(a)],axis=1)
pool=np.array([[x,-3.818,z] for x in [-3.04,3.04] for z in [-3.04,3.04]])
def seed_projection(p):
    yaw,pitch=1.43,-.29
    R=cv2.Rodrigues(np.array([0.,yaw,0.]))[0]@cv2.Rodrigues(np.array([pitch,0.,0.]))[0]
    q=(p-[17.77,7.62,2.56])@R
    return [480,320]+q[:,:2]*[-1,1]/q[:,2,None]*(320/math.tan(math.radians(57.5)/2))
def distances(key,p):return np.linalg.norm(np.array(points[key])[:,None]-seed_projection(p),axis=2)
r=distances('outerParapetCap',ring).argmin(axis=1)
_,b=linear_sum_assignment(distances('basinCorners',pool))
fit(15,np.vstack([ring[r],pool[b]]),points['outerParapetCap']+points['basinCorners'],1.65,
    'Ring and basin correspondence seeded by the rejected atrium fit. Symmetry is unresolved.')
(out/'pnp-diagnostics.json').write_text(json.dumps(results,indent=1)+'\n')
