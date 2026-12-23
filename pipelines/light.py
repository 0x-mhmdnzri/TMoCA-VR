"""Bake the transport of light to every static surface, one page per kind of light, so that any hour can be put together at run time:
sky, window panels, gallery heads, heads aimed at works, outside lamps, and the bounce of sunlight from seven directions.
Needs numpy numba scipy embreex opencv-python-headless playwright, Chrome, and the built site on 127.0.0.1:5186 (or set TMOCA_URL).
  python pipelines/light.py trace   read the geometry from the browser and trace (cached in reports/light.npz)
  python pipelines/light.py mix     write public/light-a.webp, light-b.webp, light-hue.webp and src/light.json from the trace
Pages hold irradiance for one unit of source; src/environment.ts decides the strength and colour. Nothing was measured on site."""
import os,sys,json,base64,time
import numpy as np,numba as nb,cv2
from concurrent.futures import ProcessPoolExecutor
SIZE=2048;SPP=96;BOUNCES=6
LEVEL=.2                                # light wanted on the floor under a wide head; crowded rooms are dimmed to it
# Sun azimuth and height in degrees. Between them the run time blends; below 12 degrees the lowest ring is kept.
SUNS=[(75,12),(105,35),(150,30),(180,70),(210,30),(255,35),(285,12)]
NAMES=['sky','panel','wide','accent','outside']+[f'sun {a}/{e}' for a,e in SUNS];C=len(NAMES)
# White-light mix whose colour after bounces is stored as the hue page.
MIX=np.array([.42,3.5,13,13,6,.2,.3,.3,.4,.3,.3,.2],'f4')
NORTH=json.load(open('reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json'))['north']
def toward(az,el):
    a,e=np.radians(az),np.radians(el);n=np.array(NORTH);east=np.array([-n[2],0,n[0]]);return (n*np.cos(a)+east*np.sin(a))*np.cos(e)+np.array([0,np.sin(e),0])
SUN=np.array([toward(*s) for s in SUNS],'f4')
DUMP='''()=>{const out=[];const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry.attributes.uv1||o.parent===scene||o.parent?.parent!==scene||['Planting','Mapped context','Fixtures'].includes(o.parent.name))return
const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=n=>b64(g.attributes[n].array),c=o.material.color;if(o.matrixWorld.elements.some((v,i)=>Math.abs(v-(i%5?0:1))>1e-6))return
out.push({name:o.parent.name==='Street'?'terrain':o.name||'art',p:a('position'),n:a('normal'),u:a('uv1'),c:g.attributes.color?a('color'):'',k:[c.r,c.g,c.b]})});return {id:light.id,spots,sheets,out,cells,plants:planted().map(p=>[['plane','pine','broad','bush','hedge'].indexOf(p.kind),p.x,p.y,p.z,p.scale])}}'''
def lin(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def read():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader']);p=b.new_page(viewport=dict(width=320,height=200));p.set_default_timeout(240000)
        p.goto(os.environ.get('TMOCA_URL','http://127.0.0.1:5186'),wait_until='domcontentloaded');p.wait_for_function("window.light&&window.stats&&document.querySelector('#meter').hidden");d=p.evaluate(DUMP);b.close()
    f=lambda s,k:np.frombuffer(base64.b64decode(s),'f4').reshape(-1,3,k)
    tris=dict(p=[],n=[],u=[],a=[],kind=[])
    for m in d['out']:
        p=f(m['p'],3);path=f"public/{ {'stone':'tile','white':'plaster','grass':'lawn'}.get(m['name'],m['name'])}.jpg";im=cv2.imread(path) if os.path.exists(path) else None
        tex=lin(im[...,::-1].reshape(-1,3)/255.).mean(0) if im is not None else np.ones(3)
        col=f(m['c'],3).mean(1) if m['c'] else np.ones((len(p),3))
        kind=dict(sky=1,terrain=4,glass=2,glow=2,leaves=3,bark=3,shrub=3).get(m['name'],0)
        tris['p'].append(p);tris['n'].append(f(m['n'],3));tris['u'].append(f(m['u'],2)*SIZE-.5);tris['a'].append(np.clip(tex*np.array(m['k'])*col,0,.9));tris['kind'].append(np.full(len(p),kind,'i4'))
    P=crowns(np.array(d['plants'],'f4'));n=len(P);fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);fn/=np.linalg.norm(fn,axis=1)[:,None]
    for k,v in dict(p=P,n=np.repeat(fn[:,None],3,1),u=np.full((n,3,2),-5.),a=np.full((n,3),.05),kind=np.full(n,3,'i4')).items():tris[k].append(v)
    if int(d['id'].split('-')[0])>SIZE:raise ValueError('Light atlas overflow: '+d['id'])
    return d['cells'],d['id'],np.array(d['spots'],'f4'),np.array(d['sheets']),{k:np.concatenate(v).astype('i4' if k=='kind' else 'f4') for k,v in tris.items()}
def crowns(plants):
    """Stand-ins for the planting: scattered leaf cards the size of each crown, in pairs, and a square trunk."""
    g=np.random.default_rng(5);out=[]
    for kind,x,y,z,k in plants:
        if np.hypot(x,z)>75:continue
        c,rx,ry,n,size={0:(7.3,3.6,3.2,230,.55),1:(8.4,2.4,2.2,170,.5),2:(4.4,2.7,2.2,170,.5),3:(0,1.,1.,26,.5),4:(.6,.55,.6,16,.5)}[int(kind)]
        v=g.normal(size=(n,3));v/=np.linalg.norm(v,axis=1)[:,None];q=v*(g.random((n,1))**.45)*[rx,ry,rx]*k+[x,y+c*k,z]
        a=g.normal(size=(n,3));a/=np.linalg.norm(a,axis=1)[:,None];b=np.cross(a,v);b/=np.linalg.norm(b,axis=1)[:,None]+1e-6;a*=size*k/2;b*=size*k/2
        out.append(np.stack([np.stack([q-a-b,q+a-b,q+a+b],1),np.stack([q-a-b,q+a+b,q-a+b],1)],1).reshape(-1,3,3))
        if kind<3:
            r=.16*k;h=c*k
            for i in range(4):
                t,u=np.pi/2*i,np.pi/2*(i+1);e,f=[np.array([x+r*np.cos(w),y,z+r*np.sin(w)]) for w in (t,u)];up=np.array([0,h,0]);out.append(np.array([[e,f,f+up],[e,f+up,e+up]]))
    return np.concatenate(out).astype('f4')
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
def throw(q,down):
    """Relative intensity of a lamp along the cosine from its axis: wide head, aimed head, ground light, globe."""
    k=int(q[6])
    if k==0:return np.clip((down-.25)/.5,0,1)**1.5
    if k==3:return np.full_like(down,.35)
    a,b=(np.cos(np.radians(24)),np.cos(np.radians(12))) if k==1 else (np.cos(np.radians(38)),np.cos(np.radians(16)));x=np.clip((down-a)/(b-a),0,1);return x*x*(3-2*x)
def direct(job):
    """Sunlight reaching each texel (only as a source of bounces) and the three groups of lamps."""
    a,b,side=job;o=G['o'][a:b];n=G['m'][a:b]*side;N=len(o);org=(o+n*.02).astype('f4');out=np.zeros((N,10),'f4');rng=np.random.default_rng(a+7)
    for k,S in enumerate(SUN):
        c=n@S;i=np.flatnonzero(c>0)
        if not len(i):continue
        for s in range(4):
            d=S+rng.normal(0,.006,(N,3));h=G['B'].run(org[i],d[i].astype('f4'),query='OCCLUDED');out[i,3+k]+=(h<0)*c[i]/4
    for q,power in zip(G['spots'],G['power']):
        v=q[:3]-o;r2=(v*v).sum(1);i=np.flatnonzero(r2<(90 if q[6]<3 else 160))
        if not len(i):continue
        r=np.sqrt(r2[i]);d=v[i]/r[:,None];cs=(n[i]*d).sum(1);e=np.clip(cs,0,1)*throw(q,-(d@q[3:6]))/np.maximum(r2[i],.15)*np.clip(1-r2[i]/160,0,1)*power;j=np.flatnonzero(e>1e-4);i=i[j]
        if not len(i):continue
        w=(v[i]*.96).astype('f4');h=G['B'].run(org[i],w,query='DISTANCE');out[i,min(2,int(q[6]))]+=e[j]*(h>=1.)
    return out
@nb.njit(parallel=True,cache=True)
def bounce(hit,up,B,E,leaf,land):
    """Columns: one per page, then red, green and blue of the white mix."""
    n0=B.shape[1]
    for i in nb.prange(len(hit)):
        s=np.zeros(n0);n=0
        for k in range(hit.shape[1]):
            h=hit[i,k]
            if h==-4:continue
            n+=1
            if h>=0:
                for c in range(n0):s[c]+=B[h,c]
            elif h==-1:
                y=up[i,k]/127.;v=(1.25-.45*y) if y>0 else .3;s[0]+=v
                for c in range(3):s[n0-3+c]+=v*.42
            elif h==-2:
                s[1]+=1
                for c in range(3):s[n0-3+c]+=3.5
            elif h==-3:
                for c in range(n0):s[c]+=leaf[c]
            elif h==-5:
                for c in range(n0):s[c]+=land[c]
        for c in range(n0):E[i,c]=s[c]/max(n,1)*np.pi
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
    S=scene(t['p'][t['kind']==0]);power=np.ones(len(spots));wide=spots[:,6]==0
    # A head aimed at a work gives about two and a half times the general light on it; outside lamps are set by eye.
    # The dimmer grows with the square of the throw, so a work 7 m from its head gets the same light as one at 3.3 m (2.6 there).
    aim=spots[spots[:,6]==1];d=S.run((aim[:,:3]+aim[:,3:6]*.05).astype('f4'),aim[:,3:6].astype('f4'),query='DISTANCE');power[spots[:,6]==1]=np.clip(np.minimum(d,8)**2*.24,.3,15);power[spots[:,6]==2]=1.5
    org=spots[wide,:3].copy();org[:,1]-=.05;h=S.run(org,np.tile(np.array([0,-1,0],'f4'),(len(org),1)),query='DISTANCE')
    floor=org.copy();floor[:,1]-=np.minimum(h,20)-.03;got=np.zeros(len(org))
    for q in org:
        v=q-floor;r2=(v*v).sum(1);down=np.clip(v[:,1]/np.sqrt(r2),0,1);see=S.run(floor,(v*.97).astype('f4'),query='DISTANCE')>=1
        got+=see*down*np.clip((down-.25)/.5,0,1)**1.5/r2*np.clip(1-r2/90,0,1)
    power[wide]=np.clip(LEVEL/np.maximum(got,1e-3),.25,1.6);return power.astype('f4')
def trace():
    t0=time.time();cells,ident,spots,sheets,t=read();L=len(t['p']);print('read',ident,L,'triangles',len(spots),'lamps',flush=True)
    own=np.full((SIZE,SIZE),-1,'i4');pos=np.zeros((SIZE,SIZE,3),'f4');nor=pos.copy();raster(t['p'],t['n'],t['u'],t['kind'],own,pos,nor)
    ys,xs=np.nonzero(own>=0);ids=ys*SIZE+xs;o=pos[ys,xs];m=nor[ys,xs];print('texels',len(ids),'of',SIZE**2,flush=True)
    g=np.cross(t['p'][:,1]-t['p'][:,0],t['p'][:,2]-t['p'][:,0]);hand=np.sign((g*t['n'].mean(1)).sum(1)).astype('f4');hand[hand==0]=1
    # Solids hide their inside; single sheets may be seen from either face. Sheets come as exactly two triangles.
    low=np.rint(t['u'].min(1)).astype('i8');shut=~np.isin(low[:,1]*SIZE+low[:,0],sheets);print('sheets',(~shut).mean().round(3))
    power=dim(t,spots);print('dimmers',np.percentile(power,[0,25,50,75,100]).round(2));np.savez('reports/geo.npz',o=o,m=m,spots=spots,power=power,hand=hand,shut=shut,**t)
    step=20000;jobs=[(a,min(a+step,len(ids))) for a in range(0,len(ids),step)]
    with ProcessPoolExecutor(6,initializer=start,initargs=('reports/geo.npz',)) as ex:
        res=list(ex.map(gather,[(a,b,1) for a,b in jobs]));hit=np.concatenate([r[0] for r in res]);up=np.concatenate([r[1] for r in res]);far=np.concatenate([r[2] for r in res]);del res
        buried=(hit==-4).mean(1)>.4;sheet=~shut[own[ys,xs]];inside=buried|sheet;print('front',round(time.time()-t0),'buried',buried.mean().round(3),flush=True)
        one=list(ex.map(direct,[(a,b,1) for a,b in jobs]));two=list(ex.map(direct,[(a,b,-1) for a,b in jobs]))
        own1,own2=np.concatenate(one),np.concatenate(two);del one,two;sun,lamp,sun2,lamp2=own1[:,3:].mean(1),own1[:,:3].sum(1),own2[:,3:].mean(1),own2[:,:3].sum(1)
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
        bad=(hit==-4).mean(1)>.4;own1=np.where(side[:,None]>0,own1,own2);del own2
    print('rays',round(time.time()-t0),'dark',bad.mean().round(3),flush=True)
    np.savez('reports/rays.npz',hit=hit,up=up,bad=bad)
    alb=t['a'][own[ys,xs]].astype('f4');lum=alb@np.array([.3,.55,.15],'f4');src=np.zeros((len(ids),C+3),'f4');src[:,2:C]=own1;white=own1@MIX[2:];src[:,C:]=white[:,None];del own1
    A=np.concatenate([np.repeat(lum[:,None],C,1),alb],1)/np.pi
    # Leaves and the ground beyond the atlas return a little of what falls on them from the sky and the sun.
    high=np.maximum(0,SUN[:,1]);leaf=np.zeros(C+3);land=np.zeros(C+3);leaf[0]=.055;leaf[5:C]=.02;land[0]=.17;land[5:C]=.17*high/np.pi
    leaf[C:]=np.array([.9,1.2,.4])*(leaf[:C]*MIX).sum();land[C:]=np.array([1.05,1.,.85])*(land[:C]*MIX).sum()
    E=np.zeros((len(ids),C+3),'f4');B=np.zeros((SIZE*SIZE,C+3),'f4')
    for i in range(BOUNCES):
        B[ids]=(E+src)*A*~bad[:,None];bounce(hit,up,B,E,leaf,land);print('bounce',i,(E*~bad[:,None]).mean(0).round(4),flush=True)
    E[:,2:5]+=src[:,2:5];E[:,C:]+=(src[:,2:5]@MIX[2:5])[:,None]
    faces=m*side[:,None];E=smooth(smooth(E,bad,o,faces),bad,o,faces)
    img=np.zeros((SIZE,SIZE,C+3),'f4');img[ys,xs]=E;good=np.zeros((SIZE,SIZE),bool);good[ys,xs]=~bad
    np.savez('reports/light.npz',img=img.astype('f2'),good=good,own=own,id=ident,cells=json.dumps(cells),nor=(nor).astype('f2'),spots=spots,power=power,pos=pos.astype('f2'));print('done',round(time.time()-t0),flush=True)
def mix():
    z=np.load('reports/light.npz');im=z['img'].astype('f4');good=z['good'].copy();valid=good.copy();pos=z['pos'].astype('f4');nor=z['nor'].astype('f4');used=int(str(z['id']).split('-')[0]);k=np.ones((3,3),'f4')
    # Narrow atrium facets have few samples along a row. Filter indirect
    # channels along each cylinder separately to avoid crossing thin walls.
    radius=np.hypot(pos[...,0],pos[...,2])
    for r in (5.82,6.04,5.8,6.07,8.84,8.85,9.04):
        mask=valid&(np.abs(radius-r)<.0048)&(np.abs(nor[...,1])<.08)
        if mask.sum()<32:continue
        samples=im[mask]
        filtered=smooth(samples,np.zeros(len(samples),bool),pos[mask],nor[mask],r=.58,k=48)
        filtered[:,2:5]=samples[:,2:5]
        im[mask]=filtered
    # Mean light in each room, for the eye's adaptation.
    probes={}
    for c in json.loads(str(z['cells']))+[dict(id='1',x=-13.6,r=13.6,z=-13.1,b=13.1,y=0)]:
        m=valid&(pos[...,0]>c['x'])&(pos[...,0]<c['r'])&(pos[...,2]>c['z'])&(pos[...,2]<c['b'])&(pos[...,1]>c['y']-(4.1 if c['id']=='1' else .5))&(pos[...,1]<c['y']+2.4)
        if c['id'].startswith('annex') or c['id']=='stair':m&=~((pos[...,1]<c['y']-.05)&(nor[...,1]<-.5))   # undersides below the annex floors face away from the room (galleries keep the probes their exposure was tuned on)
        if m.sum()>20 and c['id'] not in probes:probes[c['id']]=[float(f'{v:.4g}') for v in im[m][:,:C].mean(0)]
    for _ in range(6):                                     # grow into gaps and buried texels
        w=good.astype('f4');n=cv2.filter2D(w,-1,k,borderType=cv2.BORDER_CONSTANT);f=~good&(n>0)
        for c in range(C+3):
            s=cv2.filter2D(im[...,c]*w,-1,k,borderType=cv2.BORDER_CONSTANT);im[...,c][f]=s[f]/n[f]
        good|=f
    im[~good]=0
    # Open air for leaves, glass, the street and moving parts.
    im[:8,:8]=0;im[:8,:8,0]=np.pi*.82;im[:8,:8,4]=.05;im[:8,:8,5:C]=.1*np.maximum(0,SUN[:,1]);im[:8,:8,C:]=1
    scale=[float(f'{max(1e-4,np.percentile(im[...,c][valid],99.97)*1.08):.4g}') for c in range(C)];scale[0]=3.2
    page=lambda c:np.rint(np.clip(im[:used+2,:,c]/scale[c],0,1)**(1/2.2)*255).astype('u1')
    for name,cs in (('a',range(0,6)),('b',range(6,12))):cv2.imwrite(f'public/light-{name}.webp',np.concatenate([page(c) for c in cs]),[cv2.IMWRITE_WEBP_QUALITY,93])
    hue=im[:used+2,:,C:];hue=hue/np.maximum((hue@np.array([.3,.55,.15],'f4')),1e-5)[...,None];hue[~good[:used+2]]=1;cv2.imwrite('public/light-hue.webp',np.rint(np.clip(cv2.GaussianBlur(hue,(3,3),0)/2,0,1)*255).astype('u1')[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,88])
    json.dump(dict(bakedFor=str(z['id']),rows=used+2,names=NAMES,scale=scale,suns=SUNS,probes=probes),open('src/light.json','w'),indent=1)
    print('light pages',z['id'],dict(zip(NAMES,scale)),{k:v[:5] for k,v in probes.items()})
if __name__=='__main__':
    if sys.argv[1]=='trace':trace()
    mix()
