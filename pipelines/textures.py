"""Procedural, seamless material maps (no photo content): concrete, rubble, carpet, paving.
Run from the project root with numpy and opencv-python-headless."""
import numpy as np, cv2
N=1024
rng=np.random.default_rng(7)
def noise(fx,fy,seed):
    """Periodic noise: white noise low-passed in frequency space (cycles per tile)."""
    f=np.fft.fft2(np.random.default_rng(seed).standard_normal((N,N)))
    y=np.fft.fftfreq(N)[:,None]*N;x=np.fft.fftfreq(N)[None]*N
    n=np.fft.ifft2(f*np.exp(-(x/fx)**2-(y/fy)**2)).real
    return (n-n.mean())/n.std()
def save(name,rgb,height,rough,strength):
    dx=(np.roll(height,-1,1)-np.roll(height,1,1))*strength;dy=(np.roll(height,-1,0)-np.roll(height,1,0))*strength
    n=np.dstack([-dx,dy,np.ones_like(dx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    for end,a in (('',rgb),('-n',n*127.5+127.5),('-r',np.repeat(rough[...,None]*255,3,2))):
        cv2.imwrite(f'public/{name}{end}.jpg',np.clip(a,0,255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,88])
v,u=np.mgrid[0:N,0:N]
# Board-formed concrete: 32 vertical planks per 3.85 m, pour joints and tie holes.
w=N//32;plank=u//w;edge=np.minimum(u%w,w-1-u%w)
tone=rng.normal(0,1,32)[plank];step=rng.normal(0,1,32)[plank]
grain=noise(260,7,1);cloud=noise(5,4,2);fine=noise(300,300,3)
joint=np.exp(-(edge/1.3)**2);pour=np.exp(-(((v%512)-256)/2.)**2)
shade=1+.016*tone+.012*grain+.035*cloud+.016*fine-.075*joint-.1*pour
height=.5*step+.2*grain+.1*fine-1.6*joint-1.5*pour
for cx in range(128,N,256):
    for cy in (120,400,632,912):
        hole=np.exp(-((np.hypot(u-cx,v-cy)/4.5)**4));shade-=.4*hole;height-=3*hole
save('concrete',np.array([181,174,158])*shade[...,None],height,np.clip(.8+.05*cloud+.03*grain,0,1),.5)
# Ochre random rubble: periodic Voronoi with warped edges.
g=9;pts=(np.stack(np.meshgrid(np.arange(g),np.arange(g+3)),-1).reshape(-1,2)+.5+rng.uniform(-.4,.4,(g*(g+3),2)))/[g,g+3]*N
tiles=np.concatenate([pts+[i*N,j*N] for i in (-1,0,1) for j in (-1,0,1)])
x=u+9*noise(14,14,4);y=v+9*noise(14,14,5)
f1=np.empty((N,N));f2=f1.copy();cell=np.empty((N,N),int)
for r in range(0,N,32):
    d=np.hypot(x[r:r+32,:,None]-tiles[:,0],(y[r:r+32,:,None]-tiles[:,1])*1.15)
    o=np.argpartition(d,1,2)[...,:2];e=np.take_along_axis(d,o,2);k=e.argmin(2)
    f1[r:r+32]=e.min(2);f2[r:r+32]=e.max(2);cell[r:r+32]=np.take_along_axis(o,k[...,None],2)[...,0]%len(pts)
gap=f2-f1;s=np.clip((gap-4)/15,0,1);s=s*s*(3-2*s)
palette=np.array([[200,170,132],[184,150,116],[212,186,150],[172,146,122],[196,163,120],[206,178,144]])
stone=palette[rng.integers(0,6,len(pts))]*rng.normal(1,.07,(len(pts),1))
stone=.6*stone+.4*palette.mean(0)
body=stone[cell]*(1+.07*noise(40,40,6)+.05*noise(160,160,8))[...,None]
rgb=body*s[...,None]+np.array([164,149,124])*(1-s[...,None])*(.9+.04*fine[...,None])
save('rubble',rgb,6*s+np.clip(gap/60,0,1)*4+.7*noise(60,60,9),np.clip(.88+.04*fine,0,1),.45)
# Short-pile exhibition carpet.
pile=noise(420,420,10)
save('carpet',np.array([99,96,88])*(1+.1*pile+.035*noise(5,5,11))[...,None],pile,np.full((N,N),.97),.3)
# Pale sett paving: 10 x 10 setts per 2.4 m panel, with a wider joint around each panel.
T=10;p=N/T;slab=(v//p*T+u//p).astype(int);e=np.minimum.reduce([u%p,p-u%p,v%p,p-v%p]);gap=np.exp(-(e/1.6)**2)
panel=np.exp(-(np.minimum.reduce([u,N-u,v,N-v])/5.)**2)
tint=np.array([[196,186,170],[204,192,174],[188,180,167],[201,184,165],[194,188,176]])[rng.integers(0,5,T*T)]*rng.normal(1,.03,(T*T,1))
speck=noise(330,330,12)
save('paving',tint[slab]*(1+.03*speck+.015*noise(9,9,13)-.2*gap-.42*panel)[...,None],.25*speck-2*gap-5*panel+.3*rng.normal(0,1,T*T)[slab],np.clip(.86+.03*speck,0,1),.45)
