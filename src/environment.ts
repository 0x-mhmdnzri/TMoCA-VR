import * as T from 'three'
import {celestial,civil,events,instant,moon,sun as solar,vector} from './astro'
import {integrate,table,type C} from './atmosphere'
import {dome,drawClouds,drawPanorama,panorama,setAir,setStars,shade,sky,stars} from './daylight'
import {geography,visibility} from './geography'
import {CRYSTAL,current,presets,stored,type Report,type Weather} from './weather'
import {approach,moving as tweening,MOTION} from './transitions'
import {seasonal,season,snow,wind} from './nature'
import {compose,roomLight,suns,unpack,weights} from './relight'
import {lenses,tint} from './fixtures'
import {town} from './context'
import {software} from './device'
// One state for everything that gives light: Tehran time, sun, moon, stars, air, clouds, weather and the museum's own lamps. Other modules
// only read from here. Levels are display units. Below .05 the range is compressed so that a night stays readable on a screen; the
// compression, the opening hours and every lamp output are scene settings (reports/ENVIRONMENT_LIGHTING_ARCHITECTURE.md).
export type Mode='live'|'manual'|'fast'
export const settings={mode:'live' as Mode,ms:Date.now(),rate:600,weather:CRYSTAL,mountain:'seasonal',lights:'auto' as 'auto'|'on'|'off',showcase:false}
export const state={sun:solar(settings.ms),moon:moon(settings.ms),day:events(settings.ms),direct:new T.Color(),direction:new T.Vector3(0,1,0),sky:new T.Color(),haze:new T.Color(),fog:332,open:true,lamps:1,outside:0,night:0,weather:{...presets.clear} as Weather,report:stored() as Report|null,asked:0,blocked:1}
const LUM=(c:readonly number[])=>c[0]*.3+c[1]*.55+c[2]*.15,clamp=T.MathUtils.clamp,step=T.MathUtils.smoothstep
export const press=(l:number)=>l<=0?1:l<.05?(l/.05)**-.6:1
// Sky tables every two degrees of sun height and for four levels of haze, filled in the background.
type Node={sky:C,horizon:C,sun:C,high:C,table:Float32Array}
const STEP=2,LOW=-18,AODS=[.035,.08,.2,.4,.8],nodes=new Map<string,Node>(),asked=new Set<string>()
let worker:Worker|null=null
try{worker=new Worker(new URL('./sky.worker.ts',import.meta.url),{type:'module'});worker.onmessage=({data})=>nodes.set(data.id,data);worker.onerror=()=>{worker=null}}catch{worker=null}
const key=(a:number,i:number)=>a+':'+i,angle=(i:number)=>(LOW+i*STEP)*Math.PI/180
function node(a:number,i:number){
 const k=key(a,i);let n=nodes.get(k)
 if(!n){const r=integrate(angle(i),AODS[a]);n={...r,table:table.slice()};nodes.set(k,n)}
 return n
}
function prepare(a:number,at:number){
 if(!worker||asked.has('all'+a))return
 asked.add('all'+a);for(const i of Array.from({length:50},(_,i)=>i).sort((x,y)=>Math.abs(x-at)-Math.abs(y-at)))if(!nodes.has(key(a,i)))worker.postMessage([key(a,i),angle(i),AODS[a]])
}
const blend=new Float32Array(table.length)
function atmosphere(el:number,aod:number){
 const a=AODS.reduce((b,v,i)=>Math.abs(v-aod)<Math.abs(AODS[b]-aod)?i:b,0),x=clamp((el-LOW)/STEP,0,48.99),i=x|0,k=x-i,p=node(a,i),q=node(a,i+1);prepare(a,i)
 for(let j=0;j<blend.length;j++)blend[j]=p.table[j]+(q.table[j]-p.table[j])*k
 const m=(n:'sky'|'horizon'|'sun'|'high')=>p[n].map((v,c)=>v+(q[n][c]-v)*k) as C
 return {sky:m('sky'),horizon:m('horizon'),sun:m('sun'),high:m('high')}
}
// Opening hours given by travel guides: ten to six, to seven in the first half of the Iranian year. The museum may change them.
export function isOpen(ms:number){const c=civil(ms),d=c.month*100+c.day;return c.hour>=10&&c.hour<(d>=321&&d<922?19:18)}
let shown=new T.Vector3(),last='',jump=true,clarity=-1,timer=0,slow=0,beat=0,renderer:T.WebGLRenderer,mapped=false,mirror:T.Scene|null=null,pm:T.PMREMGenerator|null=null,gloss:T.WebGLRenderTarget|null=null,reflected=new T.Vector3(),reflectedAt=0,key0=''
let scene:T.Scene,pane:T.MeshStandardMaterial,windows:T.MeshBasicMaterial,lamp:T.DirectionalLight
export function begin(o:{renderer:T.WebGLRenderer,scene:T.Scene,pane:T.MeshStandardMaterial,windows:T.MeshBasicMaterial,lamp:T.DirectionalLight,manager:T.LoadingManager}){
 ({renderer,scene,pane,windows,lamp}=o)
 scene.add(dome,panorama,stars);scene.fog=new T.Fog(0xffffff,54,332)
 geography(scene,o.manager)
 new T.FileLoader(o.manager).load('stars.json',raw=>{const s=JSON.parse(String(raw));setStars(Array.isArray(s)?s:s.stars,k=>tint(clamp(k,2500,14000)));last=''})
 unpack(renderer,o.manager,()=>{mapped=true;last=''})
}
// Nearest instants of the named moments on the day being shown.
export function moment(name:string){
 const d=events(settings.ms);return ({sunrise:d.sunrise!+12e5,noon:d.noon,golden:d.goldenEvening!+6e5,sunset:d.sunset!-3e5,dusk:d.civilDusk!,night:d.astronomicalDusk!+36e5,midnight:instant(civil(settings.ms).year,civil(settings.ms).month,civil(settings.ms).day,23.9)} as Record<string,number>)[name]??settings.ms
}
async function ask(){state.asked=Date.now();const r=await current();if(r){state.report=r;last=''}}
const target=():Weather=>settings.showcase?{...presets.clear,aod:.08}:settings.weather==='live'?state.report??presets.clear:presets[settings.weather]
const C1=new T.Color(),V1=new T.Vector3(),lampLevel={v:-1}
// Returns 0 when nothing moved, 1 when the picture must be drawn again, 2 when shadows moved as well.
export function tick(dt:number,lively:boolean){
 if(settings.mode==='live')settings.ms=Date.now();else if(settings.mode==='fast')settings.ms+=dt*1000*settings.rate
 if(settings.weather==='live'&&Date.now()-state.asked>15*6e4&&!document.hidden)void ask()
 timer+=dt;slow+=dt
 // Weather eases towards its goal with a 1.25 s time constant, in XR and on the lighter profiles too (their sky is redrawn at most
 // twice a second). Only the first frame, wake(true) and the software renderer, where each sky redraw takes seconds, jump straight there.
 const w=state.weather,goal=target(),now=jump||software,ease=1-Math.exp(-dt*.8);let moving=false
 for(const k of Object.keys(goal) as (keyof Weather)[]){if(typeof goal[k]!=='number'||!(k in presets.clear))continue;const d=goal[k]-w[k];if(Math.abs(d)>1e-3*Math.max(1,Math.abs(goal[k]))){w[k]+=now?d:d*ease;moving=true}else w[k]=goal[k]}
 // The crystal-clear profile removes fog and cloud; it fades in and out with the weather instead of switching.
 const clear=settings.weather===CRYSTAL?1:0;if(clarity<0||now||Math.abs(clear-clarity)<1e-3)clarity=clear;else{clarity+=(clear-clarity)*ease;moving=true}
 jump=false
 if(lively){const g=vector(0,w.from+180),v=dt*(.0022*Math.max(1,w.wind)+(settings.mode==='fast'?settings.rate*2e-5:0));sky.drift.value.x-=g[0]*v;sky.drift.value.y-=g[2]*v}
 if(lively&&w.cloud>.01&&(beat+=dt)>.12){beat=0;drawClouds(renderer)}
 // Keep refreshing until the lamps have reached the eased value, including the frame after the tween ends.
 const fading=tweening(lampLevel)||lampLevel.v!==state.lamps
 if(timer<(lively?.1:.5)&&last&&!fading)return 0
 timer=0
 const s=solar(settings.ms);V1.fromArray(s.direction)
 const id=[settings.weather,settings.mountain,settings.lights,settings.showcase,mapped,isOpen(settings.ms),civil(settings.ms).day].join()
 let light=state.blocked;if(lively&&w.cloud>.01&&slow>.5){slow=0;light=shade(state.direction)}
 if(id===last&&!moving&&!fading&&V1.distanceTo(shown)<.0035&&Math.abs(light-state.blocked)<.02)return 0
 const turned=V1.distanceTo(shown)>=.0035||id!==last;last=id;refresh(s,V1,lively);return turned?2:1
}
function refresh(s:ReturnType<typeof solar>,dir:T.Vector3,lively:boolean){
 shown.copy(dir);const ms=settings.ms,m=moon(ms),w=state.weather,cover=w.cloud,show=settings.showcase,c=civil(ms),day0=Math.floor((Date.UTC(c.year,c.month-1,c.day)-Date.UTC(c.year,0,0))/864e5)
 if(ms<state.day.start||ms>=state.day.start+864e5)state.day=events(ms)
 state.sun=s;state.moon=m
 const a=atmosphere(s.el,w.aod),up=Math.max(0,s.direction[1]),day=step(s.el,-.6,.5),k=press(LUM(a.sky)),pressed=(v:C)=>v.map(x=>x*k) as C
 sky.toSun.value.copy(dir);sky.toMoon.value.fromArray(m.direction);sky.lit.value.copy(dir);sky.cover.value=(1-clarity)*step(w.cloud,.005,.03)*Math.max(w.low,w.cloud*.85);sky.cirrus.value=w.high*(1-.4*w.low)
 const useMoon=s.el<-4&&m.el>1;state.direction.copy(useMoon?sky.toMoon.value:dir);state.blocked=cover>.01?shade(state.direction)*(1-.97*step(cover,.82,.99)):1
 // Sun, or the moon once the sun is well down.
 const moonshine=.011*m.fraction**1.4*Math.max(0,Math.min(1,m.el/25)),sunE=a.sun.map(v=>v*day) as C
 if(useMoon)state.direct.setRGB(.72*moonshine,.84*moonshine,moonshine);else state.direct.setRGB(...sunE)
 state.direct.multiplyScalar(state.blocked)
 // Sky brightness under cloud: about a third of the global light comes through a full overcast and arrives without colour.
 const wet=clamp(w.rain/.5,0,1),snowing=clamp(w.snow/.3,0,1),global=LUM(sunE)*up+Math.PI*LUM(a.sky)*k,grey=global*(.28-.08*wet)/Math.PI,c3=cover**1.6,broken=1+.5*cover*(1-cover)
 const glow=(show?.035:1)*.0026*(1+2.4*c3)*(1+.8*w.aod),night=1-step(s.el,-9,-1);state.night=night
 const floor=[.0009,.00115,.0016].map(v=>v*(show?.5:1)+moonshine*.06*v/.0016*1)
 const open=pressed(a.sky).map((v,i)=>v*broken*(1-c3)+grey*[.96,1,1.05][i]*c3+floor[i]+glow*[1,.66,.4][i]*.75) as C
 state.sky.setRGB(...open)
 // The dome.
 for(let i=0;i<blend.length;i+=4){const l=blend[i]*.3+blend[i+1]*.55+blend[i+2]*.15;for(let q=0;q<3;q++)blend[i+q]=(blend[i+q]*(1-c3*.85)+(l*.35+grey/Math.max(k,1e-9)*.65)*c3*.85)*k+floor[q]*.8}
 setAir(blend)
 const hz=pressed(a.horizon).map((v,i)=>v*(1-c3)+grey*[.95,1,1.04][i]*1.15*c3+floor[i]*1.5) as C
 sky.haze.value.setRGB(...hz);sky.glow.value.setRGB(glow,glow*.64,glow*.36)
 sky.disc.value.setRGB(...sunE).multiplyScalar(26);sky.moonlight.value=T.MathUtils.lerp(.16,.24,day)*(show?1.2:1)
 const high=a.high.map(v=>v*step(s.el,-2.5,1)) as C;sky.sunlight.value.setRGB(...high).multiplyScalar(.5);if(useMoon)sky.sunlight.value.setRGB(.7,.83,1).multiplyScalar(moonshine*.5)
 sky.bounce.value.setRGB(...open).multiplyScalar(1.2);sky.rock.value.setRGB(open[0]*.62,open[1]*.72,open[2]*.92);sky.rockSun.value.setRGB(...sunE).multiplyScalar(.3)
 const cold=step(day0,335,366)+1-step(day0,60,110);sky.snowline.value=settings.mountain==='summer'?0:settings.mountain==='winter'?1:settings.mountain==='showcase'?1.25:clamp(cold+w.snow*.2,0,1)
 visibility.value=w.visibility
 state.fog=332*clamp(w.visibility/11000,.42,1)
 const fog=scene.fog instanceof T.Fog?scene.fog:new T.Fog(0xffffff),thin=1/Math.max(1e-3,1-clarity)
 scene.fog=clarity>.999?null:fog
 fog.far=state.fog*thin;fog.near=54*clamp(w.visibility/11000,.3,1)*thin;state.haze.copy(sky.haze.value).add(C1.copy(sky.glow.value).multiplyScalar(1.2));fog.color.copy(state.haze)
 // Stars: a city sky shows those brighter than about magnitude 3.4; the astronomy view shows the whole list.
 const seen=step(-s.el,show?7:8,show?15:14)*(1-c3)*(show?1:1-.45*m.fraction*Math.max(0,m.direction[1]));stars.visible=seen>.01;stars.material.uniforms.gain.value=seen*(show?.14:.075);stars.material.uniforms.limit.value=show?5.6:3.4;stars.material.uniforms.ratio.value=renderer.getPixelRatio()
 ;(stars.material.uniforms.turn.value as T.Matrix3).fromArray(celestial(ms)).transpose()
 // Lamps of the museum and of the street.
 state.open=isOpen(ms)
 // Switching lamps eases over a third of a second instead of jumping; the first frame starts at the goal.
 const goal=settings.lights==='on'?1:settings.lights==='off'?0:state.open?1:.16
 if(lampLevel.v<0)lampLevel.v=goal;else approach(lampLevel,'v',goal,MOTION.lamps)
 state.lamps=lampLevel.v;state.outside=settings.lights==='off'?0:show?.25:1-step(s.el,-3.5,.2)
 const L=13*state.lamps,O=3.6*state.outside
 weights[0].set(...open);const roof=open.map((v,i)=>v*4+state.direct.toArray()[i]*(up+.12)*1.05);weights[1].set(roof[0],roof[1],roof[2])
 weights[2].set(L,L*.82,L*.6).multiplyScalar(.82);weights[3].set(L,L*.81,L*.585).multiplyScalar(1.16);weights[4].set(O,O*.6,O*.3)
 const near=suns.map(([az,el])=>{const v=vector(el,az),d=Math.acos(clamp(v[0]*state.direction.x+v[1]*state.direction.y+v[2]*state.direction.z,-1,1));return Math.exp(-((d/.42)**2))+1e-9}),sum=near.reduce((x,y)=>x+y)
 near.forEach((v,i)=>weights[5+i].set(state.direct.r,state.direct.g,state.direct.b).multiplyScalar(v/sum))
 compose(renderer)
 lenses[0].color.setRGB(7,5.9,4.4).multiplyScalar(state.lamps);lenses[1].color.setRGB(5,3.2,1.7).multiplyScalar(state.outside)
 windows.color.setRGB(roof[0],roof[1],roof[2]).multiplyScalar(.95)
 const hour=c.hour;town.lit.value=s.el<0?(hour>16&&hour<23?.42:hour<6&&hour>.5?.07:.22)*step(-s.el,0,5):0
 lamp.color.copy(state.direct);lamp.intensity=1;lamp.position.copy(lamp.target.position).addScaledVector(state.direction,92)
 // Seasons, wind and wet ground.
 const y=seasonal(day0),to=vector(0,w.from+180);season.value.set(y.leaves,y.autumn,y.dry,Math.max(wet,.4*snowing));snow.value=.85*snowing;wind.value.set(to[0],to[2],w.wind,wind.value.w)
 const live=lively;dome.visible=live;panorama.visible=!live;reflect(live)
}
// Reflections follow the sky, at most twice a second.
function reflect(live:boolean){
 const k=[Math.round(state.weather.cloud*10),settings.showcase,mapped].join(),far=reflected.distanceTo(shown)>.02||k!==key0
 drawClouds(renderer);if(!live||far)drawPanorama(renderer)
 if(software||!far||performance.now()-reflectedAt<500&&gloss)return
 reflected.copy(shown);reflectedAt=performance.now();key0=k
 if(!mirror){mirror=new T.Scene();const p=new T.Mesh(panorama.geometry,panorama.material);p.frustumCulled=false;mirror.add(p);pm=new T.PMREMGenerator(renderer)}
 const next=pm!.fromScene(mirror,0,1,1000);scene.environment=pane.envMap=next.texture;pane.envMapIntensity=.9;scene.environmentIntensity=.8;gloss?.dispose();gloss=next
}
// wake() redraws at once. wake(true), the default for scripts and tests, also lets the weather jump to its goal;
// the settings menu passes false so a new weather eases in.
export const wake=(snap=true)=>{last='';if(snap)jump=true}
// Adaptation: brighter surroundings close the iris, but not completely, so that night still looks like night.
export function exposure(id:string,outside:boolean){
 const open=Math.PI*.82*LUM(state.sky.toArray())+LUM(state.direct.toArray())*Math.max(.15,state.direction.y)+.06*weights[4].y+.22*LUM(sky.sunlight.value.toArray())*state.weather.cloud*(1-state.weather.cloud**2)
 const e=outside?open:roomLight(id)??roomLight('1')??1
 return clamp((outside?1.95:id==='7'?1.1:1.5)*Math.max(e,1e-5)**-.6,.35,22)
}

