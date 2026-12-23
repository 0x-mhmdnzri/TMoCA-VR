"""Write the registers of plants and lamps from the running build (site on 127.0.0.1:5186), so that the lists never drift from the scene."""
from playwright.sync_api import sync_playwright
from collections import Counter
import json,numpy as np
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader']);p=b.new_page(viewport=dict(width=320,height=200));p.set_default_timeout(240000)
    p.route('**/*open-meteo*/**',lambda r:r.abort());p.goto(__import__('os').environ.get('TMOCA_URL','http://127.0.0.1:5186'),wait_until='domcontentloaded');p.wait_for_function("window.stats&&document.querySelector('#meter').hidden")
    d=p.evaluate("({plants:planted(),spots,cells,town:scene.getObjectByName('Mapped context').children.map(m=>[m.type,m.count||0]),n:scene.getObjectByName('Grass blades')?1:0})");b.close()
info=json.load(open('src/light.json'));power=np.load('reports/light.npz')['power'];dump=lambda o,f:json.dump(o,open('reports/'+f,'w',encoding='utf8'),ensure_ascii=False,indent=1)
forms=dict(
 plane=dict(form='broad crown on a pale flaking trunk',identity='Plane (Platanus). Bark and leaf shape in photographs of Laleh Park and Kargar Street; oriental plane is the usual species in Tehran but no source names the trees here.',height_m='about 9.5 to 14 with scale',variants=3),
 pine=dict(form='bare trunk, oval crown',identity='Pine, species not determined. Long-needled pines stand in the sculpture garden photographs.',height_m='about 9 to 13 with scale',variants=3),
 broad=dict(form='dense low broadleaf crown',identity='Unknown broadleaf, species not determined',height_m='about 5 to 9 with scale',variants=2),
 bush=dict(form='clipped ball',identity='Unknown clipped shrub',height_m='.6 to 1.2',variants=1),hedge=dict(form='clipped hedge, one-metre pieces',identity='Unknown hedge plant',height_m='1.1',variants=1))
def zone(q):
    t,s=(q['x']+q['z'])*.7071,(q['x']-q['z'])*.7071
    if q['kind']=='hedge':return 'street fence'
    if 48<t<50.5:return 'museum pavement, kerb'
    if t>66:return 'far side of the street'
    if 24<t<46 and abs(s+1.3)<14:return 'forecourt'
    if np.hypot(q['x'],q['z'])>82:return 'Laleh Park'
    if q['x']>14:return 'eastern lawn'
    return 'court planters' if -60<q['x']<-4 and 8<q['z']<52 else 'lower garden'
rows=Counter((zone(q),q['kind']) for q in d['plants'])
dump(dict(note='Every single position is invented. Kinds follow photographs listed in EXTERIOR_REFERENCE_MANIFEST.json; park trees are scattered inside the mapped park boundary, clear of mapped paths and buildings.',total=len(d['plants']),kinds=forms,count=[dict(zone=z,kind=k,number=n) for (z,k),n in sorted(rows.items())],plants_note='Positions are listed outside Laleh Park only; the park trees are a seeded scatter inside the mapped boundary and are given by count.',plants=[dict(kind=q['kind'],x=round(q['x'],2),y=round(q['y'],2),z=round(q['z'],2),scale=round(q['scale'],2)) for q in d['plants'] if q['kind']!='hedge' and zone(q)!='Laleh Park']),'VEGETATION_INVENTORY.json')
kinds=['wide','accent','ground','globe']
def room(s):
    if -12.65<s[0]<-10.65 and -20.69<s[2]<-2.73 and s[1]<0:return 'cinemaLink'
    if s[1]<-4:
        return 'office stair' if s[0]>-14.1 else 'administration B'+str(round((-s[1]-.65)/3.6))
    for c in d['cells']:
        if c['x']<s[0]<c['r'] and c['z']<s[2]<c['b']:return c['id']
    return 'atrium' if abs(s[0])<13.6 and abs(s[2])<13.1 else 'outside'
lamps=[dict(id=i+1,kind=kinds[int(s[6])],room=room(s) if s[6]<2 else 'outside',position=[round(v,2) for v in s[:3]],aim=[round(v,3) for v in s[3:6]],dimmer=round(float(w),2)) for i,(s,w) in enumerate(zip(d['spots'],power))]
evidence=dict(wide='Tracks and heads seen in photographs of the atrium and galleries; the position of each head is estimated.',accent='The nearest free head of a track, turned to an invented painting. Where no head is in reach, a ceiling head 1.7 m out from the wall is added (fixtures.ts addAccent); those heads are a setting and are not seen in photographs.',ground='Warm light from the ground on walls, portal and scoops in night and dusk photographs (Commons, Alireza Javaheri, dated 2010, and Mohsen Khazaei, 2015); places between those seen are estimated.',globe='Lanterns on the forecourt posts and globe lamps in the area are photographed; that the lanterns are lit, and their spacing on the street, is assumed.')
dump(dict(note='No fixture model, output or colour temperature is known. Nothing here was measured or read from a data sheet.',count=dict(Counter(l['kind'] for l in lamps)),evidence=evidence,lamps=lamps),'INTERIOR_LIGHT_FIXTURE_REGISTRY.json')
dump(dict(note='Scene settings chosen by eye. They are not lux, lumens or candela of real equipment.',falloff='inverse square; the bake adds a floor of .15 m² to the squared distance and fades to zero near 12.6 m',
 beams=dict(wide='cosine from .25 to .75 of the axis, power 1.5',accent='full within 12°, zero at 24°',ground='full within 16°, zero at 38°',globe='even in all directions'),
 colour=dict(interior_rgb=[1,.82,.6],exterior_rgb=[1,.6,.3],target='3000 K inside and 2700 K outside as seen by an eye adapted towards them; not a literal black body against a D65 white'),
 strength=dict(interior=13,exterior=3.6),schedule=dict(source='travel guides, see the final report; not confirmed by the museum',open='10:00 to 18:00, to 19:00 from 21 March to 21 September',closed_level=.16,closed_note='assumed'),
 exterior_switch='from a sun height of .2° down to -3.5°',dimmers=dict(min=round(float(power.min()),2),median=round(float(np.median(power)),2),max=round(float(power.max()),2))),'PHOTOMETRIC_LIGHTING_CONFIGURATION.json')
dump(dict(note='Relative values matched by eye. Not photometric measurements. Strengths and colours are set at run time by src/environment.ts.',layout=info['bakedFor'],size_px=2048,samples_per_texel=96,bounces=6,pages=[dict(name=n,largest_stored=s) for n,s in zip(info['names'],info['scale'])],encoding='8-bit grey, power 1/2.2, plus one hue page',rooms=info['probes']),'LIGHTING_CONFIGURATION.json')
print(len(lamps),dict(Counter(l['kind'] for l in lamps)),len(d['plants']),dict(rows))
