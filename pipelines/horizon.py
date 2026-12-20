"""Generate angular relief from Mapzen Terrain Tiles, Terrarium z9."""
import math,io,json,urllib.request
import numpy as np
from PIL import Image
from pathlib import Path
cfg=json.loads(Path('reports/SOLAR_LIGHTING_CONFIGURATION.json').read_text())
lat,lon=cfg['latitude'],cfg['longitude']
tiles=[]
for x,name in [(328,'west'),(329,'east')]:
 path=Path('/private/tmp/'+name+'.png')
 data=path.read_bytes() if path.exists() else urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/{x}/201.png').read()
 rgb=np.array(Image.open(io.BytesIO(data)).convert('RGB'),float)
 tiles.append(rgb@np.array([256,1,1/256])-32768)
dem=np.hstack(tiles)
x=((lon+180)/360*512-328)*256-.5
y=((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*256-201)*256-.5
scale=40075017*math.cos(math.radians(lat))/131072
def sample(x,y):
 i,j=np.floor(x).astype(int),np.floor(y).astype(int)
 a,b=x-i,y-j
 return (1-b)*((1-a)*dem[j,i]+a*dem[j,i+1])+b*((1-a)*dem[j+1,i]+a*dem[j+1,i+1])
a=np.arange(1024)*math.tau/1024
r=np.arange(1800,27500,150)[:,None]
h=sample(x+r*np.sin(a)/scale,y-r*np.cos(a)/scale)-sample(x,y)-r*r/12742000
print('origin',sample(x,y),'max',h.max())
# Three distance bands, slope in 1/10000 units
Path('src/relief.json').write_text(json.dumps([np.rint((h/r)[i:j].max(axis=0)*10000).astype(int).tolist() for i,j in [(0,44),(44,96),(96,None)]],separators=(',',':')))

# Angular depth buffer. Resolve the first ground intersection along each
# sightline instead of coloring three distance bands uniformly.
side=2048
az=np.arange(side)*math.tau/side
distance=np.arange(1600,27500,80)[:,None]
xx=x+distance*np.sin(az)/scale
yy=y-distance*np.cos(az)/scale
terrain=sample(xx,yy)
slope=(terrain-sample(x,y)-distance**2/12742000)/distance
dx=(sample(xx+1,yy)-sample(xx-1,yy))/(2*scale)
dn=(sample(xx,yy-1)-sample(xx,yy+1))/(2*scale)
buf=np.zeros((256,side,4),dtype='uint8')
columns=np.arange(side)
for line in range(256):
 hit=slope>line*.00065
 first=hit.argmax(axis=0)
 def channel(value):return value[first,columns]
 buf[line,:,0]=np.clip(128-channel(dx)*112,0,255)
 buf[line,:,1]=np.clip(128-channel(dn)*112,0,255)
 buf[line,:,2]=np.minimum(255,first*80/110+15)
 buf[line,:,3]=hit.any(axis=0)*255
Image.fromarray(buf).save('public/alborz.png')
