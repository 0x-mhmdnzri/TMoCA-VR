"""Fit a camera to hand-picked image points of a reference photograph: pier centre lines, points on the orange cap of the outer atrium parapet
(r 8.94 m, 0.94 m above the upper floor) and corners of the oil basin (6.08 m square, y -3.82), with the projection of the site (YXZ, no roll, eye 1.65 m).
usage: python pipelines/register.py reports/REFERENCE_RENDER_VALIDATION/points-15.json OUT.json
Multi-start: 16 headings x 3 distances x 2 fields of view, Powell then Nelder-Mead. A result is a registered camera only if its errors are small
AND it is physically possible (eye near a floor); the 2026-12-21 run for photo 15 was neither, see the README."""
import numpy as np,math,json
from scipy.optimize import minimize
from scipy.optimize import linear_sum_assignment
W,H=960,640;P=math.pi
piers=[]
for i in range(8):
  a=(i>>1)*P/2+(.253 if i%2 else -.253);piers.append((4.64*math.cos(a),4.64*math.sin(a)))
t=np.linspace(0,2*P,1440,endpoint=False);ring=np.stack([-np.cos(t)*8.94,np.full_like(t,.94),-np.sin(t)*8.94],1)
ring=ring[t/(2*P)>=11/192]
pool=np.array([[3.04*sx,-3.82,3.04*sz] for sx in(-1,1) for sz in(-1,1)])
import sys;O=json.load(open(sys.argv[1]));W,H=O['imageSize'];obs_p=O['pierCentreLines']
obs_r=np.array(O['outerParapetCap'],float)
obs_o=np.array(O['basinCorners'],float)
def proj(v,X):
  x,y,z,look,pitch,fov=v;C=np.array([x,y+1.65,z])
  cy,sy,cp,sp=math.cos(look),math.sin(look),math.cos(pitch),math.sin(pitch)
  Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Rx=np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]]);R=Ry@Rx
  c=(np.asarray(X)-C)@R;f=(H/2)/math.tan(math.radians(fov)/2)
  zc=-c[:,2];ok=zc>.1
  return np.stack([W/2+f*c[:,0]/np.maximum(zc,.1),H/2-f*c[:,1]/np.maximum(zc,.1)],1),ok
def lines(v):
  L=[]
  for (px,pz) in piers:
    q,ok=proj(v,[(px,-4,pz),(px,7.3,pz)]);L.append((q,ok.all()))
  return L
def cost(v,detail=False):
  if not(20<v[5]<110):return 1e9
  e=[];L=lines(v)
  # piers: Hungarian over observed lines and model lines
  M=np.full((len(obs_p),8),400.)
  for i,o in enumerate(obs_p):
    for j,(q,ok) in enumerate(L):
      if not ok:continue
      d=q[1]-q[0];n=np.array([-d[1],d[0]])/np.linalg.norm(d)
      M[i,j]=np.sqrt(np.mean([((np.array(p)-q[0])@n)**2 for p in o]))
  r,c=linear_sum_assignment(M);e+=list(M[r,c])
  q,ok=proj(v,ring);q=q[ok]
  dr=[np.min(np.linalg.norm(q-p,axis=1)) if len(q) else 400 for p in obs_r];e+=dr
  q,ok=proj(v,pool);D=np.linalg.norm(obs_o[:,None]-q[None],axis=2);D[:,~ok]=400
  r2,c2=linear_sum_assignment(D);e+=list(D[r2,c2])
  e=np.array(e)
  if detail:return dict(rms=float(np.sqrt(np.mean(e**2))),piers=dict(zip([int(x) for x in r],[int(x) for x in c])),pierErr=[round(float(x),1) for x in M[r,c]],ringErr=[round(float(x),1) for x in dr],poolErr=[round(float(x),1) for x in D[r2,c2]],poolCorners=[pool[k].tolist() for k in c2])
  return float(np.mean(np.minimum(e,60)**2))
best=[]
for ang in np.arange(0,2*P,P/8):
  for R in (10,12,14):
    for h in (0,):
      for fov in (60,75):
        x,z=-R*math.cos(ang),-R*math.sin(ang);look=math.atan2(x,z)  # forward (-sin look,-cos look) points to centre
        v0=np.array([x,h,z,look,-.15,fov])
        r=minimize(cost,v0,method='Powell',options=dict(maxiter=4000,xtol=1e-3,ftol=1e-4))
        r=minimize(cost,r.x,method='Nelder-Mead',options=dict(maxiter=4000,xatol=1e-4,fatol=1e-5))
        best.append((r.fun,r.x))
best.sort(key=lambda b:b[0])
for f,x in best[:6]:print(round(f,2),np.round(x,3).tolist(),cost(x,True))
json.dump([dict(cost=f,camera=x.tolist(),**cost(x,True)) for f,x in best[:6]],open(sys.argv[2],'w'),indent=1)
