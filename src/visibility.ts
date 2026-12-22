import * as T from 'three'

// Only uninterrupted opaque rectangles from the architecture builder qualify.
// Collision segments also include glazing and railings, so cannot be used here.
export class Wall {
 private sides=Array.from({length:5},()=>new T.Plane())
 private corners:T.Vector3[]
 private centre:T.Vector3
 constructor(readonly zone:number,x:number,z:number,u:number,v:number,y:number,h:number){
  this.corners=[new T.Vector3(x,y,z),new T.Vector3(u,y,v),new T.Vector3(u,y+h,v),new T.Vector3(x,y+h,z)]
  this.centre=new T.Vector3((x+u)/2,y+h/2,(z+v)/2)
  this.sides[4].setFromCoplanarPoints(this.corners[0],this.corners[1],this.corners[2])
 }
 prepare(eye:T.Vector3){
  const back=this.sides[4]
  if(back.distanceToPoint(eye)>0)back.negate()
  if(back.distanceToPoint(eye)>-.25)return false
  for(let i=0;i<4;i++){
   const plane=this.sides[i].setFromCoplanarPoints(eye,this.corners[i],this.corners[(i+1)%4])
   if(plane.distanceToPoint(this.centre)<0)plane.negate()
  }
  return true
 }
 covers(s:T.Sphere){
  // Require the entire sphere to be beyond the wall and inside every edge.
  for(let i=4;i>=0;i--)if(this.sides[i].distanceToPoint(s.center)<=s.radius+.015)return false
  return true
 }
}
export const walls:Wall[]=[]
const active:Wall[]=[],hidden:T.Object3D[]=[]
const view=new T.Frustum(),vp=new T.Matrix4()
const bounds=new WeakMap<T.Object3D,T.Sphere>()
const lamps:{mesh:T.InstancedMesh,original:Float32Array,packed:Float32Array,indices:number[]}[]=[]
const centres:T.Sphere[]=[],visible:boolean[]=[]
export function registerLights(mesh:T.InstancedMesh,indices:number[]){
 const original=mesh.instanceMatrix.array as Float32Array
 indices.forEach((id,i)=>{
  // Includes can, tilted arm, lens and ring, relative to the head centre.
  centres[id]??=new T.Sphere(new T.Vector3().fromArray(original,16*i+12),.32)
 })
 lamps.push({mesh,indices,original,packed:new Float32Array(original.length)})
}
function inSight(s:T.Sphere){
 if(!view.intersectsSphere(s))return false
 for(const wall of active)if(wall.covers(s))return false
 return true
}
function consider(obj:T.Object3D){
 if(!obj.visible)return
 let sphere=bounds.get(obj)
 if(!sphere){
  sphere=new T.Box3().setFromObject(obj).getBoundingSphere(new T.Sphere())
  bounds.set(obj,sphere)
 }
 if(!inSight(sphere)){obj.visible=false;hidden.push(obj)}
}
export function restrictView(camera:T.Camera,zones:T.Group[],art?:Iterable<{group:T.Group}>){
 camera.updateWorldMatrix(true,false)
 view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld)
 active.length=0
 for(const wall of walls)if(zones[wall.zone].visible&&wall.prepare(eye))active.push(wall)
 for(const zone of zones)if(zone.visible)for(const mesh of zone.children)consider(mesh)
 if(art)for(const work of art)consider(work.group)
 for(let i=0;i<centres.length;i++)visible[i]=inSight(centres[i])
 for(const {mesh,indices,original,packed} of lamps){
  let n=0
  for(let i=0;i<indices.length;i++)if(visible[indices[i]]){
   for(let j=0;j<16;j++)packed[16*n+j]=original[16*i+j]
   n++
  }
  mesh.count=n;mesh.instanceMatrix.array=packed;mesh.instanceMatrix.needsUpdate=true
 }
}
// Restore the complete scene for shadow maps, reflections, aerial and XR views.
export function restoreView(){
 for(const obj of hidden)obj.visible=true
 hidden.length=0
 for(const {mesh,indices,original} of lamps){
  mesh.count=indices.length;mesh.instanceMatrix.array=original;mesh.instanceMatrix.needsUpdate=true
 }
}
