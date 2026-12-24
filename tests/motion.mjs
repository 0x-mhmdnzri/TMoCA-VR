// Frame-rate independence of the walk (src/walk.ts): the same key presses must give the same path at 30, 60, 90, 120 and 144 Hz.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({entryPoints:['src/walk.ts'],bundle:true,format:'esm',write:false})
const {stride}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
// Hold W for 1.5 s at 1.4 m/s, release, glide; the position is integrated exactly as main.ts does (velocity times dt).
function walk(hz){const dt=1/hz,v={x:0,z:0};let z=0,t=0,peak=0,at1=0
 for(;t<3-1e-9;t+=dt){const press=t<1.5-1e-9;stride(v,0,press?-1.4:0,dt);z+=v.z*dt;peak=Math.max(peak,-v.z);if(Math.abs(t+dt-1.5)<dt/2)at1=z}
 return {stop:z,press:at1,peak,rest:Math.abs(v.z)}}
const rates=[30,60,90,120,144],runs=rates.map(walk),ref=walk(1000)
for(const [i,r] of runs.entries()){
 assert.ok(Math.abs(r.press-ref.press)<.03,`${rates[i]} Hz distance while pressed ${r.press} vs ${ref.press}`)
 assert.ok(Math.abs(r.stop-ref.stop)<.03,`${rates[i]} Hz stopping point ${r.stop} vs ${ref.stop}`)
 assert.ok(r.peak<=1.4+1e-9,`${rates[i]} Hz overshoot ${r.peak}`)
 assert.ok(r.rest<1e-3,`${rates[i]} Hz still sliding ${r.rest}`)
}
const glide=ref.stop-ref.press
console.log('Walk matches within 3 cm at',rates.join(', '),'Hz; glide after release',Math.abs(glide).toFixed(3),'m; no overshoot')
