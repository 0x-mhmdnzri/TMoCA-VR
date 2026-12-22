import assert from 'node:assert/strict'
import {build} from 'esbuild'
import * as T from 'three'
const result=await build({entryPoints:['src/hd.ts'],bundle:true,format:'esm',write:false})
const {sharpen,prioritizeHD}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene()
const files=['tile.jpg','lawn.jpg','sett.jpg','rubber.jpg']
const base=files.map(f=>({src:'/'+f}))
const textures=base.map(image=>new T.Texture(image))
for(const map of textures)scene.add(new T.Mesh(undefined,new T.MeshStandardMaterial({map})))
const requested=[],waiting=[]
globalThis.fetch=async()=>({json:async()=>files})
globalThis.requestAnimationFrame=fn=>setImmediate(fn)
globalThis.Image=class{
 decode(){requested.push(this.src);return new Promise(resolve=>waiting.push(resolve))}
}
let updates=0
const mode=on=>sharpen(scene,on,8,()=>updates++)
const run=mode(true)
const flush=()=>new Promise(resolve=>setTimeout(resolve,20))
await flush()
assert.equal(requested.length,2)
prioritizeHD(textures[3],1)
waiting.shift()()
await flush()
assert.equal(requested[2],'/hd/rubber.jpg')
assert.equal(updates,1)
assert.equal(textures[0].image.src,'/hd/tile.jpg')
await mode(false)
for(const finish of waiting)finish()
await run
assert.equal(updates,1)
assert.deepEqual(textures.map(t=>t.image),base)
assert.equal(textures[0].anisotropy,1)
console.log('HD queue, reprioritization and late decode cancellation passed')
