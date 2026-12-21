"""Find the camera of a reference photograph by rendering the model and matching edges, then measure how far render and photo differ.

python pipelines/matchview.py ID [ID ...]   reference ids of public/ref<ID>.jpg with a starting guess below; site on 127.0.0.1:5186
   --base URL     another build of the site (for before and after), default http://127.0.0.1:5186
   --out DIR      where renders, difference maps and metrics go (default reports/REFERENCE_RENDER_VALIDATION)
   --fixed FILE   reuse cameras found earlier instead of searching
   --search       search for the camera (see below); without it the hand-placed camera of the comparison menu is used

The search (--search): a coarse sweep of heading and field of view, a 5 x 5 grid of positions (2.4 m either way, walkable points only), then Nelder-Mead over position, heading, pitch and field of view, minimising the symmetric chamfer distance
between Canny edges of photo and render (truncated at 24 px). It starts from the hand-placed camera of the comparison menu.
Measures: SSIM and PSNR on grey images, LPIPS (AlexNet), chamfer edge error in pixels, CIE76 colour difference of blurred images.
They compare a render with a photograph taken in unknown light by an unknown camera; low scores are expected and say nothing
about the size of a geometric error on their own.
On 2026-12-21 the search did not find the photographers' viewpoints for photos 15 and 22: the edge cost preferred views of trees and
board-marked walls. So the published figures use the hand-placed menu cameras and are marked unregistered. Photos are only read; sheets that show them stay out of the repository."""
import json,sys,time,argparse,io
from pathlib import Path
import numpy as np,cv2
from scipy.optimize import minimize
try:
    from skimage.metrics import structural_similarity,peak_signal_noise_ratio
except ImportError:
    def peak_signal_noise_ratio(x,y,data_range):
        return cv2.PSNR(x,y,data_range)
    def structural_similarity(x,y,data_range):
        x,y=x.astype(float),y.astype(float)
        avg=lambda a:cv2.blur(a,(7,7))
        a,b=avg(x),avg(y)
        c,d=(.01*data_range)**2,(.03*data_range)**2
        score=(2*a*b+c)*(2*(avg(x*y)-a*b)*49/48+d)/((a*a+b*b+c)*((avg(x*x+y*y)-a*a-b*b)*49/48+d))
        return score[3:-3,3:-3].mean()
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('ids',nargs='+');ap.add_argument('--base',default='http://127.0.0.1:5186');ap.add_argument('--out',default='reports/REFERENCE_RENDER_VALIDATION');ap.add_argument('--fixed');ap.add_argument('--tag',default='current');ap.add_argument('--evals',type=int,default=90);ap.add_argument('--search',action='store_true')
ap.add_argument('--gpu',action='store_true')
ap.add_argument('--skip-lpips',action='store_true')
a=ap.parse_args()
# The starting camera is the one the comparison menu of the site sets for that photo (src/main.ts, select 'photo').
WHEN={'15':(2016,5,10,8.5),'22':(2018,1,13,7.0),'114':(2019,4,20,7.0),'9501':(2020,6,1,8.0)}   # UTC dates; the photos carry none, so these are only plausible daytimes
out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
local=Path('reports/BEFORE_AFTER_COMPARISONS/reference-sheets');local.mkdir(parents=True,exist_ok=True)
def edges(g):
    g=cv2.GaussianBlur(g,(0,0),1.4);v=np.median(g);return cv2.Canny(g,int(max(10,.66*v)),int(min(255,1.33*v+20)))>0
def chamfer(ea,eb):
    da=cv2.distanceTransform((~ea).astype('u1'),cv2.DIST_L2,3);db=cv2.distanceTransform((~eb).astype('u1'),cv2.DIST_L2,3)
    t=24.;return .5*(np.minimum(da[eb],t).mean() if eb.any() else t)+.5*(np.minimum(db[ea],t).mean() if ea.any() else t)
lp=None
def lpips_of(x,y):
    global lp
    import torch,lpips
    if lp is None:                                            # the lpips package ships its own small weight files in the pre-1.6 format
        load=torch.load;torch.load=lambda *x,**k:load(*x,**{**k,'weights_only':False})
        try:lp=lpips.LPIPS(net='alex',verbose=False)
        finally:torch.load=load
    t=lambda im:torch.tensor(im[...,::-1].copy()).permute(2,0,1)[None].float()/127.5-1
    with torch.no_grad():return float(lp(t(x),t(y)))
fixed=json.loads(Path(a.fixed).read_text()) if a.fixed else {}
results={}
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=[] if a.gpu else ['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    pg=None
    for rid in a.ids:
        photo=cv2.imread(f'public/ref{rid}.jpg');H0,W0=photo.shape[:2];W=640;H=round(W*H0/W0);photo=cv2.resize(photo,(W,H),interpolation=cv2.INTER_AREA)
        if pg is None:
            pg=b.new_page(viewport=dict(width=W,height=H));pg.add_init_script("window.WebSocket=class extends WebSocket{constructor(...a){super(...a);if(a[1]==='vite-hmr')this.addEventListener('message',e=>e.stopImmediatePropagation())}}");pg.goto(a.base+'/?inspect',wait_until='domcontentloaded',timeout=180000);pg.wait_for_function('window.stats&&document.querySelector("#meter").hidden',timeout=300000)
            pg.on('pageerror',lambda e: print('ERROR',e,flush=True))
            pg.on('console',lambda m:print(m.text[:1400],flush=True) if m.type=='error' else None)
            if a.gpu:
                device=pg.evaluate("()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
                assert not any(k in device.lower() for k in ('swiftshader','llvmpipe','software')),device
                pg.evaluate("()=>{const g=document.querySelector('#quality');g.selectedIndex=1;g.dispatchEvent(new Event('change'))}")
            pg.add_style_tag(content='header,footer,#artHint,#legend,#menu,#plan,#stick{display:none!important}')
        else:
            pg.set_viewport_size(dict(width=W,height=H))
        y,mo,d,hr=WHEN[rid];pg.evaluate(f"environment.settings.mode='manual';environment.settings.ms=Date.UTC({y},{mo-1},{d},{int(hr)},{int(hr%1*60)});environment.settings.weather='clear';environment.wake()")
        pg.evaluate("()=>{const p=document.querySelector('#photo');p.value=ID;p.dispatchEvent(new Event('change'))}".replace('ID',repr(rid)))
        pg.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        v0=np.array(pg.evaluate("[rig.position.x,rig.position.y,rig.position.z,camera.rotation.y,camera.rotation.x,camera.fov]"),float)
        pg.add_style_tag(content='#ref{display:none!important}')
        def shot(v):
            pg.evaluate("v=>{pose(v[0],v[1],v[2],v[3],v[4]);camera.fov=v[5];camera.updateProjectionMatrix()}",[float(x) for x in v])
            pg.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))");time.sleep(.2)
            im=cv2.imdecode(np.frombuffer(pg.locator('canvas').first.screenshot(type='png'),'u1'),1);return cv2.resize(im,(W,H))
        pe=edges(cv2.cvtColor(photo,cv2.COLOR_BGR2GRAY));calls=[0]
        def cost(v):
            calls[0]+=1;return chamfer(pe,edges(cv2.cvtColor(shot(v),cv2.COLOR_BGR2GRAY)))
        step=np.array([.6,0,.6,.08,.05,6.])                           # floor height stays where the menu puts it
        full=lambda u:v0+np.insert(u,1,0)*step
        start=cost(v0)
        if rid in fixed:v=np.array(fixed[rid]['camera'],float)
        elif not a.search:v=v0
        else:
            # Coarse first: heading and field of view where the menu puts the visitor, then position on a grid, then Nelder-Mead.
            t0=time.time();best=(start,v0.copy())
            for dyaw in np.linspace(-1.2,1.2,13):
                for fov in (55.,70.,85.):
                    c=v0.copy();c[3]+=dyaw;c[5]=fov;e=cost(c)
                    if e<best[0]:best=(e,c)
            print(rid,'heading/fov',round(best[0],2),best[1].round(2),round((time.time()-t0)/calls[0],1),'s per render',flush=True)
            base=best[1].copy()
            for dx in np.linspace(-2.4,2.4,5):
                for dz in np.linspace(-2.4,2.4,5):
                    c=base.copy();c[0]+=dx;c[2]+=dz
                    if not pg.evaluate("([x,y,z])=>!!floor(x,z,y)",[float(c[0]),float(c[1]),float(c[2])]):continue
                    e=cost(c)
                    if e<best[0]:best=(e,c)
            print(rid,'grid',round(best[0],2),best[1].round(2),flush=True)
            v1=best[1];full=lambda u:v1+np.insert(u,1,0)*step*.6
            r=minimize(lambda u:cost(full(u)),np.zeros(5),method='Nelder-Mead',options=dict(maxfev=a.evals,xatol=.05,fatol=.03,initial_simplex=np.vstack([np.zeros(5),np.eye(5)])))
            v=full(r.x) if r.fun<best[0] else v1
        render=shot(v)
        g1,g2=cv2.cvtColor(photo,cv2.COLOR_BGR2GRAY),cv2.cvtColor(render,cv2.COLOR_BGR2GRAY)
        lab=lambda im:cv2.cvtColor(cv2.GaussianBlur(im,(0,0),6).astype('f4')/255,cv2.COLOR_BGR2LAB)
        de=np.linalg.norm(lab(photo)-lab(render),axis=2)
        m=dict(device=device if a.gpu else 'SwiftShader',startCamera=[round(float(x),3) for x in v0],startEdgeChamferPx=round(float(start),2),camera=[round(float(x),3) for x in v],evaluations=calls[0],ssim=round(float(structural_similarity(g1,g2,data_range=255)),3),psnr=round(float(peak_signal_noise_ratio(g1,g2,data_range=255)),2),
               lpips=None if a.skip_lpips else round(lpips_of(photo,render),3),edgeChamferPx=round(float(chamfer(pe,edges(g2))),2),meanDeltaE76=round(float(de.mean()),1),size=[W,H])
        results[rid]=m;print(rid,a.tag,m,flush=True)
        cv2.imwrite(str(out/f'ref{rid}-{a.tag}-render.jpg'),render,[cv2.IMWRITE_JPEG_QUALITY,88])
        heat=cv2.applyColorMap(np.clip(de*6,0,255).astype('u1'),cv2.COLORMAP_INFERNO);cv2.imwrite(str(out/f'ref{rid}-{a.tag}-colour-difference.jpg'),heat,[cv2.IMWRITE_JPEG_QUALITY,85])
        ov=np.zeros_like(photo);ov[pe]=(0,200,255);ov[edges(g2)]=(255,120,0);cv2.imwrite(str(out/f'ref{rid}-{a.tag}-edges.png'),ov)
        cv2.imwrite(str(local/f'ref{rid}-{a.tag}-sheet.jpg'),np.hstack([photo,render,cv2.addWeighted(photo,.5,render,.5,0)]),[cv2.IMWRITE_JPEG_QUALITY,85])
    pg.close()
    b.close()
p=out/f'metrics-{a.tag}.json';old=json.loads(p.read_text()) if p.exists() else {};old.update(results);p.write_text(json.dumps(old,indent=1))
