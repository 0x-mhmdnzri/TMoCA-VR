"""GPU allocations by origin: every texture, buffer and renderbuffer the page asks WebGL for, summed by the code that asked.

Wraps texImage2D, texStorage2D/3D, bufferData and renderbufferStorage(Multisample) in an init script, so the sizes are what the
page requested from WebGL (mip chains of texStorage counted in full, multisampled storage times its samples), not driver readings.
Textures are labelled by their image file, canvas, data array or render target size and format; buffers by the code that made
them. Repeated uploads of one texture (n > 1) are summed, so a redrawn canvas counts more than once. Emulates a 390x844 phone at ratio 3 with a mobile user agent on the GPU path (?gpu), like a real phone.

Usage: python -X utf8 tests/gl_budget.py [base-url] [query, default ?gpu] [--out reports/perf/gl-budget.json]
"""
from playwright.sync_api import sync_playwright
import json, os, sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
base = args[0] if args else os.environ.get('TMOCA_URL', 'http://127.0.0.1:5186')
query = args[1] if len(args) > 1 else '?gpu'
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
      'Version/18.0 Mobile/15E148 Safari/604.1')
HOOK = r'''(()=>{
 const tally=new Map(),live=new Map();window.__gl={tally,live}
 const BYTES={6408:4,6407:3,6410:2,6409:1,6406:1,33319:2,33326:4,33327:8,34836:16,34842:8,33328:4,6403:1,33321:1,33322:2,33323:2,33325:2,33329:1,35907:4,32856:4,32849:3,36194:2,33189:2,33190:3,35056:4,36012:4,36013:5,36168:1,32854:2,32855:2,34843:6,34837:12,6402:4,6401:1,34041:4,6145:4}
 const fmtBytes=(f,t)=>{if(BYTES[f]&&!(f===6408&&t===5131)&&!(f===6408&&t===5126))return BYTES[f]
  const ch=f===6403||f===36244?1:f===33319||f===33320?2:f===6407?3:4,sz=t===5126?4:t===5131||t===36193||t===5123||t===5122?2:t===5125||t===5124?4:1;return ch*sz}
 const where=()=>{const lines=(new Error().stack||'').split('\n').map(l=>l.trim()).filter(l=>l&&!/^Error/.test(l))
  for(const l of lines){if(/three\.module|three\.core|three\/|WebGL|hook|<anonymous>|^at Object\.|__gl/.test(l))continue
   const m=l.match(/(?:at\s+)?([\w$.<>]+)?\s*\(?.*?\/([\w.-]+\.(?:js|ts)):(\d+)/);if(m)return (m[1]||'?')+' @ '+m[2]+':'+m[3]}
  return lines.slice(0,2).join(' | ').slice(0,160)}
 const add=(kind,key,bytes)=>{const w=kind+' '+where();const o=tally.get(w)||{bytes:0,n:0};o.bytes+=bytes;o.n++;tally.set(w,o)}
 const wrap=(proto)=>{
  const tex=new WeakMap()
  const label=(s,w,h,f,t)=>{if(!s)return 'target '+w+'x'+h+' fmt'+f+'/'+t;if(s.src||s.currentSrc)return decodeURIComponent((s.currentSrc||s.src).split('/').slice(-2).join('/'));if(s instanceof HTMLCanvasElement)return 'canvas '+w+'x'+h;if(typeof ImageBitmap!=='undefined'&&s instanceof ImageBitmap)return 'bitmap '+w+'x'+h;return 'data '+w+'x'+h+' fmt'+f+'/'+t}
  const ti2=proto.texImage2D;proto.texImage2D=function(...a){try{let w,h,f,t,src;if(a.length>=9){w=a[3];h=a[4];f=a[2];t=a[7];src=a[8]}else{src=a[5];w=src.naturalWidth||src.videoWidth||src.width;h=src.naturalHeight||src.videoHeight||src.height;f=a[2];t=a[4]}
   if(a[1]===0&&w&&h){const k='tex '+label(src,w,h,f,t);const o=tally.get(k)||{bytes:0,n:0};o.bytes+=w*h*fmtBytes(f,t);o.n++;tally.set(k,o)}}catch(e){}return ti2.apply(this,a)}
  const ts2=proto.texStorage2D;if(ts2)proto.texStorage2D=function(target,levels,f,w,h){let b=0,x=w,y=h;for(let i=0;i<levels;i++){b+=x*y;x=Math.max(1,x>>1);y=Math.max(1,y>>1)}const k=(target===34067?'cube ':'storage ')+w+'x'+h+' L'+levels+' fmt'+f;const o=tally.get(k)||{bytes:0,n:0};o.bytes+=b*fmtBytes(f,0)*(target===34067?6:1);o.n++;tally.set(k,o);return ts2.apply(this,arguments)}
  const ts3=proto.texStorage3D;if(ts3)proto.texStorage3D=function(target,levels,f,w,h,d){add('tex3d',0,w*h*d*fmtBytes(f,0));return ts3.apply(this,arguments)}
  const gm=proto.generateMipmap;proto.generateMipmap=function(){return gm.apply(this,arguments)}
  const bd=proto.bufferData;proto.bufferData=function(t,data,u){const b=typeof data==='number'?data:(data&&data.byteLength)||0;add('buf',0,b);return bd.apply(this,arguments)}
  const rs=proto.renderbufferStorage;proto.renderbufferStorage=function(t,f,w,h){const k='rb '+w+'x'+h+' fmt'+f;const o=tally.get(k)||{bytes:0,n:0};o.bytes+=w*h*fmtBytes(f,0);o.n++;tally.set(k,o);return rs.apply(this,arguments)}
  const rsm=proto.renderbufferStorageMultisample;if(rsm)proto.renderbufferStorageMultisample=function(t,s,f,w,h){const k='rb-msaa '+w+'x'+h+'x'+s+' fmt'+f;const o=tally.get(k)||{bytes:0,n:0};o.bytes+=w*h*fmtBytes(f,0)*s;o.n++;tally.set(k,o);return rsm.apply(this,arguments)}
 }
 wrap(WebGL2RenderingContext.prototype)
})()'''

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport=dict(width=390, height=844), device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=UA)
    p = ctx.new_page(); errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script(HOOK)
    p.set_default_timeout(int(os.environ.get('TMOCA_TIMEOUT', '1800000')))
    p.goto(base + '/' + query, wait_until='domcontentloaded')
    p.wait_for_function("window.stats&&document.querySelector('#meter').hidden&&stats.frames.length>2")
    p.evaluate("document.querySelector('#enter').click()"); p.wait_for_function('stats.frames.length>8')
    rows = p.evaluate("[...__gl.tally.entries()].map(([k,v])=>[k,Math.round(v.bytes/1e5)/10,v.n]).sort((a,b)=>b[1]-a[1])")
    b.close()
total = sum(r[1] for r in rows)
by_kind = {}
for k, mb, n in rows:
    by_kind[k.split(' ')[0]] = round(by_kind.get(k.split(' ')[0], 0) + mb, 1)
print(f'total requested {total:.0f} MB (textures counted at level 0 for texImage2D; mip chains add about a third)', by_kind)
for r in rows[:40]:
    print(f'{r[1]:8.1f} MB  x{r[2]:<5} {r[0]}')
print('errors', errors[:5])
if out:
    json.dump({'query': query, 'total_mb': total, 'by_kind': by_kind, 'rows': rows, 'errors': errors}, open(out, 'w'), indent=1)
