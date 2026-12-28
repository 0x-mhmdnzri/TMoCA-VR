// Without a GPU the browser rasterizes on the CPU. Probe first: antialiasing is fixed at context creation.
const gl=document.createElement('canvas').getContext('webgl2'),info=gl?.getExtension('WEBGL_debug_renderer_info')
const gpu=gl&&info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):''
export const preferAdaptive=/Radeon (Pro )?560X/i.test(gpu)
// ?gpu forces the full path on such a machine: very slow, for checking effects and reference stills only.
export const cpu=!/[?&]gpu\b/.test(location.search)&&/swiftshader|basic render|llvmpipe|software/i.test(gpu)
gl?.getExtension('WEBGL_lose_context')?.loseContext()
// Phones and tablets. Their browsers stop a tab far below desktop memory: mobile Safari reloads the page when it is exceeded, and
// then again on every attempt. They take the reduced texture set from pipelines/phone.py, half-size label atlases and a capped
// pixel ratio (tests/phone_memory.py measures the budget). ?phone forces this path and ?desktop disables it.
const ua=navigator.userAgent
export const phone=!/[?&]desktop\b/.test(location.search)&&(/[?&]phone\b/.test(location.search)||/iPhone|iPad|iPod|Android|Mobile/i.test(ua)||
 /Macintosh/.test(ua)&&navigator.maxTouchPoints>1)
// Crash guard. A tab that a mobile browser stopped for memory is loaded again in the same tab with its sessionStorage kept, and
// without pagehide having fired. So a visit marked open at start that is still open at the next start ended in a crash.
// One failure: the lite path (the same one as without a GPU, at full pixel ratio 1). Two: also no distant terrain or skyline.
// Three: no 3D at all, a message instead of another reload. The counter belongs to the tab; "full view" or a new tab clears it.
const store=(()=>{try{const s=window.sessionStorage;s.setItem('tmoca-probe','1');return s}catch{return null}})()
const OPEN='tmoca-open',FAILED='tmoca-failures',FULL='tmoca-full'
let count=Number(store?.getItem(FAILED)??0)||0
if(phone&&store?.getItem(OPEN)==='1')count++
// ?full is taken once and removed from the address: iOS reloads a crashed tab at the same address, which would start it over.
if(/[?&]full\b/.test(location.search)){
 count=0;store?.setItem(FULL,'1')
 const u=new URL(location.href);u.searchParams.delete('full');history.replaceState(history.state,'',u.pathname+u.search+u.hash)
}
if(/[?&]lite\b/.test(location.search))count=Math.max(count,1)       // ?lite: the lighter view at once, on any phone
store?.setItem(FAILED,String(count))
export const failures=phone?count:0
store?.setItem(OPEN,'1')
addEventListener('pagehide',()=>store?.setItem(OPEN,'0'))
document.addEventListener('visibilitychange',()=>store?.setItem(OPEN,document.hidden?'0':'1'))
// A lost WebGL context on a phone is the same shortage seen early: count it and load again, one step lighter.
export function fail(){store?.setItem(FAILED,String(count+1));store?.setItem(OPEN,'0');store?.setItem(FULL,'0');location.reload()}
// Full view, asked for: the guard still steps down if it fails.
export function retry(){store?.setItem(FAILED,'0');store?.setItem(OPEN,'0');store?.setItem(FULL,'1');location.replace(location.pathname)}
// iPhone and iPad start on the lite path. In WebKit the full phone path took the GPU process to 1.4 GB and lost its context before
// the first frame (tests/webkit_memory.py), so on iOS it would begin with a crash and a reload. Full view stays one tap away.
const ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1
export const cautious=ios&&phone&&failures===0&&store?.getItem(FULL)!=='1'
// The lite path: Lambert materials, simple shadows, lighter planting and terrain. Software rasterizers, iOS, recovering phones.
export const software=cpu||failures>=1||cautious
document.body.classList.toggle('lite',software)
document.body.classList.toggle('phone',phone)
if(failures>=3){
 const fa=document.documentElement.lang!=='en',box=document.createElement('div')
 box.id='stopped'
 box.innerHTML=fa
  ?'<h1>نمای سه‌بعدی روی این دستگاه باز نشد</h1><p>مرورگر چند بار پشت سر هم به‌خاطر کمبود حافظه صفحه را بست. برای جلوگیری از بارگذاری دوباره، بازدید متوقف شد. برنامه‌های دیگر را ببندید و دوباره امتحان کنید، یا از رایانه بازدید کنید.</p><button>دوباره امتحان کنید</button>'
  :'<h1>The 3D view could not open on this device</h1><p>The browser closed the page for lack of memory several times in a row, so it stopped rather than reload again. Close other apps and try again, or visit from a computer.</p><button>Try again</button>'
 box.querySelector('button')!.onclick=retry
 document.body.append(box)
 throw new Error('TMoCA: stopped after repeated memory failures on this tab')
}
