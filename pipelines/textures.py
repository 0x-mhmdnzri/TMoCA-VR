"""Procedural, seamless material maps (no photo content): concrete, rubble, carpet, paving.
Run from the project root with numpy, scipy and opencv-python-headless.
  python pipelines/textures.py              1024 px runtime maps in public/
  python pipelines/textures.py 4096 DIR     masters at another size; pixel measures scale with it, so the pattern stays the same"""
import numpy as np, cv2, sys, os
from scipy.spatial import cKDTree
N=int(sys.argv[1]) if len(sys.argv)>1 else 1024;K=N/1024;OUT=sys.argv[2] if len(sys.argv)>2 else 'public';os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(7)
def noise(fx,fy,seed):
    """Periodic noise: white noise low-passed in frequency space (cycles per tile)."""
    f=np.fft.fft2(np.random.default_rng(seed).standard_normal((N,N)))
    y=np.fft.fftfreq(N)[:,None]*N;x=np.fft.fftfreq(N)[None]*N
    n=np.fft.ifft2(f*np.exp(-(x/fx)**2-(y/fy)**2)).real
    return (n-n.mean())/n.std()
def cavity(height,radius,depth):
    """Ambient occlusion of recesses from the height map: how far each texel sits below its blurred surroundings.
    Periodic blur, so the map tiles like the others. 1 = open, lower = occluded."""
    h=(height-height.mean())/(height.std()+1e-9)
    f=np.fft.fft2(h);y=np.fft.fftfreq(N)[:,None];x=np.fft.fftfreq(N)[None]
    blur=np.fft.ifft2(f*np.exp(-2*(np.pi*radius*K)**2*(x*x+y*y))).real
    return np.clip(1-depth*np.maximum(blur-h,0),.35,1)
def keep_mean(rgb,reference):
    """Scale an albedo so that its mean colour equals the reference: pipelines/light.py reads the mean for the bake."""
    return rgb*(np.asarray(reference,float).reshape(1,1,3)/rgb.reshape(-1,3).mean(0))
def save(name,rgb,height,rough,strength,ao=None):
    if ao is not None:
        cv2.imwrite(f'{OUT}/{name}-ao.jpg',np.clip(ao*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
    dx=(np.roll(height,-1,1)-np.roll(height,1,1))*strength*K;dy=(np.roll(height,-1,0)-np.roll(height,1,0))*strength*K
    n=np.dstack([-dx,dy,np.ones_like(dx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    for end,a in (('',rgb),('-n',n*127.5+127.5),('-r',np.repeat(rough[...,None]*255,3,2))):
        cv2.imwrite(f'{OUT}/{name}{end}.jpg',np.clip(a,0,255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,88])
v,u=np.mgrid[0:N,0:N]
# Board-formed concrete: 32 vertical planks per 3.85 m, pour joints and tie holes.
w=N//32;plank=u//w;edge=np.minimum(u%w,w-1-u%w)
tone=rng.normal(0,1,32)[plank];step=rng.normal(0,1,32)[plank]
grain=noise(260,7,1);cloud=noise(5,4,2);fine=noise(300,300,3)
joint=np.exp(-(edge/(1.3*K))**2);pour=np.exp(-(((v%(512*K))-256*K)/(2.*K))**2)
shade=1+.016*tone+.012*grain+.035*cloud+.016*fine-.075*joint-.1*pour
height=.5*step+.2*grain+.1*fine-1.6*joint-1.5*pour
for cx in np.arange(128,1024,256)*K:
    for cy in np.array([120,400,632,912])*K:
        hole=np.exp(-((np.hypot(u-cx,v-cy)/(4.5*K))**4));shade-=.4*hole;height-=3*hole
save('concrete',np.array([181,174,158])*shade[...,None],height,np.clip(.8+.05*cloud+.03*grain,0,1),.5)
# Ochre random rubble: periodic Voronoi with warped edges.
g=9;pts=(np.stack(np.meshgrid(np.arange(g),np.arange(g+3)),-1).reshape(-1,2)+.5+rng.uniform(-.4,.4,(g*(g+3),2)))/[g,g+3]*N
tiles=np.concatenate([pts+[i*N,j*N] for i in (-1,0,1) for j in (-1,0,1)])
x=u+9*K*noise(14,14,4);y=v+9*K*noise(14,14,5)
f1=np.empty((N,N));f2=f1.copy();cell=np.empty((N,N),int)
# Find the same two nearest centres in stretched coordinates without
# materializing a distance for every pixel and every periodic tile copy.
tree=cKDTree(tiles*[1.,1.15])
for r in range(0,N,64):
    rows=slice(r,r+64)
    samples=np.stack((x[rows],y[rows]*1.15),axis=-1)
    d,idx=tree.query(samples,k=2)
    f1[rows]=d[:,:,0];f2[rows]=d[:,:,1];cell[rows]=idx[:,:,0]%len(pts)
gap=(f2-f1)/K;s=np.clip((gap-4)/15,0,1);s=s*s*(3-2*s)
palette=np.array([[200,170,132],[184,150,116],[212,186,150],[172,146,122],[196,163,120],[206,178,144]])
stone=palette[rng.integers(0,6,len(pts))]*rng.normal(1,.07,(len(pts),1))
stone=.6*stone+.4*palette.mean(0)
body=stone[cell]*(1+.07*noise(40,40,6)+.05*noise(160,160,8))[...,None]
rgb=body*s[...,None]+np.array([164,149,124])*(1-s[...,None])*(.9+.04*fine[...,None])
before=rgb.reshape(-1,3).mean(0)
# Dressing of each stone: parallel tool striations at the stone's own angle, a chipped arris where the face meets the
# joint, and darker weathering towards each stone's lower edge (rain leaves the top cleaner). Zero-mean modulation.
own=np.random.default_rng(50)  # separate stream: the maps generated after this one keep their patterns
angle=own.uniform(0,np.pi,len(pts))[cell];pitch=own.uniform(5.5,9,len(pts))[cell]*K
along=u*np.cos(angle)+v*np.sin(angle)
tool=np.sin(2*np.pi*along/pitch+3*noise(30,30,51))*(.5+.5*noise(90,90,52))
chip=np.clip(1-(gap-4)/6,0,1)*np.clip(noise(120,120,53)*1.4,0,1)
lower=(((v-pts[:,1][cell])+N/2)%N-N/2)/(N/(g+3))  # wraps, so stones across the tile edge stay continuous
weather=np.clip(.5+lower,0,1)*s*(.6+.4*noise(12,12,54))
rgb=rgb*(1+.035*tool*s-.06*chip*s-.07*(weather-weather.mean()))[...,None]
rgb=keep_mean(rgb,before)
rheight=6*s+np.clip(gap/60,0,1)*4+.7*noise(60,60,9)+.35*tool*s-1.2*chip
save('rubble',rgb,rheight,np.clip(.88+.04*fine+.03*weather,0,1),.45,cavity(rheight,9,.35))
# Short-pile exhibition carpet.
pile=noise(420,420,10)
save('carpet',np.array([99,96,88])*(1+.1*pile+.035*noise(5,5,11))[...,None],pile,np.full((N,N),.97),.3)
# Pale sett paving: 10 x 10 setts per 2.4 m panel, with a wider joint around each panel.
T=10;p=N/T;slab=(v//p*T+u//p).astype(int);e=np.minimum.reduce([u%p,p-u%p,v%p,p-v%p]);gap=np.exp(-(e/(1.6*K))**2)
panel=np.exp(-(np.minimum.reduce([u,N-u,v,N-v])/(5.*K))**2)
tint=np.array([[196,186,170],[204,192,174],[188,180,167],[201,184,165],[194,188,176]])[rng.integers(0,5,T*T)]*rng.normal(1,.03,(T*T,1))
speck=noise(330,330,12)
pheight=.25*speck-2*gap-5*panel+.3*rng.normal(0,1,T*T)[slab]
save('paving',tint[slab]*(1+.03*speck+.015*noise(9,9,13)-.2*gap-.42*panel)[...,None],pheight,np.clip(.86+.03*speck,0,1),.45,cavity(pheight,5,.3))
# Entrance forecourt, photos 0057, 0060 and 0069: small hand-laid setts in worn mauve, brown and grey, 24 rows per 2.4 m.
R=24;row=N/R;wob=u+5*K*noise(5,5,21);yy=v+4*K*noise(4,6,22);r=(np.floor(yy/row)%R).astype(int);fy=yy%row
cols=np.full(R,22);off=rng.uniform(0,N,R);cw=N/22;xx=(wob+off[r])%N;c=np.floor(xx/cw).astype(int);fx=xx%cw
jit=rng.uniform(-.14,.14,(R,23));jit[:,22]=jit[:,0];lo=jit[r,c]*cw;hi=cw+jit[r,c+1]*cw
prev=fx<lo;nxt=fx>hi;c=(c-prev+nxt)%22
e=np.minimum.reduce([np.abs(fx-lo),np.abs(fx-hi),fy,row-fy]);top=np.clip((e-2.2*K)/(6*K),0,1);top=top*top*(3-2*top)
pal=np.array([[122,104,100],[108,98,97],[132,110,102],[98,96,98],[116,108,104],[126,98,92]])
body=(pal[rng.integers(0,6,(R,22))]*rng.normal(1,.09,(R,22,1)))[r,c]
body*=(1+.05*noise(200,200,23)+.05*noise(6,6,24))[...,None]
sheight=5*top+.8*noise(70,70,25)+rng.normal(0,.5,(R,22))[r,c]
save('sett',body*top[...,None]+np.array([74,69,64])*(1-top[...,None])*(.95+.06*fine[...,None]),sheight,np.clip(.82+.05*fine-.06*top,0,1),.5,cavity(sheight,4,.35))
# Mown lawn.
blade=noise(300,90,31);patch=noise(6,6,32);mid=noise(45,45,33)
tuft=noise(600,600,34)
lheight=blade+.6*mid+.4*tuft
save('lawn',np.array([92,108,52])*(1+.15*blade+.07*mid+.05*tuft)[...,None],lheight,np.full((N,N),.96),.5,cavity(lheight,3,.25))
# Studded rubber of the atrium ring and ramp: round studs every 4 cm, 0.64 m per tile.
k=N/16;stud=np.hypot((u%k)-k/2,(v%k)-k/2)/k;dome=np.clip((.36-stud)/.07,0,1);dome=dome*dome*(3-2*dome)
save('rubber',np.array([62,64,60])*(1+.1*dome+.05*noise(120,120,41)+.04*noise(3,3,42))[...,None],5*dome+.2*fine,np.clip(.62-.1*dome+.04*fine,0,1),.35)
# Aged copper panel (one panel per tile): brown oxidation with a few greener, duller patches where water lingers,
# shallow hammer dents and a folded edge. The patina is rougher than the bare oxidised metal; the roughness map carries it.
cu=np.random.default_rng(60)
dent=sum(np.exp(-((u-x0)**2+(v-y0)**2)/(2*(r0*K)**2))*a0 for x0,y0,r0,a0 in zip(cu.uniform(0,N,40),cu.uniform(0,N,40),cu.uniform(18,60,40),cu.uniform(-1,1,40)))
pat=np.clip(noise(4,4,61)*.6+noise(18,18,62)*.3+(v/N-.5)*.6-.5,0,None)
fold=np.exp(-(np.minimum.reduce([u,N-u,v,N-v])/(10*K))**2)
base=np.array([138,86,56])*(1+.05*noise(30,30,63)+.025*noise(250,250,64))[...,None]
green=np.array([104,98,80])
crgb=base*(1-np.clip(pat*.55,0,.7))[...,None]+green*np.clip(pat*.55,0,.7)[...,None]
crgb=keep_mean(crgb,[138,86,56])*(1-.18*fold)[...,None]
cheight=.6*dent+.15*noise(200,200,65)-2*fold
save('copper',crgb,cheight,np.clip(.42+.38*np.clip(pat,0,1)+.06*noise(100,100,66),0,1),.4,cavity(cheight,6,.3))
