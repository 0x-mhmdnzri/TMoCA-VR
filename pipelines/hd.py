"""Cinematic Ultra maps. Run after `python pipelines/textures.py 4096 masters/textures` and `python pipelines/scans.py 2k hd`.

python pipelines/hd.py [EDGE]   2048 px copies of the procedural masters in public/hd/, then public/hd/index.json listing every file there.

The masters stay in masters/ (not served, not in git). The 2048 px maps are the 4096 px masters reduced with area filtering,
so they carry the detail the generator put in at that resolution; they are not 1024 px maps scaled up."""
import json,sys
from pathlib import Path
import cv2
edge=int(sys.argv[1]) if len(sys.argv)>1 else 2048
src=Path('masters/textures');out=Path('public/hd');out.mkdir(parents=True,exist_ok=True)
for f in sorted(src.glob('*.jpg')):
    im=cv2.imread(str(f),cv2.IMREAD_UNCHANGED)
    if im.shape[0]>edge:im=cv2.resize(im,(edge,round(edge*im.shape[0]/im.shape[1])),interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(out/f.name),im,[cv2.IMWRITE_JPEG_QUALITY,90]);print(f.name,im.shape[1],'px')
names=sorted(p.name for p in out.iterdir() if p.suffix in ('.jpg','.webp'))
(out/'index.json').write_text(json.dumps(names,indent=0));print(len(names),'maps listed')
