"""OSM derived building massing, ODbL. Approximate dimensions from oriented bounding rectangles."""
import cv2, numpy as np, osmium, math, tempfile
from geography import download
from pathlib import Path
src=download('https://download.bbbike.org/osm/bbbike/Tehran/Tehran.osm.pbf',Path(tempfile.gettempdir())/'Tehran.osm.pbf')
data=[]
for way in osmium.FileProcessor(src).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)):
    if 'building' not in way.tags or not way.is_closed() or len(way.nodes)<4:continue
    pts=np.array([[(n.lon-51.3904)*90400,(35.71148-n.lat)*110950] for n in way.nodes],np.float32)
    (x,z),(w,d),a=cv2.minAreaRect(pts)
    if not 500<math.hypot(x,z)<15000 or min(w,d)<3 or max(w,d)>180 or cv2.contourArea(pts)<w*d*.55:continue
    try:h=float(way.tags.get('height','0').strip(' m')) or float(way.tags.get('building:levels','0'))*3.2
    except ValueError:h=0
    data.append([x,z,w,d,a,h if 1<h<350 else 0])
print(len(data),sum(1 for row in data if row[5]))
assert data
np.array(data,'<f4').tofile('public/skyline.bin')
