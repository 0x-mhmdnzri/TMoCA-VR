"""Reference photographs of the museum from sources that state a reuse licence: Wikimedia Commons (API) and Openverse (API, which
indexes CC-licensed photographs on Flickr and elsewhere). Pages of other publishers are recorded as leads only, nothing is downloaded.

python pipelines/acquire.py [dataset folder]      default ../TMoCA-Dataset; resumes from metadata/state.json

Original bytes are kept unchanged in original/<group>/ next to a JSON sidecar. Downloads are checked against the size and SHA-1 the
source reports, then against the existing dataset (../TMoCA/index.csv) by SHA-256 and by a perceptual hash, so resized copies of
known photographs are linked instead of stored twice. One request per second."""
import json,sys,time,hashlib,re,io,urllib.parse
from pathlib import Path
import requests
from PIL import Image
ROOT=Path(sys.argv[1] if len(sys.argv)>1 else '../TMoCA-Dataset').resolve()
OLD=Path('../TMoCA/index.csv')
UA='archviz-reference-pipeline/1.0 (private research; contact via repository owner)'
s=requests.Session();s.headers['User-Agent']=UA
API='https://commons.wikimedia.org/w/api.php'
TREE=['Category:Tehran Museum of Contemporary Art']
# Words that tie a search hit to this building. Hits without one are kept as leads, not downloaded.
TIE=re.compile(r'contemporary art.*tehran|tehran.*contemporary art|tmoca|هنرهای معاصر|museum (of )?contemporary arts? (of )?tehran|musée d.art contemporain de téhéran|teheraner museum|museum für zeitgenössische kunst teheran|متحف طهران للفن المعاصر|kamran diba',re.I)
QUERIES=['Tehran Museum of Contemporary Art','Tehran Museum of Contemporary Art interior','Tehran Museum of Contemporary Art ramp',
 'Tehran Museum of Contemporary Art atrium','Tehran Museum of Contemporary Art gallery','Tehran Museum of Contemporary Art sculpture garden',
 'Tehran Museum of Contemporary Art skylight','Tehran Museum of Contemporary Art exhibition','Tehran Museum of Contemporary Art night',
 'TMoCA Tehran','Kamran Diba museum','Laleh Park museum Tehran','موزه هنرهای معاصر تهران','موزه هنرهای معاصر تهران نمایشگاه',
 'باغ مجسمه موزه هنرهای معاصر','رمپ موزه هنرهای معاصر','گالری موزه هنرهای معاصر تهران','نمایشگاه موزه هنرهای معاصر',
 'Musée d\'art contemporain de Téhéran','Teheraner Museum für zeitgenössische Kunst','متحف طهران للفن المعاصر','Museo de Arte Contemporáneo de Teherán']
# Publishers checked by hand; their terms do not grant reuse, so only the page is recorded.
LEADS=[('https://www.archnet.org/sites/75','Archnet site record; images credited to their owners, reuse needs permission'),
 ('https://www.caoi.ir/en/projects/item/53-tehran-museum-of-contemporary-art-kamran-diba.html','Contemporary Architecture of Iran; all rights reserved'),
 ('https://tmoca.com/','Museum website; no reuse licence stated'),
 ('https://www.tasnimnews.com/','Tasnim: CC BY 4.0 per its footer; its photographs reach Commons, so they are taken from there'),
 ('https://www.mehrnews.com/','Mehr: CC BY 4.0 per its footer; its photographs reach Commons, so they are taken from there'),
 ('https://www.irna.ir/','IRNA: no reuse licence found'),('https://www.isna.ir/','ISNA: no reuse licence found')]
GROUPS={'historical':r'1970s|197\d|historic|old|قدیم|construction','renovation':r'renovat|restor|مرمت|بازسازی','authorized-aerial':r'aerial|هوایی|drone',
 'galleries':r'gallery|exhibition|نمایشگاه|گالری|painting|artwork','interior':r'interior|inside|داخل|atrium|ramp|رمپ|lobby|hall|سرسرا',
 'architectural-details':r'detail|skylight|نورگیر|column|wall|ceiling|stair','exterior':r'.'}
state_file=ROOT/'metadata'/'state.json'
def load():
    if state_file.exists():return json.loads(state_file.read_text('utf8'))
    return {'seen':{},'failed':{},'leads':[],'next':1}
def save(st):
    state_file.parent.mkdir(parents=True,exist_ok=True);t=state_file.with_suffix('.tmp');t.write_text(json.dumps(st,ensure_ascii=False,indent=1),'utf8');t.replace(state_file)
last=[0.]
def get(url,**kw):
    for attempt in range(4):
        wait=1-(time.time()-last[0])
        if wait>0:time.sleep(wait)
        last[0]=time.time()
        try:
            r=s.get(url,timeout=60,**kw)
            if r.status_code==429 or r.status_code>=500:time.sleep(10*(attempt+1));continue
            return r
        except requests.RequestException:time.sleep(5*(attempt+1))
    return None
PACE=4.0                                              # seconds between original-file downloads (upload.wikimedia.org throttles)
def fetch(url,limit=300,tries=4):
    """Download in full within `limit` seconds; a stalled or trickling transfer counts as a failure, not a hang.
    HTTP 429 waits for Retry-After (or a growing pause) and tries again."""
    for attempt in range(tries):
        wait=PACE-(time.time()-last[0])
        if wait>0:time.sleep(wait)
        last[0]=time.time()
        code,data=_fetch(url,limit)
        if code!=429:return code,data
        time.sleep(min(300,max(30*(attempt+1),float(_retry[0] or 0))))
    return 429,None
_retry=[None]
def _fetch(url,limit):
    try:
        with s.get(url,timeout=(15,60),stream=True) as r:
            _retry[0]=r.headers.get('Retry-After') if r.status_code==429 and (r.headers.get('Retry-After') or '').isdigit() else None
            if r.status_code!=200:return r.status_code,None
            buf=io.BytesIO();t0=time.time()
            for chunk in r.iter_content(1<<16):
                buf.write(chunk)
                if time.time()-t0>limit:return 'timeout',None
            return 200,buf.getvalue()
    except requests.RequestException as e:return type(e).__name__,None
def commons(params):
    params={**params,'format':'json','formatversion':2,'maxlag':5}
    while True:
        r=get(API,params=params)
        if r is None:return
        d=r.json()
        if 'error' in d:
            # Busy search servers and lag limits ask for a later retry; give up after five.
            tries=params.get('_tries',0)
            if tries<5:time.sleep(15*(tries+1));params={**params,'_tries':tries+1};continue
            print('API error',d['error'].get('code'));return
        params.pop('_tries',None);yield d
        if 'continue' not in d:return
        params={**params,**d['continue']}
COLLECTION=re.compile(r'Shahnama|Shahnameh|Folio \d|Sohrab and Rostam',re.I)
def dhash(im):
    g=im.convert('L').resize((17,16),Image.LANCZOS);p=list(g.tobytes());return ''.join('1' if p[r*17+c]>p[r*17+c+1] else '0' for r in range(16) for c in range(16))
def known():
    """SHA-256 and perceptual hashes of the existing dataset."""
    out={}
    if not OLD.exists():return out
    import csv
    for row in csv.DictReader(OLD.open(encoding='utf-8-sig')):
        f=OLD.parent/row['مسیر']
        if f.exists():
            try:out[row['SHA256']]=(row['شناسه'],dhash(Image.open(f)),row['صفحه منبع'])
            except Exception:pass
    return out
def clean(html):return re.sub(r'<[^>]+>','',html or '').strip() or None
def gather(st):
    found={}
    seen_cats=set();todo=[(c,0) for c in TREE]
    while todo:
        cat,depth=todo.pop()
        if cat in seen_cats or depth>3:continue
        seen_cats.add(cat)
        for d in commons({'action':'query','list':'categorymembers','cmtitle':cat,'cmtype':'file|subcat','cmlimit':500}):
            for m in d.get('query',{}).get('categorymembers',[]):
                if m['ns']==14:todo.append((m['title'],depth+1))
                else:found.setdefault(m['title'],{'via':'category','category':cat})
    print(len(seen_cats),'categories,',len(found),'files in the tree')
    for q in QUERIES:
        for d in commons({'action':'query','list':'search','srsearch':q,'srnamespace':6,'srlimit':100}):
            if 'error' in d:print('search error',q,d['error'].get('code'))
            for m in d.get('query',{}).get('search',[]):found.setdefault(m['title'],{'via':'search','query':q})
            break
    print(len(found),'files with searches')
    return found
def info(titles):
    out={}
    for i in range(0,len(titles),40):
        for d in commons({'action':'query','titles':'|'.join(titles[i:i+40]),'prop':'imageinfo|categories','iiprop':'url|size|sha1|mime|extmetadata|timestamp|user','cllimit':'max','iiextmetadatalanguage':'en'}):
            for p in d['query'].get('pages',[]):
                if 'imageinfo' in p:out[p['title']]={**p['imageinfo'][0],'categories':[c['title'] for c in p.get('categories',[])]}
            break
    return out
def openverse():
    hits={}
    for q in ['Tehran Museum of Contemporary Art','Tehran contemporary art museum','موزه هنرهای معاصر','TMOCA Tehran']:
        for page in (1,2,3):
            r=get('https://api.openverse.org/v1/images/',params={'q':q,'page_size':20,'page':page})
            if r is None or r.status_code!=200:break
            for h in r.json().get('results',[]):hits.setdefault(h['id'],h)
    print(len(hits),'Openverse hits')
    return hits
def group_of(text):
    for g,p in GROUPS.items():
        if re.search(p,text,re.I):return g
def store(st,old,key,url,meta,size_hint=None,sha1=None):
    if key in st['seen']:return
    code,data=fetch(url)
    if data is None:st['failed'][key]={'url':url,'status':code};save(st);return
    if size_hint and len(data)!=size_hint:st['failed'][key]={'url':url,'reason':'size differs from the source record'};return
    if sha1 and hashlib.sha1(data).hexdigest()!=sha1:st['failed'][key]={'url':url,'reason':'SHA-1 differs from the source record'};return
    try:im=Image.open(io.BytesIO(data));im.load()
    except Exception as e:st['failed'][key]={'url':url,'reason':'not an image: '+str(e)[:80]};return
    sha=hashlib.sha256(data).hexdigest();h=dhash(im)
    twin=next((v for k,v in old.items() if k==sha),None) or next((v for v in old.values() if sum(a!=b for a,b in zip(h,v[1]))<=6),None)
    ident=f"TMOCA_REF_{st['next']:06d}";st['next']+=1
    g=group_of(' '.join([meta['originalFilename'] or '',meta['source'].get('description') or '',' '.join(meta.get('sourceCategories',[]))]))
    ext=Path(urllib.parse.urlparse(url).path).suffix.lower() or '.jpg'
    path=ROOT/'original'/g/(ident+ext);path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(data)
    meta.update(id=ident,filePath=str(path.relative_to(ROOT)).replace('\\','/'),sha256=sha,dhash=h,
        quality={'width':im.width,'height':im.height,'sharpness':None,'occlusionRatio':None,'photogrammetryScore':None},
        existingDatasetMatch=None if not twin else {'id':twin[0],'page':twin[2],'note':'same photograph in ../TMoCA; this file is the original resolution' if sha!=twin[0] else 'identical bytes'})
    path.with_suffix('.json').write_text(json.dumps(meta,ensure_ascii=False,indent=1),'utf8')
    st['seen'][key]=meta['id'];save(st)
    print(ident,g,im.width,'x',im.height,meta['originalFilename'][:60])
def sidecar(original,page,url,author,licence,captured,reuse,description,cats=()):
    return {'id':None,'filePath':None,'originalFilename':original,
     'source':{'pageUrl':page,'imageUrl':url,'author':author,'license':licence,'captureDate':captured,'downloadDate':time.strftime('%Y-%m-%d'),'reuseStatus':reuse,'description':description},
     'sourceCategories':list(cats),
     'classification':{'environment':None,'space':None,'gallery':None,'spatialLevel':None,'architecturalElements':[],'materials':[],'confidence':None,'evidence':[]},
     'camera':{'intrinsics':None,'extrinsics':None,'focalLength':None,'poseConfidence':None},
     'lighting':{'type':None,'estimatedDirection':None,'estimatedColorTemperature':None,'lightingConfidence':None},
     'reconstruction':{'clusterId':None,'matchingImages':[],'associatedAssets':[],'geometryReference':False,'materialReference':False,'lightingReference':False}}
def main():
    st=load();old=known();print(len(old),'photographs in the existing dataset')
    st['leads']=[{'page':u,'status':n} for u,n in LEADS]
    found=gather(st)
    meta=info(sorted(t for t in found if 'commons:'+t not in st['seen']))
    for title,m in meta.items():
        e=m.get('extmetadata',{});v=lambda k:clean(e.get(k,{}).get('value'))
        text=' '.join([title,v('ImageDescription') or '',v('ObjectName') or '',' '.join(m['categories'])])
        if not m['mime'].startswith('image/') or m['mime']=='image/svg+xml':continue
        tied=found[title]['via']=='category' or TIE.search(text)
        if not tied:
            st['leads'].append({'page':m['descriptionurl'],'status':'search hit not tied to the museum by its title, description or categories; not downloaded'});continue
        if COLLECTION.search(title):st['leads'].append({'page':m['descriptionurl'],'status':'work in the museum collection, not a view of the building; not downloaded'});st['failed'].pop('commons:'+title,None);continue
        if m['size']>60e6:st['leads'].append({'page':m['descriptionurl'],'status':'larger than 60 MB; not downloaded'});continue
        lic=v('LicenseShortName');free=bool(lic) and not re.search(r'fair use|non-free',lic,re.I)
        if not free:st['leads'].append({'page':m['descriptionurl'],'status':f'licence "{lic}" not free; not downloaded'});continue
        store(st,old,'commons:'+title,m['url'],sidecar(title[5:],m['descriptionurl'],m['url'],v('Artist') or m.get('user'),lic,v('DateTimeOriginal'),
            'free licence on Commons ('+lic+'); credit and licence terms apply; not cleared for use as a texture',v('ImageDescription'),m['categories']),m['size'],m['sha1'])
    for k,h in openverse().items():
        if 'openverse:'+k in st['seen']:continue
        text=' '.join([h.get('title') or '',' '.join(t['name'] for t in h.get('tags') or [])])
        if h.get('source')=='wikimedia':continue        # already covered by the Commons query
        if not TIE.search(text):st['leads'].append({'page':h.get('foreign_landing_url'),'status':'Openverse hit not tied to the museum; not downloaded'});continue
        lic=f"CC {h['license'].upper()} {h.get('license_version') or ''}".strip() if h['license'] not in ('cc0','pdm') else h['license'].upper()
        store(st,old,'openverse:'+k,h['url'],sidecar(h.get('title'),h.get('foreign_landing_url'),h['url'],h.get('creator'),lic,None,
            f"{lic} via {h.get('source')}; credit and licence terms apply; not cleared for use as a texture",h.get('title'),[t['name'] for t in h.get('tags') or []]))
    save(st)
    items=[json.loads(p.read_text('utf8')) for p in sorted((ROOT/'original').rglob('*.json'))]
    (ROOT/'metadata'/'manifest.json').write_text(json.dumps({'generated':time.strftime('%Y-%m-%d'),'count':len(items),'items':items,'leads':st['leads'],'failed':st['failed']},ensure_ascii=False,indent=1),'utf8')
    print(len(items),'stored,',len(st['failed']),'failed,',len(st['leads']),'leads')
if __name__=='__main__':main()
