import {restrictView,restoreView} from './visibility'
import {prepareWalk,aheadStats} from './ahead'
import {aerial} from './aerial'
import {reflectGlass} from './glazing'
import * as T from 'three'
import {scene,manager,build,art,light,late,zones,physicalGlass,caustic} from './build'
import {at,basin} from './court'
import {slots} from './art'
import {repositories,ArtworkRegistry} from './artworks/data'
import {ArtworkSlotManager,surfaces,configure} from './artworks/display'
import {ArtworkInteractionSystem} from './artworks/interact'
import {ArtworkUploadService} from './artworks/curator'
import {portraits,tend,perches} from './trees'
import {localElevation} from './geography'
import {seatPark} from './park'
import {mow,survey} from './grass'
import {season,wind} from './nature'
import {stride} from './walk'
import {tick,exposure as adapted,settings as sky,state as air,wake} from './environment'
import {flock} from './birds'
import {rainRate} from './liquids'
import {compose,dust,cinematic,grade} from './volume'
import {fall} from './rain'
import {controls,words} from './controls'
import {desktop,renderer,camera,rig,quality,grassReach,profile,localReflections,start,sun,detailed,cull,adapt,simplify,invalidate,take,sharpen,still} from './render'
import {software,preferAdaptive,phone,failures,cautious,fail,retry} from './device'
import {floor,move,clear} from './motion'
import {stops,tour} from './layout'
import {doors} from './door'
import {inspect,inspection,MODES,legend,type Mode} from './inspect'
import {annex,names as annexNames,note as annexNote,LEVELS} from './annex'
import {sound,listen} from './sound'
import {show,hide,toggle,isOpen,MOTION} from './transitions'
const $=(s:string)=>document.getElementById(s) as HTMLInputElement
let eyeY=0,en=false,look=0,pitch=0,here='1',playing=false
let leg=-1,stuck=0
// Double-tap target on the floor: walked to like a tour leg, through the same collision as the stick.
let walkTo:{x:number,z:number}|null=null
const word=(a:string,b:string)=>en?b:a
const names:Record<string,string[]>={cinemaLink:['راهروی سینماتک','Cinema passage'],air:['نمای هوایی','Aerial view'],entry:['ورودی','Entrance'],garden:['باغ','Garden'],pool:['حوض روغن','Oil pool'],ramp:['رمپ','Ramp'],link:['مسیر ارتباطی','Passage'],return:['تراز پایین','Lower hall'],court:['حیاط','Court'],terrace:['حیاط، تراز بالا','Court, upper terrace'],books:['کتاب‌فروشی','Bookshop'],library:['کتابخانه','Library'],cinema:['سینماتک','Cinema'],cafe:['کافه','Café'],'1':['سرسرای مرکزی','Atrium']}
const notes:Record<string,string[]>={
 air:['نگاه کلی به حجم‌ها و نورگیرهای قوسی. برای ورود، یک مقصد یا نقطه‌ای روی پلان را انتخاب کنید.','The volumes and curved light scoops from above. Pick a destination or a point on the plan to go inside.'],
 entry:['طراحی کامران دیبا، گشایش در ۱۳۵۶. نورگیرهای قوسی پشت سردر از بادگیرهای ایرانی الهام گرفته‌اند.','Designed by Kamran Diba, opened in 1977. The curved scoops behind the portal recall Iranian windcatchers.'],
 '1':['قلب ساختمان: چهار نورگیر بر فراز رمپی حلقوی که به حوض روغن می‌رسد.','The heart of the building: four light scoops above a spiral ramp leading to the oil pool.'],
 pool:['جایگاه اثر «ماده و ذهن» نوریوکی هاراگوچی، حوضی از روغن تیره با سطحی آینه‌وار.','Home of Noriyuki Haraguchi’s “Matter and Mind”, a basin of dark oil with a mirror surface.'],
 ramp:['شیب پیوسته‌ای که سرسرا را به پایین‌ترین تراز وصل می‌کند.','A continuous slope joining the atrium to the lowest level.'],
 court:['حیاط مجسمه: پنج تراز سنگ‌فرش که بر محوری مورب از درِ سرسرا تا گالری ۵ پایین می‌رود.','The sculpture court: five paved levels stepping down a diagonal axis from the atrium door to Gallery 5.'],
 terrace:['حوض بتنی در گوشهٔ تراز بالاست و پله‌ها از دو سوی آن پایین می‌روند.','The concrete basin marks the corner of the upper terrace; steps descend on both sides of it.'],
 '5':['سقف مشبک بتنی با چهار نورگیر، و گوشه‌ای بریده که درِ شیشه‌ای آن رو به محور حیاط باز می‌شود.','A coffered concrete ceiling with four skylights, and a cut corner whose glass door opens on the court axis.'],
 '7':['رمپ بلندی در امتداد حیاط که گالری ۶ را به گالری ۸ می‌رساند.','A long ramp beside the court, from Gallery 6 down to Gallery 8.'],
 vault:['نور از پنجره‌های بالای دیوار بر طاق‌های کناری می‌تابد. تابلوها فرضی‌اند.','Clerestory light washes the side vaults. The paintings are invented placeholders.']
}
names.cinemaLink=['دالان سینماتک','Cinema passage']
notes.cinemaLink=['اتصال پیشنهادی','Interpretive connection']
// Interpretive levels: named apart and always marked as invented.
Object.assign(names,annexNames)
for(const k of Object.keys(annexNames))notes[k]=annexNote
Object.assign(stops,{stair:[-15.3,LEVELS[0],-6.8,0],annex1:[-21,LEVELS[1],-7,Math.PI/2],annex2:[-21,LEVELS[2],-7,Math.PI/2],annex3:[-21,LEVELS[3],-7,Math.PI/2]})
function note(k:string){return notes[['2','3','4','6'].includes(k)?'vault':k]?.[+en]??''}
function name(k:string){return names[k]?.[+en]??word('گالری ','Gallery ')+k}
function translate(){
 document.documentElement.dir=en?'ltr':'rtl';document.documentElement.lang=en?'en':'fa'
 const strings={annexName:['طبقات تفسیری زیرزمین','Interpretive lower levels'],planToggle:['پلان','Plan'],title:['موزه هنرهای معاصر تهران','Tehran Museum of Contemporary Art'],enter:['شروع بازدید ←','Start the visit →'],tour:['تور خودکار','Guided walk'],cinema:['نمای سینمایی','Cinematic view'],artName:['تابلوهای فرضی','Placeholder art'],audioName:['صدا','Sound'],settings:['راهنما و تنظیمات','Controls'],dest:['مقصد','Go to'],vel:['سرعت','Speed'],sens:['حساسیت','Sensitivity'],seat:['حالت نشسته','Seated VR'],turn:['چرخش پیوسته','Smooth turn'],tele:['فقط پرش در VR','Teleport only'],compare:['تطبیق عکس','Photo overlay'],gfx:['کیفیت','Quality'],guide:['بازسازی آزمایشی · ابعاد و مسیرها تخمینی‌اند','Experimental reconstruction · Estimated dimensions and routes'],help:touch?['برای نگاه کردن انگشت را روی صفحه بکشید، با دایرهٔ پایین راه بروید، روی کف دو بار ضربه بزنید تا به آنجا بروید و برای جزئیات هر اثر روی آن ضربه بزنید.','Drag to look · walk with the ring at the bottom · double-tap the floor to go there · tap a work for its details']:['حرکت با WASD یا فلش، دویدن با Shift، نگاه با ماوس یا لمس، آزادسازی با Esc، پلان با P، تور با T، تنظیمات با M و مقایسه با C','WASD or arrows to walk · Shift to run · drag to look · Esc releases mouse · P plan · T tour · M menu · C compare'],note:['شماره‌گذاری و مکان خدمات قطعی نیست. تابلوها ساختگی‌اند و آثار موزه را نشان نمی‌دهند. VR به هدست سازگار نیاز دارد.','Room numbering and amenities are approximate. Paintings are invented, not collection works. VR requires compatible hardware.']}
 for(const [k,v] of Object.entries(strings))$(k).textContent=v[+en]
 atlas.translate()
 $('lang').textContent=en?'فا':'EN';label();words(en);enterText();hint()
 if(shelf){shelf.english=en;shelf.plaques();invalidate()}if(works){works.english=en;if(works.open)works.show(works.open)}
 $('where').innerHTML=['air',...Object.keys(stops)].map(k=>'<option value="'+k+'">'+name(k)+'</option>').join('')
}
function label(){$('loc').textContent=name(here)+word(' · تخمینی',' · estimated');$('about').textContent=note(here)}
const cinema={on:false,t:0,shot:0,hold:false}
function go(k:string){
 if(cinema.on)cut(false)
 leg=-1;invalidate();document.body.classList.remove('touring')
 const [x,y,z,a]=k==='air'?[38,27,41,.82]:stops[k];velocity.set(0,0,0);rig.position.set(x,y,z);eyeY=y;look=a;pitch=k==='1'?.02:k==='air'?-.5:k==='entry'?.05:0;here=k;label()
 hide($('menu'));hide($('ref'));$('photo').value='0'
}
// Close-range views for judging materials: no walking limits, no interface.
function view(x:number,y:number,z:number,turn:number,tilt:number){leg=-1;velocity.set(0,0,0);rig.position.set(x,y-desktop.eye,z);eyeY=y-desktop.eye;look=turn;pitch=tilt;here='garden';label();invalidate()}
function play(){
 playing=true;sound($('audio').checked);document.body.classList.add('play');hide($('menu'));teach()
 if(matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock()?.catch(()=>{})
}
// Touch screens: a short note on the gestures at the first start, gone after the first use or ten seconds; kept as read per browser.
const touch=matchMedia('(pointer:coarse)').matches
const gesture=document.createElement('div');gesture.id='gesture';gesture.hidden=true;document.body.append(gesture)
let shown=false
function hint(){gesture.innerHTML=word('<b>انگشت را بکشید</b> تا نگاه کنید · <b>دایره</b> برای راه رفتن · <b>دو ضربه</b> روی کف برای رفتن به آنجا · <b>یک ضربه</b> روی اثر برای جزئیات','<b>Drag</b> to look · <b>the ring</b> to walk · <b>double-tap</b> the floor to go there · <b>tap</b> a work for details')}
function seen(_kind:string){if(!shown)return;shown=false;gesture.hidden=true;try{localStorage.setItem('tmoca-gestures','1')}catch{}}
function teach(){
 let read=false;try{read=localStorage.getItem('tmoca-gestures')==='1'}catch{}
 if(!touch||read||shown)return
 shown=true;hint();gesture.hidden=false;setTimeout(()=>seen('time'),10000)
}
function menu(){document.exitPointerLock?.();toggle($('menu'));$('where').value=here}
$('settings').onclick=menu;$('lang').onclick=()=>{en=!en;translate()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
// iPhone Safari has no element fullscreen: the button would do nothing there.
$('full').hidden=!document.fullscreenEnabled
// Overlays are placed from the measured header and footer, which change height with the language, the width and the visit state.
{
 const root=document.documentElement.style,head=document.querySelector('header')!,foot=document.querySelector('footer')!
 const measure=()=>{root.setProperty('--head',head.offsetHeight+'px');root.setProperty('--foot',foot.offsetHeight+'px')}
 new ResizeObserver(measure).observe(head);new ResizeObserver(measure).observe(foot);measure()
}
// A phone that lost its page here before gets the lighter view, and says so (src/device.ts).
if(phone&&(failures>=1||cautious)){
 const bar=document.createElement('div');bar.id='lighter';bar.setAttribute('role','status')
 const draw=()=>{bar.dir=en?'ltr':'rtl';bar.innerHTML='<span>'+(cautious?word('نمای سبک‌تر برای آیفون و آی‌پد: نمای کامل بیش از حافظهٔ مجاز سافاری لازم دارد.','Lighter view for iPhone and iPad: the full view needs more memory than Safari allows a page.'):word('نمای سبک‌تر: نمای کامل روی این گوشی حافظه کم آورد.','Lighter view: the full view ran out of memory on this phone.'))+'</span><button id="tryFull"></button><button id="dismiss" aria-label="'+word('بستن','Close')+'">×</button>';bar.querySelector('#tryFull')!.textContent=word('نمای کامل','Full view');(bar.querySelector('#tryFull') as HTMLButtonElement).onclick=retry;(bar.querySelector('#dismiss') as HTMLButtonElement).onclick=()=>bar.remove()}
 // A row of the header, so that the plan, the menu and the map button, placed from the header's height, stay clear of it.
 draw();document.querySelector('header')!.append(bar);$('lang').addEventListener('click',()=>bar.isConnected&&draw())
}
// iOS drops the WebGL context under memory pressure; the textures cannot come back on a phone (build.ts), so load again, lighter.
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(phone)fail()})
$('where').onchange=()=>go($('where').value)
const graphics=$('quality') as unknown as HTMLSelectElement
const lensToggle=$('cinematic') as HTMLInputElement
lensToggle.disabled=software
lensToggle.onchange=()=>{cinematic.value=lensToggle.checked&&!software;invalidate()}
graphics.selectedIndex=software?2:phone||innerWidth<750?2:preferAdaptive?5:1;graphics.onchange=()=>quality(graphics.selectedIndex)
$('enter').onclick=play
$('cinema').onclick=()=>cinema.on?cut():action()
$('tour').onclick=()=>{if(cinema.on)cut();if(leg>=0){leg=-1;document.body.classList.remove('touring');return}sound($('audio').checked);go('1');leg=0;stuck=0;playing=true;document.body.classList.add('play','touring')}
$('audio').onchange=()=>sound($('audio').checked)
$('vr').addEventListener('click',()=>sound($('audio').checked))
$('art').onchange=()=>{art.visible=$('art').checked;invalidate()}
$('annexOn').onchange=()=>{annex.on=$('annexOn').checked;if(!annex.on&&(here==='stair'||here.startsWith('annex')))go('9');invalidate()}
const keys=new Set<string>(),velocity=new T.Vector3(),stick=new T.Vector2()
window.onkeydown=e=>{
 if((e.target as HTMLElement).matches('select,input'))return
 if(e.code==='KeyB'&&!e.repeat){
  e.preventDefault();if(atlas.active)atlas.cancel();else atlas.toggle.click()
  return
 }
 if(atlas.active)return
 keys.add(e.code);if(e.repeat)return
 if(/^(Arrow|Key[WASD]$)/.test(e.code))halt()
 if(e.code==='KeyT')$('tour').click()
 if(e.code==='KeyV')$('cinema').click()
 if(e.code==='Space'&&cinema.on){cinema.hold=!cinema.hold;e.preventDefault()}
 if(e.code==='KeyM')menu()
 if((e.code==='KeyE'||e.code==='Enter')&&works?.activate())document.exitPointerLock?.()
 if(e.code==='Escape')works?.close()
 if(e.code==='KeyP')$('planToggle').click()
 if(e.code==='KeyC'){
 if(isOpen($('ref')))hide($('ref'))
 else{$('photo').value='15';$('photo').dispatchEvent(new Event('change'))}
 }
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();stick.set(0,0)}
const halt=()=>{leg=-1;walkTo=null;document.body.classList.remove('touring');if(cinema.on)cut()}
// Works on the walls: slots from the building, content from public/artworks and the curator's edits.
let works:ArtworkInteractionSystem|null=null,shelf:ArtworkSlotManager|null=null,pointerMoved=false
const pointer=new T.Vector2(),aimRay=new T.Raycaster()
async function museumWorks(){
 const r=await repositories(),registry=new ArtworkRegistry(r.served,r.edits);await registry.refresh()
 configure(renderer);surfaces(zones)
 shelf=new ArtworkSlotManager(registry,slots);shelf.english=en;shelf.onChange=invalidate;shelf.setLight(light.map);art.add(shelf.root)
 await shelf.build()
 works=new ArtworkInteractionSystem(shelf,camera,scene);works.english=en
 if(r.curator&&r.edits?.writable){const up=new ArtworkUploadService(registry,r.edits,shelf,r.remote),w=works;w.onEdit=id=>{w.close();up.edit(id)}}
 xrPick.fn=(o,d)=>{const t=works!.cast(o,d);if(!t)return false;works!.showWorld(t.slot,camera.getWorldPosition(new T.Vector3()));return true}
 shelf.cull(rig.position);Object.assign(window,{works,shelf,registry});invalidate()
}
let dragging=false
const down={x:0,y:0,t:0},touchAt={x:0,y:0,id:-1}
renderer.domElement.onpointerdown=e=>{
 if(isOpen($('menu'))){hide($('menu'));return}
 down.x=touchAt.x=e.clientX;down.y=touchAt.y=e.clientY;touchAt.id=e.pointerId;down.t=performance.now()
 // With the view locked to the mouse, a click opens whatever is in the middle of the screen.
 if(document.pointerLockElement&&works?.focus){works.activate();document.exitPointerLock();return}
 halt();dragging=true;renderer.domElement.setPointerCapture(e.pointerId)
 if(playing&&e.pointerType==='mouse'&&!document.pointerLockElement)play()
}
renderer.domElement.onpointercancel=()=>dragging=false
// A short tap or click without dragging selects the work or plaque under it.
// A second tap within 350 ms and 40 px of the first, on the floor and nothing else, walks there.
const tapped={t:-1e9,x:0,y:0}
renderer.domElement.onpointerup=e=>{
 dragging=false
 if(document.pointerLockElement||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6||performance.now()-down.t>450)return
 const b=renderer.domElement.getBoundingClientRect(),ndc=new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),r=new T.Raycaster()
 r.setFromCamera(ndc,camera);const t=works?.cast(r.ray.origin,r.ray.direction);if(t){works!.activate(t);tapped.t=-1e9;return}
 const now=performance.now(),second=now-tapped.t<350&&Math.hypot(e.clientX-tapped.x,e.clientY-tapped.y)<40
 Object.assign(tapped,{t:second?-1e9:now,x:e.clientX,y:e.clientY})
 if(!second||!playing||here==='air'||e.pointerType==='mouse')return
 const o=r.ray.origin,d=r.ray.direction,k=(rig.position.y-o.y)/d.y
 if(!(d.y<-.02&&k>0&&k<30))return
 const x=o.x+d.x*k,z=o.z+d.z*k,g=floor(x,z,rig.position.y)
 if(g&&Math.abs(g.y-rig.position.y)<.6&&clear(x,z,g.y)){leg=-1;document.body.classList.remove('touring');walkTo={x,z};stuck=0;seen('tap')}
}
renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);pointerMoved=true})
document.onpointermove=e=>{
 if(!document.pointerLockElement&&(!dragging||e.target!==renderer.domElement))return
 const gain=+$('sensitivity').value*(e.pointerType==='touch'?.005:.002)
 // Touch and pen: movementX/Y is not dependable for them on every mobile browser, so the step is measured from the last position.
 const own=e.pointerType!=='mouse'&&!document.pointerLockElement
 if(own&&e.pointerId!==touchAt.id)return
 const dx=own?e.clientX-touchAt.x:e.movementX,dy=own?e.clientY-touchAt.y:e.movementY
 touchAt.x=e.clientX;touchAt.y=e.clientY
 look-=dx*gain;pitch=T.MathUtils.clamp(pitch-dy*gain,-1.49,1.49)
 if(own&&Math.abs(dx)+Math.abs(dy)>0)seen('drag')
}
$('stick').onpointerdown=e=>{halt();$('stick').setPointerCapture(e.pointerId)}
// The knob follows the thumb, up to the edge of the ring.
const knob=(x:number,y:number)=>{$('stick').style.setProperty('--x',x*30+'px');$('stick').style.setProperty('--y',y*30+'px')}
$('stick').onpointermove=e=>{if(!$('stick').hasPointerCapture(e.pointerId))return;stick.set(e.offsetX-46,e.offsetY-46).divideScalar(40).clampLength(0,1);knob(stick.x,stick.y);seen('stick')}
$('stick').onpointerup=$('stick').onpointercancel=()=>{stick.set(0,0);knob(0,0)}
$('photo').onchange=()=>{
 const id=+$('photo').value
 if(!id){hide($('ref'));return}
 go(({15:'1',22:'entry',114:'pool',9501:'5'} as Record<number,string>)[id])
 if(id===15){rig.position.set(-10.8,0,-1.65);look=-1.72;pitch=-.18}
 if(id===22){rig.position.set(24.4,0,24.4);look=.785;pitch=.2}
 if(id===9501)rig.position.z+=1.4
 $('ref').src='ref'+id+'.jpg';show($('ref'))
}
// The start button says how far loading has come and waits for it.
let loaded=0
const enterText=()=>{const b=$('enter') as HTMLButtonElement;b.disabled=loaded<1;b.textContent=loaded<1?word('در حال بارگذاری… ','Loading… ')+Math.round(loaded*100).toLocaleString(en?'en':'fa')+(en?'%':'٪'):word('شروع بازدید ←','Start the visit →')}
manager.onProgress=(_,a,b)=>{$('meter').style.width=100*a/b+'%';loaded=Math.min(.99,a/b);enterText()}
manager.onLoad=()=>{
 loaded=1;enterText()
 hide($('meter'),MOTION.cover);if(!scene.getObjectByName('Planting'))return
 seatPark(localElevation())
 portraits(renderer,light);if(!software)survey(renderer,scene,m=>m.name==='grass'||m.name==='terrain');ready=true;atlas.toggle.disabled=false;tend(rig.position);renderer.shadowMap.needsUpdate=true;invalidate()
}
late.run=simplify
let ready=false
// Diagnostic views for the team, not for visitors.
if(/[?&](inspect|curator)\b/.test(location.search)){
 const row=document.createElement('label'),pick=document.createElement('select'),key=document.createElement('div')
 row.innerHTML='<span>Inspection</span>';pick.innerHTML=MODES.map(m=>`<option>${m}</option>`).join('');row.append(pick);$('menu').prepend(row)
 key.id='legend';key.style.cssText='position:fixed;left:2vw;bottom:2vh;font:12px Arial;background:#000a;padding:6px 10px;border-radius:3px;pointer-events:none';document.body.append(key)
 pick.onchange=()=>{inspect(scene,pick.value as Mode,light.map,sun);key.innerHTML=legend().map(([n,c])=>`<div><b style="color:${c}">■</b> ${n}</div>`).join('');key.hidden=!key.innerHTML;invalidate()}
 key.hidden=true;Object.assign(window,{inspect:(m:Mode)=>{pick.value=m;pick.dispatchEvent(new Event('change'))}})
}
const atlas=aerial(name,()=>en,()=>{
 leg=-1;keys.clear();stick.set(0,0);velocity.set(0,0,0);dragging=false
 document.body.classList.remove('touring')
 hide($('menu'));hide(plan);hide($('ref'))
 works?.close()
},key=>{
 go(key);playing=true;document.body.classList.add('play')
 renderer.toneMappingExposure=adapted(key,outside())
},invalidate)
atlas.toggle.disabled=true
atlas.toggle.onclick=()=>{
 if(renderer.xr.isPresenting||cinema.on)return
 atlas.open(rig.position,look,here==='air'?here:floor(rig.position.x,rig.position.z,rig.position.y)?.id??here)
}
build();void museumWorks();simplify();start();translate();controls(()=>{wake(false);invalidate()},view);go('entry');quality(graphics.selectedIndex)
$('ref').src='ref15.jpg'
// Eyes adapt gently between daylight and the galleries.
const outside=()=>['entry','garden','court','terrace','air'].includes(here)&&!(here==='entry'&&(rig.position.x+rig.position.z)*Math.SQRT1_2<24.2)
let fresh=true,drawnIn=NaN
let last=performance.now(),frame=0
const step=(...s:string[])=>+s.some(k=>keys.has(k))
const plan=$('plan')
$('planToggle').onclick=()=>toggle(plan)
// Jump to the walkable point under the click, at whichever level exists there.
plan.onclick=e=>{
 const b=plan.getBoundingClientRect(),x=((e.clientX-b.left)/b.width*1120-800)/8.8,z=((e.clientY-b.top)/b.height*900-250)/8.8
 for(const y of [0,-.6,-1.2,-1.8,-2.4,-2.9,-3.5,-4]){
 const g=floor(x,z,y)
 if(g&&clear(x,z,g.y)){halt();velocity.set(0,0,0);rig.position.set(x,g.y,z);eyeY=g.y;pitch=0;here=g.id;label();invalidate();return}
 }
}
const face=(x:number,z:number,rate:number)=>{const d=Math.atan2(-x,-z)-look;look+=Math.atan2(Math.sin(d),Math.cos(d))*rate}
function walkTour(dt:number){
 const p=rig.position,[x,z]=tour[leg],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
 if(d<.35){if(++leg>=tour.length){halt();go('1')}return}
 const [ax,az]=tour[Math.min(tour.length-1,leg+(leg>12&&leg<164?9:0))],s=Math.min(d,dt*1.9),ox=p.x,oz=p.z
 face(ax-p.x,az-p.z,1-Math.exp(-dt*2.2));pitch*=Math.exp(-dt*2.45)
 move(p,dx/d*s,dz/d*s)
 stuck=Math.hypot(p.x-ox,p.z-oz)<s*.2?stuck+dt:0
 if(stuck>2)halt()
}

function walkGoal(dt:number){
 const p=rig.position,dx=walkTo!.x-p.x,dz=walkTo!.z-p.z,d=Math.hypot(dx,dz)
 if(d<.3){walkTo=null;return}
 const s=Math.min(d,dt*+$('speed').value),ox=p.x,oz=p.z
 face(dx,dz,1-Math.exp(-dt*3));move(p,dx/d*s,dz/d*s)
 stuck=Math.hypot(p.x-ox,p.z-oz)<s*.2?stuck+dt:0
 if(stuck>.8)walkTo=null
 invalidate()
}
function movedFloor(y:number,target:number,dt:number){return Math.abs(y-target)>.32?target:T.MathUtils.damp(y,target,15,dt)}
let restAt=0
// Last drawn pose, rounded to 0.1 mm and 0.0001 rad; compared as numbers to keep strings out of the frame loop.
const pose=new Float64Array(6).fill(NaN),posed=new Float64Array(6)
const walkDir=new T.Vector3(),upAxis=new T.Vector3(0,1,0),headAt=new T.Vector3()
const windy=new Set(['pool','1','ramp','court','entry','terrace','garden','air']),openRooms=new Set(['court','terrace','5','cafe']),plantRooms=new Set(['entry','garden','air'])
let again=false,lastLeafShadow=-Infinity
const still0=new T.Vector3(0,0,-1),trail=new T.Vector3(),trail2=new T.Vector3()
const stats={ahead:aheadStats,ratio:1,frames:[] as number[],calls:0,tris:0}
Object.assign(window,{environment:{settings:sky,state:air,wake},tune:{adapted,dust},exposureNow:()=>renderer.toneMappingExposure,renderer,camera,scene,go,rig,stats,move,floor,stops,pose:(x:number,y:number,z:number,a:number,t:number)=>{leg=-1;velocity.set(0,0,0);rig.position.set(x,y,z);eyeY=y;look=a;pitch=t;const g=floor(x,z,y);if(g){here=g.id;label()}invalidate()}})
// Cinematic view: eight slow shots through the places the photographs return to most, with a fade between them, 2.39:1 bars and the
// grade of src/volume.ts. Camera positions are chosen for the picture, not taken from any photograph; any input hands control back.
type Shot={id:string,path?:(k:number)=>number[][],from:number[],to:number[],aim:number[],aimTo:number[],s:number}
const [bx,bz]=at([basin.u,basin.v])
const shots:Shot[]=[
 {id:'entry',from:[62,15,64],to:[36,4.5,39],aim:[2,5,2],aimTo:[10,4,10],s:12},
 {id:'entry',from:[31,1.05,27.5],to:[26.2,1.45,23.4],aim:[16,2.2,13.5],aimTo:[14,2.6,11],s:9},
 {id:'1',from:[-11,1.62,-2.5],to:[-10.4,1.7,-.8],aim:[0,-.4,-.6],aimTo:[0,5.5,.4],s:11},
 {id:'ramp',s:17,from:[],to:[],aim:[],aimTo:[],path:k=>{
  const theta=.18+5.9*k,y=desktop.eye-4*theta/(2*Math.PI)
  return [[-7.4*Math.cos(theta),y,-7.4*Math.sin(theta)],[-5*Math.cos(theta+.7),y-.7,-5*Math.sin(theta+.7)]]
 }},
 {id:'pool',from:[-4.6,-1.95,6.1],to:[-7.2,-2.3,2.6],aim:[.3,-3.8,-.2],aimTo:[-.2,-3.8,.3],s:10},
 {id:'terrace',from:[bx-2.3,1.8,bz-1.9],to:[bx-1.7,1.8,bz+2.1],aim:[bx+.3,.1,bz+.1],aimTo:[bx+.6,.1,bz-.3],s:10},
 {id:'garden',from:[31,1.4,12],to:[38,1.9,1],aim:[42,9,6],aimTo:[46,11,-2],s:12},
 {id:'garden',s:8,from:[38,2,1],to:[39,2,0],aim:[46,11,-2],aimTo:[46,10,-2],path:k=>{
  if(!perches.length)return []
  const {point:tip,outward}=perches[3%perches.length]
  const side=.84-.26*k
  return [[tip.x+outward.x*1.75-outward.z*side,tip.y+.55,tip.z+outward.z*1.75+outward.x*side],
   [tip.x,tip.y+.18,tip.z]]
 }}
]
// Space holds the frame: the film, wind and birds stop and nothing is redrawn.
const ease=(t:number)=>t*t*(3-2*t),mixed=(a:number[],b:number[],t:number)=>a.map((v,i)=>v+(b[i]-v)*t)
const fade=document.createElement('div');fade.id='fade';document.body.append(fade)
function action(){if(renderer.xr.isPresenting)return;halt();sound($('audio').checked);playing=true;cinema.on=true;cinema.t=0;cinema.shot=0;grade.value=1;document.body.classList.add('play','cinema');$('menu').hidden=true}
function cut(reset=true){cinema.on=cinema.hold=false;grade.value=0;document.body.classList.remove('cinema');fade.style.opacity='0';if(reset)go('entry')}
function film(dt:number){
 const s=shots[cinema.shot];cinema.t+=dt
 if(cinema.t>s.s){cinema.t=0;cinema.shot=(cinema.shot+1)%shots.length;return film(0)}
 const k=ease(Math.min(1,cinema.t/s.s)),path=s.path?.(k)
 const p=path?.[0]??mixed(s.from,s.to,k),a=path?.[1]??mixed(s.aim,s.aimTo,k),dx=a[0]-p[0],dy=a[1]-p[1],dz=a[2]-p[2]
 fade.style.opacity=String(Math.max(0,1-cinema.t/.9,1-(s.s-cinema.t)/.9))
 if(here!==s.id){here=s.id;label()}
 rig.position.set(p[0],p[1]-desktop.eye,p[2]);eyeY=rig.position.y;look=Math.atan2(-dx,-dz);pitch=Math.atan2(dy,Math.hypot(dx,dz))
 camera.position.set(0,desktop.eye,0);camera.rotation.set(pitch,look,0);velocity.set(0,0,0)
}
renderer.xr.addEventListener('sessionstart',()=>{if(cinema.on)cut()})
Object.assign(window,{cinema,shots})
const oil=scene.getObjectByName('oil')!
let planting:T.Object3D|undefined
renderer.setAnimationLoop(()=>{
 if(atlas.active){
  last=performance.now()
  if(atlas.draw(last,overhead=>{
   const exposure=renderer.toneMappingExposure,shadows=renderer.shadowMap.needsUpdate
   planting??=scene.getObjectByName('Planting')
   const plants=planting,shown=plants?.visible
   const mirror=oil.visible
   try{
    renderer.toneMappingExposure=adapted('air',true);renderer.shadowMap.needsUpdate=false
    oil.visible=false;cull(true)
    if(plants){plants.visible=true;tend(overhead.position)}
    if(!software)mow(0,0,0)
    renderer.render(scene,overhead)
   }finally{
    if(plants)plants.visible=!!shown
    oil.visible=mirror;renderer.shadowMap.needsUpdate=shadows;renderer.toneMappingExposure=exposure
   }
  }))return
 }
 if(cinema.hold&&!renderer.xr.isPresenting){last=performance.now();return}
 oil.visible=detailed()&&Math.hypot(rig.position.x,rig.position.z)<10.3
 const now=performance.now(),dt=Math.min(.2,(now-last)/1000)
 if(frame>4){stats.frames.push(now-last);if(stats.frames.length>600)stats.frames.shift()}
 const gap=now-last;last=now
 if(cinema.on&&!renderer.xr.isPresenting){film(dt);invalidate()}else if(renderer.xr.isPresenting)updateXR(dt);else{
 const dir=walkDir.set(step('KeyD','ArrowRight')-step('KeyA','ArrowLeft')+stick.x,0,step('KeyS','ArrowDown')-step('KeyW','ArrowUp')+stick.y).clampLength(0,1).applyAxisAngle(upAxis,look)
 if(leg>=0)walkTour(dt);else if(walkTo)walkGoal(dt)
 // Speeding up takes about a tenth of a second; stopping is quicker (src/walk.ts, checked at 30 to 144 Hz by tests/motion.mjs).
 dir.multiplyScalar(+$('speed').value*(keys.has('ShiftLeft')||keys.has('ShiftRight')?2.2:1));stride(velocity,dir.x,dir.z,dt)
 if(here!=='air')move(rig.position,velocity.x*dt,velocity.z*dt)
 eyeY=movedFloor(eyeY,rig.position.y,dt);camera.position.set(0,desktop.eye+eyeY-rig.position.y+atlas.height(now),0);camera.rotation.set(pitch,look,0)
 }
 if(doors(renderer.xr.isPresenting?camera.getWorldPosition(headAt).setY(rig.position.y):rig.position,dt))invalidate()
 const news=tick(dt,detailed());if(news){if(news>1)renderer.shadowMap.needsUpdate=true;invalidate()}
 const leafy=Math.round(season.value.x*8)*1009+Math.round(season.value.y*8);if(ready&&leafy!==drawnIn){drawnIn=leafy;portraits(renderer,light)}
 // Dilating takes longer than closing. The first frame starts adapted.
 const goal=Math.log(adapted(here,outside())),held=Math.log(renderer.toneMappingExposure),drift=goal-held
 if(fresh&&frame>1){fresh=false;renderer.toneMappingExposure=Math.exp(goal);invalidate()}
 else if(Math.abs(drift)>.003){renderer.toneMappingExposure=Math.exp(held+drift*(1-Math.exp(-dt*(drift<0?2.6:1.3))));invalidate()}
 if(frame++%12===0){
 const p=rig.position
 if(!plan.hidden){
 const marker=$('dot');marker.style.left=(800+p.x*8.8)/11.2+'%';marker.style.top=(250+p.z*8.8)/9+'%'
 marker.style.transform='translate(-50%,-50%) rotate('+(-look)+'rad)'
 }
 if(here!=='air'&&!cinema.on){const id=floor(p.x,p.z,p.y)?.id??here;if(id!==here){here=id;label();invalidate()}}
 }
 listen(here,Math.hypot(rig.position.x-trail.x,rig.position.z-trail.z),dt);trail.copy(rig.position)
 // A still scene needs no redraw; this keeps CPU-only machines and batteries idle.
 posed[0]=rig.position.x;posed[1]=rig.position.y;posed[2]=rig.position.z;posed[3]=eyeY;posed[4]=look;posed[5]=pitch
 let moved=false
 for(let i=0;i<6;i++){const r=Math.round(posed[i]*1e4);if(r!==pose[i]){pose[i]=r;moved=true}}
 if(moved)restAt=now
 const changed=sharpen(!moved&&now-restAt>350)
 if(ready&&flock(scene,camera,dt,detailed(),outside(),cinema.on&&cinema.shot===shots.length-1))invalidate()
 rainRate.value=Math.min(1,air.weather.rain*.5)
 if(detailed()&&windy.has(here)&&now-wind.value.w*1000>40){
  wind.value.w=now/1000;invalidate()
  // Sun pose can stay constant for minutes while the crowns move.
  if(outside()&&air.sun.el>0&&air.weather.wind>.1&&now-lastLeafShadow>125){
   renderer.shadowMap.needsUpdate=true
   lastLeafShadow=now
  }
 }
 caustic.value=(1-air.night)*air.blocked*Math.sqrt(Math.max(0,air.direction.y))
 if(works&&shelf&&!renderer.xr.isPresenting&&(moved||pointerMoved)){
  if(frame%10===0||moved)shelf.cull(rig.position)
  rig.updateMatrixWorld(true)                                                   // after a jump the matrices still hold the last frame
  aimRay.setFromCamera(document.pointerLockElement||!pointerMoved||!matchMedia('(pointer:fine)').matches?new T.Vector2():pointer,camera)
  if(works.update(aimRay.ray.origin,aimRay.ray.direction))invalidate();pointerMoved=false
 }
 if(!renderer.xr.isPresenting&&!moved&&!changed&&!take())return
 if(moved)adapt(gap)
 const open=openRooms.has(here)||here==='3'&&rig.position.y<-1.4||here==='1'&&rig.position.z-rig.position.x>14
 planting??=scene.getObjectByName('Planting')
 if(ready){if(renderer.shadowMap.needsUpdate){tend(rig.position);again=true}else if(renderer.xr.isPresenting)tend(rig.position,still0,Math.PI);else{tend(rig.position,camera.getWorldDirection(trail2),Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.hypot(1,camera.aspect)));if(again){again=false;invalidate()}}
 if(!software)mow(rig.position.x,rig.position.z,grassReach())}
 if(ready)reflectGlass(renderer,scene,physicalGlass,localReflections()?(outside()?'entry':'atrium'):'',()=>{
  // A cube sees all six directions, including behind the visitor.
  cull(true)
  if(planting)planting.visible=true
  tend(rig.position)
  again=true
 })
 if(planting)planting.visible=open||plantRooms.has(here)
 cull(here==='air',open)
 const wet=air.weather.snow>.05?2:air.weather.rain>.05?1:0;if(fall(scene,camera.getWorldPosition(trail2),wet&&detailed()&&outside()?wet:0,air.sky))invalidate()
 stats.ratio=renderer.getPixelRatio()
 draw()
 if(atlas.active){atlas.painted();invalidate()}
 else if(ready&&!renderer.xr.isPresenting&&!cinema.on&&here!=='air')prepareWalk(now,rig.position,look,velocity)
})
function draw(){
 if(detailed()&&inspection.mode==='off')[stats.calls,stats.tris]=compose(renderer,scene,camera,sun,outside(),profile!==1,here)
 else{
  const restrict=profile===5&&!renderer.xr.isPresenting&&!renderer.shadowMap.needsUpdate&&inspection.mode==='off'&&ready
  try{
   if(restrict)restrictView(camera,zones,art.visible?shelf?.shown.values():undefined)
   renderer.render(scene,camera);stats.calls=renderer.info.render.calls;stats.tris=renderer.info.render.triangles
  }finally{if(restrict)restoreView()}
 }
}
// Reference stills for validation: still(3840,2160) returns a PNG or JPEG data URL of the current view.
Object.assign(window,{still:(w:number,h:number,type='image/png',side=4096)=>{const s=still(w,h,draw,side);return {url:s.canvas.toDataURL(type,.96),tiles:s.tiles,tile:s.tile}}})
import {setupXR,updateXR,xrPick} from './xr'
setupXR()
