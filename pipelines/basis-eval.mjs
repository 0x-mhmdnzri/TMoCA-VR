// Usage: node pipelines/basis-eval.mjs /path/to/basis_encoder.js
// CommonJS encoder and adjacent wasm from @loaders.gl/textures 4.5.5 dist/libs.
// Set PYTHON to a Python interpreter with Pillow. All conversions are in memory.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {statSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const basis=await createRequire(import.meta.url)(resolve(process.argv[2]))()
basis.initializeBasis()
const rows=[]
for(const [file,srgb] of [['tile.jpg',true],['paving-n.jpg',false],['interior/concrete_wall_009_diff.jpg',true]]){
 const path='public/'+file
 const pixels=execFileSync(process.env.PYTHON||'python3',['-c',
  'from PIL import Image;import sys;im=Image.open(sys.argv[1]);assert im.width==im.height;assert im.width>=1024;sys.stdout.buffer.write(im.crop((0,0,1024,1024)).convert("RGBA").tobytes())',path],{maxBuffer:100*1024*1024})
 const size=Math.sqrt(pixels.length/4)
 for(const uastc of [true,false]){
  const encoder=new basis.BasisEncoder()
  encoder.setCreateKTX2File(true)
  encoder.setKTX2UASTCSupercompression(true)
  encoder.setKTX2AndBasisSRGBTransferFunc(srgb)
  encoder.setSliceSourceImage(0,pixels,size,size,false)
  encoder.setPerceptual(srgb)
  encoder.setMipSRGB(srgb)
  encoder.setQualityLevel(200)
  encoder.setUASTC(uastc)
  encoder.setMipGen(true)
  const buffer=new Uint8Array(pixels.length+65536)
  const length=encoder.encode(buffer)
  encoder.delete()
  assert(length>0)
  const ktx=new basis.KTX2File(buffer.subarray(0,length))
  assert(ktx.isValid()&&ktx.startTranscoding())
  assert.equal(!!ktx.isSRGB(),srgb)
  // Basis transcoder targets BC7 (6), BC1 (2), RGBA32 (13).
  let bc7=0,bc1=0,rgba=0
  const decode=(level,format)=>{
   const out=new Uint8Array(ktx.getImageTranscodedSizeInBytes(level,0,0,format))
   assert(ktx.transcodeImage(out,level,0,0,format,0,-1,-1))
   return out
  }
  for(let l=0;l<ktx.getLevels();l++){
   bc7+=decode(l,6).length
   bc1+=decode(l,2).length
   rgba+=ktx.getImageTranscodedSizeInBytes(l,0,0,13)
  }
  const rgb=decode(0,13)
  assert.equal(rgb.length,pixels.length)
  let error=0
  for(let i=0;i<rgb.length;i++)if(i%4!==3)error+=(rgb[i]-pixels[i])**2
  const psnr=10*Math.log10(255**2*rgb.length*.75/error)
  const row={file,region:"top-left 1024 square",size,srgb,mode:uastc?'UASTC':'ETC1S',fullFileBytes:statSync(path).size,ktx2:length,levels:ktx.getLevels(),rgba,bc7,bc1,rgbaDecodePSNR:+psnr.toFixed(2)}
  console.log(row);rows.push(row)
  ktx.close();ktx.delete()
 }
}
writeFileSync('reports/basis-eval.json',JSON.stringify(rows,null,2)+'\n')
