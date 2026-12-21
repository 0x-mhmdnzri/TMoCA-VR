import type {ArtworkRegistry,ArtworkRepository} from './data'
import {validate,MAX_BYTES,MIN_EDGE,MAX_EDGE} from './data'
import type {ArtworkSlotManager} from './display'
import {STYLES} from './display'
import type {Artwork,ArtworkSlot,FrameStyle} from './types'
// Curator workflow: pick a slot, upload or replace its image, edit what the label says, size, frame and plaque, preview, save, go back
// to a saved version. Visitors never see it. Rights to show an image are the curator's responsibility; nothing here checks them.
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!))
export class ArtworkUploadService{
 private box=document.getElementById('curator')!
 private file:File|null=null
 private previewUrl:string|null=null
 private slotId=''
 constructor(readonly registry:ArtworkRegistry,readonly repo:ArtworkRepository,readonly manager:ArtworkSlotManager,readonly remote:boolean){
  this.box.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(b)void this.act(b.dataset.act!,b.dataset.arg)})
  this.box.addEventListener('change',e=>{const t=e.target as HTMLInputElement;if(t.name==='slot')this.edit(t.value);if(t.name==='file')void this.pick(t.files?.[0]??null)})
 }
 private v(name:string){return (this.box.querySelector(`[name="${name}"]`) as HTMLInputElement|null)?.value.trim()??''}
 private status(s:string){this.box.querySelector('.status')!.textContent=s}
 edit(slotId:string){
  const slot=this.manager.slot(slotId),art=this.registry.artwork(slot.artworkId),plaque=this.registry.catalogue.plaques[slotId]
  this.slotId=slotId;this.file=null
  const f=(name:string,label:string,value='',type='text')=>`<label><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}"${type==='number'?' step="0.01" min="0.05"':''}></label>`
  const t=(name:string,label:string,value='')=>`<label><span>${label}</span><textarea name="${name}" rows="3">${esc(value)}</textarea></label>`
  const keep=art&&!art.placeholder?art:null
  this.box.innerHTML=`<h2>Curator</h2><p class="warn">${this.remote?'Saving to the museum server.':'Saved in this browser only (IndexedDB). Export to publish.'}</p>
  <label><span>Slot</span><select name="slot">${this.manager.all().map(s=>`<option${s.id===slotId?' selected':''}>${s.id}</option>`).join('')}</select></label>
  ${this.remote?f('token','Access token',sessionStorage.getItem('curator-token')??'','password'):''}
  <label><span>Image (JPEG, PNG, WebP, AVIF; ${MIN_EDGE}–${MAX_EDGE} px; ≤ ${MAX_BYTES/1e6} MB)</span><input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"></label>
  ${f('title.fa','عنوان',keep?.title.fa)}${f('title.en','Title',keep?.title.en)}${f('artist.fa','هنرمند',keep?.artist.fa)}${f('artist.en','Artist',keep?.artist.en)}
  ${f('creationYear','Year',keep?.creationYear)}${f('historicalPeriod','Period',keep?.historicalPeriod)}${f('artisticMovement','Movement',keep?.artisticMovement)}${f('medium','Medium',keep?.medium)}${f('dimensions','Dimensions (label text)',keep?.dimensions)}
  ${f('widthMeters','Work width, m',keep?.widthMeters?.toString(),'number')}${f('heightMeters','Work height, m',keep?.heightMeters?.toString(),'number')}
  ${t('description.fa','توضیح',keep?.description.fa)}${t('description.en','Description',keep?.description.en)}${t('context.fa','زمینهٔ تاریخی',keep?.historicalContext?.fa)}${t('context.en','Historical context',keep?.historicalContext?.en)}
  ${f('attribution','Credit',keep?.attribution)}${f('rights','Rights',keep?.rightsInformation)}
  <label><span>Frame</span><select name="frameStyle">${Object.keys(STYLES).map(s=>`<option${s===slot.frameStyle?' selected':''}>${s}</option>`).join('')}</select></label>
  <label><span>Fit</span><select name="fit"><option value="frame"${slot.fit==='frame'?' selected':''}>frame follows image</option><option value="contain"${slot.fit==='contain'?' selected':''}>keep slot, mat around</option></select></label>
  ${f('slotW','Largest frame width, m',slot.widthMeters.toFixed(2),'number')}${f('slotH','Largest frame height, m',slot.heightMeters.toFixed(2),'number')}
  <label><span>Plaque</span><select name="placement"><option${plaque?.placement!=='LEFT'?' selected':''}>RIGHT</option><option${plaque?.placement==='LEFT'?' selected':''}>LEFT</option></select></label>
  <label><span>Shown</span><select name="enabled"><option value="1">yes</option><option value="0"${slot.isEnabled?'':' selected'}>no</option></select></label>
  <nav><button data-act="preview">Preview</button><button data-act="save">Save</button><button data-act="cancel">Cancel</button><button data-act="history">Versions</button><button data-act="export">Export JSON</button></nav>
  <p class="status" aria-live="polite"></p><div class="versions"></div>`
  this.box.hidden=false
 }
 private async pick(f:File|null){
  this.file=null;if(!f)return
  const bad=await validate(f)
  if(bad){this.status({type:'Only JPEG, PNG, WebP or AVIF.',size:'The file is larger than allowed.',dimensions:`Each side must be between ${MIN_EDGE} and ${MAX_EDGE} pixels.`,unreadable:'The image cannot be read.'}[bad]!);return}
  this.file=f;this.status(f.name+' ready')
 }
 // The edited slot, plaque and work as the form describes them.
 private draft(){
  const slot=this.manager.slot(this.slotId),old=this.registry.artwork(slot.artworkId),now=new Date().toISOString()
  const text=(k:string)=>{const fa=this.v(k+'.fa'),en=this.v(k+'.en');return fa||en?{fa:fa||en,...(en?{en}:{})}:undefined}
  const num=(k:string)=>{const n=parseFloat(this.v(k));return n>0?n:undefined}
  const reuse=old&&!old.placeholder&&!this.file
  const title=text('title')
  const artwork:Artwork|null=this.file||reuse||title?{id:reuse?old!.id:'art-'+Date.now().toString(36),title:title??{fa:'بدون عنوان',en:'Untitled'},artist:text('artist')??{fa:''},
   creationYear:this.v('creationYear')||undefined,historicalPeriod:this.v('historicalPeriod')||undefined,artisticMovement:this.v('artisticMovement')||undefined,medium:this.v('medium')||undefined,
   dimensions:this.v('dimensions')||undefined,widthMeters:num('widthMeters'),heightMeters:num('heightMeters'),description:text('description')??{fa:''},historicalContext:text('context'),
   imageUrl:reuse?old!.imageUrl:old?.imageUrl??'',attribution:this.v('attribution')||undefined,rightsInformation:this.v('rights')||undefined,createdAt:reuse?old!.createdAt:now,updatedAt:now}:null
  if(artwork&&!this.file&&!reuse&&old)artwork.imageUrl=old.imageUrl
  const patch:Partial<ArtworkSlot>&{id:string}={id:slot.id,frameStyle:this.v('frameStyle') as FrameStyle,fit:this.v('fit') as 'frame'|'contain',widthMeters:num('slotW')??slot.widthMeters,heightMeters:num('slotH')??slot.heightMeters,isEnabled:this.v('enabled')==='1',artworkId:artwork?artwork.id:slot.artworkId}
  return {patch,artwork,plaque:{placement:this.v('placement') as 'LEFT'|'RIGHT'}}
 }
 private async act(a:string,arg?:string){
  try{
   if(a==='cancel'){this.box.hidden=true;await this.registry.refresh();await this.manager.place(this.manager.slot(this.slotId));this.drop();return}
   if(a==='preview'){
    const d=this.draft();this.drop()
    if(d.artwork&&this.file){this.previewUrl=URL.createObjectURL(this.file);d.artwork.imageUrl=this.previewUrl}
    const c=this.registry.catalogue;if(d.artwork){c.artworks=c.artworks.filter(x=>x.id!==d.artwork!.id);c.artworks.push(d.artwork)}
    c.slots[this.slotId]={...c.slots[this.slotId],...d.patch};c.plaques[this.slotId]={...c.plaques[this.slotId],...d.plaque}
    await this.manager.place(this.manager.slot(this.slotId));this.status('Preview only; not saved.');return
   }
   if(a==='save'){
    if(this.remote)sessionStorage.setItem('curator-token',this.v('token'))
    const d=this.draft();if(this.file&&!d.artwork)return
    await this.repo.saveSlot(d.patch,d.plaque,d.artwork,this.file??undefined)
    this.drop();await this.registry.refresh();await this.manager.place(this.manager.slot(this.slotId));this.status('Saved '+new Date().toLocaleTimeString());return
   }
   if(a==='history'){
    const list=await this.repo.history(this.slotId)
    this.box.querySelector('.versions')!.innerHTML=list.length?list.map((v,i)=>`<div>${v.savedAt.replace('T',' ').slice(0,19)} · ${esc(v.artwork?.title.fa??v.artwork?.title.en??'—')} <button data-act="restore" data-arg="${i}">Restore</button></div>`).join(''):'No saved versions.'
    ;(this.box as unknown as {versions:unknown}).versions=list;return
   }
   if(a==='restore'){
    const list=(this.box as unknown as {versions:Awaited<ReturnType<ArtworkRepository['history']>>}).versions
    await this.repo.restore(list[+arg!]);await this.registry.refresh();await this.manager.place(this.manager.slot(this.slotId));this.edit(this.slotId);this.status('Restored');return
   }
   if(a==='export'){
    // Served files take the catalogue as it stands; images saved in the browser must be exported separately and their URLs set.
    const c=this.registry.catalogue,local=c.artworks.filter(x=>x.imageUrl.startsWith('local:'))
    for(const [name,data] of [['slots.json',{slots:c.slots,plaques:c.plaques}],['artworks.json',{artworks:c.artworks}]] as const){
     const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));link.download=name;link.click()
    }
    for(const x of local){const b=await this.registry.image(x.imageUrl);if(!b)continue;const link=document.createElement('a');link.href=URL.createObjectURL(b);link.download=x.id+'.'+(b.type.split('/')[1]||'img');link.click()}
    this.status(local.length?`Exported; set imageUrl of ${local.length} works to /artworks/images/<file> before publishing.`:'Exported.')
   }
  }catch(e){this.status('Failed: '+(e as Error).message)}
 }
 private drop(){if(this.previewUrl){URL.revokeObjectURL(this.previewUrl);this.previewUrl=null}}
}
