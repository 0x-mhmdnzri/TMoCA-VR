"""Check the visitor pin, cancellation, room flight and responsive labels."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=[] if os.getenv('MUSEUM_GPU') else ['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':1040,'height':710})
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('console',lambda msg:errors.append(msg.text[:500]) if msg.type=='error' else None)
    p.set_default_timeout(240000)
    p.goto(os.getenv('MUSEUM_URL','http://127.0.0.1:5198'))
    p.wait_for_function('window.stats && document.querySelector("#meter").hidden')
    p.wait_for_function('stats.ahead.predictions >= 2')
    print('Initial prediction',p.evaluate('stats.ahead'),flush=True)
    print(p.evaluate('''()=>{const gl=document.querySelector('canvas').getContext('webgl2')
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}'''),flush=True)
    # A turn in place must replace the predicted route, then return to the entrance.
    for turn in (3.141592653589793,0):
        p.wait_for_timeout(400)
        prior=p.evaluate('stats.ahead.predictions')
        p.evaluate('''turn=>{const [x,y,z,a]=stops.entry;pose(x,y,z,a+turn,0)}''',turn)
        p.wait_for_function('n=>stats.ahead.predictions>=n+2',arg=prior,timeout=20000)
        assert p.evaluate('turn=>Math.abs(camera.rotation.y-stops.entry[3]-turn)<.001',turn)
    before=p.evaluate('rig.position.toArray()')
    p.click('#aerialToggle')
    p.wait_for_selector('#aerialVisitor')
    def check():
        issues=p.evaluate('''()=>{
          const a=[...document.querySelectorAll('.aerial-label')].map(b=>b.getBoundingClientRect())
          return [a.length,a.filter((r,i)=>r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth||
            a.slice(i+1).some(t=>r.left<t.right&&r.right>t.left&&r.top<t.bottom&&r.bottom>t.top)).length]
        }''')
        print(issues,errors,flush=True)
        assert issues==[21,0]
    for w,h in [(1040,710),(390,844),(844,390),(360,640)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(650)
        p.screenshot(path='/private/tmp/atlas-'+str(w)+'.png')
        check()
    p.keyboard.press('Escape')
    p.wait_for_selector('#aerialMap',state='hidden')
    assert p.evaluate('rig.position.toArray()')==before
    p.keyboard.press('b')
    p.hover('[data-room="5"]')
    p.wait_for_timeout(500)
    p.click('[data-room="5"]')
    p.wait_for_selector('#aerialMap',state='hidden')
    assert p.evaluate('rig.position.toArray().every((v,i)=>Math.abs(v-stops["5"][i])<.05)')
    p.emulate_media(reduced_motion='reduce')
    p.click('#lang')
    p.click('#aerialToggle')
    p.wait_for_selector('.aerial-label[aria-current][data-room="5"]')
    check()
    p.click('[data-room="1"]')
    p.wait_for_selector('#aerialMap',state='hidden')
    assert p.evaluate('rig.position.toArray().every((v,i)=>Math.abs(v-stops["1"][i])<.05)')
    assert p.evaluate('stats.ahead.predictions>=4')
    print('After flights',p.evaluate('stats.ahead'),flush=True)
    assert not errors,errors
    b.close()
