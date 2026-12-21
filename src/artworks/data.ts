import type {Artwork,ArtworkPlaque,ArtworkSlot,Catalogue,SlotVersion} from './types'
// Where artwork data lives. The served files under /artworks are read by every visitor. Edits go to a repository: the browser's own
// store during development, or the HTTP API of reports/ARTWORK_API_CONTRACT.md once a backend exists (public/artworks/config.json).
export interface ArtworkRepository{
 readonly writable:boolean
 load():Promise<Catalogue>
 saveSlot(slot:Partial<ArtworkSlot>&{id:string},plaque:Partial<ArtworkPlaque>|null,artwork:Artwork|null,image?:Blob):Promise<void>
 history(slotId:string):Promise<SlotVersion[]>
 restore(version:SlotVersion):Promise<void>
 image(key:string):Promise<Blob|null>
}
const empty=():Catalogue=>({slots:{},plaques:{},artworks:[]})
export class StaticRepository implements ArtworkRepository{
 readonly writable=false
 async load(){
  const get=async(n:string)=>{try{const r=await fetch('/artworks/'+n);return r.ok?await r.json():null}catch{return null}}
  const [slots,artworks]=await Promise.all([get('slots.json'),get('artworks.json')])
  return {slots:slots?.slots??{},plaques:slots?.plaques??{},artworks:artworks?.artworks??[]}
 }
 async saveSlot(){throw new Error('read only')}
 async history(){return []}
 async restore(){throw new Error('read only')}
 async image(){return null}
}
// IndexedDB: master images as uploaded, runtime copies, slot overrides and every saved version. Local to one browser profile.
export class LocalRepository implements ArtworkRepository{
 readonly writable=true
 private db:Promise<IDBDatabase>
 constructor(){
  this.db=new Promise((ok,fail)=>{const r=indexedDB.open('tmoca-artworks',1);r.onupgradeneeded=()=>{for(const s of ['state','masters','runtime','versions'])r.result.createObjectStore(s)};r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)})
 }
 private async tx<R>(store:string,mode:IDBTransactionMode,f:(s:IDBObjectStore)=>IDBRequest<R>){
  const db=await this.db;return new Promise<R>((ok,fail)=>{const r=f(db.transaction(store,mode).objectStore(store));r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)})
 }
 async load(){return (await this.tx<Catalogue|undefined>('state','readonly',s=>s.get('catalogue')))??empty()}
 async saveSlot(slot:Partial<ArtworkSlot>&{id:string},plaque:Partial<ArtworkPlaque>|null,artwork:Artwork|null,image?:Blob){
  const c=await this.load();let imageKey:string|null=null
  if(image&&artwork){
   imageKey='local:'+artwork.id+':'+Date.now()
   await this.tx('masters','readwrite',s=>s.put(image,imageKey!))
   const runtime=await derivative(image)
   await this.tx('runtime','readwrite',s=>s.put(runtime,imageKey!))
   artwork.imageUrl=imageKey
  }
  c.slots[slot.id]={...c.slots[slot.id],...slot};if(plaque)c.plaques[slot.id]={...c.plaques[slot.id],...plaque}
  if(artwork){c.artworks=c.artworks.filter(a=>a.id!==artwork.id);c.artworks.push(artwork)}
  await this.tx('state','readwrite',s=>s.put(c,'catalogue'))
  const v:SlotVersion={slotId:slot.id,savedAt:new Date().toISOString(),slot:c.slots[slot.id],artwork,plaque:c.plaques[slot.id]??null,imageKey:artwork?.imageUrl.startsWith('local:')?artwork.imageUrl:null}
  await this.tx('versions','readwrite',s=>s.put(v,slot.id+'@'+v.savedAt))
 }
 async history(slotId:string){
  const all=await this.tx<SlotVersion[]>('versions','readonly',s=>s.getAll(IDBKeyRange.bound(slotId+'@',slotId+'@\uffff')) as IDBRequest<SlotVersion[]>)
  return all.sort((a,b)=>b.savedAt.localeCompare(a.savedAt))
 }
 async restore(v:SlotVersion){
  const c=await this.load();c.slots[v.slotId]=v.slot;if(v.plaque)c.plaques[v.slotId]=v.plaque
  if(v.artwork){c.artworks=c.artworks.filter(a=>a.id!==v.artwork!.id);c.artworks.push(v.artwork)}
  await this.tx('state','readwrite',s=>s.put(c,'catalogue'))
 }
 async image(key:string){
  const r=await this.tx<Blob|undefined>('runtime','readonly',s=>s.get(key));if(r)return r
  return (await this.tx<Blob|undefined>('masters','readonly',s=>s.get(key)))??null
 }
}
// The same operations against the backend described in reports/ARTWORK_API_CONTRACT.md. The server decides who may write.
export class HttpRepository implements ArtworkRepository{
 readonly writable=true
 constructor(private base:string,private token:()=>string|null){}
 private async call(path:string,init:RequestInit={}){
  const t=this.token(),r=await fetch(this.base+path,{...init,headers:{...(init.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(t?{Authorization:'Bearer '+t}:{}),...init.headers}})
  if(!r.ok)throw new Error(r.status+' '+await r.text());return r.status===204?null:r.json()
 }
 load(){return this.call('/catalogue') as Promise<Catalogue>}
 async saveSlot(slot:Partial<ArtworkSlot>&{id:string},plaque:Partial<ArtworkPlaque>|null,artwork:Artwork|null,image?:Blob){
  if(image&&artwork){const f=new FormData();f.append('file',image);const up=await this.call('/artworks/'+encodeURIComponent(artwork.id)+'/image',{method:'POST',body:f});artwork.imageUrl=up.imageUrl;artwork.thumbnailUrl=up.thumbnailUrl}
  if(artwork)await this.call('/artworks/'+encodeURIComponent(artwork.id),{method:'PUT',body:JSON.stringify(artwork)})
  await this.call('/slots/'+encodeURIComponent(slot.id),{method:'PATCH',body:JSON.stringify({slot,plaque})})
 }
 history(slotId:string){return this.call('/slots/'+encodeURIComponent(slotId)+'/versions') as Promise<SlotVersion[]>}
 async restore(v:SlotVersion){await this.call('/slots/'+encodeURIComponent(v.slotId)+'/versions/'+encodeURIComponent(v.savedAt)+'/restore',{method:'POST'})}
 async image(){return null}
}
// Largest runtime copy; the master stays as uploaded.
export const RUNTIME_EDGE=4096
export async function derivative(blob:Blob,edge=RUNTIME_EDGE){
 const bitmap=await createImageBitmap(blob),k=Math.min(1,edge/Math.max(bitmap.width,bitmap.height))
 if(k===1&&/webp|jpeg/.test(blob.type)){bitmap.close();return blob}
 const c=new OffscreenCanvas(Math.round(bitmap.width*k),Math.round(bitmap.height*k));c.getContext('2d')!.drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
 return c.convertToBlob({type:'image/webp',quality:.95})
}
export const ACCEPTED=['image/jpeg','image/png','image/webp','image/avif'],MAX_BYTES=80e6,MIN_EDGE=256,MAX_EDGE=16384
export async function validate(file:File){
 if(!ACCEPTED.includes(file.type))return 'type'
 if(file.size>MAX_BYTES)return 'size'
 try{const b=await createImageBitmap(file),w=b.width,h=b.height;b.close();if(Math.min(w,h)<MIN_EDGE||Math.max(w,h)>MAX_EDGE)return 'dimensions'}catch{return 'unreadable'}
 return null
}
// Served data, then edits from the repository on top: what every part of the system reads.
export class ArtworkRegistry{
 catalogue=empty()
 private listeners=new Set<()=>void>()
 constructor(readonly served:ArtworkRepository,readonly edits:ArtworkRepository|null){}
 async refresh(){
  const base=await this.served.load(),own=this.edits?await this.edits.load().catch(()=>empty()):empty()
  const art=new Map(base.artworks.map(a=>[a.id,a]));for(const a of own.artworks)art.set(a.id,a)
  const slots={...base.slots},plaques={...base.plaques}
  for(const [k,v] of Object.entries(own.slots))slots[k]={...slots[k],...v}
  for(const [k,v] of Object.entries(own.plaques))plaques[k]={...plaques[k],...v}
  this.catalogue={slots,plaques,artworks:[...art.values()]};this.listeners.forEach(f=>f())
 }
 artwork(id:string|null){return id?this.catalogue.artworks.find(a=>a.id===id)??null:null}
 onChange(f:()=>void){this.listeners.add(f)}
 async image(url:string){
  if(url.startsWith('local:')&&this.edits)return this.edits.image(url)
  return null
 }
}
// Curator access. A backend checks its own token; without one the browser store is used only where ?curator is in the address.
export async function repositories(){
 let config:{apiBase?:string}={}
 try{const r=await fetch('/artworks/config.json');if(r.ok)config=await r.json()}catch{/* served without config */}
 const curator=new URLSearchParams(location.search).has('curator')
 const edits=config.apiBase?new HttpRepository(config.apiBase,()=>sessionStorage.getItem('curator-token')):curator||import.meta.env.DEV?new LocalRepository():null
 return {served:new StaticRepository(),edits,curator,remote:!!config.apiBase}
}
