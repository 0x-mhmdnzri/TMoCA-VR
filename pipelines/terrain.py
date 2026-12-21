"""Alborz and Tehran terrain from the Copernicus DEM (GLO-30, GLO-90) in the museum's local ENU frame.

usage: python pipelines/terrain.py DEM_ROOT
DEM_ROOT holds glo30/ and glo90/ with the original COG tiles, unmodified. They stay outside the repository
(see AGENT.md); only the derived height fields below are written to public/terrain/.

Heights are measured (Copernicus DSM, EGM2008 orthometric). Positions are exact ENU of each surface point
(WGS84 geodetic -> ECEF -> ENU about the site), so the earth's curvature is in the geometry, not added later.
Nothing is scaled vertically. Atmospheric refraction is a display setting applied in the shader (k).
The DSM includes buildings and tree canopy; 'massing' is the DSM minus a morphological ground estimate.
That ground estimate is an estimate, not a bare-earth measurement.
"""
import sys,json,math,zlib,hashlib
from pathlib import Path
import numpy as np
import tifffile
from PIL import Image
from scipy import ndimage

ROOT=Path(sys.argv[1])
geo=json.loads(Path('reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json').read_text())
LAT0,LON0=geo.get('latitude',35.71148),geo.get('longitude',51.3904)
H0=1244.0                                    # site floor datum used by the model (y=0)
A=6378137.0;F=1/298.257223563;E2=F*(2-F)
OFFSET,SCALE=5000.0,6.0                      # uint16 code = (u+OFFSET)*SCALE
LEVELS=[('fine',2048,24.0),('coarse',2048,150.0)]

def ecef(lat,lon,h):
 la,lo=np.radians(lat),np.radians(lon);n=A/np.sqrt(1-E2*np.sin(la)**2)
 return np.stack([(n+h)*np.cos(la)*np.cos(lo),(n+h)*np.cos(la)*np.sin(lo),(n*(1-E2)+h)*np.sin(la)],-1)
def geodetic(p):
 x,y,z=p[...,0],p[...,1],p[...,2];lon=np.arctan2(y,x);r=np.hypot(x,y);lat=np.arctan2(z,r*(1-E2))
 for _ in range(5):
  n=A/np.sqrt(1-E2*np.sin(lat)**2);h=r/np.cos(lat)-n;lat=np.arctan2(z,r*(1-E2*n/(n+h)))
 return np.degrees(lat),np.degrees(lon)
la0,lo0=math.radians(LAT0),math.radians(LON0)
EAST=np.array([-math.sin(lo0),math.cos(lo0),0])
NORTH=np.array([-math.sin(la0)*math.cos(lo0),-math.sin(la0)*math.sin(lo0),math.cos(la0)])
UP=np.array([math.cos(la0)*math.cos(lo0),math.cos(la0)*math.sin(lo0),math.sin(la0)])
O=ecef(np.array(LAT0),np.array(LON0),np.array(H0))

tiles={};sources=[]
def tile_name(lat,lon):return f"N{lat:02d}_00_E{lon:03d}_00"
def load(lat,lon):
 key=(lat,lon)
 if key in tiles:return tiles[key]
 got=None
 for kind,res in [('glo30','10'),('glo90','30')]:
  f=ROOT/kind/f"Copernicus_DSM_COG_{res}_{tile_name(lat,lon)}_DEM.tif"
  if not f.exists():continue
  try:
   with tifffile.TiffFile(f) as t:a=t.pages[0].asarray().astype(np.float32);sc=t.pages[0].tags['ModelPixelScaleTag'].value;tp=t.pages[0].tags['ModelTiepointTag'].value
  except Exception as e:
   print('skip',f.name,type(e).__name__);continue
  got=(a,tp[3],tp[4],sc[0],sc[1])
  sources.append(dict(file=f.name,product='Copernicus DEM '+kind.upper().replace('GLO','GLO-'),sha256=hashlib.sha256(f.read_bytes()).hexdigest(),bytes=f.stat().st_size,shape=list(a.shape),min=float(a.min()),max=float(a.max())))
  break
 tiles[key]=got;return got
def sample(lat,lon):
 out=np.full(lat.shape,np.nan,np.float32)
 for ty in range(int(np.floor(lat.min())),int(np.floor(lat.max()))+1):
  for tx in range(int(np.floor(lon.min())),int(np.floor(lon.max()))+1):
   t=load(ty,tx)
   m=(np.floor(lat)==ty)&(np.floor(lon)==tx)
   if t is None or not m.any():continue
   a,x0,y0,dx,dy=t
   fx=(lon[m]-x0)/dx-.5;fy=(y0-lat[m])/dy-.5
   fx=np.clip(fx,0,a.shape[1]-1.001);fy=np.clip(fy,0,a.shape[0]-1.001)
   i,j=fx.astype(int),fy.astype(int);u,v=fx-i,fy-j
   out[m]=(1-v)*((1-u)*a[j,i]+u*a[j,i+1])+v*((1-u)*a[j+1,i]+u*a[j+1,i+1])
 return out

def surface(e,n):
 """Exact ENU of the DEM surface below the horizontal grid point (e,n)."""
 u0=-(e*e+n*n)/(2*6371000.)
 p=O+e[...,None]*EAST+n[...,None]*NORTH+u0[...,None]*UP
 lat,lon=geodetic(p)
 h=sample(lat,lon)
 q=ecef(lat,lon,h)-O
 return h,q@UP,q@EAST-e,q@NORTH-n

out=Path('public/terrain');out.mkdir(parents=True,exist_ok=True)
meta=dict(note=__doc__.strip().split('\n')[0],datum=dict(latitude=LAT0,longitude=LON0,height_m=H0,height_reference='EGM2008 orthometric (Copernicus); site datum from reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json'),
 encoding=dict(file='deflate, little-endian uint16, row-wise delta',code='(u+offset)*scale',offset=OFFSET,scale=SCALE,axes='row 0 is north edge, column 0 west edge; u is ENU up in metres (includes curvature drop)'),
 levels=[],refraction_k=.13,vertical_exaggeration=1.0)
for name,N,step in LEVELS:
 half=N*step/2;c=(np.arange(N)+.5)*step-half
 e,n=np.meshgrid(c,-c)
 # Box filter the coarse level from four sub-samples so it does not alias the 30 m data.
 subs=[(0,0)] if step<40 else [(-step/4,-step/4),(step/4,-step/4),(-step/4,step/4),(step/4,step/4)]
 hs=[];us=[];de=[];dn=[]
 for a,b in subs:
  h,u,x,y=surface(e+a,n+b);hs.append(h);us.append(u);de.append(np.nanmax(np.abs(x)));dn.append(np.nanmax(np.abs(y)))
 h=np.mean(hs,0);u=np.mean(us,0)
 missing=int(np.isnan(u).sum());u=np.where(np.isnan(u),-OFFSET+1,u)
 code=np.clip(np.rint((u+OFFSET)*SCALE),0,65535).astype(np.uint16)
 delta=np.diff(code.astype(np.int32),axis=1,prepend=0).astype(np.uint16)
 blob=zlib.compress(delta.astype('<u2').tobytes(),9);(out/f'{name}.bin').write_bytes(blob)
 # Normals of the measured surface (ENU east, north) and the DSM massing above an opened ground estimate.
 gy,gx=np.gradient(u,step);gy=-gy
 nn=np.stack([-gx,-gy,np.ones_like(u)],-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
 r=max(1,int(round(120/step)))
 ground=ndimage.grey_opening(u,footprint=np.hypot(*np.mgrid[-r:r+1,-r:r+1])<=r+.01) if step<40 else u
 ground=ndimage.gaussian_filter(ground,1.5) if step<40 else u
 # Only on the plain: an opening also shaves narrow mountain ridges, which are terrain, not massing.
 gy0,gx0=np.gradient(ground,step);plain=(np.hypot(gx0,gy0)<.15)&(h-(u-ground)<1900)
 massing=np.where(plain,np.clip(u-ground,0,63.75),0)
 rgb=np.stack([np.rint(nn[...,0]*127.5+127.5),np.rint(nn[...,1]*127.5+127.5),np.rint(massing*4)],-1).clip(0,255).astype(np.uint8)
 Image.fromarray(rgb).save(out/f'{name}.webp',lossless=True,quality=100,method=6)
 meta['levels'].append(dict(name=name,size=N,spacing_m=step,extent_m=N*step,samples_per_cell=len(subs),missing=missing,max_u=float(u.max()),min_u=float(u.min()),
  max_dem_m=float(np.nanmax(h)),horizontal_residual_m=[float(max(de)),float(max(dn))],bin_bytes=len(blob)))
 print(name,'u',u.min(),u.max(),'dem max',np.nanmax(h),'missing',missing,'kB',len(blob)//1024,flush=True)
 if name=='fine':
  site=float(h[N//2-1:N//2+1,N//2-1:N//2+1].mean());meta['datum']['dem_at_site_m']=site
# Summits: highest DEM sample within 2.5 km of the named place, from the 30 m data where present.
peaks=[('Damavand',35.9519,52.1100),('Tochal',35.8839,51.4128),('Alam-Kuh',36.3763,50.9689),('Dobarar (Shemshak area)',35.993,51.477)]
meta['peaks']=[]
for label,la,lo in peaks:
 g=np.mgrid[-2500:2501:30,-2500:2501:30].reshape(2,-1).T
 lat=la+g[:,1]/111000;lon=lo+g[:,0]/(111320*math.cos(math.radians(la)))
 h=sample(lat,lon)
 if np.isnan(h).all():meta['peaks'].append(dict(name=label,dem_max_m=None,note='tile not available'));continue
 k=int(np.nanargmax(h));p=ecef(np.array(lat[k]),np.array(lon[k]),np.array(h[k]))-O
 d=math.hypot(p@EAST,p@NORTH)
 meta['peaks'].append(dict(name=label,dem_max_m=round(float(h[k]),1),lat=round(float(lat[k]),5),lon=round(float(lon[k]),5),distance_km=round(d/1000,2),bearing_deg=round(math.degrees(math.atan2(p@EAST,p@NORTH))%360,2),enu_up_m=round(float(p@UP),1),curvature_drop_m=round(d*d/12742000,1),
  elevation_angle_deg=round(math.degrees(math.atan2(p@UP-1.65,d)),3),search='highest DEM sample within 2.5 km of the name lookup point; the point is a lookup, the height is the DEM'))
meta['sources']=sorted(sources,key=lambda s:s['file'])
meta['licence']='Copernicus DEM: produced using Copernicus WorldDEM-30 / WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Free licence, attribution required.'
(out/'terrain.json').write_text(json.dumps(meta,indent=1))
print(json.dumps(meta['peaks'],indent=1))
