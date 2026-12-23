"""Write the artwork and material registers from the running build (site on 127.0.0.1:5186), so they never drift from the scene.

python pipelines/registers.py [--gpu]   reports/ARTWORK_SLOTS.json, ARTWORK_METADATA.json, MATERIAL_LIBRARY.json, TEXTURE_SOURCE_MAPPING.json"""
import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=[] if '--gpu' in sys.argv else ['--enable-unsafe-swiftshader','--use-angle=swiftshader']);p=b.new_page(viewport=dict(width=800,height=500));p.set_default_timeout(400000)
    # Without a GPU the page takes its simplified software path; report the materials of the normal path.
    if '--gpu' not in sys.argv:p.add_init_script("for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const g=C.prototype.getParameter;C.prototype.getParameter=function(x){return x===0x9246?'ANGLE (generic GPU)':g.call(this,x)}}")
    p.route('**/*open-meteo*/**',lambda r:r.abort());p.goto(__import__('os').environ.get('TMOCA_URL','http://127.0.0.1:5186'),wait_until='domcontentloaded')
    p.wait_for_function("window.stats&&document.querySelector('#meter').hidden&&window.shelf&&shelf.shown.size>0")
    d=p.evaluate("""()=>{
     const slots=shelf.all(),plaques=slots.map(s=>[s.id,shelf.registry.catalogue.plaques[s.id]??null])
     const mats=new Map()
     scene.traverse(o=>{const ms=[o.material].flat().filter(Boolean);for(const m of ms){
      const e=mats.get(m.uuid)??{name:m.name||null,type:m.type,meshes:0,groups:new Set(),color:m.color?.getHexString?.()??null,roughness:m.roughness??null,metalness:m.metalness??null,
       ...(m.isMeshPhysicalMaterial?{transmission:m.transmission,ior:m.ior,thickness:m.thickness,attenuationDistance:Number.isFinite(m.attenuationDistance)?m.attenuationDistance:null,attenuationColor:m.attenuationColor.getHexString()}:{}),
       opacity:m.transparent?m.opacity:1,emissive:m.emissive&&m.emissive.getHex()?m.emissive.getHexString():null,
       maps:Object.fromEntries(['map','normalMap','roughnessMap','alphaMap','lightMap','envMap'].filter(k=>m[k]).map(k=>[k,m[k].image?.src?decodeURIComponent(m[k].image.src.split('/').pop()):(m[k].isCanvasTexture||m[k].image instanceof HTMLCanvasElement?'canvas (generated in the page)':m[k].isDataTexture?'data (generated in the page)':'other')])),
       repeat:m.map?[+m.map.repeat.x.toFixed(4),+m.map.repeat.y.toFixed(4)]:null}
      e.meshes++;let g=o;while(g.parent&&g.parent!==scene)g=g.parent;e.groups.add(g.name||g.type);mats.set(m.uuid,e)}})
     return {slots,plaques,artworks:shelf.registry.catalogue.artworks,materials:[...mats.values()].map(e=>({...e,groups:[...e.groups].sort()}))}
    }""")
    b.close()
out=Path('reports');dump=lambda o,f:(out/f).write_text(json.dumps(o,ensure_ascii=False,indent=1),encoding='utf8')
dump(dict(note='Slots as built by src/art.ts with the served overrides of public/artworks/slots.json. Positions in metres (scene frame, y up); rotation is a quaternion. '
 'The walls are those of the model (VERIFIED_ARCHITECTURE where the plan shows them); the slot positions themselves are chosen for this walkthrough, not taken from a hanging plan.',
 count=len(d['slots']),enabled=sum(s['isEnabled'] for s in d['slots']),slots=d['slots'],plaques=dict(d['plaques'])),'ARTWORK_SLOTS.json')
dump(dict(note='Every record served now is a placeholder made in the page (placeholder: true). No collection work, artist, date or accession number is given, because none was supplied. '
 'Real records come from the curator tools or the API in ARTWORK_API_CONTRACT.md.',count=len(d['artworks']),artworks=d['artworks']),'ARTWORK_METADATA.json')
# Where each map comes from. Generated maps are procedural; scans are Poly Haven CC0 (reports/ASSET_LICENSE_REGISTRY.json).
procedural=['board','carpet','concrete','lawn','paving','plaster','rubber','rubble','sett','tile']
def source(f):
    base=f.rsplit('.',1)[0].removesuffix('-n').removesuffix('-r')
    if f.endswith('-finish.webp'):return dict(kind='procedural roughness',by='pipelines/finishes.py')
    if f.startswith(('concrete_wall_009_','white_plaster_02_','wood_table_001_')):return dict(kind='surface scan, Poly Haven CC0',by='reports/OFFICE_STUDY.md')
    if f.endswith('(generated in the page)'):return dict(kind='runtime generated',by='Three.js')
    if f.startswith('light-'):return dict(kind='baked light atlas',by='pipelines/light.py (trace, mix)')
    if base in procedural:return dict(kind='procedural',by='pipelines/textures.py' if base not in ('board','plaster','tile') else 'pipelines/prepare.py: synthesised, with the detail band (high-pass grey levels) of a small patch of reference photo 9501 as input; no photo pixels are copied',hd='public/hd/'+f if Path('public/hd/'+f).exists() else None)
    if f.endswith('.webp'):return dict(kind='surface scan, Poly Haven CC0',by='pipelines/scans.py',hd='public/hd/'+f if Path('public/hd/'+f).exists() else None)
    return dict(kind='unknown',by=None)
maps=sorted({v for m in d['materials'] for v in m['maps'].values()})
dump(dict(note='Every material in the built scene with its parameters and maps. The scene builds its materials per batch without names, so label is the colour map, else the base colour. Values are chosen by eye against photographs and are not measured reflectances. '
 'No reference photograph is used as a texture (AGENT.md).',courtWater=dict(ior=1.333,verticalDepthMetres=1.245,path='Refracted ray to inferred basin bed or inner wall on detailed profiles'),count=len(d['materials']),materials=sorted([{'label':m['name'] or (m['maps'].get('map','').rsplit('.',1)[0] if m['maps'].get('map') and '(' not in m['maps']['map'] else None) or ('#'+m['color'] if m['color'] else m['type']),**m} for m in d['materials']],key=lambda m:(m['label'],-m['meshes']))),'MATERIAL_LIBRARY.json')
dump(dict(note='Source of each texture file the scene loads. "hd" is the Cinematic Ultra map that replaces it when that profile is on.',maps={f:source(f) for f in maps}),'TEXTURE_SOURCE_MAPPING.json')
print(len(d['slots']),'slots',len(d['artworks']),'works',len(d['materials']),'materials',len(maps),'maps')
