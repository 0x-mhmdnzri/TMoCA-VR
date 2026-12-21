import * as T from 'three'
// Cinematic Ultra: sharper maps for the surfaces that have them. public/hd/index.json lists them; they come from the 4096 px
// procedural masters (masters/textures, not served) and from Poly Haven's 2k scans. Leaving the profile puts the 1024 px maps back.
let list:Set<string>|null=null
const kept=new Map<T.Texture,{image:unknown,anisotropy:number}>()
const name=(t:T.Texture)=>{const src=(t.image as HTMLImageElement|undefined)?.src;return src?decodeURIComponent(src.split('/').pop()!.split('?')[0]):null}
export async function sharpen(scene:T.Scene,on:boolean,anisotropy:number,done:()=>void){
 if(!list){try{list=new Set(await (await fetch('/hd/index.json')).json())}catch{list=new Set()}}
 const textures=new Set<T.Texture>()
 scene.traverse(o=>{const m=(o as T.Mesh).material as T.MeshStandardMaterial|undefined;if(!m)return;for(const t of [m.map,m.normalMap,m.roughnessMap])if(t)textures.add(t)})
 for(const t of textures){
  if(!on){const k=kept.get(t);if(k){t.image=k.image;t.anisotropy=k.anisotropy;t.needsUpdate=true;kept.delete(t)}continue}
  const n=kept.has(t)?null:name(t);if(!n||!list.has(n))continue
  const img=new Image();img.decoding='async';img.src='/hd/'+n
  kept.set(t,{image:t.image,anisotropy:t.anisotropy})
  img.onload=()=>{if(!kept.has(t))return;t.image=img;t.anisotropy=anisotropy;t.needsUpdate=true;done()}
 }
}
