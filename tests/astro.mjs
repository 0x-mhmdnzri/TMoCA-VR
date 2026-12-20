// Positions from src/astro.ts for a list of instants on stdin, as JSON. Used by tests/astro.py.
import {build} from 'esbuild'
const b=await build({stdin:{contents:"export * from './src/astro'",resolveDir:'.',loader:'ts'},bundle:true,format:'esm',write:false})
const a=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
let s='';for await(const c of process.stdin)s+=c
const {times,days,stars,local}=JSON.parse(s)
console.log(JSON.stringify({sun:times.map(a.sun),moon:times.map(a.moon),stars:times.slice(0,60).map(t=>stars.map(([ra,dec])=>a.horizon(ra,dec,t))),events:days.map(d=>a.events(a.instant(...d,12))),offset:local.map(t=>a.civil(t).offset)}))
