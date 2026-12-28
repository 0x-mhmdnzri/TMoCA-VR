import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {flat} from './light'
import {software,phone} from './device'
import {sky} from './daylight'
import {atlas,barkOf,foliage,closeLeaves} from './nature'
// Branching trees. Forms follow photographs (reports/TREE_RECONSTRUCTION_REPORT.md): oriental plane, Tehran pine, a dense broadleaf of
// unnamed species, clipped bushes and the street hedge. Sizes are estimates against the building.
export type Kind='plane'|'pine'|'broad'|'bush'|'hedge'
type Form={cell:number,bole:number,r:number,limbs:number,limb:number,tilt:number,kids:number,twigs:number,cards:number,card:number,up:number,height:number,bark:number,deciduous:boolean,variants:number}
const forms:Record<'plane'|'pine'|'broad',Form>={
 plane:{cell:0,bole:3.6,r:.2,limbs:6,limb:4.5,tilt:.62,kids:5,twigs:4,cards:13,card:.68,up:.2,height:10.5,bark:0,deciduous:true,variants:software?3:8},
 pine:{cell:1,bole:6.2,r:.17,limbs:software?25:32,limb:2.15,tilt:1.25,kids:4,twigs:0,cards:13,card:.62,up:.34,height:10.2,bark:1,deciduous:false,variants:software?3:8},
 broad:{cell:2,bole:1.9,r:.17,limbs:7,limb:3.1,tilt:.75,kids:6,twigs:4,cards:13,card:.5,up:.16,height:6.6,bark:1,deciduous:true,variants:software?2:8}
}
type Plant={park:boolean,kind:Kind,x:number,y:number,z:number,scale:number,turn:number,tone:number,variant:number}
const garden:Plant[]=[]
export const perches:{point:T.Vector3,direction:T.Vector3,outward:T.Vector3}[]=[]
let count=0
export function plant(kind:Kind,x:number,y:number,z:number,scale=1,turn?:number,park=false){
 const h=(k:number)=>{const v=Math.sin(count*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
 count++;garden.push({park,kind,x,y,z,scale,turn:turn??h(1)*6.283,tone:h(2),variant:Math.floor(h(3)*8)})
}
// Keep dense park growth out of the per-frame mesh and perch rebuilds.
const grove:Plant[]=[]
export function plantGrove(kind:'plane'|'broad'|'pine',x:number,z:number,scale:number,turn:number,tone:number){
 grove.push({kind,x,y:0,z,scale,turn,tone,variant:0,park:true})
}
export const planted=()=>garden.concat(grove)
const V=T.Vector3,UP=new V(0,1,0)
class Soup{
 p:number[]=[];n:number[]=[];u:number[]=[];c:number[]=[];s:number[]=[]
 push(p:T.Vector3,n:T.Vector3,u:number,v:number,c:number,s:number[]){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.u.push(u,v);this.c.push(c,c,c);this.s.push(...s)}
 geometry(){const g=new T.BufferGeometry();for(const [k,a,w] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3],['sway',this.s,4]] as const)g.setAttribute(k,new T.Float32BufferAttribute(a,w));return flat(g)}
}
function shape(f:Form,seed:number,detail:number){
 let state=seed
 const rand=()=>(state=state*16807%2147483647)/2147483647,wood=new Soup(),green=new Soup(),tips:{p:T.Vector3,d:T.Vector3,phase:number,flex:number}[]=[]
 const blades=new Soup()
 const middle=new V(0,f.cell===1?f.height*.72:f.bole+(f.height-f.bole)*.48,0)
 function tube(path:T.Vector3[],r0:number,r1:number,level:number,phase:number){
 const sides=Math.max(4,Math.round([11,7,5,4][level]*(detail>.6?1:.6))),rings:{o:T.Vector3,n:T.Vector3}[][]=[]
 let side=new V(1,0,0),run=0;const lengths:number[]=[]
 path.forEach((p,i)=>{
 const d=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();side=side.sub(d.clone().multiplyScalar(side.dot(d))).normalize();const other=d.clone().cross(side)
 if(i)run+=p.distanceTo(path[i-1]);lengths.push(run)
 const t=i/(path.length-1),flare=level?0:.34*Math.exp(-Math.max(0,p.y)*2.6)
 rings.push(Array.from({length:sides+1},(_,k)=>{const a=k/sides*Math.PI*2,n=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a)),r=(r0+(r1-r0)*t)*(1+flare*(.75+.5*Math.cos(a*3+seed))+(level?0:.07*Math.sin(a*2+p.y*2.1)));return {o:p.clone().addScaledVector(n,r),n}}))
 })
 const around=Math.max(1,Math.round(r0*6.283/1.1*2))/2
 for(let i=0;i<path.length-1;i++)for(let k=0;k<sides;k++){
 const q=[[i,k],[i,k+1],[i+1,k+1],[i,k],[i+1,k+1],[i+1,k]]
 for(const [a,b] of q){const {o,n}=rings[a][b],t=a/(path.length-1);wood.push(o,n,b/sides*around,lengths[a]/1.1,level?.82:1,[(o.y/f.height)**2,level?t*level*.25:0,phase,0])}
 }
 }
 function walk(p:T.Vector3,d:T.Vector3,len:number,n:number,wild:number,up:number){
 const path=[p.clone()],dir=d.clone().normalize()
 for(let i=0;i<n;i++){dir.add(new V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(wild)).addScaledVector(UP,up/n).normalize();path.push(path[i].clone().addScaledVector(dir,len/n))}
 return path
 }
 const along=(path:T.Vector3[],t:number)=>{const x=Math.min(path.length-1.001,t*(path.length-1)),i=x|0;return {p:path[i].clone().lerp(path[i+1],x-i),d:path[i+1].clone().sub(path[i]).normalize()}}
 const aside=(d:T.Vector3,tilt:number,turn:number)=>{const s=new V(1,0,0).cross(d);if(s.lengthSq()<.01)s.set(0,0,1);s.normalize().applyAxisAngle(d,turn);return d.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(s,Math.sin(tilt))}
 const pine=f.cell===1,trunk=walk(new V(0,-.25,0),new V((rand()-.5)*.14,1,(rand()-.5)*.14),pine?f.height*.93:f.bole+1.1,9,pine?.1:.12,.08)
 tube(trunk,f.r,pine?.05:f.r*.72,0,0)
 for(let i=0;i<f.limbs;i++){
 const t=pine?.36+.64*(i/f.limbs)**.9:.7+.3*i/(f.limbs-1),{p,d}=along(trunk,t),turn=i*2.39996+rand()*.6,phase=rand(),shrink=pine?(.75+.25*Math.min(1,(t-.36)/.16))*(1-.74*(Math.max(0,t-.6)/.4)**1.5):1
 const tilt=f.tilt*(pine?1.15-.45*(t-.36)/.64:i===f.limbs-1?.25:.75+.5*rand()),len=f.limb*shrink*(.8+.4*rand()),limb=walk(p,aside(d,tilt,turn),len,6,.26,f.up*1.6)
 tube(limb,f.r*(pine?.24:.46),f.r*(pine?.08:.13),1,phase)
 if(pine)tips.push({p:limb[5],d:limb[6].clone().sub(limb[5]).normalize(),phase,flex:.8})
 for(let j=0;j<f.kids;j++){
 const u=.34+.66*(j+rand()*.5)/f.kids,a=along(limb,u),l=len*(pine?.36:.46)*(1.15-.5*u),kid=walk(a.p,aside(a.d,.5+.45*rand(),j*2.4+rand()),l,4,.34,f.up)
 if(detail>.2)tube(kid,f.r*(pine?.09:.15),f.r*.045,2,phase)
 if(!f.twigs){for(const w of [.55,1]){const e=along(kid,w);tips.push({p:e.p,d:e.d,phase:(phase+j*.17)%1,flex:1})}continue}
 for(let k=0;k<f.twigs;k++){
 const b=along(kid,.3+.7*(k+.5)/f.twigs),twig=walk(b.p,aside(b.d,.6+.5*rand(),k*2.4+rand()),l*.42,3,.4,f.up*.6)
 if(detail>.6)tube(twig,.016,.006,3,phase)
 tips.push({p:twig[1].lerp(twig[2],.5),d:b.d,phase:(phase+j*.17+k*.05)%1,flex:1},{p:twig[3],d:twig[3].clone().sub(twig[2]).normalize(),phase:(phase+j*.17+k*.05)%1,flex:1.15})
 }
 }
 }
 const cx=f.cell%2*.5,cy=(f.cell>>1)*.5,each=Math.max(1,Math.round(f.cards*detail*(f.twigs?.5:1))),size=f.card*(detail>.6?1:detail>.2?1.5:2.1)
 const tip=tips.reduce((a,b)=>a.p.x>b.p.x?a:b)
 let reach=0;for(const t of tips)reach=Math.max(reach,t.p.distanceTo(middle))
 for(const t of tips)for(let i=0;i<each;i++){
 const e=new V(rand()-.5,rand()-.5,rand()-.5),d=t.d.clone().multiplyScalar(pine?.8:.55).add(e.clone().multiplyScalar(pine?1.5:2)).addScaledVector(UP,pine?.45:-.12).normalize(),w=d.clone().cross(new V(rand()-.5,rand()-.5,rand()-.5)).normalize()
 const o=t.p.clone().addScaledVector(e,pine?.34:.62),s=size*(.75+.5*rand()),out=o.clone().sub(middle),depth=Math.min(1,out.length()/reach),n=out.normalize().addScaledVector(UP,.35).normalize(),shade=.42+.58*depth**1.5,key=rand()
 // Separate folded blades at the ends of deciduous twigs.
 if(detail>.6&&f.deciduous&&i===0){
  const stem=t.p,mid=stem.clone().addScaledVector(d,.07),end=stem.clone().addScaledVector(d,.14)
  for(const side of [-1,1]){
   const edge=mid.clone().addScaledVector(w,.044*side).addScaledVector(n,-.017)
   for(const point of [stem,edge,end])blades.push(point,n,0,0,shade,[(stem.y/f.height)**2,t.flex,t.phase,point===stem?0:1])
  }
 }
 // Leave an exposed landing tip. Keep individual leaves and wood, but
 // reject large foliage cards that would cut through a perched bird.
 if(detail>.6&&o.x>tip.p.x-s-.4){
  const centre=o.clone().addScaledVector(d,s*.5)
  if(centre.distanceToSquared(tip.p)<(.34+.61*s)**2)continue
 }
 // A card bends along its middle so that it never vanishes edge-on.
 const fold=w.clone().cross(d).multiplyScalar(s*.16)
 const at=(x:number,y:number)=>o.clone().addScaledVector(w,(x-.5)*s).addScaledVector(d,y*s).addScaledVector(fold,Math.abs(x-.5)*2+y*y*.8)
 for(const [x0,x1] of [[0,.5],[.5,1]])for(const [x,y] of [[x0,0],[x1,0],[x1,1],[x0,0],[x1,1],[x0,1]])green.push(at(x,y),n,cx+.5*x,cy+.5*(1-y),shade,[(o.y/f.height)**2,t.flex,(t.phase+key*.13)%1,y])
 }
 if(detail>.6){
  for(const p of garden){
   if(p.park||p.kind==='hedge'||p.kind==='bush'||forms[p.kind]!==f||91+p.variant%f.variants*977+f.cell*31!==seed)continue
   if(p.x>17&&p.x<90&&Math.abs(p.z)<70)
    perches.push({outward:new V(tip.p.x,0,tip.p.z).normalize().applyAxisAngle(UP,p.turn),direction:tip.d.clone().multiply(new V(1,.92+.2*p.tone,1)).applyAxisAngle(UP,p.turn).normalize(),
     point:tip.p.clone().multiply(new V(1,.92+.2*p.tone,1)).multiplyScalar(p.scale).applyAxisAngle(UP,p.turn).add(new V(p.x,p.y,p.z))})
  }
 }
 return [wood.geometry(),green.geometry(),blades.p.length?blades.geometry():null] as const
}
// Clipped plants: leaves standing on the surface of a ball or of a one-metre run of hedge.
function clipped(kind:'bush'|'hedge',detail:number){
 let state=7
 const rand=()=>(state=state*16807%2147483647)/2147483647,g=new Soup(),n=Math.round((kind==='bush'?460:620)*detail),s0=(kind==='bush'?.34:.3)/Math.sqrt(Math.max(.25,detail))
 for(let i=0;i<n;i++){
 let o:T.Vector3,d:T.Vector3
 if(kind==='bush'){d=new V(rand()-.5,rand()*.78-.22,rand()-.5).normalize();o=d.clone().multiplyScalar(.84+.12*rand())}
 else{const f=rand();d=f<.36?new V(0,0,1):f<.72?new V(0,0,-1):new V(0,1,0);o=new V(rand()*1.04-.52,d.y?1.12:rand()*1.12,d.y?(rand()-.5)*.56:d.z*.26)}
 const e=d.clone().add(new V(rand()-.5,rand()-.1,rand()-.5).multiplyScalar(1.5)).normalize(),w=e.clone().cross(new V(rand()-.5,rand()-.5,rand()-.5)).normalize(),s=s0*(.7+.6*rand()),key=rand(),low=kind==='hedge'?o.y/1.12:(o.y+1)/2
 for(const [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])g.push(o.clone().addScaledVector(w,(x-.5)*s).addScaledVector(e,(y-.45)*s),d.clone().addScaledVector(UP,.3).normalize(),.5+.5*x,.5+.5*(1-y),(.5+.5*low)*(.55+.45*y),[0,.12,key,y])
 }
 const core=(kind==='bush'?new T.IcosahedronGeometry(.83,2):new T.BoxGeometry(1.02,1.06,.46).translate(0,.53,0).toNonIndexed()),p=core.getAttribute('position').count
 core.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p*3).fill(.55),3));core.setAttribute('sway',new T.Float32BufferAttribute(new Float32Array(p*4),4));return [flat(core),g.geometry()]
}
// Complementary screen-door masks on the two meshes in a transition.
function fadeMesh(mesh:T.InstancedMesh){
 if(software)return
 mesh.geometry.setAttribute('lodFade',new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count),1))
 const m=mesh.material as T.Material
 if(m.userData.fade)return
 m.userData.fade=true
 const patch=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+' fade'
 m.onBeforeCompile=(s,r)=>{
  patch(s,r)
  s.vertexShader='attribute float lodFade;varying float coverage;\n'+s.vertexShader.replace('#include <project_vertex>','\n#ifdef USE_INSTANCING\ncoverage=lodFade;\n#else\ncoverage=1.;\n#endif\n#include <project_vertex>')
  s.fragmentShader='varying float coverage;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float mask=fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.56984029)));
   if(coverage>=0.?mask>=coverage:mask<1.+coverage)discard;
   #include <opaque_fragment>`)
 }
}
type Stand={mesh:T.InstancedMesh,kind:Kind,variant:number,level:number,fade?:Float32Array,fadeAttribute?:T.InstancedBufferAttribute}
const stands:Stand[]=[],at=new T.Vector3(1e9,0,0)
const group=new T.Group();group.name='Planting'
const portraitCount=software?1:3
const far:Stand[]=[]
export const proxies=()=>garden.filter(p=>p.kind!=='hedge')
// Distances for full and lighter trees; Cinematic Ultra pushes them out.
export const reach={blades:false,near:26,mid:software?20:78}
export function grow(scene:T.Scene,manager:T.LoadingManager){
 scene.add(group)
 const close=closeLeaves(),[map,normals]=atlas(manager),leaf=[foliage(map,normals,false),foliage(map,normals,true)],barks=[barkOf('planebark',manager,0xd8d2c4),barkOf('pinebark',manager,0xb9aca0)],core=new T.MeshStandardMaterial({color:0x26331a,roughness:1,vertexColors:true})
 const add=(g:T.BufferGeometry,m:T.Material,kind:Kind,variant:number,level:number,depth?:T.Material)=>{
 const n=garden.filter(p=>p.kind===kind&&p.variant%variants(kind)===variant).length;if(!n)return
 const mesh=new T.InstancedMesh(g,m,n);mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.name='grown';if(depth)mesh.customDepthMaterial=depth
 mesh.setColorAt(0,new T.Color(1,1,1));fadeMesh(mesh);group.add(mesh);stands.push({mesh,kind,variant,level})
 }
 for(const [kind,f] of Object.entries(forms) as ['plane'|'pine'|'broad',Form][]){
 for(let v=0;v<f.variants;v++)for(const level of software?[1]:[0,1]){
 // Phones: lighter near crowns (120 MB of planting at full detail, tests/phone_memory.py).
 const [wood,green,blades]=shape(f,91+v*977+f.cell*31,software?.12:level?.3:phone?.6:1);add(wood,barks[f.bark],kind,v,level);add(green,leaf[+f.deciduous].m,kind,v,level,leaf[+f.deciduous].depth)
 if(blades)add(blades,close.m,kind,v,3,close.depth)
 }
 }
 for(const kind of ['bush','hedge'] as const)for(const level of software?[1]:[0,1]){const [inner,green]=clipped(kind,software?(kind==='bush'?.16:.1):level?.4:1);add(inner,core,kind,0,level);add(green,leaf[0].m,kind,0,level,leaf[0].depth)}
}
const variants=(k:Kind)=>k==='bush'||k==='hedge'?1:forms[k].variants
// Hand each plant to the detail level for its distance. Far ones are drawn from a portrait of the same tree.
const M=new T.Matrix4(),Q=new T.Quaternion(),S=new V(),O=new V(),tint=new T.Color()
// Plants outside the view are left out, except when shadows are drawn (no view given).
const facing=new V()
// Static batches share the seasonal tree portraits. Taller trees are first in
// each batch, so distance changes only the draw count, never the instance data.
const tiles:{mesh:T.InstancedMesh,centre:T.Vector3,heights:Float32Array}[]=[]
function growTiles(){
 const cells=new Map<string,Plant[]>()
 for(const t of grove){
  if(!Number.isFinite(t.y))continue
  const key=t.kind+':'+Math.floor(t.x/96)+':'+Math.floor(t.z/96)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key)!.push(t)
 }
 for(const trees of cells.values()){
  const first=trees[0]
  // A kind with no portrait (seen in WebKit on the lite path) is left out of the distant park instead of stopping the load.
  const source=far.find(s=>s.kind===first.kind&&s.variant===Math.floor(first.tone*portraitCount))
  if(!source)continue
  const geometry=source.mesh.geometry.clone()
  if(!software)geometry.setAttribute('lodFade',new T.InstancedBufferAttribute(new Float32Array(trees.length).fill(1),1))
  const mesh=new T.InstancedMesh(geometry,source.mesh.material,trees.length)
  mesh.name='Laleh grove'
  trees.sort((a,b)=>b.scale-a.scale)
  const heights=new Float32Array(trees.length)
  trees.forEach((t,i)=>{
   heights[i]=t.scale
   const width=.88+.37*t.tone
   M.compose(O.set(t.x,t.y,t.z),Q.setFromAxisAngle(UP,t.turn),S.set(width,1,width).multiplyScalar(t.scale))
   mesh.setMatrixAt(i,M)
   mesh.setColorAt(i,tint.setRGB(.72+.38*t.tone,.8+.29*t.tone,.72+.25*t.tone))
  })
  mesh.computeBoundingSphere()
  tiles.push({mesh,centre:mesh.boundingSphere!.center,heights})
  group.add(mesh)
 }
}
function thinTiles(eye:T.Vector3){
 for(const {mesh,centre,heights} of tiles){
  const distance=Math.max(0,eye.distanceTo(centre)-mesh.boundingSphere!.radius)
  const cutoff=Math.min(1.03,distance/(software?85:245))
  let lo=0,hi=heights.length
  while(lo<hi){
   const m=(lo+hi)>>1
   if(heights[m]>=cutoff)lo=m+1
   else hi=m
  }
  mesh.count=lo
  mesh.visible=lo>0
 }
}
// Hot plant data for the per-frame pass, as flat arrays (structure of arrays). A plant's transform and tint
// never change, so they are composed once here instead of every frame; only the draw slot does.
const KINDS:Kind[]=['plane','pine','broad','bush','hedge'],SMALL=1,PARK=2
const hot={n:-1,x:new Float64Array(0),z:new Float64Array(0),cachedY:new Float64Array(0),made:new Uint8Array(0),flags:new Uint8Array(0),kind:new Uint8Array(0),variant:new Uint8Array(0),farVariant:new Uint8Array(0),matrix:new Float32Array(0),tint:new Float32Array(0)}
function reserve(){
 const n=garden.length
 Object.assign(hot,{n,x:new Float64Array(n),z:new Float64Array(n),cachedY:new Float64Array(n),made:new Uint8Array(n),flags:new Uint8Array(n),kind:new Uint8Array(n),variant:new Uint8Array(n),farVariant:new Uint8Array(n),matrix:new Float32Array(n*16),tint:new Float32Array(n*3)})
 garden.forEach((p,i)=>{
  hot.x[i]=p.x;hot.z[i]=p.z
  hot.flags[i]=(p.kind==='bush'||p.kind==='hedge'?SMALL:0)|(p.park?PARK:0);hot.kind[i]=KINDS.indexOf(p.kind)
  hot.variant[i]=p.variant%variants(p.kind);hot.farVariant[i]=p.variant%portraitCount
 })
}
function compose(i:number){
 const p=garden[i],small=(hot.flags[i]&SMALL)!==0,width=p.park?1.14+.4*((p.tone*11)%1):1
 M.compose(O.set(p.x,p.y,p.z),Q.setFromAxisAngle(UP,p.turn),S.set(width,small?1:.92+.2*p.tone,width).multiplyScalar(p.scale)).toArray(hot.matrix,i*16)
 tint.setRGB(.86+.3*p.tone,.9+.16*p.tone,.82+.2*((p.tone*7)%1))
 if(p.park)tint.multiplyScalar(.82+.38*((p.tone*13)%1))
 tint.toArray(hot.tint,i*3);hot.made[i]=1;hot.cachedY[i]=p.y
}
// Stands by kind, detail level and variant, so a plant finds its meshes without scanning them all.
let buckets:(Stand[]|undefined)[]=[],bucketed=-1
function sortStands(){
 buckets=[];bucketed=stands.length+far.length
 for(const s of [...stands,...far]){
  const key=((KINDS.indexOf(s.kind)*4+s.level)<<4)+s.variant;(buckets[key]??=[]).push(s)
  const a=s.mesh.geometry.getAttribute('lodFade') as T.InstancedBufferAttribute|undefined
  s.fadeAttribute=software?undefined:a;s.fade=software?undefined:a?.array as Float32Array|undefined
 }
}
export function tend(eye:T.Vector3,view?:T.Vector3,spread=0){
 if(view&&eye.distanceToSquared(at)<.25&&view.angleTo(facing)<.12)return false
 thinTiles(eye)
 at.copy(eye);if(view)facing.copy(view);else facing.set(0,0,0)
 const limit=Math.cos(Math.min(Math.PI,spread+.2)),vx=view?.x??0,vz=view?.z??0,flatView=Math.hypot(vx,vz)
 if(garden.length!==hot.n)reserve()
 if(stands.length+far.length!==bucketed)sortStands()
 for(const s of stands)s.mesh.count=0
 for(const f of far)f.mesh.count=0
 const {x:ex,y:ey,z:ez}=eye,smallReach=software?45:125,blade=reach.blades
 for(let i=0;i<hot.n;i++){
  const y=garden[i].y,flags=hot.flags[i]                                       // park ground heights arrive later (park.ts)
  if((flags&PARK)!==0&&!Number.isFinite(y))continue
  if(hot.made[i]!==1||hot.cachedY[i]!==y)compose(i)
  // Math.sqrt, not Math.hypot: hypot is about 25 times slower in V8 (tests/simd_cull_bench.mjs) and the scene has no
  // coordinates where its overflow protection matters.
  const dx=hot.x[i]-ex,dy=y-ey,dz=hot.z[i]-ez,flat2=dx*dx+dz*dz,d=Math.sqrt(flat2+dy*dy),small=(flags&SMALL)!==0
  if(view&&d>9&&flatView>.5&&(dx*vx+dz*vz)/flatView<limit*Math.sqrt(flat2)-4.5)continue
  if(small&&d>smallReach)continue
  const level=d<reach.near?0:d<reach.mid||small?1:2
  const park=(flags&PARK)!==0,near=park?Math.min(14,reach.near):reach.near,mid=park?Math.min(39,reach.mid):reach.mid
  const first=software?0:1-T.MathUtils.smoothstep(d,near-3,near+3)
  const last=small||!far.length?0:software?+(level===2):T.MathUtils.smoothstep(d,mid-6,mid+6)
  for(let lod=0;lod<4;lod++){
   const fraction=lod===3?(blade?1-T.MathUtils.smoothstep(d,3,5):0):lod===0?first:lod===2?-last:first>0?first-1:1-last
   if(!fraction)continue
   const list=buckets[((hot.kind[i]*4+lod)<<4)+(lod===2?hot.farVariant[i]:hot.variant[i])]
   if(!list)continue
   for(const s of list){
    const c=s.mesh.count++,m=s.mesh.instanceMatrix.array as Float32Array
    if(s.fade)s.fade[c]=fraction
    for(let k=0;k<16;k++)m[c*16+k]=hot.matrix[i*16+k]
    const t=s.mesh.instanceColor!.array as Float32Array;t[c*3]=hot.tint[i*3];t[c*3+1]=hot.tint[i*3+1];t[c*3+2]=hot.tint[i*3+2]
   }
  }
 }
 for(const list of [stands,far])for(const s of list){const {mesh}=s;if(s.fadeAttribute)s.fadeAttribute.needsUpdate=true;mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 return true
}
// Reuse side and overhead views of several grown crowns for the distant park.
export function portraits(renderer:T.WebGLRenderer,light:{map:T.Texture|null}){
 const size=software?256:512,made=far.length>0
 for(const kind of ['plane','pine','broad'] as const)for(let variant=0;variant<portraitCount;variant++){
 const f=forms[kind],own=stands.filter(s=>s.kind===kind&&s.variant===variant&&s.level===(software?1:0));if(!own.length)continue
 let entry=far.find(x=>x.kind===kind&&x.variant===variant),target=(entry?.mesh.userData.target??new T.WebGLRenderTarget(size*2,size,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.LinearSRGBColorSpace})) as T.WebGLRenderTarget
 const studio=new T.Scene(),w=f.height*.62
 for(const s of own){const src=s.mesh.material as T.MeshStandardMaterial,m=new T.MeshBasicMaterial({map:src.map,alphaTest:src.alphaTest,vertexColors:true,side:T.DoubleSide,color:src.color});m.onBeforeCompile=(sh,r)=>{src.onBeforeCompile(sh,r);sh.fragmentShader=sh.fragmentShader.replace('nonPerturbedNormal=normal;','').replace('#include <opaque_fragment>','#include <opaque_fragment>')};m.customProgramCacheKey=()=>'studio'+src.customProgramCacheKey();studio.add(new T.Mesh(s.mesh.geometry,m))}
 const side=new T.OrthographicCamera(-w,w,f.height*1.12,-f.height*.12,-20,40),above=new T.OrthographicCamera(-w,w,w,-w,0,60);above.position.y=30;above.rotation.x=-Math.PI/2
 const old=renderer.getRenderTarget(),colour=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),auto=renderer.autoClear
 renderer.setClearColor(kind==='pine'?0x1a2112:0x2c3517,0);renderer.autoClear=false;target.scissorTest=true
 ;[side,above].forEach((c,i)=>{target.viewport.set(i*size,0,size,size);target.scissor.set(i*size,0,size,size);renderer.setRenderTarget(target);renderer.clear();renderer.render(studio,c)})
 renderer.setRenderTarget(old);renderer.setClearColor(colour,alpha);renderer.autoClear=auto
 studio.traverse(o=>{((o as T.Mesh).material as T.Material)?.dispose?.()})
 if(entry)continue
 const cards:T.BufferGeometry[]=[]
 for(let i=0;i<3;i++){
 const g=i<2?new T.PlaneGeometry(2*w,f.height*1.24).translate(0,f.height*.5,0).rotateY(i*Math.PI/2):new T.PlaneGeometry(2*w,2*w).rotateX(-Math.PI/2).translate(0,f.height*.72,0),uv=g.getAttribute('uv'),p=g.getAttribute('position'),n=g.getAttribute('normal')
 for(let k=0;k<4;k++){uv.setX(k,uv.getX(k)/2+(i===2?.5:0));O.set(p.getX(k),p.getY(k)-f.height*.45,p.getZ(k)).normalize();n.setXYZ(k,O.x,O.y+.4,O.z)}
 cards.push(g)
 }
 const n=garden.filter(p=>p.kind===kind&&p.variant%portraitCount===variant).length,mesh=new T.InstancedMesh(mergeGeometries(cards),new T.MeshLambertMaterial({map:target.texture,alphaTest:.3,side:T.DoubleSide,lightMap:light.map,lightMapIntensity:1}),n)
 ;(mesh.material as T.MeshLambertMaterial).onBeforeCompile=s=>{
  s.uniforms.parkSky=sky.haze
  s.fragmentShader='uniform vec3 parkSky;\n'+s.fragmentShader
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float leafLuma=dot(diffuseColor.rgb,vec3(.25,.63,.12));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(leafLuma),.23)*vec3(1.,.94,1.12);`)
   .replace('#include <opaque_fragment>',`
    float distanceM=length(vViewPosition);
    outgoingLight=mix(outgoingLight,parkSky,.052*smoothstep(30.,420.,distanceM));
    #include <opaque_fragment>`)
 }
 flat(mesh.geometry);mesh.frustumCulled=false;mesh.userData.target=target;mesh.setColorAt(0,new T.Color(1,1,1));fadeMesh(mesh);group.add(mesh);far.push({mesh,kind,level:2,variant})
 }
 if(!made)growTiles()
 tend(at.clone());return made
}
