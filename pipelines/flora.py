"""Draw the foliage atlas (public/foliage.webp, foliage-n.webp): plane twig, pine tuft, small-leaved twig, hedge.
Leaf outlines follow Commons photographs listed in references/exterior-refinement; nothing is cut from a photograph."""
import cv2,numpy as np
N=1024;K=2;M=N*K;rng=np.random.default_rng(87)
def cell():return np.zeros((M,M,3),'f4'),np.zeros((M,M),'f4'),np.full((M,M,3),(.5,.5,1),'f4')
def paint(c,pts,col,tilt,veins=()):
    """One leaf: outline in cell pixels, colour, and a constant tilt that becomes its normal."""
    rgb,a,nor=c;p=np.rint(pts).astype('i4');x0,y0=np.maximum(p.min(0)-2,0);x1,y1=np.minimum(p.max(0)+3,M)
    if x1<=x0 or y1<=y0:return
    m=np.zeros((y1-y0,x1-x0),'u1');cv2.fillPoly(m,[p-(x0,y0)],255,cv2.LINE_AA);v=np.zeros_like(m)
    for q,w in veins:cv2.polylines(v,[np.rint(q).astype('i4')-(x0,y0)],False,255,w,cv2.LINE_AA)
    k=m[...,None]/255.;yy,xx=np.mgrid[y0:y1,x0:x1];g=.9+.2*((xx-x0)/(x1-x0)*tilt[0]+(yy-y0)/(y1-y0)*tilt[1]+.5);n=cv2.GaussianBlur(rng.normal(0,1,m.shape).astype('f4'),(0,0),5)*.55
    rim=cv2.GaussianBlur(m,(0,0),7)/255.;body=np.array(col)*(g*(.82+.22*rim)+n*.1)[...,None]*(1+.32*v[...,None]/255.)
    s=np.s_[y0:y1,x0:x1];rgb[s]=rgb[s]*(1-k)+body*k;a[s]=np.maximum(a[s],m/255.)
    e=np.array([.5+.36*tilt[0]+0*xx,.5-.36*tilt[1]+0*xx,0*xx]).transpose(1,2,0).astype('f4');e[...,0]+=(v/255.)*.08;e[...,2]=.5+.5*np.sqrt(np.clip(1-(2*e[...,0]-1)**2-(2*e[...,1]-1)**2,.05,1));nor[s]=nor[s]*(1-k)+e*k
def stem(c,pts,w,col=(.33,.27,.19)):
    rgb,a,_=c;m=np.zeros((M,M),'u1')
    for i in range(len(pts)-1):cv2.line(m,tuple(int(v) for v in pts[i]),tuple(int(v) for v in pts[i+1]),255,max(1,int(w*(1-.7*i/len(pts)))),cv2.LINE_AA)
    k=m[...,None]/255.;rgb[:]=rgb*(1-k)+np.array(col)*k;a[:]=np.maximum(a,m/255.)
def place(pts,o,ang,size):
    c,s=np.cos(ang),np.sin(ang);return np.asarray(pts)@np.array([[c,s],[-s,c]])*size+o
def palmate():
    """Plane leaf: five pointed lobes with a few coarse teeth, base at the origin, tip along -y."""
    lobes=[(-2.05,.5),(-1.0,.86),(0,1.),(1.0,.86),(2.05,.5)];out=[(0,.02)]
    for i,(t,r) in enumerate(lobes):
        for dt,f in ((-.33,.56),(-.22,.74),(-.17,.7),(-.08,.93),(0,1),(.08,.93),(.17,.7),(.22,.74),(.33,.56)):
            q=t+dt*.95;out.append((np.sin(q)*r*f*rng.uniform(.95,1.05),-.18-np.cos(q)*r*f*.92*rng.uniform(.95,1.05)))
        if i<4:q=t+.5*(lobes[i+1][0]-t);out.append((np.sin(q)*.4,-.18-np.cos(q)*.37))
    return out,[[(0,0),(0,-.18),(np.sin(t)*r*.9,-.18-np.cos(t)*r*.83)] for t,r in lobes]
def ovate(w):
    t=np.linspace(0,1,14);h=w*np.sin(np.pi*t**.75);return np.r_[np.c_[h,-t],np.c_[-h[::-1],-t[::-1]]],[[(0,0),(0,-.95)]]
def twig(leaf,count,size,cols,droop=.35,spread=1.1):
    c=cell();L=np.array([[M*(.5+.05*np.sin(i*.9)),M*(.985-i*.078)] for i in range(10)]);stem(c,L,13)
    items=[]
    for i in range(count):
        f=.12+.86*i/max(1,count-1);j=min(8,int(f*9));o=L[j]+(L[j+1]-L[j])*(f*9-j);side=1 if i%2 else -1;ang=side*spread*(1-.75*f)*rng.uniform(.7,1.3)+rng.normal(0,.16);z=size*M*rng.uniform(.75,1.15)*(1-.25*f);pet=z*.28
        e=o+np.array([np.sin(ang),-np.cos(ang)])*pet;items.append((o,e,ang+side*droop*rng.uniform(.2,1),z))
    for o,e,ang,z in sorted(items,key=lambda _:rng.random()):
        stem(c,[o,(o+e)/2+rng.normal(0,4,2),e],6,(.42,.46,.2));p,v=leaf();paint(c,place(p,e,ang,z),np.array(cols[rng.integers(len(cols))])*rng.uniform(.86,1.14),rng.uniform(-.75,.75,2),[(place(q,e,ang,z),3) for q in v])
    return c
GREEN=[(.30,.40,.15),(.34,.45,.17),(.26,.36,.14),(.37,.46,.2)]
plane=twig(palmate,9,.27,GREEN);small=twig(lambda:ovate(.24),26,.2,[(.24,.34,.13),(.28,.39,.15),(.21,.30,.12)],spread=1.2);hedge=twig(lambda:ovate(.3),34,.17,[(.2,.31,.11),(.26,.38,.13),(.31,.42,.16)],spread=1.35)
pine=cell();L=np.array([[M*(.5+.03*np.sin(i)),M*(.99-i*.06)] for i in range(13)]);stem(pine,L,20,(.36,.28,.2))
for i in range(900):
    f=rng.random()**.8;j=min(11,int(f*12));o=L[j]+(L[j+1]-L[j])*(f*12-j);ang=rng.normal(0,.75+.25*f);l=M*rng.uniform(.22,.4)*(.75+.25*f);b=o+np.array([np.sin(ang),-np.cos(ang)])*l;n=np.array([np.cos(ang),np.sin(ang)])*rng.uniform(2.2,3.8);q=(o+b)/2+n*rng.normal(0,6)
    paint(pine,[o-n,q-n,b,q+n,o+n],np.array([(.17,.25,.12),(.21,.30,.14),(.14,.21,.11),(.25,.32,.15)][rng.integers(4)]),(rng.uniform(-.8,.8),rng.uniform(-.8,.2)))
out=np.zeros((2*N,2*N,4),'f4');nm=np.zeros((2*N,2*N,3),'f4')
for i,(rgb,a,nor) in enumerate([plane,pine,small,hedge]):
    w=a.copy();fill=rgb*a[...,None]
    for r in (6,24,96):
        b=cv2.GaussianBlur(fill,(0,0),r);k=cv2.GaussianBlur(w,(0,0),r);e=w<.02;rgb=np.where((e&(k>1e-4))[...,None],b/np.maximum(k,1e-4)[...,None],rgb);fill=np.where((e&(k>1e-4))[...,None],rgb,fill);w=np.where(e&(k>1e-4),1,w)
    y,x=N*(i//2),N*(i%2);out[y:y+N,x:x+N,:3]=cv2.resize(rgb,(N,N),interpolation=cv2.INTER_AREA);out[y:y+N,x:x+N,3]=cv2.resize(a,(N,N),interpolation=cv2.INTER_AREA);nm[y:y+N,x:x+N]=cv2.resize(nor,(N,N),interpolation=cv2.INTER_AREA)
    print(i,'cover',round(float(a.mean()),3))
o=(np.clip(out,0,1)*255).astype('u1')
cv2.imwrite('public/foliage.webp',cv2.cvtColor(o,cv2.COLOR_RGBA2BGRA),[cv2.IMWRITE_WEBP_QUALITY,88]);cv2.imwrite('public/foliage-n.webp',(np.clip(nm,0,1)*255).astype('u1')[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,85])
v=o[...,:3]*(o[...,3:]/255.)+np.array([150,180,215])*(1-o[...,3:]/255.);cv2.imwrite('foliage-preview.jpg',cv2.resize(v[...,::-1].astype('u1'),(1200,1200),interpolation=cv2.INTER_AREA))
