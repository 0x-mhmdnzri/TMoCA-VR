import {prioritizeHD,resetPriority} from './hd'
import * as T from 'three'
import {zones,art,scene} from './build'
import {renderer,camera,desktop,profile} from './render'
import {stops} from './layout'
import {annex} from './annex'

// Cache the resources for predicted views in Three's own GPU cache. A rendered
// bitmap would have the wrong perspective as soon as the visitor looked around.
const eye=new T.PerspectiveCamera(),last=new T.Vector3(Infinity,0,0)
const direction=new T.Vector3(),previous=new T.Vector3()
const frustum=new T.Frustum(),matrix=new T.Matrix4(),world=new T.Sphere()
const pending=new Set<T.Texture|T.Mesh>()
let next=0,scheduled=false,lastProfile=-1
export const aheadStats={predictions:0,textures:0,materials:0}
function schedule(){
 if(scheduled||!pending.size)return
 scheduled=true
 const run=(idle?:IdleDeadline)=>{
  scheduled=false
  if(document.hidden||renderer.xr.isPresenting||renderer.getContext().isContextLost()){pending.clear();return}
  if(idle&&idle.timeRemaining()<5){schedule();return}
  // At most one cold upload or compilation per idle slice. Discard stale
  // predictions when the heading changes. Never retain copies of image bytes.
  for(const item of pending){
   pending.delete(item)
   if(item instanceof T.Texture){
    if(renderer.properties.has(item)||!item.image?.width)continue
    renderer.initTexture(item);aheadStats.textures++
   }else{
    if(!item.parent||renderer.properties.has(item.material))continue
    renderer.compile(item,eye,scene);aheadStats.materials++
   }
   break
  }
  if(pending.size)window.setTimeout(schedule,42)
 }
 if(typeof requestIdleCallback==='function')requestIdleCallback(run)
 else window.setTimeout(run,80)
}
function collect(obj:T.Object3D){
 const mesh=obj as T.Mesh
 if(!mesh.isMesh||Array.isArray(mesh.material)||!mesh.material.visible||!frustum.intersectsObject(mesh))return
 const m=mesh.material as T.MeshStandardMaterial
 const near=profile===4&&mesh.geometry.boundingSphere?Math.max(0,world.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld).distanceToPoint(eye.position)):Infinity
 for(const t of [m.map,m.normalMap,m.roughnessMap,m.alphaMap]){
  if(t&&near<Infinity)prioritizeHD(t,near)
  if(t&&!t.isRenderTargetTexture&&t.image?.width&&!renderer.properties.has(t))pending.add(t)
 }
 if(!renderer.properties.has(m))pending.add(mesh)
}
function predict(x:number,y:number,z:number,yaw:number){
 eye.position.set(x,y+desktop.eye,z);eye.rotation.set(0,yaw,0,'YXZ')
 eye.aspect=camera.aspect;eye.fov=camera.fov+12;eye.far=16
 eye.updateProjectionMatrix();eye.updateMatrixWorld()
 frustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
 for(const zone of zones){
  if(zone.userData.interpretive&&!annex.on||zone.userData.closed&&annex.on)continue
  for(const mesh of zone.children)collect(mesh)
 }
 if(art.visible)art.traverse(collect)
 aheadStats.predictions++
}
export function prepareRoom(key:string){
 const [x,y,z,yaw]=stops[key]
 resetPriority();pending.clear();predict(x,y,z,yaw);schedule()
 last.x=Infinity
}
export function prepareWalk(now:number,position:T.Vector3,yaw:number,velocity:T.Vector3){
 if(now<next&&lastProfile===profile)return
 next=now+320
 if(velocity.lengthSq()>.04)direction.copy(velocity).normalize()
 else direction.set(-Math.sin(yaw),0,-Math.cos(yaw))
 if(lastProfile===profile&&last.distanceToSquared(position)<2.25&&direction.dot(previous)>.92)return
 lastProfile=profile;last.copy(position);previous.copy(direction)
 resetPriority();pending.clear()
 for(const d of profile===4?[0,3,8]:[3,8])predict(position.x+d*direction.x,position.y,position.z+d*direction.z,yaw)
 schedule()
}
