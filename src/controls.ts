import {civil,instant} from './astro'
import {moment,settings,state,type Mode} from './environment'
import {land,type Snow} from './terrain'
// Menu for time, weather and lamps. Every change says whether what is shown is live or simulated.
const $=(s:string)=>document.getElementById(s) as HTMLInputElement,pad=(n:number)=>String(Math.floor(n)).padStart(2,'0')
let en=false
const w=(a:string,b:string)=>en?b:a,fill=(id:string,list:[string,string,string][])=>{const e=$(id),v=e.value;e.innerHTML=list.map(([k,a,b])=>`<option value="${k}">${w(a,b)}</option>`).join('');if(v)e.value=v}
const sky:[string,string,string][]=[['crystal','بسیار صاف (هدف تنظیمی)','Crystal clear (configured target)'],['live','زنده','Live'],['clear','صاف','Clear'],['scattered','نیمه‌ابری','Scattered clouds'],['overcast','ابری','Overcast'],['haze','غبارآلود','Haze'],['rain','باران','Rain'],['snow','برف','Snow']]
// Position, then where to look, for judging materials from arm's length. Entrance axis coordinates: t out from the door, s to the right.
const places:[string,string,string,number[]][]=[['bark','پوست چنار','Plane bark',[48.6,9.3,1.5,49.35,8.7,1.45]],['leaves','برگ‌ها','Leaves',[33,4.2,3.4,34.5,6.4,4.4]],['lawn','چمن','Lawn',[36,9,.42,37,10,.02]],['asphalt','آسفالت و خط','Asphalt and paint',[52.6,-3,.9,53.5,-2.2,-.14]],['kerb','جدول و پیاده‌رو','Kerb and paving',[48.9,-14,.9,50.1,-15,0]],['rubble','دیوار سنگی','Rubble wall',[19.6,13.6,1.6,17.6,11.6,1.2]],['town','نمای روبه‌رو','Building opposite',[66,78,1.7,76,82,6]]]
export function words(english:boolean){
 en=english
 for(const [k,a,b] of [['skyTitle','زمان و آسمان تهران','Time and sky over Tehran'],['timeName','زمان','Time'],['dateName','تاریخ','Date'],['hourName','ساعت تهران','Tehran hour'],['momentName','لحظه','Moment'],['rateName','شتاب','Speed-up'],['weatherName','هوا','Weather'],['snowName','برف کوه‌ها','Mountain snow'],['lampsName','چراغ‌های موزه','Museum lamps'],['starsName','نمایش آسمان بی‌آلودگی','Clear-sky astronomy showcase'],['closeName','بازبینی از نزدیک','Close-range inspection']])$(k).textContent=w(a,b)
 fill('time',[['live','زندهٔ تهران','Live Tehran time'],['manual','دستی','Manual'],['fast','شتاب‌دار','Accelerated']]);fill('weather',sky);$('weather').value=settings.weather;fill('snowMode',[['seasonal','بر پایهٔ فصل','Seasonal'],['summer','تابستان صاف','Clear summer'],['winter','زمستان صاف','Clear winter'],['showcase','نمایش برف','Snow showcase']]);$('snowMode').value=land.snow;fill('lamps',[['auto','برنامهٔ ساعت بازدید','Opening hours'],['on','روشن','On'],['off','خاموش','Off']])
 fill('moment',[['','—','—'],['sunrise','طلوع','Sunrise'],['noon','ظهر خورشیدی','Solar noon'],['golden','ساعت طلایی','Golden hour'],['sunset','غروب','Sunset'],['dusk','گرگ‌ومیش','Dusk'],['night','شب','Night']]);fill('close',[['','—','—'],...places.map(p=>p.slice(0,3) as [string,string,string])]);show()
}
export function controls(changed:()=>void,view:(x:number,y:number,z:number,turn:number,tilt:number)=>void){
 const apply=()=>{$('manual').hidden=settings.mode!=='manual';$('rateRow').hidden=settings.mode!=='fast';sync();show();changed()}
 const set=()=>{const [y,m,d]=$('date').value.split('-').map(Number);if(!y||!m||!d)return;settings.ms=instant(y,m,d,+$('hour').value);$('moment').value='';show();changed()}
 $('time').onchange=()=>{settings.mode=$('time').value as Mode;if(settings.mode==='live')settings.ms=Date.now();apply()}
 $('date').onchange=set;$('hour').oninput=set
 $('moment').onchange=()=>{if($('moment').value){settings.ms=moment($('moment').value);const keep=$('moment').value;apply();$('moment').value=keep}}
 $('rate').onchange=()=>{settings.rate=+$('rate').value}
 $('weather').onchange=()=>{settings.weather=$('weather').value;show();changed()}
 $('snowMode').onchange=()=>{land.snow=$('snowMode').value as Snow;changed()}
 $('lamps').onchange=()=>{settings.lights=$('lamps').value as 'auto';changed()}
 $('showcase').onchange=()=>{settings.showcase=$('showcase').checked;show();changed()}
 $('close').onchange=()=>{const p=places.find(p=>p[0]===$('close').value);if(!p)return;const q=Math.SQRT1_2,[t,s,y,u,v,h]=p[3],x=(t+s)*q,z=(t-s)*q,dx=(u+v)*q-x,dz=(u-v)*q-z;$('menu').hidden=true;view(x,y,z,Math.atan2(-dx,-dz),Math.atan2(h-y,Math.hypot(dx,dz)))}
 sync();setInterval(()=>{if(!$('menu').hidden)show()},1000)
}
function sync(){const c=civil(settings.ms);$('date').value=`${c.year}-${pad(c.month)}-${pad(c.day)}`;$('hour').value=String(c.hour)}
function show(){
 const c=civil(settings.ms),r=state.report,live=settings.mode==='live',o=c.offset
 const local=new Intl.DateTimeFormat(en?'en-GB':'fa-IR',{timeZone:'Asia/Tehran',dateStyle:'medium',timeStyle:'short'}).format(settings.ms)
 $('clock').textContent=`${local} (UTC${o<0?'-':'+'}${pad(Math.abs(o)/60)}:${pad(Math.abs(o)%60)}) · ${live?w('زنده','live'):w('شبیه‌سازی','simulated')} · ${w('ارتفاع خورشید','sun')} ${state.sun.el.toFixed(0)}° · ${w('ماه','moon')} ${Math.round(state.moon.fraction*100)}%`
 const manual=settings.showcase||settings.weather!=='live',age=r?Math.round((Date.now()-r.time)/6e4):0
 $('source').textContent=settings.showcase?w('آسمان فرضی بدون آلودگی نوری؛ نمای واقعی تهران نیست.','Assumed sky without light pollution; not what Tehran shows.')
 :settings.weather==='crystal'?w('دید ۱۲۰ کیلومتر و ابر کمتر از ۵٪: هدفی تنظیمی، نه هوای اندازه‌گیری‌شده. برف کوه‌ها هم تنظیم است.','120 km visibility, under 5 % cloud: a configured target, not measured weather. Mountain snow is a setting too.')
 :manual?w('هوای شبیه‌سازی‌شده، نه گزارش واقعی','Simulated weather, not an observation')
 :r?`${r.source} · ${w('مدل هواشناسی','model analysis')} · ${age} ${w('دقیقه پیش','min ago')}${age>90?w(' · کهنه',' · stale'):''} · ${Math.round(r.temperature)}°C · ${w('ابر','cloud')} ${Math.round(r.cloud*100)}%${live?'':w(' · هوای اکنون، نه تاریخ انتخابی',' · present weather, not that of the chosen date')}`
 :w('گزارش زنده در دسترس نیست؛ آسمان صاف فرض شده است.','No live report; a clear sky is assumed.')
}
