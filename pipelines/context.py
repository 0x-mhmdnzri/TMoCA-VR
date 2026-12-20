"""OSM © OpenStreetMap contributors, ODbL. Keep the map extract separate."""
import math,json,sys
from pathlib import Path
src=json.loads(Path(sys.argv[1]).read_text())['elements']
def project(o):
 # Metres about the museum, then a similarity fitted to the mapped museum outline (way 601652789)
 # against eleven corners of plan 87: turn 5.47 degrees, scale .982, residuals .2 to 1.2 m (3 m at the portal).
 east=(o['lon']-51.3904)*90400+5
 north=(o['lat']-35.71148)*111000+43
 x,z=(-east-north)/math.sqrt(2),(north-east)/math.sqrt(2)
 return [round(.97734*x-.09359*z+4.01,1),round(.09359*x+.97734*z+14.41,1)]
nodes={o['id']:project(o) for o in src if o['type']=='node'}
park=next([nodes[i] for i in o['nodes']] for o in src if o['type']=='way' and o['id']==4294984)
blocks=[];roads=[]
# Kargar itself is modelled in src/street.ts, which supplies its own surface within 130 m.
width={'primary':12,'secondary':8,'tertiary':8,'residential':5,'service':3.7,'footway':1.9,'cycleway':2}
for way in src:
 if way['type']!='way' or way['id']==601652789:continue
 t=way.get('tags',{})
 p=[nodes[i] for i in way['nodes']]
 if min(math.hypot(*v) for v in p)>480:continue
 if 'building' in t and p[0]==p[-1] and len(p)>3:
  if any(math.hypot(*v)<35 for v in p):continue
  try:h=float(t.get('height',0)) or float(t.get('building:levels',0))*3.2
  except ValueError:h=0
  blocks.append([round(h,1),p[:-1]])
 elif t.get('highway') in width:roads.append([width[t['highway']],p])
print(len(blocks),sum(h!=0 for h,p in blocks),len(roads))
Path('public/context.json').write_text(json.dumps(dict(source='© OpenStreetMap contributors, ODbL 1.0',park=park,blocks=blocks,roads=roads),separators=(',',':')))
