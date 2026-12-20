"""Bake public/light.webp: sky, window and lamp light with diffuse bounces for all static surfaces.
Needs numpy numba scipy embreex opencv-python-headless playwright, Chrome, and the built site on 127.0.0.1:5186.
  python pipelines/light.py trace   read the geometry from the browser and trace (cached in reports/light.npz)
  python pipelines/light.py mix     combine the traced parts with GAIN below and write the texture
Every intensity here is an estimate matched to photographs by eye; nothing was measured on site."""
import os,sys,json,base64,time
import numpy as np,numba as nb,cv2
from concurrent.futures import ProcessPoolExecutor
SIZE=2048;SPP=96;BOUNCES=6;SCALE=6.
SKY=np.array([.34,.40,.50],'f4')       # radiance of the open sky, lighter at the horizon
PANEL=np.array([1.,1.04,1.1],'f4')     # radiance of a window or roof light before GAIN
LAMP=np.array([1.,.82,.6],'f4')        # intensity of one spotlight head before GAIN
LEVEL=.2                                # light wanted on the floor under a head; crowded rooms are dimmed to it
GAIN=dict(open=1.,panel=3.4,lamp=13.)
DUMP='''()=>{const out=[];const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry.attributes.uv1||o.parent===scene||o.parent?.parent!==scene)return
const g=o.geometry,a=n=>b64(g.attributes[n].array),c=o.material.color;if(o.matrixWorld.elements.some((v,i)=>Math.abs(v-(i%5?0:1))>1e-6))return
out.push({name:o.name||'art',p:a('position'),n:a('normal'),u:a('uv1'),c:g.attributes.color?a('color'):'',k:[c.r,c.g,c.b]})});const sun=scene.children.find(o=>o.isDirectionalLight);return {id:light.id,spots,sheets,out,sun:sun.position.clone().sub(sun.target.position).normalize().toArray(),rgb:sun.color.clone().multiplyScalar(sun.intensity).toArray()}}'''
def lin(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def read():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader']);p=b.new_page(viewport=dict(width=320,height=200));p.set_default_timeout(240000)
        p.goto('http://127.0.0.1:5186',wait_until='domcontentloaded');p.wait_for_function("window.light&&window.stats&&document.querySelector('#meter').hidden");d=p.evaluate(DUMP);b.close()
    f=lambda s,k:np.frombuffer(base64.b64decode(s),'f4').reshape(-1,3,k)
    tris=dict(p=[],n=[],u=[],a=[],kind=[])
    for m in d['out']:
        p=f(m['p'],3);path=f"public/{ {'stone':'tile','white':'plaster','grass':'lawn'}.get(m['name'],m['name'])}.jpg";im=cv2.imread(path) if os.path.exists(path) else None
        tex=lin(im[...,::-1].reshape(-1,3)/255.).mean(0) if im is not None else np.ones(3)
        col=f(m['c'],3).mean(1) if m['c'] else np.ones((len(p),3))
        kind=dict(sky=1,terrain=4,glass=2,glow=2,leaves=3,bark=3,shrub=3).get(m['name'],0)
        tris['p'].append(p);tris['n'].append(f(m['n'],3));tris['u'].append(f(m['u'],2)*SIZE-.5);tris['a'].append(np.clip(tex*np.array(m['k'])*col,0,.9));tris['kind'].append(np.full(len(p),kind,'i4'))
    if int(d['id'].split('-')[0])>SIZE:raise ValueError('Light atlas overflow: '+d['id'])
    return np.array(d['sun'],'f4'),np.array(d['rgb'],'f4'),d['id'],np.array(d['spots'],'f4'),np.array(d['sheets']),{k:np.concatenate(v).astype('i4' if k=='kind' else 'f4') for k,v in tris.items()}
@nb.njit(cache=True)
def raster(p,n,u,kind,own,pos,nor):
    """Surface point behind every texel. Chart edges lie on texel centres; thin charts own one texel."""
    for t in range(len(p)):
        if kind[t]!=0:continue
        x0,x1,y0,y1=u[t,:,0].min(),u[t,:,0].max(),u[t,:,1].min(),u[t,:,1].max()
        d=(u[t,1,0]-u[t,0,0])*(u[t,2,1]-u[t,0,1])-(u[t,2,0]-u[t,0,0])*(u[t,1,1]-u[t,0,1])
        for y in range(int(round(y0)),int(round(y1))+1):
            for x in range(int(round(x0)),int(round(x1))+1):
                if abs(d)>1e-7:
                    b=((x-u[t,0,0])*(u[t,2,1]-u[t,0,1])-(u[t,2,0]-u[t,0,0])*(y-u[t,0,1]))/d
                    c=((u[t,1,0]-u[t,0,0])*(y-u[t,0,1])-(x-u[t,0,0])*(u[t,1,1]-u[t,0,1]))/d
                    if b<-1e-3 or c<-1e-3 or b+c>1.001:continue
                else:
                    # One texel wide: parameter along the long side, middle of the narrow one.
                    ax=0 if x1-x0>y1-y0 else 1;lo,hi=0,0
                    for k in range(1,3):
                        if u[t,k,ax]<u[t,lo,ax]:lo=k
                        if u[t,k,ax]>u[t,hi,ax]:hi=k
                    if lo==hi:b=c=1/3.
                    else:
                        s=((x if ax==0 else y)-u[t,lo,ax])/(u[t,hi,ax]-u[t,lo,ax]);w=np.zeros(3);w[lo]+=1-s;w[hi]+=s;b,c=w[1],w[2]
                b=min(max(b,.004),.992);c=min(max(c,.004),.996-b);a=1-b-c
                own[y,x]=t;pos[y,x]=p[t,0]*a+p[t,1]*b+p[t,2]*c;m=n[t,0]*a+n[t,1]*b+n[t,2]*c;nor[y,x]=m/max(np.sqrt((m*m).sum()),1e-6)
def scene(p):
    from embreex import rtcore_scene as rs
    from embreex.mesh_construction import TriangleMesh
    s=rs.EmbreeScene();TriangleMesh(s,np.ascontiguousarray(p,dtype='f4'));return s
G={}
def start(path):
    z=np.load(path);G.update({k:z[k] for k in z.files});k=G['kind'];n=np.arange(len(k))
    # The uncharted terrain still blocks rays below floors. Without it the
    # reverse face of a gallery slab can win the two-sided light test.
    card=(k==3)&(n%4>1)                                  # half of the leaf cards stand for their gaps
    G['ix']=np.flatnonzero((k<=1)|(k==4)|(k==3)&~card);G['S']=scene(G['p'][G['ix']])
    G['iy']=np.flatnonzero((k==0)|(k==4)|(k==3)&~card);G['B']=scene(G['p'][G['iy']])
def gather(job):
    """First hits for a block of texels: atlas index, or -1 sky, -2 window, -3 leaf, -4 back face near by, -5 distant ground."""
    a,b,side=job;o=G['o'][a:b];n=G['m'][a:b]*side;N=len(o);hit=np.empty((N,SPP),'i4');up=np.empty((N,SPP),'i1')
    t1=np.where(np.abs(n[:,:1])>.9,[[0,1,0]],[[1,0,0]]).astype('f4');t1=np.cross(n,t1);t1/=np.linalg.norm(t1,axis=1)[:,None];t2=np.cross(n,t1)
    far=np.zeros(N,'f4');jit=np.random.default_rng(a).random((N,2),'f4');org=(o+n*.012).astype('f4')
    for s in range(SPP):
        r=(jit+np.array([.7548776662,.5698402910],'f4')*(s+1))%1;th=2*np.pi*r[:,0];rr=np.sqrt(r[:,1])
        d=(t1*(rr*np.cos(th))[:,None]+t2*(rr*np.sin(th))[:,None]+n*np.sqrt(1-r[:,1])[:,None]).astype('f4')
        h=G['S'].run(org,d,output=1);pid=h['primID'];ok=pid>=0;T=G['ix'][np.where(ok,pid,0)];k=G['kind'][T];u=G['u'][T]
        uv=u[:,0]*(1-h['u']-h['v'])[:,None]+u[:,1]*h['u'][:,None]+u[:,2]*h['v'][:,None];uv=np.clip(np.rint(uv),0,SIZE-1).astype('i4')
        near=(h['Ng']*d).sum(1)*G['hand'][T]>0;out=uv[:,1]*SIZE+uv[:,0]
        out[k==4]=-5;out[k==1]=-2;out[k==3]=-3;out[ok&near&(h['tfar']<.5)&(k==0)&(G['shut'][T])]=-4;out[~ok]=-1;hit[:,s]=out;far+=np.where(ok,np.minimum(h['tfar'],25),25)/SPP;up[:,s]=np.rint(d[:,1]*127)
    return hit,up,far
def direct(job):
    """Sunlight reaching each texel (only as a source of bounces) and the lamps."""
    SUN=G['sunDirection'];a,b,side=job;o=G['o'][a:b];n=G['m'][a:b]*side;N=len(o);org=(o+n*.02).astype('f4');c=n@SUN;sun=np.zeros(N,'f4')
    rng=np.random.default_rng(a+7)
    for s in range(4):
        d=SUN+rng.normal(0,.006,(N,3));i=np.flatnonzero(c>0);h=G['B'].run(org[i],d[i].astype('f4'),query='OCCLUDED') if len(i) else np.empty(0);sun[i]+=(h<0)*c[i]/4
    lamp=np.zeros(N,'f4')
    for q,power in zip(G['spots'],G['power']):
        v=q-o;r2=(v*v).sum(1);i=np.flatnonzero(r2<90)
        if not len(i):continue
        r=np.sqrt(r2[i]);d=v[i]/r[:,None];cs=(n[i]*d).sum(1);down=d[:,1]        # heads throw a wide downward cone
        e=np.clip(cs,0,1)*np.clip((down-.25)/.5,0,1)**1.5/np.maximum(r2[i],.15)*np.clip(1-r2[i]/90,0,1)*power;j=np.flatnonzero(e>1e-4);i=i[j]
        if not len(i):continue
        w=(v[i]*.96).astype('f4');h=G['B'].run(org[i],w,query='DISTANCE');lamp[i]+=e[j]*(h>=1.)
    return sun,lamp
@nb.njit(parallel=True,cache=True)
def bounce(hit,up,B,E,leaf,sky,mean):
    for i in nb.prange(len(hit)):
        s=np.zeros(9);n=0
        for k in range(hit.shape[1]):
            h=hit[i,k]
            if h==-4:continue
            n+=1
            if h>=0:
                for c in range(9):s[c]+=B[h,c]
            elif h==-1:
                y=up[i,k]/127.
                for c in range(3):s[c]+=sky[c]*((1.25-.45*y) if y>0 else .35)
            elif h==-2:
                for c in range(3):s[3+c]+=mean[c]
            elif h==-3:
                for c in range(3):s[c]+=leaf[c]
        for c in range(9):E[i,c]=s[c]/max(n,1)*np.pi
def smooth(E,bad,o,m,r=.36,k=14):
    """Average over nearby texels that face the same way, across chart borders too."""
    from scipy.spatial import cKDTree
    g=np.flatnonzero(~bad);out=E.copy();tree=cKDTree(o[g]);step=200000
    for a in range(0,len(g),step):
        q=g[a:a+step];d,i=tree.query(o[q],k=k,distance_upper_bound=r,workers=-1);ok=np.isfinite(d);i=g[np.where(ok,i,0)]
        w=np.exp(-9*np.where(ok,d,9)**2)*ok*((m[i]*m[q][:,None]).sum(2)>.96);out[q]=(E[i]*w[...,None]).sum(1)/w.sum(1)[:,None]
    return out.astype('f4')
def dim(t,spots):
    """Dimmer per head: compare the light arriving on the floor below it, from all heads in view, with LEVEL."""
    S=scene(t['p'][t['kind']==0]);org=spots.copy();org[:,1]-=.05;h=S.run(org,np.tile(np.array([0,-1,0],'f4'),(len(org),1)),query='DISTANCE')
    floor=org.copy();floor[:,1]-=np.minimum(h,20)-.03;got=np.zeros(len(org))
    for q in org:
        v=q-floor;r2=(v*v).sum(1);down=np.clip(v[:,1]/np.sqrt(r2),0,1);see=S.run(floor,(v*.97).astype('f4'),query='DISTANCE')>=1
        got+=see*down*np.clip((down-.25)/.5,0,1)**1.5/r2*np.clip(1-r2/90,0,1)
    return np.clip(LEVEL/np.maximum(got,1e-3),.25,1.6).astype('f4')
def trace():
    t0=time.time();sunDirection,SUNLIGHT,ident,spots,sheets,t=read();L=len(t['p']);print('read',ident,L,'triangles',len(spots),'lamps',flush=True)
    own=np.full((SIZE,SIZE),-1,'i4');pos=np.zeros((SIZE,SIZE,3),'f4');nor=pos.copy();raster(t['p'],t['n'],t['u'],t['kind'],own,pos,nor)
    ys,xs=np.nonzero(own>=0);ids=ys*SIZE+xs;o=pos[ys,xs];m=nor[ys,xs];print('texels',len(ids),'of',SIZE**2,flush=True)
    g=np.cross(t['p'][:,1]-t['p'][:,0],t['p'][:,2]-t['p'][:,0]);hand=np.sign((g*t['n'].mean(1)).sum(1)).astype('f4');hand[hand==0]=1
    # Solids hide their inside; single sheets may be seen from either face. Sheets come as exactly two triangles.
    low=np.rint(t['u'].min(1)).astype('i8');shut=~np.isin(low[:,1]*SIZE+low[:,0],sheets);print('sheets',(~shut).mean().round(3))
    power=dim(t,spots);print('dimmers',np.percentile(power,[0,25,50,75,100]).round(2));np.savez('reports/geo.npz',sunDirection=sunDirection,o=o,m=m,spots=spots,power=power,hand=hand,shut=shut,**t)
    step=20000;jobs=[(a,min(a+step,len(ids))) for a in range(0,len(ids),step)]
    with ProcessPoolExecutor(6,initializer=start,initargs=('reports/geo.npz',)) as ex:
        res=list(ex.map(gather,[(a,b,1) for a,b in jobs]));hit=np.concatenate([r[0] for r in res]);up=np.concatenate([r[1] for r in res]);far=np.concatenate([r[2] for r in res]);del res
        buried=(hit==-4).mean(1)>.4;sheet=~shut[own[ys,xs]];inside=buried|sheet;print('front',round(time.time()-t0),'buried',buried.mean().round(3),flush=True)
        one=list(ex.map(direct,[(a,b,1) for a,b in jobs]));two=list(ex.map(direct,[(a,b,-1) for a,b in jobs]))
        sun,lamp,sun2,lamp2=(np.concatenate([r[c] for r in o]) for o in (one,two) for c in (0,1))
        # A sheet is seen from the side that gets light: windows, sky or lamps. Cavities stay dark.
        lit=lambda h,s,l:np.isin(h,(-1,-2)).mean(1)+s+3*l
        back=list(ex.map(gather,[(a,b,-1) for a,b in jobs if inside[a:b].any()]));n=0;side=np.ones(len(ids),'f4');keep=[];p,r,q=np.zeros((3,len(ids)),'f4');worse=np.zeros(len(ids),bool)
        for (a,b) in jobs:
            if not inside[a:b].any():continue
            h,v,f=back[n];n+=1;i=np.flatnonzero(inside[a:b]);p[a+i],r[a+i]=lit(hit[a+i],sun[a+i],lamp[a+i]),lit(h[i],sun2[a+i],lamp2[a+i]);q[a+i]=f[i]-far[a+i];worse[a+i]=(h[i]==-4).mean(1)>.4;keep.append((a+i,h[i],v[i]))
        # One decision for a whole sheet, so that its two faces never mix.
        _,g=np.unique(low[own[ys,xs]]@np.array([1,SIZE]),return_inverse=True);mean=lambda x:(np.bincount(g,x)/np.bincount(g))[g];P,R,Q=mean(p),mean(r),mean(q)
        flip=np.where(sheet,np.where(np.maximum(P,R)>.004,R>P,Q>0),buried&~worse)
        for i,h,v in keep:
            j=flip[i];i=i[j];hit[i]=h[j];up[i]=v[j];side[i]=-1
        bad=(hit==-4).mean(1)>.4;sun=np.where(side>0,sun,sun2);lamp=np.where(side>0,lamp,lamp2)
    print('rays',round(time.time()-t0),'dark',bad.mean().round(3),flush=True)
    np.savez('reports/rays.npz',hit=hit,up=up,sun=sun,lamp=lamp,bad=bad)
    alb=t['a'][own[ys,xs]];src=np.zeros((len(ids),9),'f4');src[:,:3]=sun[:,None]*SUNLIGHT;src[:,6:]=lamp[:,None]*LAMP
    E=np.zeros((len(ids),9),'f4');B=np.zeros((SIZE*SIZE,9),'f4');leaf=np.array([.1,.14,.05])*.5;A=np.tile(alb,3)/np.pi
    for i in range(BOUNCES):
        B[ids]=(E+src)*A*~bad[:,None];bounce(hit,up,B,E,leaf,SKY.astype('f8'),PANEL.astype('f8'));print('bounce',i,(E*~bad[:,None]).mean(0).round(4),flush=True)
    E[:,6:]+=src[:,6:]
    faces=m*side[:,None];E=smooth(smooth(E,bad,o,faces),bad,o,faces)
    img=np.zeros((SIZE,SIZE,9),'f4');img[ys,xs]=E;good=np.zeros((SIZE,SIZE),bool);good[ys,xs]=~bad
    np.savez('reports/light.npz',img=img.astype('f2'),good=good,own=own,sunlight=SUNLIGHT,id=ident,pos=pos.astype('f2'));print('done',round(time.time()-t0),flush=True)
def mix():
    z=np.load('reports/light.npz');SUNLIGHT=z['sunlight'];im=z['img'].astype('f4');good=z['good'].copy();g=GAIN
    e=im[...,:3]*g['open']+im[...,3:6]*g['panel']+im[...,6:]*g['lamp']
    for _ in range(6):                                     # grow into gaps and buried texels
        w=good.astype('f4');k=np.ones((3,3),'f4');n=cv2.filter2D(w,-1,k,borderType=cv2.BORDER_CONSTANT);s=cv2.filter2D(e*w[...,None],-1,k,borderType=cv2.BORDER_CONSTANT);f=~good&(n>0);e[f]=s[f]/n[f][:,None];good|=f
    e[~good]=0;e[:8,:8]=SKY*np.pi*.75+SUNLIGHT*.08
    c=np.clip(e/SCALE,0,1);c=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
    cv2.imwrite('public/light.webp',np.rint(c*255).astype('u1')[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,96]);json.dump(dict(bakedFor=str(z['id']),scale=SCALE),open('src/light.json','w'));print('light.webp',z['id'],'clipped',(e>SCALE).any(-1).mean().round(5),'median',np.median(e[z['good']],0).round(3))
if __name__=='__main__':
    if sys.argv[1]=='trace':trace()
    mix()
