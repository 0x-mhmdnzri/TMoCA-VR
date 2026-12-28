import * as T from 'three'
import {rooms,level} from './offices'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {phone} from './device'

type RecordData={id:string,title:string,details:string,image?:Blob}
type Slot={id:string,room:string,plane:T.BufferGeometry,original:T.CanvasTexture,center:T.Vector3,normal:T.Vector3,
 width:number,height:number,tag:T.Vector3,record?:RecordData,overlay?:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>}
export const catalog:Slot[]=[]
export function register(room:string,plane:T.BufferGeometry,original:T.CanvasTexture,width:number,height:number){
 plane.computeBoundingBox()
 const center=plane.boundingBox!.getCenter(new T.Vector3()),normal=new T.Vector3().fromBufferAttribute(plane.attributes.normal,0)
 const tag=center.clone().addScaledVector(new T.Vector3(normal.z,0,-normal.x),width/2+.24)
 tag.y-=height*.28
 const id=[room,...center.toArray().map(n=>n.toFixed(3)),normal.x.toFixed(0),normal.z.toFixed(0)].join('/')
 catalog.push({id,room,plane,original,width,height,normal,center,tag})
}

function signs(scene:T.Scene,art:T.Group){
 const board=document.createElement('canvas'),k=phone?.5:1;board.width=board.height=4096*k
 const g=board.getContext('2d')!;g.setTransform(k,0,0,k,0,0)   // phones: half-size board, same layout
 const plates:T.BufferGeometry[]=[],doors:T.BufferGeometry[]=[]
 let i=0
 function label(pos:T.Vector3,normal:T.Vector3,w:number,h:number,first:string,second:string,office=false){
  const x=i%16*256,y=Math.floor(i/16)*128;i++
  g.fillStyle=office?'#443b31':'#e9e2d3';g.fillRect(x,y,256,128)
  g.fillStyle=office?'#f0e2c6':'#2e2a24';g.textAlign='center'
  g.font='bold 31px Tahoma';g.fillText(first,x+128,y+54,229)
  g.font='22px Arial';g.fillText(second,x+128,y+98,230)
  const geo=new T.PlaneGeometry(w,h).rotateY(Math.atan2(normal.x,normal.z)).translate(...pos.toArray())
  const uv=geo.attributes.uv
  for(let k=0;k<4;k++)uv.setXY(k,(x+3+250*uv.getX(k))/4096,1-(y+125-122*uv.getY(k))/4096)
  ;(office?doors:plates).push(geo)
 }
 catalog.forEach((s,j)=>label(s.tag,s.normal,.265,.133,'ⓘ   '+String(j+1).padStart(3,'0'),'T M o C A'))
 for(const r of rooms)label(new T.Vector3(r.x+1.04,r.y+1.52,r.z-r.side*.087),new T.Vector3(0,0,-r.side),.65,.325,r.fa,r.en,true)
 for(let j=0;j<=3;j++)label(new T.Vector3(-9.34,level(j)+1.55,3.72),new T.Vector3(-1,0,0),.82,.41,j?'اداری  −'+j:'ورودی ادارات',j?'OFFICES   B'+j:'OFFICES   ↓',true)
 const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.anisotropy=16
 const mat=new T.MeshBasicMaterial({map,color:0xbcb8af})
 art.add(new T.Mesh(mergeGeometries(plates),mat));scene.add(new T.Mesh(mergeGeometries(doors),mat))
}
// Files included intentionally by the curator are served with the exhibition.
type Published=Omit<RecordData,'image'>&{image?:string}
const editions=import.meta.glob<Published>('../exhibition/*.json',{import:'default'})
function exportFrame(data:RecordData){
 const download=(image?:string)=>{
  const file=new Blob([JSON.stringify({...data,image})],{type:'application/json'})
  const a=document.createElement('a');a.href=URL.createObjectURL(file)
  a.download='frame-'+data.id.replaceAll('/','_')+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 if(!data.image)return download()
 const read=new FileReader()
 read.onload=()=>download(String(read.result));read.readAsDataURL(data.image)
}
function store(){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('tmoca.collection',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('works',{keyPath:'id'})
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
}
function save(db:IDBDatabase,data:RecordData){
 return new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('works','readwrite')
  tx.objectStore('works').put(data)
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)
 })
}
const el=(s:string)=>document.getElementById(s) as HTMLInputElement
const dialog=document.getElementById('work') as HTMLDialogElement
const preview=document.getElementById('repro') as HTMLImageElement
const lang=(fa:string,en:string)=>document.documentElement.lang==='fa'?fa:en
let selected:Slot|undefined,url='',db:IDBDatabase|undefined
export function inspecting(){return dialog.open}
function previewImage(blob?:Blob){
 if(url)URL.revokeObjectURL(url)
 url=blob?URL.createObjectURL(blob):''
 preview.src=url||selected!.original.image.toDataURL()
}
function heading(s:Slot){return s.record?.title||lang('اثر فرضی ','Study ')+(catalog.indexOf(s)+1)}
function description(s:Slot){return s.record?.details||lang('هنوز توضیحی برای این قاب ثبت نشده است.','No description has been added for this frame.')}
function open(s:Slot){
 document.exitPointerLock?.();selected=s
 el('workName').textContent=heading(s);el('workText').textContent=description(s)
 el('workTitle').value=s.record?.title||'';el('workDetails').value=s.record?.details||''
 el('workExport').disabled=!s.record
 el('workFile').value='';el('workStatus').textContent=''
 dialog.querySelector('details')!.open=false;preview.classList.remove('zoom')
 for(const e of dialog.querySelectorAll<HTMLElement>('[data-en]'))e.textContent=lang(e.dataset.fa!,e.dataset.en!)
 previewImage(s.record?.image);dialog.showModal()
}
function pick(scene:T.Scene,ray:T.Ray){
 let nearest:Slot|undefined,limit=5
 const hit=new T.Vector3(),plane=new T.Plane()
 for(const s of catalog){
  if(ray.direction.dot(s.normal)>=-.06||!ray.intersectPlane(plane.setFromNormalAndCoplanarPoint(s.normal,s.center),hit))continue
  const d=hit.distanceTo(ray.origin)
  if(d>=limit)continue
  const inside=(p:T.Vector3,w:number,h:number)=>Math.abs(hit.y-p.y)<h*.5&&Math.hypot(hit.x-p.x,hit.z-p.z)<w*.5
  if(inside(s.center,s.width+.09,s.height+.09)||inside(s.tag,.34,.23)){limit=d;nearest=s}
 }
 if(!nearest)return
 const test=new T.Raycaster(ray.origin,ray.direction,.04,limit-.05)
 const geometry:T.Mesh[]=[]
 scene.traverseVisible(o=>{if((o as T.Mesh).isMesh&&['concrete','white','rubble','oak','dark','stone','rubber'].includes(o.name))geometry.push(o as T.Mesh)})
 return test.intersectObjects(geometry,false).length?undefined:nearest
}
let vrCard:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined
export function selectVR(scene:T.Scene,art:T.Group,controller:T.Object3D){
 if(vrCard){vrCard.removeFromParent();vrCard.geometry.dispose();vrCard.material.map?.dispose();vrCard.material.dispose();vrCard=undefined;return true}
 const s=art.visible&&pick(scene,new T.Ray(controller.getWorldPosition(new T.Vector3()),controller.getWorldDirection(new T.Vector3()).negate()))
 if(!s)return false
 const c=document.createElement('canvas');c.width=1024;c.height=640
 const g=c.getContext('2d')!;g.fillStyle='#efe5d2';g.fillRect(0,0,1024,640);g.fillStyle='#24211d';g.textAlign='center'
 g.font='bold 44px Tahoma';g.fillText(heading(s),512,80,940);g.font='34px Tahoma'
 let y=156
 for(const line of description(s).split('\n')){
  let text=''
  for(const word of line.split(' ')){if(g.measureText(text+word).width>900){g.fillText(text,512,y,940);y+=49;text=''}text+=word+' '}
  g.fillText(text,512,y,940);y+=49
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 vrCard=new T.Mesh(new T.PlaneGeometry(1.12,.7),new T.MeshBasicMaterial({map}))
 vrCard.position.copy(s.center).addScaledVector(s.normal,.1);vrCard.lookAt(vrCard.position.clone().add(s.normal));art.add(vrCard)
 return true
}
export function collection(scene:T.Scene,art:T.Group,camera:T.Camera,canvas:HTMLCanvasElement,map:T.Texture,invalidate:()=>void,stop:()=>void){
 signs(scene,art)
 function apply(s:Slot,data:RecordData,img?:ImageBitmap){
  s.record=data
  if(!img)return
  const c=document.createElement('canvas'),g=c.getContext('2d')!
  c.width=2048;c.height=2560
  g.fillStyle='#e8dfcc';g.fillRect(0,0,c.width,c.height)
  const k=Math.min(c.width/img.width,c.height/img.height),w=img.width*k,h=img.height*k
  g.drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h);img.close()
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16
  if(!s.overlay){
   s.overlay=new T.Mesh(s.plane,new T.MeshStandardMaterial({lightMap:map,roughness:.8,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1}))
   s.overlay.position.copy(s.normal).multiplyScalar(.002);art.add(s.overlay)
  }
  s.overlay.material.map?.dispose();s.overlay.material.map=t;s.overlay.material.needsUpdate=true;invalidate()
 }
 async function published(){
  for(const load of Object.values(editions)){
   try{
    const {id,title,details,image}=await load()
    const slot=catalog.find(s=>s.id===id)
    if(!slot||slot.record)continue
    const blob=image&&/^data:image\/(png|jpeg|webp);base64,/.test(image)?await (await fetch(image)).blob():undefined
    const bitmap=blob?await createImageBitmap(blob):undefined
    if(!slot.record)apply(slot,{id,title,details,image:blob},bitmap)
    else bitmap?.close()
   }catch(error){console.warn('Cannot display exhibition file',error)}
  }
 }
 el('workExport').onclick=()=>{if(selected?.record)exportFrame(selected.record)}
 store().then(d=>{
  db=d
  const req=d.transaction('works').objectStore('works').getAll()
  req.onerror=()=>void published()
  req.onsuccess=async()=>{for(const data of req.result){
   const s=catalog.find(s=>s.id===data.id)
   if(s&&!s.record){
    try{apply(s,data,data.image?await createImageBitmap(data.image):undefined)}
    catch{console.warn('Unreadable frame',s.id)}
   }
  }
  await published()
  }
 }).catch(()=>{el('workSave').disabled=true;void published()})
 el('workFile').onchange=()=>previewImage(el('workFile').files?.[0]??selected?.record?.image)
 el('workSave').onclick=async()=>{
  if(!selected||!db)return
  const s=selected,data={id:s.id,title:el('workTitle').value.trim(),details:el('workDetails').value.trim(),image:el('workFile').files?.[0]??s.record?.image}
  el('workSave').disabled=true
  try{
   if(data.image&&!['image/png','image/jpeg','image/webp'].includes(data.image.type))throw Error()
   const img=data.image?await createImageBitmap(data.image):undefined
   await save(db,data);apply(s,data,img)
   if(dialog.open&&selected===s)open(s)
  }catch{el('workStatus').textContent=lang('تصویر یا فضای ذخیره‌سازی را بررسی کنید.','Check image format and available storage.')}
  finally{el('workSave').disabled=false}
 }
 preview.onclick=()=>preview.classList.toggle('zoom')
 el('workClose').onclick=()=>dialog.close()
 dialog.onclose=()=>{if(url)URL.revokeObjectURL(url);selected=undefined;invalidate()}
 const start=new T.Vector2(),ray=new T.Raycaster()
 let locked=false,motion=0
 canvas.addEventListener('pointerdown',e=>{start.set(e.clientX,e.clientY);motion=0;locked=!!document.pointerLockElement})
 canvas.addEventListener('pointermove',e=>motion+=Math.hypot(e.movementX,e.movementY))
 canvas.addEventListener('pointerup',e=>{
  if(e.button||motion>9||Math.hypot(e.clientX-start.x,e.clientY-start.y)>10&&!document.pointerLockElement||!art.visible||!document.body.classList.contains('play'))return
  const b=canvas.getBoundingClientRect()
  ray.setFromCamera(locked?new T.Vector2():new T.Vector2((start.x-b.left)*2/b.width-1,1-(start.y-b.top)*2/b.height),camera)
  const s=pick(scene,ray.ray)
  if(s){stop();open(s)}
 })
}
