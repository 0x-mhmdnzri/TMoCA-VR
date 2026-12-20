from playwright.sync_api import sync_playwright
import json,time,sys,base64
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=760,height=480));p.set_default_timeout(90000)
 p.on('pageerror',lambda e: print('ERROR',e,flush=True));p.on('console',lambda m:print(m.text[:900],flush=True) if m.type=='error' else None)
 start=time.time()
 p.goto('http://127.0.0.1:5186',wait_until='domcontentloaded')
 p.wait_for_function("window.stats&&document.querySelector('#meter').hidden")
 print('loaded',time.time()-start,flush=True)
 a=p.evaluate('''() => ({wallLines,obstacles,stops,maps:maps.map(t=>t.image.toDataURL())})''')
 for i,url in enumerate(a.pop('maps')):open('reports/contact%d.png'%i,'wb').write(base64.b64decode(url.split(',')[1]))
 json.dump(a,open('reports/collision.json','w'))
 for k in sys.argv[1:]:
  data=p.evaluate('''k=>new Promise(resolve=>{go(k);requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(document.querySelector('canvas').toDataURL('image/jpeg',.92))))})''',k)
  open('reports/new'+k+'.jpg','wb').write(base64.b64decode(data.split(',')[1]))
  print(k,p.evaluate('[stats.calls,stats.tris,stats.frames.slice(-3)]'),flush=True)
 p.wait_for_function('stats.frames.length>=25');p.evaluate('stats.frames=[]');p.wait_for_function('stats.frames.length>=18');json.dump(p.evaluate('stats'),open('reports/final.json','w'))
 b.close()
