"""Private 720p study cut. Run after pipelines/study.py against a local production preview."""
import base64,json,subprocess,sys,textwrap
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
study=Path('reports/BEFORE_AFTER_COMPARISONS/film-integration')
out=study.with_name('film-realism')
out.mkdir(parents=True,exist_ok=True)
fps=24
def capture(url):
 with sync_playwright() as w:
  browser=w.chromium.launch(channel='chrome')
  p=browser.new_page(viewport=dict(width=1280,height=720))
  p.set_default_timeout(300000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
  p.add_init_script("""const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,options){
   return get.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options)
  }""")
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.stats&&document.querySelector("#meter").hidden')
  p.evaluate("""()=>{Object.assign(environment.settings,{mode:'manual',weather:'TEHRAN_CRYSTAL_CLEAR_ULTRA',ms:Date.UTC(2026,5,21,9)})
   const q=document.querySelector('#quality')
   q.selectedIndex=1
   q.dispatchEvent(new Event('change'))
   environment.wake();document.querySelector('#cinema').click()
   const now=performance.now.bind(performance)
   window.clockMs=now()
   performance.now=()=>clockMs
  }""")
  # Position the camera directly on a segment of the live route for each frame.
  for index,(shot,start) in enumerate([(0,4),(2,6),(3,7),(4,4),(5,3),(7,2),(1,4)]):
   if '--perch' in sys.argv and shot!=7:continue
   print('shot',shot,flush=True)
   if shot==1:
    p.evaluate('environment.settings.ms=Date.UTC(2026,5,21,15,35);environment.wake()')
   for j in range(-6,48):
    data=p.evaluate("""async ([shot,t])=>{
     cinema.shot=shot;cinema.t=t-1/24;window.clockMs+=1000/24
     await new Promise(requestAnimationFrame)
     return document.querySelector('canvas').toDataURL('image/jpeg',.95)
    }""",[shot,start+j/fps])
    assert not errors,errors
    if shot==7 and j==0:
     assert p.evaluate("scene.getObjectByName('Park birds')?.visible"),'Bird landing requires detailed graphics'
    if j>=0:(out/f'frame-{index*48+j:04}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
  browser.close()

def edit():
 registry=json.loads(Path('reports/ASSET_LICENSE_REGISTRY.json').read_text())
 lines=list(dict.fromkeys(a['source']+'  /  '+a['licence'] for a in registry['assets']))
 lines+=Path('public/geography.txt').read_text().splitlines()
 (out/'credits.txt').write_text('\n'.join(lines))
 font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',21)
 def card(title,body):
  im=Image.new('RGB',(1280,720),'#141716')
  d=ImageDraw.Draw(im)
  d.text((86,85),title,font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',34),fill='#f4e5bd')
  d.multiline_text((86,165),body,font=font,spacing=7,fill='#ebebe5')
  return im
 cmd=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',str(fps),'-i','-','-f','lavfi','-i','anoisesrc=color=pink:amplitude=0.09:sample_rate=48000:seed=42','-af','lowpass=f=850,highpass=f=70,afade=t=in:d=2','-shortest','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',str(out/'TMoCA-private.mp4')]
 proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 def show(im,n):
  im=im.convert('RGB')
  assert im.size==(1280,720)
  for i in range(n):
   factor=min(1,(i+1)/6,(n-i)/6)
   proc.stdin.write((im if factor==1 else Image.blend(black,im,factor)).tobytes())
 black=Image.new('RGB',(1280,720))
 show(card('TMoCA    /    Tehran','A private architectural study     •     Simulated daylight and sound'),48)
 for j in range(336):
  with Image.open(out/f'frame-{j:04}.jpg') as im:
   k=j%48
   proc.stdin.write(Image.blend(black,im,min(1,(k+1)/6,(48-k)/6)).tobytes())
 show(card('Cycles    /    Study frames','Offline lighting studies     •     Inferred architecture'),36)
 for name in ['1','pool','entry']:show(Image.open(study/f'cycles-{name}.png'),36)
 creditRows=[row for line in lines for row in textwrap.wrap(line,92)]
 for start in range(0,len(creditRows),13):
  show(card('Sources and licences    /    Private review','\n'.join(creditRows[start:start+13])),120)
 proc.stdin.close()
 if proc.wait():raise RuntimeError('ffmpeg failed')
if __name__=='__main__':
 if '--edit' not in sys.argv:capture(sys.argv[1])
 edit()
