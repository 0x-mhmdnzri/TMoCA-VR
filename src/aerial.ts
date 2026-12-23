import {prepareRoom} from './ahead'
import * as T from 'three'
import {stops} from './layout'
import {annex} from './annex'
import './aerial.css'
import {show,hide} from './transitions'

const smooth=(x:number)=>T.MathUtils.smootherstep(x,0,1)
const rooms=['1','2','3','4','5','6','7','8','9','cinema','library','books','cafe','pool','return','court','entry','garden']
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,parent:HTMLElement,cls:string)=>{
 const node=document.createElement(tag);node.className=cls;parent.append(node);return node
}

export function aerial(name:(key:string)=>string,english:()=>boolean,enter:()=>void,arrive:(key:string)=>void,refresh:()=>void){
 const toggle=el('button',document.body,'aerial-toggle')
 toggle.id='aerialToggle'
 toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/></svg>'
 const modal=el('dialog',document.body,'aerial-map')
 modal.id='aerialMap'
 const panel=el('div',modal,'aerial-panel')
 const heading=el('h2',panel,'')
 const close=el('button',panel,'aerial-close')
 close.textContent='×'
 const info=el('div',panel,'aerial-info')
 const points=el('div',panel,'aerial-points')
 const curtain=el('div',modal,'aerial-curtain')
 const camera=new T.PerspectiveCamera(46,1,.1,180000)
 const start=new T.Vector3(),visitor=new T.Vector3(),end=new T.Vector3()
 let current='',target='',yaw=0,dirty=true,landing=false,startAt=0
 let reveal=0,hover=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function translate(){
  const en=english()
  toggle.title=en?'Museum aerial map (B)':'نقشهٔ هوایی موزه (B)'
  toggle.setAttribute('aria-label',toggle.title)
  heading.textContent=en?'Museum from above':'موزه از بالا'
  modal.setAttribute('aria-label',heading.textContent)
  close.setAttribute('aria-label',en?'Return to visit':'بازگشت به بازدید')
 }
 function finish(){
  clearTimeout(hover);reveal=0;modal.close();target='';landing=false;curtain.style.opacity='0'
  show(panel);document.body.classList.remove('mapping');refresh()
 }
 function cancel(){if(!landing)finish()}
 modal.oncancel=e=>{e.preventDefault();cancel()}
 close.onclick=cancel
 function open(position:T.Vector3,angle:number,id:string){
  if(modal.open)return
  visitor.copy(position);current=id;yaw=angle
  enter();document.exitPointerLock?.()
  dirty=true;document.body.classList.add('mapping');modal.showModal();close.focus()
 }
 function select(id:string){
  if(target)return
  const [x,,z]=stops[id]
  clearTimeout(hover);prepareRoom(id)
  target=id;end.set(x,12,z+3);startAt=performance.now()
  hide(panel)
 }
 function layout(){
  const w=innerWidth,h=innerHeight,en=english()
  camera.aspect=w/h;camera.updateProjectionMatrix()
  const distance=Math.max(65,65/camera.aspect)/Math.tan(camera.fov*Math.PI/360)
  start.set(-11,distance,23+distance*.23)
  camera.position.copy(start);camera.lookAt(-11,0,23);camera.updateMatrixWorld()
  if(target)return
  points.replaceChildren()
  const project=(p:T.Vector3)=>{
   const v=p.clone().project(camera)
   return [(v.x+1)*w/2,(1-v.y)*h/2]
  }
  const [px,py]=project(visitor)
  const pin=el('span',points,'aerial-pin')
  pin.id='aerialVisitor';pin.style.left=px+'px';pin.style.top=py+'px'
  pin.style.transform='translate(-50%,-50%) rotate('+(-yaw)+'rad)'
  info.textContent=(en?'You are here · ':'شما اینجایید · ')+name(current)
  const boxes=[[px-17,py-17,px+17,py+17]]
  const keys=annex.on?[...rooms,'annex1','annex2','annex3']:rooms
  for(const id of keys){
   const [x,y,z]=stops[id],[ax,ay]=project(new T.Vector3(x,y,z))
   const button=el('button',points,'aerial-label')
   button.dataset.room=id
   const lower=id.startsWith('annex')
   button.textContent=lower?(en?['Offices','Reading','Staff']:['اداری','مطالعه','کارکنان'])[Number(id.at(-1))-1]+(en?' · study':' · تفسیری'):name(id)
   button.title=name(id);button.setAttribute('aria-label',name(id))
   if(current===id)button.setAttribute('aria-current','location')
   button.onpointerenter=button.onfocus=()=>{
    clearTimeout(hover);hover=window.setTimeout(()=>prepareRoom(id),160)
   }
   button.onpointerleave=button.onblur=()=>clearTimeout(hover)
   button.onclick=()=>select(id)
   const bw=button.offsetWidth,bh=button.offsetHeight
   let bx=0,by=0,best=Infinity
   // Search near the anchor first. Connect displaced labels back to the exact stop.
   for(let top=54;top<=h-bh-51;top+=5)for(let left=7;left<=w-bw-6;left+=6){
    const score=(left+bw/2-ax)**2+(top+bh+15-ay)**2
    if(score>=best||boxes.some(([l,t,r,b])=>left<r+4&&left+bw>l-4&&top<b+4&&top+bh>t-4))continue
    best=score;bx=left;by=top
   }
   if(!isFinite(best)){bx=7;by=points.scrollHeight+5}
   boxes.push([bx,by,bx+bw,by+bh])
   button.style.left=bx+'px';button.style.top=by+'px'
   const line=el('span',points,'aerial-line')
   const dx=bx+bw/2-ax,dy=by+bh/2-ay
   line.style.cssText='left:'+ax+'px;top:'+ay+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)'
  }
 }
 window.addEventListener('resize',()=>dirty=true)
 function draw(now:number,render:(cam:T.PerspectiveCamera)=>void){
  if(!modal.open||landing)return false
  if(!dirty&&!target)return true
  if(dirty){layout();dirty=false}
  if(target){
   const t=reduced.matches?1:Math.min(1,(now-startAt)/1650)
   camera.position.lerpVectors(start,end,smooth(t))
   curtain.style.opacity=String(smooth((t-.54)/.34))
   if(t>=1){
    landing=true;arrive(target)
    return false
   }
  }
  if(!target||curtain.style.opacity!=='1')render(camera)
  return true
 }
 // Keep the curtain opaque until the first live destination frame has been submitted.
 function painted(){
  if(!landing||reveal)return
  reveal=performance.now()
  const anim=curtain.animate([{opacity:1},{opacity:0}],{duration:reduced.matches?1:670,easing:'ease-out'})
  anim.onfinish=finish
 }
 function height(now:number){
  if(!landing||reduced.matches)return 0
  return .45*(1-smooth(reveal?(now-reveal)/640:0))
 }
 return {toggle,open,draw,painted,translate,cancel,height,get active(){return modal.open}}
}
