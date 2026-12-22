"""Run against a local production build with Chrome hardware acceleration."""
from pathlib import Path
import argparse, json, math, statistics
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--base', default='http://127.0.0.1:5199')
parser.add_argument('--profile', type=int, default=5)
parser.add_argument('--frames', type=int, default=120)
parser.add_argument('--out', required=True)
parser.add_argument('--repeat',action='store_true',help='Repeat the route in the same context and include first-entry frames')
parser.add_argument('--captures',help='Local directory for end-of-route stills')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    p = browser.new_page(viewport=dict(width=1920,height=1080), device_scale_factor=1)
    p.set_default_timeout(180000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:800]) if m.type == 'error' else None)
    p.goto(args.base)
    p.wait_for_function("window.stats && document.querySelector('#meter').hidden")
    device = p.evaluate("""()=>{const gl=document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
    print(device, flush=True)
    assert not any(s in device.lower() for s in ['swiftshader','llvmpipe','software'])
    profile = p.evaluate("""i=>{
      const q=document.querySelector('#quality')
      q.selectedIndex=i;q.dispatchEvent(new Event('change'))
      Object.assign(environment.settings,{mode:'manual',ms:Date.parse('2026-12-21T09:00Z'),weather:'TEHRAN_CRYSTAL_CLEAR_ULTRA'})
      environment.wake(); return q.options[i].text
    }""", args.profile)
    result = dict(device=device,profile=profile,viewport=[1920,1080],errors=errors,stops={})
    total = []
    route=['entry','1','garden','5']
    if args.captures:
        Path(args.captures).mkdir(parents=True,exist_ok=True)
    for index,stop in enumerate(route*(2 if args.repeat else 1)):
        key=(('first-' if index<len(route) else 'warm-') if args.repeat else '')+stop
        rows = p.evaluate("""async ([k,n,repeat])=>{
          go(k)
          const [x,y,z,a]=stops[k], rows=[]
          let last=performance.now()
          for(let i=repeat?1:-24;i<=n;i++){
            const t=i/n
            pose(x-.7*Math.sin(a)*t,y,z-.7*Math.cos(a)*t,a+.25*t,0)
            await new Promise(requestAnimationFrame)
            const now=performance.now()
            if(i>0)rows.push([now-last,stats.calls,stats.tris,stats.ratio])
            last=now
          }
          return rows
        }""", [stop,args.frames,args.repeat])
        ms,calls,tris,ratios = zip(*rows)
        total.extend(ms)
        data = dict(mean_fps=round(1000/statistics.mean(ms),2),min_fps=round(1000/max(ms),2),
                    p99_ms=round(sorted(ms)[math.ceil(.99*len(ms))-1],2),
                    over_16_67_ms=sum(x>1000/60 for x in ms),median_calls=statistics.median(calls),
                    median_triangles=statistics.median(tris),pixel_ratio=[min(ratios),max(ratios)])
        print(key,data,flush=True)
        if args.captures and index<len(route):
            p.wait_for_timeout(750)
            p.screenshot(path=str(Path(args.captures)/(stop+'.png')))
        result['stops'][key]=dict(**data,intervals_ms=[round(x,3) for x in ms])
    if args.repeat:
        result['passes']={}
        for prefix in ['first','warm']:
            intervals=[t for k,v in result['stops'].items() if k.startswith(prefix) for t in v['intervals_ms']]
            result['passes'][prefix]=dict(mean_fps=round(1000/statistics.mean(intervals),2),
                min_fps=round(1000/max(intervals),2),p99_ms=sorted(intervals)[math.ceil(.99*len(intervals))-1])
    result.update(mean_fps=round(1000/statistics.mean(total),2),min_fps=round(1000/max(total),2))
    with open(args.out,'w') as f:
        json.dump(result,f,indent=2)
    browser.close()
    assert not errors,errors
