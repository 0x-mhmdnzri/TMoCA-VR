import * as T from 'three'
import type {ArtworkSlotManager} from './display'
import {occluders} from './display'
import type {Artwork} from './types'
import {show,hide,toggle} from '../transitions'
// ArtworkInteractionSystem and ArtworkInformationPanel. Interaction never moves or turns the visitor.
export type Target={slot:string,kind:'art'|'plaque',distance:number,point:T.Vector3}
const REACH={art:7,plaque:3}
const ray=new T.Raycaster(),blocker=new T.Raycaster()
;(blocker as unknown as {firstHitOnly:boolean}).firstHitOnly=true
const fields:[keyof Artwork,string,string][]=[['creationYear','سال','Year'],['historicalPeriod','دوره','Period'],['artisticMovement','جنبش هنری','Movement'],['medium','مواد و فن','Medium'],['dimensions','ابعاد','Dimensions']]
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!))
export class ArtworkInteractionSystem{
 focus:Target|null=null
 open:string|null=null
 english=false
 onEdit:((slot:string)=>void)|null=null
 private hint=document.getElementById('artHint')!
 private panel=document.getElementById('artPanel')!
 private viewer=document.getElementById('artViewer')!
 private world:T.Mesh|null=null
 constructor(readonly manager:ArtworkSlotManager,readonly camera:T.Camera,readonly scene:T.Scene){
  this.panel.addEventListener('click',e=>{
   const b=(e.target as HTMLElement).closest('button');if(!b)return
   if(b.dataset.act==='close')this.close()
   if(b.dataset.act==='more')this.panel.classList.toggle('expanded')
   if(b.dataset.act==='inspect')this.inspect()
   if(b.dataset.act==='edit'&&this.open)this.onEdit?.(this.open)
  })
  this.viewer.onclick=()=>hide(this.viewer)
 }
 // Nearest work or plaque on this ray that no wall, floor or ceiling hides.
 cast(origin:T.Vector3,dir:T.Vector3):Target|null{
  ray.set(origin,dir);ray.far=REACH.art
  const hits=ray.intersectObjects(this.manager.targets.filter(t=>t.parent?.visible),false)
  for(const h of hits){
   const kind=h.object.userData.kind as 'art'|'plaque';if(h.distance>REACH[kind])continue
   blocker.set(origin,dir);blocker.far=Math.max(0,h.distance-.09)
   if(blocker.intersectObjects(occluders(),true).length)return null
   // A plaque wins over the frame it sits next to when both are hit.
   const p=hits.find(o=>o.object.userData.slot===h.object.userData.slot&&o.object.userData.kind==='plaque'&&o.distance<=REACH.plaque)
   return {slot:h.object.userData.slot,kind:p?'plaque':kind,distance:h.distance,point:h.point}
  }
  return null
 }
 // Called each drawn frame with the view ray: the centre of the screen, or the mouse when it is free.
 update(origin:T.Vector3,dir:T.Vector3){
  const t=this.cast(origin,dir),before=this.focus?.slot+':'+this.focus?.kind,now=t?.slot+':'+t?.kind
  this.focus=t
  if(before!==now){this.manager.highlight(t?.slot??null);this.cue()}
  return before!==now
 }
 private cue(){
  const t=this.focus;toggle(this.hint,!!t&&this.open===null)
  // On touch screens the key is a tap.
  const key=matchMedia('(pointer:coarse)').matches?(this.english?'Tap':'ضربه'):'E'
  if(t)this.hint.textContent=key+' · '+(this.english?(t.kind==='plaque'?'read the label':'about this work'):(t.kind==='plaque'?'خواندن برچسب':'دربارهٔ اثر'))
 }
 activate(t=this.focus){if(t)this.show(t.slot);return !!t}
 show(slotId:string){
  const s=this.manager.shown.get(slotId);if(!s)return
  this.open=slotId;hide(this.hint)
  const a=s.art,en=this.english,pick=(t?:{fa:string,en?:string})=>t?(en?t.en??t.fa:t.fa):''
  const rows=a?fields.filter(([k])=>a[k]).map(([k,fa,e])=>`<dt>${en?e:fa}</dt><dd>${esc(String(a[k]))}</dd>`).join(''):''
  this.panel.dir=en?'ltr':'rtl';this.panel.lang=en?'en':'fa'
  this.panel.innerHTML=a?`<h2>${esc(pick(a.title))}</h2>${pick(a.artist)?`<p class="who">${esc(pick(a.artist))}</p>`:''}
   ${a.placeholder?`<p class="notice">${en?'This image is an invented placeholder. It is not a work of the museum collection, and nothing about it is documented.':'این تصویر جایگزینی ساختگی است، نه اثری از مجموعهٔ موزه؛ هیچ اطلاعی دربارهٔ آن مستند نیست.'}</p>`:''}
   ${rows?`<dl>${rows}</dl>`:''}${pick(a.description)?`<p class="text">${esc(pick(a.description))}</p>`:''}
   ${pick(a.historicalContext)?`<div class="more"><h3>${en?'Context':'زمینهٔ تاریخی و هنری'}</h3><p>${esc(pick(a.historicalContext))}</p></div><button data-act="more">${en?'More':'بیشتر'}</button>`:''}
   ${a.attribution||a.rightsInformation?`<small>${esc([a.attribution,a.rightsInformation].filter(Boolean).join(' · '))}</small>`:''}`
   :`<h2>${en?'Empty display place':'جای خالی نمایش'}</h2><p>${s.slot.id}</p>`
  this.panel.innerHTML+=`<nav><button data-act="inspect"${a?'':' disabled'}>${en?'View colours':'دیدن رنگ‌ها'}</button>${this.onEdit?`<button data-act="edit">${en?'Edit':'ویرایش'}</button>`:''}<button data-act="close" aria-label="close">${en?'Close':'بستن'}</button></nav><small class="slot">${s.slot.id} · ${s.slot.layer==='INTERPRETIVE_ARCHITECTURE'?(en?'interpretive space':'فضای تفسیری'):(en?'gallery wall':'دیوار گالری')}</small>`
  show(this.panel);this.panel.classList.remove('expanded');(this.panel.querySelector('[data-act=close]') as HTMLElement).focus({preventScroll:true})
 }
 close(){hide(this.panel);this.open=null;hide(this.viewer);this.hideWorld();this.cue()}
 // Neutral grey around the image as the browser decodes it: no scene light, no tone curve.
 inspect(){
  const s=this.open?this.manager.shown.get(this.open):null,img=s?.image.material as T.MeshStandardMaterial|undefined,src=img?.map?.image as HTMLCanvasElement|ImageBitmap|undefined
  if(!s||!src)return
  const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d')!
  if(src instanceof HTMLCanvasElement)g.drawImage(src,0,0);else{g.translate(0,c.height);g.scale(1,-1);g.drawImage(src,0,0)}
  this.viewer.replaceChildren(c);show(this.viewer)
 }
 // In a headset the same text stands beside the work as a small board facing the visitor.
 showWorld(slotId:string,head:T.Vector3){
  const s=this.manager.shown.get(slotId);if(!s)return
  this.hideWorld();this.open=slotId
  const a=s.art,en=this.english,pick=(t?:{fa:string,en?:string})=>t?(en?t.en??t.fa:t.fa):''
  const c=document.createElement('canvas');c.width=1024;c.height=640;const g=c.getContext('2d')!
  g.fillStyle='#f2efe7';g.fillRect(0,0,1024,640);g.fillStyle='#1b1a17';g.direction=en?'ltr':'rtl';g.textAlign=en?'left':'right'
  const x=en?56:968;let y=86
  const line=(t:string,font:string)=>{g.font=font;const words=t.split(' ');let l='';for(const w of words){if(g.measureText(l+w).width>900){g.fillText(l,x,y);y+=font.startsWith('bold')?50:40;l=''}l+=w+' '}if(l)g.fillText(l,x,y);y+=font.startsWith('bold')?58:44}
  if(a){line(pick(a.title),'bold 44px Tahoma');if(pick(a.artist))line(pick(a.artist),'32px Tahoma')
   for(const [k,fa,e] of fields)if(a[k])line(`${en?e:fa}: ${a[k]}`,'28px Tahoma')
   if(a.placeholder)line(en?'Invented placeholder, not a collection work.':'تصویر جایگزین؛ اثری از مجموعه نیست.','italic 28px Tahoma')
   if(pick(a.description))line(pick(a.description).slice(0,420),'28px Tahoma')}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const board=new T.Mesh(new T.PlaneGeometry(.64,.4),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
  const n=new T.Vector3(0,0,1).applyQuaternion(s.group.quaternion),right=new T.Vector3(1,0,0).applyQuaternion(s.group.quaternion)
  board.position.copy(s.group.position).addScaledVector(n,.55).addScaledVector(right,s.plaque.placement==='LEFT'?-.9:.9);board.position.y=head.y-.15
  board.lookAt(head.x,board.position.y,head.z);this.scene.add(board);this.world=board
 }
 hideWorld(){if(!this.world)return;this.scene.remove(this.world);(this.world.material as T.MeshBasicMaterial).map?.dispose();this.world.geometry.dispose();this.world=null}
}
