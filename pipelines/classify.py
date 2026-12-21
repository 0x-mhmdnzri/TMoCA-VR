"""Label the reference photographs gathered by acquire.py. Everything written here is an estimate made by a model or a measure
of the image file, and says so; nothing is a fact about the building.

python pipelines/classify.py [dataset folder]     default ../TMoCA-Dataset

  CLIP ViT-B/32 (open_clip, LAION-2B weights)  zero-shot scores for place, elements, materials, light, time of day, season
  OpenCV                                       size, sharpness (variance of the Laplacian at 1024 px), exposure, grey-world cast
  CLIP image embeddings                        clusters of similar views (cosine similarity, single linkage)
  SIFT + RANSAC homography or fundamental      pairs that show the same surfaces, for later pose work
OCR, DINOv2 and segmentation were not run: no OCR engine is installed, and CLIP embeddings already serve for clustering.
Results go into each sidecar (classification, quality, lighting, reconstruction) and into metadata/labels.json and clusters.json;
the dataset's thematic folders receive index.json files that point at the originals, so no image is stored twice."""
import json,sys,time
from pathlib import Path
import numpy as np,cv2,torch,open_clip
from PIL import Image
ROOT=Path(sys.argv[1] if len(sys.argv)>1 else '../TMoCA-Dataset').resolve()
torch.set_num_threads(6)
model,_,prep=open_clip.create_model_and_transforms('ViT-B-32',pretrained='laion2b_s34b_b79k');model.eval();tok=open_clip.get_tokenizer('ViT-B-32')
def enc_text(t):
    with torch.no_grad():e=model.encode_text(tok(t));return (e/e.norm(dim=-1,keepdim=True)).numpy()
P='a photograph of '
SPACE={'atrium':'the round atrium of a concrete museum with a spiral ramp going down','ramp':'a spiral concrete ramp with a handrail inside a museum',
 'gallery':'a museum gallery room with paintings or artworks on white walls','vaulted gallery':'a long museum gallery with a curved vaulted ceiling and clerestory light',
 'sculpture garden':'an outdoor sculpture garden with lawn, trees and modern sculptures','courtyard':'a paved sunken courtyard between concrete museum buildings',
 'facade':'the exterior of a modern concrete museum building with tall curved light towers','entrance':'the entrance and forecourt of a museum',
 'street':'a city street with traffic and trees','aerial':'an aerial view of buildings from above','library':'a library reading room with bookshelves',
 'artwork':'a single painting or artwork filling the frame','drawing':'an architectural drawing, plan or section','event':'a crowd of people at an event or ceremony',
 'portrait':'a portrait of a person','document':'a poster, document or printed page'}
ELEMENTS={'skylight':'a curved skylight or light scoop','ramp':'a ramp','stairs':'stairs or steps','column':'concrete columns','ceiling':'a ceiling',
 'curved wall':'a curved wall','handrail':'a handrail','window':'windows or glazing','door':'a door','spotlight':'spotlights or track lighting',
 'painting':'framed paintings on a wall','sculpture':'a sculpture','tree':'trees','lawn':'a lawn','pool':'a pool of water or oil','sign':'a sign with lettering'}
MATS={'concrete':'exposed concrete','stone':'rough stone masonry','glass':'glass','metal':'metal','wood':'wood','plaster':'white plaster walls',
 'carpet':'carpet','grass':'grass','asphalt':'asphalt road','pavement':'paving stones','brick':'brick','water':'water'}
TIME={'day':'taken in daylight','dusk':'taken at dusk or sunset','night':'taken at night with artificial lights'}
LIGHT={'direct sun':'in bright direct sunlight with hard shadows','overcast':'under an overcast sky with soft light','artificial':'lit by indoor artificial lighting','mixed':'lit by daylight coming through skylights'}
SEASON={'summer':'with green leafy trees','autumn':'with autumn leaves','winter':'with bare winter trees','snow':'with snow on the ground','none':'with no plants visible'}
def bank(d,prefix=P):return list(d),enc_text([prefix+v for v in d.values()])
B={k:bank(v) for k,v in dict(space=SPACE,elements=ELEMENTS,materials=MATS,time=TIME,light=LIGHT,season=SEASON).items()}
BASE=enc_text([P+'something'])[0]
def soft(x,t=100.):e=np.exp((x-x.max())*t/1.);return e/e.sum()
def load(p):
    im=Image.open(p);im.draft('RGB',(1600,1600));return im.convert('RGB')
items=[]
for side in sorted((ROOT/'original').rglob('*.json')):
    m=json.loads(side.read_text('utf8'))
    f=ROOT/m['filePath']
    if f.exists():items.append((side,m,f))
print(len(items),'images',flush=True)
embs=[];t0=time.time()
for i,(side,m,f) in enumerate(items):
    im=load(f)
    with torch.no_grad():e=model.encode_image(prep(im)[None]);e=(e/e.norm(dim=-1,keepdim=True)).numpy()[0]
    embs.append(e)
    def top(name,n=1):
        keys,te=B[name];s=te@e;p=soft(s);o=np.argsort(-p)[:n];return [(keys[j],round(float(p[j]),3)) for j in o]
    def multi(name):
        keys,te=B[name];s=te@e;return [k for k,v in zip(keys,s) if v>float(BASE@e)+.035]
    space=top('space',2);tod=top('time')[0];light=top('light')[0];season=top('season')[0]
    g=cv2.cvtColor(np.asarray(im),cv2.COLOR_RGB2GRAY);k=1024/max(g.shape);g1=cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_AREA) if k<1 else g
    sharp=float(cv2.Laplacian(g1,cv2.CV_64F).var());rgb=np.asarray(im).reshape(-1,3).astype('f4').mean(0)
    w,h=m['quality']['width'],m['quality']['height']
    indoor=space[0][0] in ('atrium','ramp','gallery','vaulted gallery','library')
    arch=space[0][0] in ('atrium','ramp','gallery','vaulted gallery','sculpture garden','courtyard','facade','entrance','aerial','library')
    m['classification']={'environment':None if space[0][0] in ('artwork','drawing','document','portrait') else ('interior' if indoor else 'exterior'),
     'space':space[0][0],'gallery':None,'spatialLevel':None,'architecturalElements':multi('elements'),'materials':multi('materials'),
     'confidence':space[0][1],'alternatives':space[1:],
     'evidence':['estimated: CLIP ViT-B/32 zero-shot against fixed English prompts; gallery and level are not assigned without a visible sign or a matching view'],
     'timeOfDay':{'value':tod[0],'confidence':tod[1]},'season':{'value':season[0],'confidence':season[1]},'method':'open_clip ViT-B-32 laion2b_s34b_b79k'}
    m['lighting']={'type':light[0],'estimatedDirection':None,'estimatedColorTemperature':('warm cast' if rgb[0]>rgb[2]*1.12 else 'cool cast' if rgb[2]>rgb[0]*1.08 else 'neutral')+' (grey-world estimate, camera white balance unknown)','lightingConfidence':light[1]}
    m['quality'].update(sharpness=round(sharp,1),meanLevel=round(float(rgb.mean()),1),occlusionRatio=None,
     photogrammetryScore=round(float(min(1,(w*h)/6e6)*min(1,sharp/300)*(1 if arch else .2)),3))
    m['reconstruction'].update(geometryReference=bool(arch and sharp>120 and max(w,h)>=1600),materialReference=bool(arch and sharp>200 and max(w,h)>=2400 and tod[0]=='day'),
     lightingReference=bool(arch and tod[1]>.6))
    side.write_text(json.dumps(m,ensure_ascii=False,indent=1),'utf8')
    if i%20==0:print(i,round(time.time()-t0),m['id'],space,flush=True)
E=np.array(embs);S=E@E.T
# Single-linkage clusters of near views.
parent=list(range(len(items)))
def root(a):
    while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
    return a
for a in range(len(items)):
    for b in range(a+1,len(items)):
        if S[a,b]>.9:parent[root(a)]=root(b)
groups={}
for i in range(len(items)):groups.setdefault(root(i),[]).append(i)
clusters=[]
sift=cv2.SIFT_create(4000)
def feats(f):
    g=cv2.cvtColor(np.asarray(load(f)),cv2.COLOR_RGB2GRAY);k=1600/max(g.shape)
    if k<1:g=cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    return sift.detectAndCompute(g,None)
cache={}
for n,(r,members) in enumerate(sorted(groups.items(),key=lambda x:-len(x[1]))):
    cid=f'C{n:03d}';ids=[items[i][1]['id'] for i in members]
    pairs=[]
    if 1<len(members)<=40:
        for a in members:
            if a not in cache:cache[a]=feats(items[a][2])
        bf=cv2.BFMatcher()
        for x in range(len(members)):
            for y in range(x+1,len(members)):
                a,b=members[x],members[y];ka,da=cache[a];kb,db=cache[b]
                if da is None or db is None or len(ka)<20 or len(kb)<20:continue
                good=[p for p,q in (bf.knnMatch(da,db,k=2)) if p.distance<.75*q.distance] if len(db)>=2 else []
                if len(good)<15:continue
                pa=np.float32([ka[g.queryIdx].pt for g in good]);pb=np.float32([kb[g.trainIdx].pt for g in good])
                F,mask=cv2.findFundamentalMat(pa,pb,cv2.FM_RANSAC,2.,.999)
                inl=int(mask.sum()) if mask is not None else 0
                if inl>=40:pairs.append([items[a][1]['id'],items[b][1]['id'],inl])
    spaces={};[spaces.__setitem__(items[i][1]['classification']['space'],spaces.get(items[i][1]['classification']['space'],0)+1) for i in members]
    clusters.append({'clusterId':cid,'members':ids,'dominantSpace':max(spaces,key=spaces.get),'siftPairs':pairs,'method':'CLIP embedding cosine > 0.90, single linkage; SIFT ratio .75, RANSAC fundamental matrix, 40 inliers'})
    for i in members:
        side,m,f=items[i];m['reconstruction']['clusterId']=cid
        m['reconstruction']['matchingImages']=[q[1] if q[0]==m['id'] else q[0] for q in pairs if m['id'] in q[:2]]
        side.write_text(json.dumps(m,ensure_ascii=False,indent=1),'utf8')
# Thematic folders hold pointers, not copies.
FOLD={'architecture/ramps':lambda c:'ramp' in c['architecturalElements'] or c['space'] in ('ramp',),'architecture/skylights':lambda c:'skylight' in c['architecturalElements'],
 'architecture/facades':lambda c:c['space'] in ('facade','entrance'),'architecture/courtyards':lambda c:c['space']=='courtyard','architecture/stairs':lambda c:'stairs' in c['architecturalElements'],
 'architecture/columns':lambda c:'column' in c['architecturalElements'],'architecture/ceilings':lambda c:'ceiling' in c['architecturalElements'],'architecture/curves':lambda c:'curved wall' in c['architecturalElements'],
 'architecture/architectural-drawings':lambda c:c['space']=='drawing','materials/concrete':lambda c:'concrete' in c['materials'],'materials/stone':lambda c:'stone' in c['materials'],
 'materials/glass':lambda c:'glass' in c['materials'],'materials/metal':lambda c:'metal' in c['materials'],'materials/wood':lambda c:'wood' in c['materials'],'materials/plaster':lambda c:'plaster' in c['materials'],
 'materials/asphalt':lambda c:'asphalt' in c['materials'],'materials/pavement':lambda c:'pavement' in c['materials'],'materials/vegetation':lambda c:'grass' in c['materials'] or 'tree' in c['architecturalElements'],
 'landscape/trees':lambda c:'tree' in c['architecturalElements'],'landscape/grass':lambda c:'lawn' in c['architecturalElements'],'landscape/surrounding-buildings':lambda c:c['space'] in ('street','aerial'),
 'lighting/nighttime':lambda c:c['timeOfDay']['value']=='night','lighting/sunset':lambda c:c['timeOfDay']['value']=='dusk','lighting/artificial-lights':lambda c:'spotlight' in c['architecturalElements'],
 'lighting/daylight':lambda c:c['timeOfDay']['value']=='day','artworks/display-references':lambda c:c['space']=='artwork' or 'painting' in c['architecturalElements']}
labels=[]
for side,_,f in items:
    m=json.loads(side.read_text('utf8'));labels.append({k:m[k] for k in ('id','filePath','classification','lighting','quality','reconstruction')}|{'source':m['source']['pageUrl'],'license':m['source']['license']})
for d,test in FOLD.items():
    ids=[l['id'] for l in labels if test(l['classification'])]
    (ROOT/d).mkdir(parents=True,exist_ok=True);(ROOT/d/'index.json').write_text(json.dumps({'note':'pointers to original/ ; estimated by pipelines/classify.py','images':[{'id':l['id'],'filePath':l['filePath']} for l in labels if l['id'] in ids]},indent=1),'utf8')
for d in ('processed/masks','processed/depth-maps','processed/rectified-textures','processed/reconstructed-meshes','processed/point-clouds','processed/camera-poses','inferred','validation'):(ROOT/d).mkdir(parents=True,exist_ok=True)
(ROOT/'metadata'/'labels.json').write_text(json.dumps({'generated':time.strftime('%Y-%m-%d'),'images':labels},ensure_ascii=False,indent=1),'utf8')
(ROOT/'metadata'/'clusters.json').write_text(json.dumps({'generated':time.strftime('%Y-%m-%d'),'clusters':clusters},ensure_ascii=False,indent=1),'utf8')
print('labels',len(labels),'clusters',len(clusters),'with SIFT pairs',sum(1 for c in clusters if c['siftPairs']))
