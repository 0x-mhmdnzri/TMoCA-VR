import * as T from 'three'
import {renderer,rig,camera,quality,profile,resize} from './render'
import {scene} from './build'
import {move,floor,clear} from './motion'
import {XRHandModelFactory} from 'three/addons/webxr/XRHandModelFactory.js'
// A work under the controller ray takes the trigger instead of teleporting.
export const xrPick={fn:null as null|((origin:T.Vector3,dir:T.Vector3)=>boolean)}
const el=(s:string)=>document.getElementById(s) as HTMLInputElement
let old=1,lock=false,aim=-1,ready=false,offset=0
const reticle=new T.Mesh(new T.RingGeometry(.17,.24,36),new T.MeshBasicMaterial({color:0x79ffcc,side:T.DoubleSide}))
reticle.rotation.x=-Math.PI/2;reticle.visible=false;scene.add(reticle)
const up=new T.Vector3(0,1,0),handFactory=new XRHandModelFactory()
const controllers=[0,1].map(i=>{
 const ctrl=renderer.xr.getController(i),hand=renderer.xr.getHand(i)
 hand.add(handFactory.createHandModel(hand,'spheres'));rig.add(ctrl,hand)
 ctrl.addEventListener('selectstart',()=>{
 const origin=ctrl.getWorldPosition(new T.Vector3()),dir=new T.Vector3(0,0,-1).transformDirection(ctrl.matrixWorld)
 if(xrPick.fn?.(origin,dir))return
 aim=i;ready=false})
 ctrl.addEventListener('selectend',()=>{
 if(aim===i&&ready){
 const head=camera.getWorldPosition(new T.Vector3())
 rig.position.x+=reticle.position.x-head.x;rig.position.z+=reticle.position.z-head.z
 rig.position.y=reticle.position.y-.035+offset
 }
 aim=-1;reticle.visible=false;ready=false
 })
 return ctrl
})
export async function setupXR(){
 const button=el('vr')
 if(!await navigator.xr?.isSessionSupported('immersive-vr').catch(()=>false))return
 button.disabled=false
 button.onclick=async()=>{
 const active=renderer.xr.getSession()
 if(active){await active.end();return}
 try{
 const session=await navigator.xr!.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','bounded-floor']})
 old=profile;offset=el('seated').checked?.45:0
 rig.position.y+=offset;camera.position.set(0,0,0);camera.rotation.set(0,0,0)
 renderer.xr.setReferenceSpaceType('local-floor')
 renderer.xr.setFramebufferScaleFactor(.9)
 session.addEventListener('end',()=>{
 rig.rotation.set(0,0,0);rig.position.y-=offset;offset=0;button.textContent='VR';reticle.visible=false;aim=-1
 requestAnimationFrame(()=>{quality(old);resize()})
 })
 await renderer.xr.setSession(session);quality(3);button.textContent='Exit VR'
 }catch(e){button.textContent='VR !';console.warn(e)}
 }
}
export function updateXR(dt:number){
 const session=renderer.xr.getSession();if(!session)return
 const head=camera.getWorldPosition(new T.Vector3()),dir=camera.getWorldDirection(new T.Vector3())
 dir.y=0;dir.normalize()
 for(const source of session.inputSources){
 const axis=source.gamepad?.axes;if(!axis)continue
 const a=axis[axis.length-2]||0,b=axis[axis.length-1]||0
 if(source.handedness==='right'){
 if(Math.abs(a)<.3)lock=false
 if(Math.abs(a)>.65&&(!lock||el('smooth').checked)){
 const angle=el('smooth').checked?-a*dt*1.6:-Math.sign(a)*Math.PI/6
 rig.position.sub(head).applyAxisAngle(up,angle).add(head);rig.rotateY(angle);lock=true
 }
 }else if(!el('only').checked&&Math.hypot(a,b)>.16){
 const delta=dir.clone().multiplyScalar(-b).addScaledVector(dir.clone().cross(up),a).multiplyScalar(dt*+el('speed').value)
 const feet=new T.Vector3(head.x,rig.position.y-offset,head.z),before=feet.clone()
 move(feet,delta.x,delta.z);rig.position.add(feet.sub(before))
 }
 }
 if(aim<0)return
 const ctrl=controllers[aim],origin=ctrl.getWorldPosition(new T.Vector3()),ray=new T.Vector3(0,0,-1).transformDirection(ctrl.matrixWorld)
 ready=reticle.visible=false
 let y=rig.position.y-offset
 for(let t=.05;t<8;t+=.07){
 const p=origin.clone().addScaledVector(ray,t);p.y-=.065*t*t
 const g=floor(p.x,p.z,y)
 if(!g||Math.abs(g.y-y)>.3||!clear(p.x,p.z,g.y))break
 y=g.y
 if(p.y<=y+.04){
 reticle.position.set(p.x,y+.035,p.z);ready=reticle.visible=true;break
 }
 }
}
