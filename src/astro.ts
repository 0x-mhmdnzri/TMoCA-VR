import cfg from '../reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json'
// Positions of the sun, the moon and the stars over the museum. Series from Meeus, Astronomical Algorithms, ch. 12, 13, 16, 25, 40 and 47,
// truncated: about .01 degree for the sun and .1 degree for the moon. tests/astro.py compares them with an independent ephemeris.
export const site=cfg
type V=[number,number,number]
const rad=Math.PI/180,{sin,cos,tan,asin,atan2,hypot}=Math,mod=(x:number)=>((x%360)+360)%360
const lat=cfg.latitude*rad,north=cfg.north as V,east:V=[-north[2],0,north[0]]
const days=(ms:number)=>ms/864e5+2440587.5-2451545
export const sidereal=(ms:number)=>{const d=days(ms);return mod(280.46061837+360.98564736629*d+cfg.longitude)}
// Altitude and azimuth (from north through east) to a vector in the plan's axes.
export const vector=(el:number,az:number):V=>{const c=cos(el*rad),n=c*cos(az*rad),e=c*sin(az*rad);return [north[0]*n+east[0]*e,sin(el*rad),north[2]*n+east[2]*e]}
export function horizon(ra:number,dec:number,ms:number){
 const h=(sidereal(ms)-ra)*rad,d=dec*rad
 return {el:asin(sin(lat)*sin(d)+cos(lat)*cos(d)*cos(h))/rad,az:mod(atan2(sin(h),cos(h)*sin(lat)-tan(d)*cos(lat))/rad+180)}
}
// Matrix from equatorial unit vectors to the plan's axes, for the star field.
export function celestial(ms:number){
 const t=sidereal(ms)*rad,s=sin(lat),c=cos(lat)
 const n=[-s*cos(t),-s*sin(t),c],e=[-sin(t),cos(t),0],u=[c*cos(t),c*sin(t),s]
 return [0,1,2].flatMap(k=>[north[0]*n[k]+east[0]*e[k],u[k],north[2]*n[k]+east[2]*e[k]])
}
const bend=(el:number)=>el>-1.2?1.02/tan((el+10.3/(el+5.11))*rad)/60*.87:0          // refraction at the site's lower air pressure
const tilt=(t:number)=>23.4392911-.0130042*t
function equatorial(lon:number,beta:number,t:number){
 const e=tilt(t)*rad,l=lon*rad,b=beta*rad
 return {ra:mod(atan2(sin(l)*cos(e)-tan(b)*sin(e),cos(l))/rad),dec:asin(sin(b)*cos(e)+cos(b)*sin(e)*sin(l))/rad}
}
export function sun(ms:number){
 const t=(days(ms)+8e-4)/36525,m=(357.52911+35999.05029*t)*rad
 const lon=280.46646+36000.76983*t+(1.914602-.004817*t)*sin(m)+.019993*sin(2*m)+.000289*sin(3*m)-.00569-.00478*sin((125.04-1934.136*t)*rad)
 const q=equatorial(lon,0,t),h=horizon(q.ra,q.dec,ms),el=h.el+bend(h.el)
 return {el,az:h.az,lon:mod(lon),direction:vector(el,h.az)}
}
const LON=[[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548]]
const LAT=[[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266]]
const FAR=[[0,0,1,0,-20905355],[2,0,-1,0,-3699111],[2,0,0,0,-2955968],[0,0,2,0,-569925]]
export function moon(ms:number){
 const t=(days(ms)+8e-4)/36525,a=[297.8501921+445267.1114034*t,357.5291092+35999.0502909*t,134.9633964+477198.8675055*t,93.272095+483202.0175233*t]
 const ecc=1-.002516*t,sum=(s:number[][],f:(x:number)=>number)=>s.reduce((n,k)=>n+k[4]*ecc**Math.abs(k[1])*f((k[0]*a[0]+k[1]*a[1]+k[2]*a[2]+k[3]*a[3])*rad),0)/1e6
 const lon=218.3164477+481267.88123421*t+sum(LON,sin),beta=sum(LAT,sin),km=385000.56+sum(FAR,cos)*1000
 const q=equatorial(lon,beta,t),h=horizon(q.ra,q.dec,ms),el=h.el-asin(6378/km*cos(h.el*rad))/rad,s=sun(ms)
 const apart=Math.acos(Math.max(-1,Math.min(1,cos(beta*rad)*cos((lon-s.lon)*rad))))
 return {el:el+bend(el),az:h.az,km,fraction:(1-cos(apart))/2,waxing:sin((lon-s.lon)*rad)>0,direction:vector(el+bend(el),h.az)}
}
// Civil time in Tehran through the IANA zone, never a fixed offset and never the visitor's own zone.
const clock=new Intl.DateTimeFormat('en-CA',{timeZone:cfg.timezone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})
export function civil(ms:number){
 const p=Object.fromEntries(clock.formatToParts(ms).map(p=>[p.type,+p.value])) as Record<string,number>
 return {year:p.year,month:p.month,day:p.day,hour:p.hour+p.minute/60+p.second/3600,offset:Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(ms/1000)*1000)/6e4)}
}
export function instant(year:number,month:number,day:number,hour:number){
 const wall=Date.UTC(year,month-1,day)+hour*36e5;let ms=wall
 for(let i=0;i<3;i++)ms=wall-civil(ms).offset*6e4
 return ms
}
// Moments of one Tehran day when a body crosses a height; -.833 is the upper limb with normal refraction, applied to the airless height.
export function events(ms:number){
 const c=civil(ms),start=instant(c.year,c.month,c.day,0),end=start+864e5
 const airless=(f:typeof sun|typeof moon)=>(t:number)=>{const e=f(t).el;let x=e;for(let i=0;i<4;i++)x=e-bend(x);return x}
 const cross=(f:(t:number)=>number,h:number,up:boolean)=>{
 for(let t=start;t<end;t+=6e5){
 if((f(t)<h)===up&&(f(t+6e5)>=h)===up&&f(t)!==f(t+6e5)){let a=t,b=t+6e5;for(let i=0;i<14;i++){const m=(a+b)/2;if((f(m)<h)===up)a=m;else b=m}return b}
 }
 return null
 }
 const s=airless(sun),m=airless(moon);let noon=start
 for(let t=start;t<end;t+=6e4)if(s(t)>s(noon))noon=t
 return {start,noon,sunrise:cross(s,-.833,true),sunset:cross(s,-.833,false),civilDawn:cross(s,-6,true),civilDusk:cross(s,-6,false),nauticalDawn:cross(s,-12,true),nauticalDusk:cross(s,-12,false),astronomicalDawn:cross(s,-18,true),astronomicalDusk:cross(s,-18,false),goldenEvening:cross(s,6,false),moonrise:cross(m,-.833,true),moonset:cross(m,-.833,false)}
}
