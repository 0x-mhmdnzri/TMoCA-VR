"""Fetch the CC0 surface scans of Poly Haven used outdoors and repack them as 1024 px WebP in public/."""
import cv2,numpy as np,requests
SETS={'asphalt':'asphalt_01','planebark':'japanese_sycamore','pinebark':'pine_bark','slabs':'large_grey_tiles','soil':'park_dirt','facebrick':'yellow_brick','facestone':'white_sandstone_bricks_03','faceplaster':'plastered_wall'}
s=requests.Session();s.headers['User-Agent']='archviz-research/1.0'
for name,asset in SETS.items():
    f=s.get('https://api.polyhaven.com/files/'+asset,timeout=60).json()
    for end,key in (('','Diffuse'),('-n','nor_gl'),('-r','Rough')):
        url=f[key]['1k']['jpg']['url'];im=cv2.imdecode(np.frombuffer(s.get(url,timeout=120).content,'u1'),1)
        cv2.imwrite(f'public/{name}{end}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,84 if end!='-n' else 88])
    print(name,asset,flush=True)
