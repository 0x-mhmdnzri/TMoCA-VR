// Run after Vite has rebuilt dist. Preserve original assets for identity requests.
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {brotliCompressSync,brotliDecompressSync,constants,gzipSync,gunzipSync} from 'node:zlib'
import {transformWithEsbuild} from 'vite'

const root=new URL('../dist/',import.meta.url)
const files=await readdir(root,{recursive:true,withFileTypes:true})
const totals={files:0,original:0,brotli:0,gzip:0,brFiles:0,gzFiles:0}
for(const f of files){
 if(!f.isFile()||/\.(gz|br)$/.test(f.name))continue
 const path=f.parentPath+'/'+f.name
 let data=await readFile(path)
 if(f.name.endsWith('.html')){
  let html=data.toString()
  for(const [block,css] of html.matchAll(/<style>([\s\S]*?)<\/style>/g)){
   const {code}=await transformWithEsbuild(css,'inline.css',{loader:'css',minify:true})
   html=html.replace(block,()=>'<style>'+code.trim()+'</style>')
  }
  data=Buffer.from(html.replace(/>\n\s*</g,'><').trim())
  await writeFile(path,data)
 }else if(f.name.endsWith('.json')){
  data=Buffer.from(JSON.stringify(JSON.parse(data)))
  await writeFile(path,data)
 }
 totals.files++
 totals.original+=data.length
 // Avoid larger transfers and redundant copies of already compressed media.
 for(const [ext,codec,decode,key] of [
  ['br',()=>brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}),brotliDecompressSync,'brotli'],
  ['gz',()=>gzipSync(data,{level:9}),gunzipSync,'gzip']
 ]){
  const packed=codec()
  totals[key]+=Math.min(data.length,packed.length)
  if(packed.length>=data.length)continue
  if(!decode(packed).equals(data))throw Error('Compression mismatch '+path)
  await writeFile(path+'.'+ext,packed)
  totals[ext+'Files']++
 }
}
console.log('Production bytes per encoding, including identity fallbacks',totals)
