import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {computeBoundsTree,acceleratedRaycast} from 'three-mesh-bvh'
import {software,phone} from '../device'
import {paint,PLACEHOLDERS} from '../art'
import {approach,release as untween} from '../transitions'
import type {Artwork,ArtworkPlaque,ArtworkSlot,FrameStyle} from './types'
import type {ArtworkRegistry} from './data'
;(T.BufferGeometry.prototype as unknown as {computeBoundsTree:typeof computeBoundsTree}).computeBoundsTree=computeBoundsTree
T.Mesh.prototype.raycast=acceleratedRaycast
// ArtworkSlotManager, ArtworkFrameFactory, ArtworkTextureLoader, ArtworkCacheManager and ArtworkPlaqueRenderer in one place.
// Frames, works and plaques take the baked light of the wall behind them, so replacing a work never needs a new bake.

// ---- frame profiles: offset from the image edge outwards and distance from the wall, metres ----
type Profile={ring:[number,number][],mat:number,glass:boolean,canvas:number,colour:number,rough:number,metal:number}
export const STYLES:Record<FrameStyle,Profile>={
 'black-wood':{ring:[[.047,0],[.047,.036],[.043,.041],[.016,.041],[.007,.034],[0,.031],[0,.012]],mat:.075,glass:true,canvas:0,colour:0x17140f,rough:.42,metal:0},
 'oak':{ring:[[.036,0],[.036,.043],[.031,.047],[.008,.047],[0,.04],[0,.004]],mat:0,glass:false,canvas:.03,colour:0x8a6a45,rough:.55,metal:0},
 'white-float':{ring:[[.02,0],[.02,.052],[.013,.052],[.013,.006],[-.002,.006]],mat:0,glass:false,canvas:.038,colour:0xe4e0d6,rough:.6,metal:0},
 'aluminium':{ring:[[.014,0],[.014,.026],[.011,.029],[.003,.029],[0,.026],[0,.014]],mat:.06,glass:true,canvas:0,colour:0xb9bcbd,rough:.3,metal:1},
 'none':{ring:[],mat:0,glass:false,canvas:.025,colour:0xffffff,rough:.8,metal:0}
}
// A ring between two centred rectangles; a profile is a list of them, so the corners are true mitres.
function rings(list:{w:number,h:number,z:number}[]){
 const p:number[]=[]
 const corner=(r:{w:number,h:number,z:number},k:number)=>[[-1,-1],[1,-1],[1,1],[-1,1]][k].map((s,i)=>s*(i?r.h:r.w)/2).concat(r.z)
 for(let i=0;i<list.length-1;i++)for(let k=0;k<4;k++){
  const a=corner(list[i],k),b=corner(list[i],(k+1)%4),c=corner(list[i+1],(k+1)%4),d=corner(list[i+1],k)
  p.push(...a,...b,...c,...a,...c,...d)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g
}
const box=(w:number,h:number,d:number,z:number)=>new T.BoxGeometry(w,h,d).translate(0,0,z+d/2).toNonIndexed()
// Size of the frame opening and of the visible image for a slot and its work.
export function layout(slot:ArtworkSlot,art:Artwork|null,aspect:number){
 const s=STYLES[slot.frameStyle],border=(s.ring[0]?.[0]??0)+s.mat,maxW=slot.widthMeters-2*border,maxH=slot.heightMeters-2*border
 let w=art?.widthMeters??maxW,h=art?.heightMeters??w/aspect
 if(!art?.widthMeters||!art.heightMeters){if(w/h>maxW/maxH){w=maxW;h=w/aspect}else{h=maxH;w=h*aspect}}
 const k=Math.min(1,maxW/w,maxH/h);w*=k;h*=k
 // contain: the opening keeps the slot proportions and the mat takes up the difference.
 const ow=slot.fit==='contain'?maxW:w,oh=slot.fit==='contain'?maxH:h
 return {w,h,ow,oh,outerW:ow+2*border,outerH:oh+2*border,border,style:s}
}
export function frameParts(slot:ArtworkSlot,art:Artwork|null,aspect:number){
 const L=layout(slot,art,aspect),s=L.style,frame:T.BufferGeometry[]=[],mat:T.BufferGeometry[]=[],shadow:T.BufferGeometry[]=[]
 const ow=L.ow+2*s.mat,oh=L.oh+2*s.mat
 if(s.ring.length)frame.push(rings(s.ring.map(([o,z])=>({w:ow+2*o,h:oh+2*o,z}))))
 let face=.032
 if(s.mat){
  // Board with a bevelled window; its white core shows on the cut.
  const z=.012,b=.0016
  mat.push(rings([{w:ow,h:oh,z},{w:L.w+2*b,h:L.h+2*b,z},{w:L.w,h:L.h,z:z-b}]),box(ow,oh,.004,z-.009))
  face=z-b+.0002
 }else if(s.canvas){
  // Stretched canvas: the sides carry the colour of primed linen.
  const d=s.canvas;mat.push(rings([{w:L.w,h:L.h,z:.004},{w:L.w,h:L.h,z:.004+d},{w:L.w-.004,h:L.h-.004,z:.004+d+.0015}]))
  face=.004+d+.0016
 }
 // Soft occlusion on the wall around the frame, a little stronger below where the lamp above throws it.
 const sw=L.outerW+.1,sh=L.outerH+.12
 shadow.push(new T.PlaneGeometry(sw,sh).translate(0,-.025,.0015))
 const image=new T.PlaneGeometry(L.w,L.h).translate(0,0,face)
 const glass=s.glass?new T.PlaneGeometry(ow,oh).translate(0,0,(s.ring.at(-1)?.[1]??.03)+.002):null
 return {L,frame:frame.length?mergeGeometries(frame):null,mat:mat.length?mergeGeometries(mat.map(g=>{const n=g.index?g.toNonIndexed():g;n.deleteAttribute('uv');return n})):null,shadow:shadow[0],image,glass}
}
// ---- light from the wall ----
type Chart={o:T.Vector3,a:T.Vector3,b:T.Vector3,uo:T.Vector2,ua:T.Vector2,ub:T.Vector2,n:T.Vector3}
const ray=new T.Raycaster()
let walls:T.Object3D[]=[]
export function surfaces(list:T.Object3D[]){
 walls=list
 for(const z of list)z.traverse(o=>{const m=o as T.Mesh;if(m.isMesh&&!(m as T.InstancedMesh).isInstancedMesh&&m.geometry.getAttribute('uv1')&&!m.geometry.boundsTree)(m.geometry as unknown as {computeBoundsTree:()=>void}).computeBoundsTree()})
}
export const occluders=()=>walls
// The affine map from a wall triangle to its place in the light atlas, extended over the plane of that wall.
function chartAt(origin:T.Vector3,dir:T.Vector3,far=1.2):{chart:Chart,point:T.Vector3}|null{
 ray.set(origin,dir);ray.far=far;(ray as unknown as {firstHitOnly:boolean}).firstHitOnly=true
 const hit=ray.intersectObjects(walls,true).find(h=>(h.object as T.Mesh).geometry.getAttribute('uv1')&&h.face)
 if(!hit)return null
 const m=hit.object as T.Mesh,g=m.geometry,p=g.getAttribute("position") as T.BufferAttribute,u=g.getAttribute("uv1") as T.BufferAttribute,f=hit.face!
 const P=[f.a,f.b,f.c].map(i=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)),U=[f.a,f.b,f.c].map(i=>new T.Vector2().fromBufferAttribute(u,i))
 return {point:hit.point,chart:{o:P[0],a:P[1].clone().sub(P[0]),b:P[2].clone().sub(P[0]),uo:U[0],ua:U[1].clone().sub(U[0]),ub:U[2].clone().sub(U[0]),n:P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize()}}
}
function uvOf(c:Chart,q:T.Vector3){
 const d=q.clone().sub(c.o),aa=c.a.dot(c.a),ab=c.a.dot(c.b),bb=c.b.dot(c.b),da=d.dot(c.a),db=d.dot(c.b),den=aa*bb-ab*ab
 const s=(bb*da-ab*db)/den,t=(aa*db-ab*da)/den
 return c.uo.clone().addScaledVector(c.ua,s).addScaledVector(c.ub,t)
}
// Wall point behind a slot centre and the light chart there; null when there is no wall.
export function anchor(slot:ArtworkSlot){
 const q=new T.Quaternion(...slot.rotation),n=new T.Vector3(0,0,1).applyQuaternion(q),o=new T.Vector3(...slot.position).addScaledVector(n,.3)
 const hit=chartAt(o,n.clone().negate())
 return hit?{point:hit.point,chart:hit.chart,q,n}:null
}
// Give a slot-local geometry the light of the wall point behind each vertex, clamped to what was seen on that wall.
function lightFrom(g:T.BufferGeometry,base:T.Matrix4,at:{chart:Chart},lo:T.Vector2,hi:T.Vector2){
 const p=g.getAttribute('position'),uv=new Float32Array(p.count*2),v=new T.Vector3()
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).setZ(0).applyMatrix4(base);const w=uvOf(at.chart,v).clamp(lo,hi);uv[i*2]=w.x;uv[i*2+1]=w.y}
 g.setAttribute('uv1',new T.BufferAttribute(uv,2));return g
}
// ---- textures ----
// ArtworkCacheManager: one texture per image, counted, freed when no slot shows it.
const cache=new Map<string,{tex:Promise<T.Texture>,users:number,aspect:number}>()
const loader=new T.ImageBitmapLoader();loader.setOptions({imageOrientation:'flipY',colorSpaceConversion:'none'} as ImageBitmapOptions)
let maxAniso=8
export const configure=(r:T.WebGLRenderer)=>{maxAniso=r.capabilities.getMaxAnisotropy()}
function finish(t:T.Texture){t.colorSpace=T.SRGBColorSpace;t.anisotropy=software?2:maxAniso;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t}
export function texture(url:string,registry:ArtworkRegistry){
 let e=cache.get(url)
 if(!e){
  const made:{tex:Promise<T.Texture>,users:number,aspect:number}={users:0,aspect:.8,tex:null as unknown as Promise<T.Texture>}
  made.tex=(async()=>{
   const placeholder=/^generated:placeholder-(\d+)$/.exec(url)
   if(placeholder){const c=paint((+placeholder[1]-1)%PLACEHOLDERS);made.aspect=c.width/c.height;return finish(new T.CanvasTexture(c))}
   let bitmap:ImageBitmap
   if(url.startsWith('local:')){const blob=await registry.image(url);if(!blob)throw new Error('missing image '+url);bitmap=await createImageBitmap(blob,{imageOrientation:'flipY'})}
   else bitmap=await loader.loadAsync(url) as ImageBitmap
   made.aspect=bitmap.width/bitmap.height
   const t=new T.Texture(bitmap);t.flipY=false;return finish(t)
  })()
  cache.set(url,e=made)
 }
 e.users++;return e
}
export function release(url:string){const e=cache.get(url);if(!e)return;if(--e.users<=0){cache.delete(url);e.tex.then(t=>{(t.image as ImageBitmap)?.close?.();t.dispose()}).catch(()=>{})}}
// ---- plaques ----
// ArtworkPlaqueRenderer: text drawn into shared atlas pages, one merged body and one merged face per page.
const CELL=[512,330],COLS=8,ROWS=12
export const PLAQUE={w:.14,h:.09,d:.003}
export function plaqueFor(slot:ArtworkSlot,stored:Partial<ArtworkPlaque>|undefined,outerW:number):ArtworkPlaque{
 const placement=stored?.placement??'RIGHT',x=(outerW/2+.16+PLAQUE.w/2)*(placement==='RIGHT'?1:-1)
 return {id:slot.plaqueId,artworkSlotId:slot.id,localPosition:stored?.localPosition??[x,-.17,0],   // centre 1.45 m above the floor, the slot centre being at 1.62 m
  widthMeters:stored?.widthMeters??PLAQUE.w,heightMeters:stored?.heightMeters??PLAQUE.h,placement,interactive:stored?.interactive??true}
}
function write(g:CanvasRenderingContext2D,x:number,y:number,art:Artwork|null,english:boolean){
 const [W,H]=CELL,rtl=!english,pad=34,edge=rtl?x+W-pad:x+pad
 g.fillStyle='#f3f0e8';g.fillRect(x,y,W,H)
 g.direction=rtl?'rtl':'ltr';g.textAlign=rtl?'right':'left';g.fillStyle='#1d1b18'
 const pick=(t?:{fa:string,en?:string})=>t?(english?t.en??t.fa:t.fa):''
 const fits=(s:string,max:number)=>{let t=s;while(g.measureText(t).width>max&&t.length>2)t=t.slice(0,-2);return t===s?s:t+'…'}
 const face=english?'Georgia, "Times New Roman", serif':'Tahoma, "Vazirmatn", sans-serif'
 if(!art){g.font=`26px ${face}`;g.fillText(english?'No work assigned':'اثری قرار نگرفته است',edge,y+70);return}
 g.font=`bold 36px ${face}`;g.fillText(fits(pick(art.title),W-2*pad),edge,y+66)
 g.font=`29px ${face}`;g.fillStyle='#3a3732';const who=pick(art.artist);if(who)g.fillText(fits(who,W-2*pad),edge,y+112)
 g.font=`25px ${face}`;g.fillStyle='#55514a'
 const lines=[[art.creationYear,art.medium].filter(Boolean).join(english?', ':'، '),art.dimensions??''].filter(Boolean)
 lines.forEach((l,i)=>g.fillText(fits(l!,W-2*pad),edge,y+158+i*34))
 if(art.placeholder){g.font=`italic 21px ${face}`;g.fillStyle='#7a5a3a';g.fillText(english?'Invented placeholder, not a collection work':'تصویر جایگزین؛ اثری از مجموعه نیست',edge,y+H-34)}
}
// ---- slot manager ----
type Shown={slot:ArtworkSlot,art:Artwork|null,plaque:ArtworkPlaque,group:T.Group,image:T.Mesh,hit:T.Mesh,plaqueHit:T.Mesh,url:string|null,base:T.Matrix4,lo:T.Vector2,hi:T.Vector2,chart:Chart|null}
export class ArtworkSlotManager{
 readonly root=new T.Group()
 readonly shown=new Map<string,Shown>()
 readonly targets:T.Mesh[]=[]
 english=false
 private frames=new Map<number,T.MeshStandardMaterial>()
 private pages:{canvas:HTMLCanvasElement,tex:T.CanvasTexture}[]=[]
 private plaqueMeshes:T.Mesh[]=[]
 private matBoard=this.material(0xf2efe6,.9,0)
 private canvasEdge=this.material(0xe9e2d2,.95,0)
 private glass=software?null:new T.MeshStandardMaterial({color:0xffffff,roughness:.04,metalness:0,transparent:true,opacity:.07,depthWrite:false})
 private shadowMat=new T.MeshBasicMaterial({color:0x000000,transparent:true,depthWrite:false,alphaMap:shadowTexture(),opacity:.42,polygonOffset:true,polygonOffsetFactor:-1})
 private body=this.material(0xf3f0e8,.88,0)
 private hitMat=new T.MeshBasicMaterial({visible:false})
 private lightMap:T.Texture|null=null
 constructor(readonly registry:ArtworkRegistry,readonly base:ArtworkSlot[]){this.root.name='Artworks'}
 setLight(map:T.Texture|null){this.lightMap=map;this.root.traverse(o=>{const m=(o as T.Mesh).material as T.MeshStandardMaterial;if(m&&'lightMap' in m&&m!==this.shadowMat as unknown){m.lightMap=map;m.lightMapIntensity=1;m.needsUpdate=true}})}
 private material(colour:number,rough:number,metal:number){
  const m=software?new T.MeshLambertMaterial({color:colour}):new T.MeshStandardMaterial({color:colour,roughness:rough,metalness:metal})
  return m as T.MeshStandardMaterial
 }
 frameMaterial(style:FrameStyle){const s=STYLES[style];let m=this.frames.get(s.colour);if(!m){m=this.material(s.colour,s.rough,s.metal);this.frames.set(s.colour,m)}return m}
 // Slot as built, with any served or saved changes on top.
 slot(id:string):ArtworkSlot{const b=this.base.find(s=>s.id===id)!;return {...b,...this.registry.catalogue.slots[id],id,layer:b.layer}}
 all(){return this.base.map(s=>this.slot(s.id))}
 async build(){for(const s of this.base)await this.place(this.slot(s.id),false);this.plaques()}
 // Build or rebuild one slot from its data. Old textures and geometry are freed.
 async place(slot:ArtworkSlot,redraw=true){
  const old=this.shown.get(slot.id)
  if(old){this.root.remove(old.group);old.group.traverse(o=>{const m=o as T.Mesh;if(m.isMesh){m.geometry.dispose();const mm=m.material as T.Material,g=this.glow.get(mm);if(g)untween(g);if(mm!==this.hitMat&&mm.userData.own)mm.dispose()}});if(old.url)release(old.url);this.targets.splice(0,this.targets.length,...this.targets.filter(t=>t.userData.slot!==slot.id))}
  this.shown.delete(slot.id)
  if(!slot.isEnabled){if(redraw)this.plaques();return}
  const at=anchor(slot);if(!at){console.warn('no wall behind',slot.id);return}
  const art=this.registry.artwork(slot.artworkId),url=art?.imageUrl??null,entry=url?texture(url,this.registry):null
  let map:T.Texture|null=null
  try{map=entry?await entry.tex:null}catch(e){console.warn(e)}
  const aspect=entry?.aspect??.8,parts=frameParts(slot,art,aspect)
  const group=new T.Group();group.position.copy(at.point).addScaledVector(at.n,.0005);group.quaternion.copy(at.q);group.updateMatrixWorld()
  const base=group.matrixWorld.clone(),lo=new T.Vector2(1,1),hi=new T.Vector2(0,0)
  // Where the wall chart stops, light is held at its last value.
  const L=parts.L,stored=this.registry.catalogue.plaques[slot.id],plaque=plaqueFor(slot,stored,L.outerW)
  for(const [x,y] of [[0,0],[-L.outerW/2-.06,-L.outerH/2-.08],[L.outerW/2+.06,-L.outerH/2-.08],[-L.outerW/2-.06,L.outerH/2+.06],[L.outerW/2+.06,L.outerH/2+.06],[plaque.localPosition[0],plaque.localPosition[1]]]){
   const q=new T.Vector3(x,y,0).applyMatrix4(base),hit=chartAt(q.clone().addScaledVector(at.n,.3),at.n.clone().negate(),.6)
   if(hit&&hit.chart.n.dot(at.chart.n)>.999&&Math.abs(hit.point.clone().sub(at.point).dot(at.n))<.01){const w=uvOf(at.chart,q);lo.min(w);hi.max(w)}
  }
  const add=(g:T.BufferGeometry|null,m:T.Material|null,cast=false)=>{if(!g||!m)return null;const mesh=new T.Mesh(lightFrom(g,base,at,lo,hi),m);mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh);return mesh}
  add(parts.shadow,this.shadowMat)
  add(parts.frame,this.frameMaterial(slot.frameStyle),true)
  add(parts.mat,STYLES[slot.frameStyle].mat?this.matBoard:this.canvasEdge)
  const artMat=software?new T.MeshLambertMaterial({map,color:map?0xffffff:0xd8d4cc}):new T.MeshStandardMaterial({map,color:map?0xffffff:0xd8d4cc,roughness:STYLES[slot.frameStyle].glass?.7:.82,metalness:0})
  artMat.userData.own=true;if(this.lightMap){(artMat as T.MeshStandardMaterial).lightMap=this.lightMap}
  const image=add(parts.image,artMat)!
  if(this.glass&&parts.glass)add(parts.glass,this.glass)
  // Hit areas: the whole frame for the work, a margin round the plaque.
  const hit=new T.Mesh(new T.PlaneGeometry(L.outerW,L.outerH).translate(0,0,.05),this.hitMat),plaqueHit=new T.Mesh(new T.PlaneGeometry(plaque.widthMeters+.12,plaque.heightMeters+.1).translate(plaque.localPosition[0],plaque.localPosition[1],.02),this.hitMat)
  hit.userData={slot:slot.id,kind:'art'};plaqueHit.userData={slot:slot.id,kind:'plaque'};plaqueHit.visible=hit.visible=true
  group.add(hit);if(plaque.interactive)group.add(plaqueHit);this.targets.push(hit);if(plaque.interactive)this.targets.push(plaqueHit)
  for(const m of [this.matBoard,this.canvasEdge,this.frameMaterial(slot.frameStyle),this.glass,this.body])if(m&&this.lightMap)m.lightMap=this.lightMap
  this.root.add(group)
  this.shown.set(slot.id,{slot,art,plaque,group,image,hit,plaqueHit,url,base,lo,hi,chart:at.chart})
  if(redraw)this.plaques()
 }
 // Text in the atlas and merged plaque bodies; redrawn after any change, or when the language changes.
 plaques(){
  for(const m of this.plaqueMeshes){this.root.remove(m);m.geometry.dispose()}
  this.plaqueMeshes=[]
  const list=[...this.shown.values()],per=COLS*ROWS
  while(this.pages.length<Math.ceil(list.length/per)){const c=document.createElement('canvas'),k=phone?.375:1;c.width=CELL[0]*COLS*k;c.height=CELL[1]*ROWS*k;c.getContext('2d')!.setTransform(k,0,0,k,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=software?2:maxAniso;this.pages.push({canvas:c,tex})}
  const bodies:T.BufferGeometry[]=[],faces:T.BufferGeometry[][]=this.pages.map(()=>[])
  const shape=new T.Shape(),w=PLAQUE.w/2-.0015,h=PLAQUE.h/2-.0015,r=.003
  shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h)
  const slab=new T.ExtrudeGeometry(shape,{depth:PLAQUE.d-.0016,bevelEnabled:true,bevelThickness:.0008,bevelSize:.0012,bevelSegments:2,curveSegments:4}).translate(0,0,.0008)
  list.forEach((s,i)=>{
   const page=Math.floor(i/per),cell=i%per,cx=(cell%COLS)*CELL[0],cy=Math.floor(cell/COLS)*CELL[1],g=this.pages[page].canvas.getContext('2d')!
   write(g,cx,cy,s.art,this.english)
   const m=new T.Matrix4().makeTranslation(...s.plaque.localPosition),k=new T.Matrix4().makeScale(s.plaque.widthMeters/PLAQUE.w,s.plaque.heightMeters/PLAQUE.h,1)
   const own=slab.clone().applyMatrix4(k).applyMatrix4(m),face=new T.PlaneGeometry(PLAQUE.w-.006,PLAQUE.h-.006).applyMatrix4(k).applyMatrix4(m).translate(0,0,PLAQUE.d+.0003),uv=face.getAttribute('uv')
   for(let j=0;j<uv.count;j++)uv.setXY(j,(cx+uv.getX(j)*CELL[0])/(CELL[0]*COLS),1-(cy+(1-uv.getY(j))*CELL[1])/(CELL[1]*ROWS))
   for(const g2 of [own,face]){lightFrom(g2,s.base,{chart:s.chart!},s.lo,s.hi);g2.applyMatrix4(s.base)}
   // The plaque geometry is in world space; its light follows the wall it is fixed to.
   bodies.push(own);faces[page].push(face.index?face.toNonIndexed():face)
  })
  this.pages.forEach(p=>p.tex.needsUpdate=true)
  if(bodies.length){const b=new T.Mesh(mergeGeometries(bodies),this.body);b.receiveShadow=true;b.castShadow=true;b.name='plaques';this.root.add(b);this.plaqueMeshes.push(b)}
  faces.forEach((f,i)=>{if(!f.length)return;const m=software?new T.MeshLambertMaterial({map:this.pages[i].tex}):new T.MeshStandardMaterial({map:this.pages[i].tex,roughness:.85});if(this.lightMap)m.lightMap=this.lightMap;const mesh=new T.Mesh(mergeGeometries(f),m);mesh.name='plaque text';this.root.add(mesh);this.plaqueMeshes.push(mesh)})
 }
 // Draw only nearby works; the rest wait.
 cull(eye:T.Vector3){for(const s of this.shown.values()){const d=s.group.position.distanceTo(eye);s.group.visible=d<38&&Math.abs(s.group.position.y-eye.y-1.6)<4.5}}
 // Subtle cue: the plaque face and frame lift a little in brightness while targeted.
 // Called while a highlight eases, so an on-demand renderer draws the frames in between.
 onChange:()=>void=()=>{}
 private glow=new WeakMap<T.Material,{v:number}>()
 // The work under the visitor's aim brightens by 6 % over 0.15 s and settles back the same way; nothing moves.
 highlight(id:string|null){for(const s of this.shown.values()){
  const m=s.image.material as T.MeshStandardMaterial,goal=s.slot.id===id?1.06:1
  let g=this.glow.get(m);if(!g){g={v:m.color.r};this.glow.set(m,g)}
  approach(g,'v',goal,.15,()=>{m.color.setScalar(g!.v);this.onChange()})
 }}
}
function shadowTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')!,img=g.createImageData(128,128)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const dx=Math.max(0,Math.abs(x-63.5)-44)/20,dy=Math.max(0,Math.abs(y-63.5)-42)/22,d=Math.hypot(dx,dy),a=Math.max(0,1-d)**2*(Math.abs(x-63.5)<44&&Math.abs(y-63.5)<42?1:1)
  img.data.set([a*255,a*255,a*255,255],(y*128+x)*4)
 }
 g.putImageData(img,0,0);const t=new T.CanvasTexture(c);return t
}
