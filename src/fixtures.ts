import {registerLights} from './visibility'
import * as T from 'three'
import {flat,spots} from './light'
import {software} from './device'
// Every lamp of the building, inside and out. A row of `spots` is: position, aim, kind. The bake (pipelines/light.py), the visible
// fixtures, the beams in the air (src/volume.ts) and reports/INTERIOR_LIGHT_FIXTURE_REGISTRY.json all read this one list.
export const KIND={wide:0,accent:1,ground:2,globe:3}
// Directions follow photographs; colour temperature, beam and output are scene settings, not readings of the museum's equipment.
export const beams=[{inner:50,outer:74,halo:.055,scatter:.45,kelvin:3000},{inner:12,outer:24,halo:.035,scatter:1,kelvin:3000},{inner:16,outer:38,halo:.05,scatter:0,kelvin:2700},{inner:180,outer:180,halo:0,scatter:0,kelvin:2700}]
// Cosines of outer and inner radii for the volumetric core and penumbra.
export const cones=beams.map(b=>new T.Vector4(Math.cos(b.outer*Math.PI/180),Math.cos(b.inner*Math.PI/180),b.halo,b.scatter))
export const lamp=(x:number,y:number,z:number,dx=0,dy=-1,dz=0,kind=KIND.wide)=>{const l=Math.hypot(dx,dy,dz);spots.push([x,y,z,dx/l,dy/l,dz/l,kind])}
// Turn the nearest free head on the ceiling towards a work; works without one in reach keep the general light.
const taken=new Set<number>()
// `wide` is the second pass for works the first pass left dark: a head further out or further along the wall is still better
// than none (tests/contrast.py measured those works at about half the light of the wall beside them).
// clear(head) says whether the beam from a head reaches the work; the default accepts every head.
export type Sight=(hx:number,hy:number,hz:number)=>boolean
export function aim(x:number,y:number,z:number,nx:number,nz:number,wide=false,clear:Sight=()=>true){
 let best=-1,score=1e9
 const [near,far,across]=wide?[.6,6,3]:[.8,4.6,1.7]
 spots.forEach((s,i)=>{
 if(taken.has(i)||s[6]!==KIND.wide)return
 const dx=s[0]-x,dz=s[2]-z,out=dx*nx+dz*nz,side=Math.abs(dx*nz-dz*nx),up=s[1]-y;if(out<near||out>far||side>across||up<.5)return
 const d=Math.abs(out-1.7)+side*.8;if(d<score&&clear(s[0],s[1],s[2])){score=d;best=i}
 })
 if(best<0)return -1
 taken.add(best);const s=spots[best],d=new T.Vector3(x-s[0],y-s[1],z-s[2]).normalize();s.splice(3,4,d.x,d.y,d.z,KIND.accent);return best
}
// Where no ceiling head is in reach, or none can see the work, add one under the ceiling, as a gallery would, aimed at the work.
// 1.7 m out from the wall first; nearer or further when a beam or vault is in the way. These heads are a setting, not seen in photographs.
export function addAccent(x:number,y:number,z:number,nx:number,nz:number,top:number,clear:Sight=()=>true){
 const hy=top-.06,reach=[1.7,1.3,2.2,1,2.8].find(r=>clear(x+nx*r,hy,z+nz*r))??1.7,hx=x+nx*reach,hz=z+nz*reach
 lamp(hx,hy,hz,x-hx,y-hy,z-hz,KIND.accent);taken.add(spots.length-1);return spots.length-1
}
export const tint=(k:number)=>{
 // Black-body colour in linear sRGB, approximation by Tanner Helland, scaled to its brightest channel.
 const t=k/100,g=Math.max(0,99.47*Math.log(t)-161.12),b=t<=19?0:138.52*Math.log(t-10)-305.04;return new T.Color(1,Math.min(255,g)/255,Math.max(0,Math.min(255,b))/255).convertSRGBToLinear()
}
export const lenses=[0,1].map(()=>new T.MeshBasicMaterial({color:0xffffff}))            // inside, outside; brightness set by environment.ts
export function fixtures(scene:T.Scene,dark:T.Material){
 const group=new T.Group();group.name='Fixtures';scene.add(group)
 const can=flat(new T.CylinderGeometry(.062,.07,.2,software?7:16,1).translate(0,.1,0).rotateX(-Math.PI/2)),lens=flat(new T.CircleGeometry(.058,software?7:16).translate(0,0,.004)),ring=flat(new T.TorusGeometry(.066,.008,6,18).translate(0,0,.004)),arm=flat(new T.CylinderGeometry(.011,.011,.14,6).translate(0,.07,0))
 for(const g of [can,ring,arm])g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(1),3))
 const heads=spots.filter(s=>s[6]<3),n=heads.length,o=new T.Object3D(),v=new T.Vector3()
 for(const [g,m,pick] of [[can,dark,heads],...(software?[]:[[ring,dark,heads]]),[arm,dark,heads.filter(s=>s[6]<2)],[lens,lenses[0],heads.filter(s=>s[6]<2)],[lens,lenses[1],heads.filter(s=>s[6]===2)]] as [T.BufferGeometry,T.Material,number[][]][]){
 if(!pick.length)continue
 const mesh=new T.InstancedMesh(g,m,pick.length)
 pick.forEach((s,i)=>{
 o.position.set(s[0],s[1],s[2]);v.set(s[3],s[4],s[5]);if(g===arm){o.rotation.set(0,0,0);o.position.addScaledVector(v,-.1)}else o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v)
 o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
 })
 registerLights(mesh,pick.map(s=>heads.indexOf(s)))
 mesh.frustumCulled=false;group.add(mesh)
 }
 return n
}
