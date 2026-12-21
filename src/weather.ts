import {site} from './astro'
// Weather for the museum's coordinates. One adapter per provider; Open-Meteo needs no key. Nothing about the visitor is sent.
export type Weather={cloud:number,low:number,high:number,humidity:number,visibility:number,rain:number,snow:number,wind:number,from:number,temperature:number,aod:number}
export type Report=Weather&{time:number,fetched:number,source:string}
type Provider={name:string,read:(signal:AbortSignal)=>Promise<Report>}
const place=`latitude=${site.latitude}&longitude=${site.longitude}`
const openMeteo:Provider={name:'Open-Meteo',async read(signal){
 const get=async(url:string)=>{const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Object.assign(new Error('HTTP '+r.status),{status:r.status});return (await r.json()).current}
 const w=await get(`https://api.open-meteo.com/v1/forecast?${place}&current=temperature_2m,relative_humidity_2m,cloud_cover,cloud_cover_low,cloud_cover_high,visibility,rain,showers,snowfall,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timeformat=unixtime`)
 const a=await get(`https://air-quality-api.open-meteo.com/v1/air-quality?${place}&current=aerosol_optical_depth&timeformat=unixtime`).catch(()=>null)
 const n=(v:unknown,d:number)=>Number.isFinite(v)?v as number:d
 return {cloud:n(w.cloud_cover,0)/100,low:n(w.cloud_cover_low,0)/100,high:n(w.cloud_cover_high,0)/100,humidity:n(w.relative_humidity_2m,40)/100,visibility:n(w.visibility,12000),rain:n(w.rain,0)+n(w.showers,0),snow:n(w.snowfall,0),wind:n(w.wind_speed_10m,1.5),from:n(w.wind_direction_10m,270),temperature:n(w.temperature_2m,15),aod:n(a?.aerosol_optical_depth,.2),time:w.time*1000,fetched:Date.now(),source:'Open-Meteo'}
}}
const KEY='tmoca-weather',FRESH=15*6e4
let wait=0
export const stored=():Report|null=>{try{return JSON.parse(localStorage.getItem(KEY)??'null')}catch{return null}}
// Last good report at once; a new one at most every quarter of an hour, two retries, and longer pauses when refused.
export async function current(provider:Provider=openMeteo):Promise<Report|null>{
 const old=stored();if(old&&Date.now()-old.fetched<FRESH||Date.now()<wait)return old
 for(let i=0;i<3;i++){
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),8000)
 try{const r=await provider.read(stop.signal);try{localStorage.setItem(KEY,JSON.stringify(r))}catch{};return r}
 catch(e){if((e as {status?:number}).status===429){wait=Date.now()+36e5;break}await new Promise(r=>setTimeout(r,1500*2**i))}
 finally{clearTimeout(timer)}
 }
 wait=Math.max(wait,Date.now()+3e5);return old
}
// Simulated states for the manual mode. These are scene settings, not observations.
const base:Weather={cloud:.25,low:.1,high:.2,humidity:.35,visibility:16000,rain:0,snow:0,wind:2,from:270,temperature:18,aod:.2}
// TEHRAN_CRYSTAL_CLEAR_ULTRA (reports/TEHRAN_CRYSTAL_CLEAR_ULTRA.json): a configured target, such as after a winter front, not a reading.
export const presets:Record<string,Weather>={crystal:{...base,cloud:.015,low:0,high:.04,humidity:.28,visibility:120000,wind:3.5,from:300,temperature:9,aod:.04},clear:{...base,cloud:0,low:0,high:0},scattered:{...base,cloud:.4,low:.3},overcast:{...base,cloud:1,low:1,high:1,humidity:.6,visibility:11000},haze:{...base,cloud:.05,low:0,visibility:3500,aod:.75,wind:.6},rain:{...base,cloud:1,low:1,high:1,humidity:.9,visibility:7000,rain:2.5,wind:3.5,temperature:9},snow:{...base,cloud:1,low:1,high:1,humidity:.9,visibility:4500,snow:1,wind:2,temperature:-1}}
