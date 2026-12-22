import * as T from 'three'

// Cinematic Ultra retains the complete HD set once loaded. Give the current
// and predicted views priority, without launching all image decodes together.
let list:Promise<Set<string>>|undefined
let generation=0
const kept=new Map<T.Texture,{image:unknown,anisotropy:number}>()
const priority=new Map<T.Texture,number>()
const name=(t:T.Texture)=>{
 const src=(t.image as HTMLImageElement|undefined)?.src
 return src?decodeURIComponent(src.split('/').pop()!.split('?')[0]):null
}
let enabled=false
export function prioritizeHD(texture:T.Texture,distance:number){
 if(enabled&&!kept.has(texture))priority.set(texture,Math.min(distance,priority.get(texture)??Infinity))
}
export function resetPriority(){priority.clear()}

export async function sharpen(scene:T.Scene,on:boolean,anisotropy:number,done:()=>void){
 const ticket=++generation
 enabled=on;resetPriority()
 if(!on){
  for(const [texture,base] of kept){
   texture.image=base.image;texture.anisotropy=base.anisotropy;texture.needsUpdate=true
  }
  kept.clear()
  return
 }
 list??=fetch('/hd/index.json').then(async res=>new Set<string>(await res.json())).catch(()=>new Set<string>())
 const available=await list
 if(ticket!==generation)return
 const queue=new Map<T.Texture,string>()
 scene.traverse(o=>{
  const m=(o as T.Mesh).material as T.MeshStandardMaterial|undefined
  if(!m)return
  for(const t of [m.map,m.normalMap,m.roughnessMap]){
   if(!t||kept.has(t)||queue.has(t))continue
   const file=name(t)
   if(file&&available.has(file))queue.set(t,file)
  }
 })
 async function worker(){
  while(ticket===generation&&queue.size){
   let next=queue.keys().next().value!
   for(const t of queue.keys())if((priority.get(t)??Infinity)<(priority.get(next)??Infinity))next=t
   const file=queue.get(next)!
   queue.delete(next)
   const img=new Image();img.decoding='async';img.src='/hd/'+file
   try{await img.decode()}catch{continue}
   if(ticket!==generation)return
   kept.set(next,{image:next.image,anisotropy:next.anisotropy})
   next.image=img;next.anisotropy=anisotropy;next.needsUpdate=true;done()
   await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
  }
 }
 await Promise.all([worker(),worker()])
}
