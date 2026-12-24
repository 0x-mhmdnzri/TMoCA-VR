"""Interactive smoke test against the running dev server: walking, plan jump, art toggle, tour, language, phone layout."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=1280,height=720));errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' or 'light pages' in m.text else None)
 p.set_default_timeout(int(__import__('os').environ.get('TMOCA_TIMEOUT','120000')))  # raise on slow software renderers
 p.add_init_script('''window.AudioContext=class extends window.AudioContext {
  constructor(...args){super(...args);window.testAudio=this}
 }''')
 p.goto(__import__('os').environ.get('TMOCA_URL','http://127.0.0.1:5186'),wait_until='domcontentloaded')
 p.wait_for_function("window.stats&&document.querySelector('#meter').hidden&&stats.frames.length>2")
 # A fixed summer noon with simulated weather, so that the result does not depend on when the test runs.
 p.evaluate("()=>{Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,5,21,8,30),weather:'clear'});environment.wake()}")
 p.wait_for_function("Math.abs(Math.log(exposureNow()/tune.adapted('entry',true)))<.02&&environment.state.sun.el>60")
 pos=lambda:p.evaluate('rig.position.toArray()')
 # the visit starts outside: walk up the forecourt, through the opening doors and into the atrium
 assert 'ورودی' in p.text_content('#loc') and pos()[0]+pos()[2]>50;light=p.evaluate('exposureNow()')
 p.keyboard.down('Shift');p.keyboard.down('w');p.wait_for_function('rig.position.x+rig.position.z<21');p.keyboard.up('w');p.keyboard.up('Shift')
 assert p.evaluate('exposureNow()')>light;assert abs(pos()[1])<.01
 # the baked light belongs to this layout, and the sound switch exists
 assert p.evaluate('light.id')==json.load(open('src/light.json'))['bakedFor'];assert p.locator('#audio').count()==1
 # walk forward in gallery 2
 p.click('#settings')
 # time, weather and lamps answer to the menu, and the menu says what is simulated
 p.select_option('#time','manual');p.fill('#date','2026-12-20');p.select_option('#moment','night');p.wait_for_function('environment.state.sun.el<-15&&environment.state.outside===1')
 p.select_option('#weather','rain');assert 'شبیه‌سازی' in p.inner_text('#source');p.wait_for_function('environment.state.weather.rain>2')
 p.select_option('#lamps','on');p.wait_for_function('environment.state.lamps===1');p.select_option('#moment','noon');p.select_option('#weather','clear');p.wait_for_function('environment.state.sun.el>25')
 p.select_option('#time','fast');a=p.evaluate('environment.settings.ms');p.wait_for_function('a=>environment.settings.ms>a+6e5',arg=a);p.select_option('#time','manual')
 p.uncheck('#audio');p.check('#audio')
 p.wait_for_function("window.testAudio?.state==='running'")
 p.uncheck('#audio');p.wait_for_function("testAudio.state==='suspended'")
 p.check('#audio');p.wait_for_function("testAudio.state==='running'")
 p.select_option('#where','2');a=pos()
 p.keyboard.down('w');p.wait_for_function('z=>rig.position.z<z-1',arg=a[2]);p.keyboard.up('w')
 # plan click lands in gallery 4 at its own level
 p.click('#planToggle');box=p.locator('#plan').bounding_box()
 p.mouse.click(box['x']+box['width']*551/1120,box['y']+box['height']*800/900)
 assert abs(pos()[1]+1.15)<.02,pos();assert '4' in p.inner_text('#loc'),p.inner_text('#loc')
 p.click('#planToggle')
 p.click('#settings');p.uncheck('#art');p.check('#art');p.select_option('#where','air')
 assert pos()[1]>20;p.evaluate('stats.frames.length=0');p.keyboard.down('w');p.wait_for_function('stats.frames.length>4');p.keyboard.up('w');assert pos()[1]>20
 # court: walk down the lowest flight from the terrace above it, then climb back
 p.click('#settings');p.select_option('#where','court');assert 'حیاط' in p.inner_text('#loc');y=pos()[1]
 p.keyboard.down('w');p.wait_for_function('y=>rig.position.y>y+.5',arg=y);p.keyboard.up('w')
 p.keyboard.down('s');p.wait_for_function('y=>rig.position.y<y+.01',arg=y);p.keyboard.up('s')
 # guided walk moves by itself and any movement key stops it
 p.click('#tour');a=pos();p.wait_for_function('x=>Math.hypot(rig.position.x-x[0],rig.position.z-x[2])>3',arg=a)
 p.keyboard.press('w');assert not p.evaluate("document.body.classList.contains('touring')")
 p.click('#lang');assert p.evaluate('document.documentElement.dir')=='ltr'
 p.set_viewport_size(dict(width=390,height=800));p.wait_for_function('camera.aspect<1')
 assert p.evaluate('document.documentElement.scrollWidth<=390')
 over=p.evaluate("[...document.querySelectorAll('header button')].filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth}).map(e=>e.id)")
 p.screenshot(path='reports/phone.png');assert not over,over
 json.dump(p.evaluate('stats'),open('reports/test.json','w'));assert not errors,errors
 print('ok');b.close()
