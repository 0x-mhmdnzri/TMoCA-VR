"""Hash the plant instance buffers (count, matrices, tints, LOD fades) at fixed poses, to show that a change to the
per-frame plant pass (trees.ts tend) leaves its output unchanged. LOD fades are rounded to 1e-5 before hashing,
so a last-bit change in a distance (Math.hypot against Math.sqrt) does not count as a difference. Run against two builds and compare the output.

  python tests/plant_equivalence.py <base-url> [--gpu] > out.json"""
from playwright.sync_api import sync_playwright
import sys, json

base = sys.argv[1]
gpu = '--gpu' in sys.argv
POSES = [('entry', 0), ('garden', 0), ('garden', 1.3), ('court', 0), ('1', 0), ('pool', 2.2)]
only = [a for a in sys.argv[2:] if not a.startswith('--')]
if only:
    POSES = [(k.split('@')[0], float(k.split('@')[1])) for k in only]
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    p = b.new_page(viewport=dict(width=640, height=360))
    p.set_default_timeout(600000)
    p.goto(base + ('/?gpu' if gpu else '/'), wait_until='commit')
    p.wait_for_function("window.stats && document.querySelector('#meter').hidden")
    out = {}
    for stop, turn in POSES:
        out[f'{stop}@{turn}'] = p.evaluate("""async ([k,turn])=>{
          go(k);const [x,y,z,a]=stops[k];pose(x,y,z,a+turn,0)
          for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)
          const h=a=>{let v=2166136261>>>0;const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<u.length;i++){v^=u[i];v=Math.imul(v,16777619)>>>0}return v}
          const snap=()=>{const rows=[];scene.getObjectByName('Planting').traverse(o=>{if(!o.isInstancedMesh||o.name==='Laleh grove')return
            const n=o.count,f=o.geometry.getAttribute('lodFade')
            rows.push([n,o.visible,h(o.instanceMatrix.array.subarray(0,n*16)),o.instanceColor?h(o.instanceColor.array.subarray(0,n*3)):0,f?h(Float32Array.from(f.array.subarray(0,n),v=>Math.round(v*1e5)/1e5)):0])});return JSON.stringify(rows)}
          // Wind-driven leaf-shadow refreshes and glass reflection cubes redraw every plant without view culling on
          // some frames, so a fixed pose has a small set of states; collect them all.
          const states=new Set();for(let i=0;i<30;i++){await new Promise(requestAnimationFrame);states.add(snap())}
          const rows=[...states].sort()
          return rows}""", [stop, turn])
    print(json.dumps(out))
    b.close()
