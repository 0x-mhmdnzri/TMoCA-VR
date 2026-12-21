"""Run after pipelines/light.py trace. A floor that sees sky below is lit from the wrong side."""
from pathlib import Path
import numpy as np
import json

geometry=np.load('reports/geo.npz')
rays=np.load('reports/rays.npz')
light=np.load('reports/light.npz')
assert str(light['id'])==json.loads(Path('src/light.json').read_text())['bakedFor']
assert np.any(geometry['kind']==4), 'The terrain must occlude the underside of the gallery floors'
x,y,z=geometry['o'].T
up=geometry['m'][:,1]
stops=json.loads(Path('reports/collision.json').read_text())['stops']
hit=rays['hit']
elevation=rays['up']
for room in '2346789':
    a,b,c,_=stops[room]
    patch=(abs(x-a)<1)&(abs(z-c)<2)&(abs(y-b)<.21)&(up>.9)
    assert patch.sum()>20,room
    escaped=np.mean((hit[patch]==-1)&(elevation[patch]<0))
    print(room,patch.sum(),round(100*escaped,3),'% sky below')
    assert escaped<.02,(room,escaped)

# Compare upward facing walking surfaces at each office level, excluding slab undersides.
for storey in range(1,4):
    floor=(x<-14.3)&(x>-28.4)&(z>-1.4)&(z<8.8)&(abs(y+4+3.4*storey)<.08)&(up>.9)
    assert floor.sum()>100
    escaped=np.mean((hit[floor]==-1)&(elevation[floor]<0))
    assert escaped<.02,(storey,escaped)
    print('B',storey,floor.sum(),round(100*escaped,3),'% sky below')
