import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {flat} from './light'
import {software} from './device'
// Laleh Park around the lawn, photos 0005, 0059, 0070 and 0407: plane trees and umbrella pines. Positions are invented.
let seed=91
const rand=()=>(seed=seed*16807%2147483647)/2147483647,q=Math.SQRT1_2
function crown(n:number,put:()=>number[],size:number,tone:number[]){
 const pos:number[]=[],uv:number[]=[],nor:number[]=[],col:number[]=[]
 for(let i=0;i<n;i++){
 const [x,y,z,nx,ny,nz]=put(),e=new T.Euler(rand()*6,rand()*6,rand()*6),a=new T.Vector3(1,0,0).applyEuler(e).multiplyScalar(size*(.7+rand()*.6)),b=new T.Vector3(0,1,0).applyEuler(e).multiplyScalar(size*(.7+rand()*.6)),k=.55+rand()*.5
 for(const [d,f] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){pos.push(x+a.x*d+b.x*f,y+a.y*d+b.y*f,z+a.z*d+b.z*f);uv.push((d+1)/2,(f+1)/2);nor.push(nx,ny,nz);col.push(k*tone[0],k*tone[1],k*tone[2])}
 }
 const g=new T.BufferGeometry()
 for(const [name,list,w] of [['position',pos,3],['uv',uv,2],['normal',nor,3],['color',col,3]] as const)g.setAttribute(name,new T.Float32BufferAttribute(list,w))
 return flat(g)
}
function trunk(h:number,r:number,limbs:number,reach:number){
 const parts=[new T.CylinderGeometry(r*.55,r,h,9).translate(0,h/2,0).toNonIndexed()]
 for(let i=0;i<limbs;i++){
 const a=i*2.4,d=new T.Vector3(Math.cos(a)*reach,reach*(.6+rand()*.6),Math.sin(a)*reach),l=d.length()
 parts.push(new T.CylinderGeometry(r*.1,r*.4,l,6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())).translate(d.x/2,h*.93+d.y/2,d.z/2).toNonIndexed())
 }
 const g=mergeGeometries(parts);g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(1),3));return flat(g)
}
export function park(scene:T.Scene,leaves:T.Material,bark:T.Material){
 const group=new T.Group();group.name='park';scene.add(group)
 const blob=(cy:number,rx:number,ry:number)=>()=>{
 const d=new T.Vector3(rand()-.5,rand()-.42,rand()-.5).normalize(),r=.55+.45*Math.sqrt(rand()),w=1+.18*Math.sin(d.x*7+d.z*5)
 return [d.x*rx*r*w,cy+d.y*ry*r,d.z*rx*r*w,d.x,d.y+.35,d.z]
 }
 const n=software?170:900,size=software?.62:.34
 const kinds=[[trunk(3.6,.28,7,2.6),crown(n,blob(6.6,3.5,3.4),size,[1,1,1])],[trunk(7.2,.2,6,1.6),crown(n*.8|0,blob(9.2,2.9,1.7),size,[.5,.62,.62])]]
 const spots:T.Matrix4[][]=[[],[]]
 for(let i=0;i<(software?90:170);i++){
 const a=rand()*Math.PI*2,r=64+rand()*46,x=-12+r*Math.cos(a),z=8+r*Math.sin(a),t=(x+z)*q,s=(x-z)*q,scale=.85+rand()*.5,turn=rand()*6,pine=rand()<.35
 if(t>20&&Math.abs(s+1.3)<9||Math.abs(x-14)<4)continue
 // Match the graded outer ground and the raised east lawn in build.ts.
 const ground=-4.3+T.MathUtils.smoothstep(Math.hypot(x,z),80,105)*(4.15+.09*Math.sin(x*.044)*Math.cos(z*.067))
 const base=x>=14&&x<=116&&Math.abs(z)<=102?-.05:ground
 spots[+pine].push(new T.Matrix4().compose(new T.Vector3(x,base,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),turn),new T.Vector3(scale,scale,scale)))
 }
 kinds.forEach(([wood,green],k)=>[[wood,bark],[green,leaves]].forEach(([g,m])=>{
 const mesh=new T.InstancedMesh(g as T.BufferGeometry,m as T.Material,spots[k].length);spots[k].forEach((o,i)=>mesh.setMatrixAt(i,o));mesh.castShadow=false;group.add(mesh)
 }))
}
