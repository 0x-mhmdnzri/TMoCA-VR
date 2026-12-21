"""reports/ARCHITECTURAL_INVENTORY.json: every space and element class of the model with its evidence status.

python pipelines/archinventory.py   reads reports/geometry.json, reports/INFERRED_GEOMETRY_REGISTRY.json, src/light.json (room probes),
reports/ARTWORK_SLOTS.json and reports/collision.json; writes nothing else."""
import json
from pathlib import Path
R=Path('reports');load=lambda p:json.loads(Path(p).read_text('utf8'))
geo=load(R/'geometry.json');reg=load(R/'INFERRED_GEOMETRY_REGISTRY.json');light=load('src/light.json');slots=load(R/'ARTWORK_SLOTS.json')
col=load(R/'collision.json')
rooms=sorted(light['probes'])
def kind(r):
    if r.startswith(('admin','office','helix')):return 'INTERPRETIVE_ARCHITECTURE (office study after the published department key; rooms and stair conjectural)'
    if r=='cinemaLink':return 'INFERRED (connection conjectural)'
    return 'VERIFIED_ARCHITECTURE (plan 87; dimensions inferred)'
per={}
for s in slots['slots']:per[s['galleryId']]=per.get(s['galleryId'],0)+1
spaces=[{'id':r,'layer':kind(r),'artworkSlots':per.get(r.split('-')[0].replace('bay',''),0) if not r.startswith('bay') else None,'walkStop':r in col['stops']} for r in rooms]
json.dump({'note':'Spaces are the light-probe cells of the model (galleries, bays, halls, the café, library, cinema and the office study). '
 '"VERIFIED_ARCHITECTURE" means plan 87 or photographs show the space exists; its dimensions are still inferred (no survey). Unknown values are null.',
 'units':geo['units'],'origin':geo['origin'],'axes':geo['axes'],'evidenceSources':geo['sources'],
 'spaces':spaces,'elements':geo['constraints'],'inferred':reg['inferred'],'interpretive':reg.get('interpretive',[]),
 'counts':{'spaces':len(spaces),'interpretive':sum(s['layer'].startswith('INTERP') for s in spaces),'artworkSlots':slots['count'],'wallLines':len(col['wallLines']),'walkStops':len(col['stops'])},
 'survey':None,'photogrammetryMesh':None},open(R/'ARCHITECTURAL_INVENTORY.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(spaces),'spaces')
