"""Non-destructive analysis. Work in TMoCA-VR."""
from pathlib import Path
import cv2 as cv,numpy as np,json,hashlib,shutil
root=Path('../TMoCA-Dataset')
rows=json.loads((root/'DATASET_MANIFEST.json').read_text())
raw={int(r['image_id'][6:]):r for r in rows}
def read(i):
 r=raw[i];p=root/r['relative_path']
 assert hashlib.sha256(p.read_bytes()).hexdigest()==r['technical']['sha256']
 return cv.imread(str(p))
rng=np.random.default_rng(42)
# Measured detail bands from wall and terrazzo patches. Remove exposure gradient.
im=read(9501)
for name,quad,size,base in [('board',[[324,125],[489,163],[489,202],[324,170]],1024,[148,136,119]),('tile',[[235,354],[317,354],[309,419],[211,419]],1024,[59,58,56]),('plaster',[[622,258],[670,258],[670,274],[622,274]],512,[225,220,210])]:
 patch=cv.warpPerspective(im,cv.getPerspectiveTransform(np.float32(quad),np.float32([[0,0],[128,0],[128,64],[0,64]])),(128,64))
 a=cv.cvtColor(patch,cv.COLOR_BGR2GRAY).astype('float32');a-=cv.GaussianBlur(a,(0,0),3);a=np.clip(a,-9,9)
 h=np.zeros((size,size),np.float32)
 for scale,amp in [(8,4),(32,3),(128,3),(512,2),(size,5)]:
  h+=cv.resize(rng.standard_normal((scale,scale)).astype('float32'),(size,size),interpolation=cv.INTER_CUBIC)*amp
 for y in range(0,size,64):
  for x in range(0,size,128):h[y:y+64,x:x+128]+=np.roll(a,rng.integers(128),1)*.8
 if name=='board':
  h+=cv.resize(rng.standard_normal((4,size)).astype('float32'),(size,size))*4
  h[:,::64]-=15;h[::512,:]-=17
  for x in range(64,size,256):
   for y in range(70,size,365):cv.circle(h,(x,y),3,-45,-1)
 if name=='tile':
  for x in range(0,size,256):
   for y in range(0,size,256):h[x:x+256,y:y+256]+=rng.uniform(-13,10)
  h[:,::256]-=33;h[::256,:]-=33
 if name=='plaster':h*=.27
 def put(s,a):cv.imwrite('public/'+name+s+'.jpg',np.uint8(np.clip(a,0,255)),[cv.IMWRITE_JPEG_QUALITY,94])
 put('',np.array(base[::-1])+h[:,:,None])
 dx,dy=np.gradient(cv.GaussianBlur(h,(3,3),.65));v=np.dstack((np.ones_like(h)*65,dx,-dy));put('-n',128+127*v/np.linalg.norm(v,axis=2,keepdims=True))
 put('-r',np.clip((156 if name=='tile' else 217)+h*1.6,70,255))
# Transfer coordinates directly from the rotated gallery plan.
M=cv.getRotationMatrix2D((375,173),45,2);M[:,2]+=[425,77]
cv.imwrite('public/plan.png',cv.warpAffine(read(87),M,(1120,900),borderValue=(255,255,255)))
for i in [15,22,9501,114,6040,6041,6037,6094]:cv.imwrite(f'public/ref{i}.jpg',read(i))
model=root/'10_photogrammetry/calibration/models/1'
p=np.array([list(map(float,r.split()[1:7])) for r in (model/'points3D.txt').read_text().splitlines() if not r.startswith('#')])
np.savetxt('reports/entrance.xyz',p)
fx={i:r['camera_pose']['camera'][3] for i,r in raw.items() if r['camera_pose']}
Path('reports/analysis.json').write_text(json.dumps(dict(files=len(rows),sparse=len(p),focal_pixels=fx,scale='unreliable',matches=len(json.load(open(root/'IMAGE_OVERLAP_GRAPH.json'))['edges'])),indent=2))
Path('reports/sources.json').write_text(json.dumps({i:raw[i]['source'] for i in [15,22,87,9501,114,6040,6041,6037,6094]},indent=2))
