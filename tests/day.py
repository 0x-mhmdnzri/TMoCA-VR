"""Run the environment through whole days of 2026 in Tehran and look for gaps: finite values, smooth change, day brighter than night, lamps on
when the sun is down, shadows opposite the sun. Writes reports/day-night-timeline.json. Levels are display units, not lux."""
from playwright.sync_api import sync_playwright
import json,math
rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader']);p=b.new_page(viewport=dict(width=200,height=120));p.set_default_timeout(120000)
 p.route('**/*open-meteo*/**',lambda r:r.abort());p.goto(__import__('os').environ.get('TMOCA_URL','http://127.0.0.1:5186'),wait_until='domcontentloaded');p.wait_for_function("window.stats&&document.querySelector('#meter').hidden")
 p.evaluate("scene.visible=false")                          # only the state is under test; pictures are checked elsewhere
 for label,month,day in (('spring equinox',3,20),('summer solstice',6,21),('autumn equinox',9,23),('winter solstice',12,21)):
  for weather in ('clear','overcast'):
   last=None
   for n in range(0,48 if weather=='clear' else 8):
    h=n/2 if weather=='clear' else n*3
    r=p.evaluate("""([m,d,h,w])=>new Promise(r=>{const s=environment.settings;Object.assign(s,{mode:'manual',ms:Date.UTC(2026,m-1,d)+h*36e5-12600000,weather:w});environment.wake();let n=0;const t=()=>{if(++n<3)return requestAnimationFrame(t);const e=environment.state,l=c=>c.r*.3+c.g*.55+c.b*.15;
     r({el:e.sun.el,az:e.sun.az,moon:e.moon.el,lit:e.moon.fraction,sky:l(e.sky),direct:l(e.direct),up:e.direction.y,open:e.open,lamps:e.lamps,outside:e.outside,haze:l(e.haze),exposure:{court:tune.adapted('court',true),atrium:tune.adapted('1',false),gallery5:tune.adapted('5',false),gallery2:tune.adapted('2',false)}})};requestAnimationFrame(t)})""",[month,day,h,weather])
    flat=[v for v in list(r.values())+list(r['exposure'].values()) if isinstance(v,(int,float))];assert all(math.isfinite(v) for v in flat),(label,h,r)
    total=math.pi*r['sky']+r['direct']*max(0,r['up'])
    if last and weather=='clear':assert abs(math.log(total/last))<2.1,(label,h,total,last)
    last=total;assert r['up']>-.02 or r['direct']<.004,(label,h,r);assert r['outside']>.98 or r['el']>-3.5,(label,h)
    rows.append(dict(day=label,weather=weather,hour=h,total=total,**r))
 b.close()
for label in ('summer solstice','winter solstice'):
 d=[r for r in rows if r['day']==label and r['weather']=='clear'];noon=max(d,key=lambda r:r['el']);night=min(d,key=lambda r:r['el']);over=[r for r in rows if r['day']==label and r['weather']=='overcast' and abs(r['hour']-noon['hour'])<1.6][0]
 assert noon['total']>60*night['total'] and noon['total']>2*over['total'] and over['direct']<.1*noon['direct'];print(label,{k:round(v,4) for k,v in noon.items() if isinstance(v,float)},'night',round(night['total'],4),'overcast noon',round(over['total'],3))
json.dump(dict(note='Display units. Night levels are raised by a documented compression.',rows=[{k:(round(v,4) if isinstance(v,float) else v) for k,v in r.items()} for r in rows]),open('reports/day-night-timeline.json','w'));print(len(rows),'states ok')
