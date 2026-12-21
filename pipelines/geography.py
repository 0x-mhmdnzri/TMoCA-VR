"""Reproject Copernicus GLO-30 DSM to local metre grids. See public/geography.txt for credits."""
import json, subprocess, hashlib
from pathlib import Path
import numpy as np
import rasterio as rio
from rasterio.warp import reproject, Resampling
from rasterio.merge import merge
from scipy.ndimage import gaussian_filter

root=Path('references/geography')
site=json.loads(Path('reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json').read_text())
crs=f"+proj=aeqd +lat_0={site['latitude']} +lon_0={site['longitude']} +ellps=WGS84 +units=m"
def download(url,path):
    path.parent.mkdir(parents=True,exist_ok=True)
    if not path.exists():
        tmp=path.with_suffix('.partial')
        subprocess.run(['curl','-fsSL','--retry','3',url,'-o',tmp],check=True)
        tmp.rename(path)
    return path

def elevation():
    files=[]
    for y in range(34,37):
        for x in range(50,53):
            name=f'Copernicus_DSM_COG_10_N{y}_00_E0{x}_00_DEM'
            files.append(download(f'https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif',root/'terrain-elevation/source-dem'/f'{name}.tif'))
    mosaic,origin=merge(files)
    for step in (30,120):
        n=2049
        h=np.full((n,n),np.nan,'f4')
        reproject(mosaic[0],h,src_transform=origin,src_crs='EPSG:4326',dst_crs=crs,
                  dst_transform=rio.transform.from_origin(-step*n/2,step*n/2,step,step),
                  dst_nodata=np.nan,resampling=Resampling.bilinear)
        assert np.isfinite(h).all()
        # Smooth rooftop clutter over the central urban area only. Leave mountain ridges intact.
        north,east=np.ogrid[1024:-1025:-1,-1024:1025]
        r=np.hypot(north,east)*step
        if step==30:
            h+=(gaussian_filter(h,3)-h)*np.clip((9000-r)/4000,0,1)
            base=h[1024,1024]
        # Align the local model's flat surrounding ground with the first measured ring.
        h=site['altitude_m']-2+np.clip((r-450)/650,0,1)*(h-base+2)
        print(step,base,h.min(),h.max(),h[425:525,980:1120].max())
        assert h.min()>=-128 and h.max()<16255
        np.rint((h+128)*4).astype('<u2').tofile(f'public/tehran-{step}.bin')

def photos():
    records=[]
    for name,author,date,folder,orientation,location in [
        ('Tehran_in_a_clean_day.jpg','Amir Pashaei','2019-04-02','distant-views','north (estimated)','Tehran'),
        ('981109-Tochal-IMG_0725-2.jpg','Safa Daneshvar','2020-01-29','geological-details','northwest','near Tochal summit')]:
        key=hashlib.md5(name.encode()).hexdigest()
        url=f'https://upload.wikimedia.org/wikipedia/commons/{key[0]}/{key[:2]}/{name}'
        image=download(url,root/'mountain-photography'/folder/name)
        records.append(dict(source='https://commons.wikimedia.org/wiki/File:'+name,original=url,author=author,
            license='https://creativecommons.org/licenses/by-sa/4.0/',sha256=hashlib.sha256(image.read_bytes()).hexdigest(),
            date=date,season=['winter','spring','summer','autumn'][int(date[5:7])%12//3],location=location,
            orientation=orientation,mountain='Alborz' if folder=='distant-views' else 'Tochal',lighting='daylight',
            time=None,visibility='clear after rain' if folder=='distant-views' else None,snow='visible',
            geology='ridge morphology only',suitability=folder,confidence='caption, no calibrated pose'))
    (root/'metadata').mkdir(parents=True,exist_ok=True)
    (root/'metadata/photos.json').write_text(json.dumps(records,indent=2))
if __name__=='__main__':
    elevation()
    photos()
