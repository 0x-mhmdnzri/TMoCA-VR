import * as T from 'three'
import {planted} from './trees'
import {software} from './device'
import {chirp} from './sound'
// Birds of Tehran's parks: house sparrow, common myna, feral pigeon, hooded crow. The species are plausible for Laleh Park, not observed at
// the museum; numbers, sizes and habits are settings. One instanced mesh; wings fold and beat in the vertex shader from a per-bird angle.
// States: fly with the flock, approach a perch, flare (wings spread, tail down, speed falls), perch (hop, peck, preen), take off when the
// visitor comes within reach or the bird tires of the place. Desktop only.
type Species={size:number,colour:number,beat:number,count:number,song:number}
const SPECIES:Species[]=[
 {size:.16,colour:0x7a5f45,beat:15,count:14,song:4200},   // sparrow
 {size:.25,colour:0x4a3527,beat:9,count:7,song:2600},     // myna
 {size:.33,colour:0x8d9196,beat:6.5,count:6,song:0},      // pigeon
 {size:.45,colour:0x5c5e60,beat:4.5,count:3,song:900}     // crow
]
type Bird={p:T.Vector3,v:T.Vector3,kind:number,mode:0|1|2,perch:number,timer:number,phase:number,yaw:number,peck:number,flare:number,group:number}
const V=T.Vector3,birds:Bird[]=[],perches:T.Vector3[]=[],taken=new Set<number>()
let mesh:T.InstancedMesh|null=null,flap:T.InstancedBufferAttribute
const centres=[new V(38,13,6),new V(-4,14,48),new V(62,12,-18)]
function body(){
 // Unit bird, 1 m long along +z. "wing" carries the side (±1) for wing vertices, 0 for the body.
 const p:number[]=[],w:number[]=[]
 const tri=(a:number[],b:number[],c:number[],k=0)=>{p.push(...a,...b,...c);w.push(k,k,k)}
 const nose=[0,0,.5],tail=[0,.02,-.38],top=[0,.11,.02],low=[0,-.1,.04],l=[-.12,0,.02],r=[.12,0,.02]
 for(const [a,b] of [[top,l],[r,top],[l,low],[low,r]]){tri(nose,a,b);tri(tail,b,a)}
 tri([0,.02,-.32],[-.13,.01,-.7],[.13,.01,-.7])
 for(const s of [-1,1]){const a=[.09*s,.03,.14],b=[.09*s,.03,-.14],c=[.78*s,.02,-.16],d=[.62*s,.02,.06];tri(a,b,c,s);tri(a,c,d,s)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('wing',new T.Float32BufferAttribute(w,1));g.computeVertexNormals();return g
}
export function flock(scene:T.Scene){
 if(software||mesh)return
 for(const t of planted()){
  if(t.kind==='hedge')continue
  // Outer twigs of the crown, where a perched bird is seen against the sky rather than lost inside the leaves.
  const h=t.kind==='bush'?1.25:t.kind==='broad'?5.2:t.kind==='pine'?8:8.4,r=t.kind==='bush'?.3:t.kind==='plane'?3.2:t.kind==='broad'?2.4:2
  for(let i=0;i<(t.kind==='bush'?1:3);i++){const a=t.turn+i*2.1;perches.push(new V(t.x+Math.cos(a)*r*t.scale,t.y+h*t.scale*(.78+.1*i),t.z+Math.sin(a)*r*t.scale))}
 }
 const n=SPECIES.reduce((a,s)=>a+s.count,0),g=body()
 flap=new T.InstancedBufferAttribute(new Float32Array(n*2),2);g.setAttribute('flap',flap)
 const m=new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float wing;attribute vec2 flap;').replace('#include <begin_vertex>',`#include <begin_vertex>
  if(wing!=0.){float d=abs(position.x)-.09,f=flap.y,a=flap.x;transformed.x=wing*(.09+d*f*cos(a));transformed.y+=d*f*sin(a);transformed.z-=d*(1.-f)*.55;}`)
 }
 mesh=new T.InstancedMesh(g,m,n);mesh.name='Birds';mesh.frustumCulled=false;scene.add(mesh)
 let k=0
 SPECIES.forEach((s,kind)=>{for(let i=0;i<s.count;i++,k++){
  const c=centres[k%centres.length]
  birds.push({p:c.clone().add(new V(Math.random()*16-8,Math.random()*4-2,Math.random()*16-8)),v:new V(Math.random()-.5,0,Math.random()-.5).setLength(4),kind,mode:0,perch:-1,timer:4+Math.random()*20,phase:Math.random()*6.28,yaw:0,peck:0,flare:0,group:k%centres.length})
  mesh!.setColorAt(k,new T.Color(s.colour).offsetHSL(0,0,(Math.random()-.5)*.06))
 }})
}
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),S=new V(),A=new V(),B=new V()
// Returns true while any bird is drawn, so the caller keeps redrawing.
export function fly(dt:number,eye:T.Vector3,shown:boolean,calm:boolean){
 if(!mesh)return false
 mesh.visible=shown&&calm;if(!mesh.visible)return false
 dt=Math.min(dt,.05)
 birds.forEach((b,i)=>{
  const s=SPECIES[b.kind];b.timer-=dt
  if(b.mode===0){
   // Flock: cohesion to the group's roaming centre, alignment and separation from neighbours, a floor above the roofs.
   const c=centres[b.group];A.set(0,0,0);B.set(0,0,0);let n=0
   for(const o of birds)if(o!==b&&o.mode===0&&o.group===b.group){const d=b.p.distanceTo(o.p);if(d<6){A.add(o.v);n++}if(d<1.2)B.add(S.subVectors(b.p,o.p).divideScalar(d*d+.01))}
   b.v.addScaledVector(S.subVectors(c,b.p),.35*dt).addScaledVector(B,2.2*dt);if(n)b.v.lerp(A.divideScalar(n),.6*dt)
   if(b.p.y<9)b.v.y+=(9-b.p.y)*2*dt
   b.v.clampLength(3,s.beat>10?7:10)
   if(b.timer<0){const p=nearest(b.p);if(p>=0){b.mode=1;b.perch=p;taken.add(p)}else b.timer=5}
  }else if(b.mode===1){
   // Approach then flare: brake hard in the last metres and drop onto the twig.
   const to=S.subVectors(perches[b.perch],b.p),d=to.length();b.flare=T.MathUtils.clamp(1-d/3.5,0,1)
   b.v.lerp(to.setLength(Math.max(.6,Math.min(8,d*1.6))),Math.min(1,dt*(2+b.flare*6)))
   if(d<.08){b.mode=2;b.p.copy(perches[b.perch]);b.v.set(0,0,0);b.timer=8+Math.random()*30;b.yaw=Math.random()*6.28;b.flare=0}
  }else{
   // Perched: short hops along the branch, pecks, a call now and then. The visitor's approach scares it off.
   if(Math.random()<dt*.35){b.yaw+=(Math.random()-.5)*2.4;b.p.x+=Math.sin(b.yaw)*.06;b.p.z+=Math.cos(b.yaw)*.06}
   if(Math.random()<dt*.6)b.peck=1
   b.peck=Math.max(0,b.peck-dt*3.5)
   const near=b.p.distanceTo(eye)
   if(s.song&&Math.random()<dt*.08&&near<28)chirp(s.song,Math.min(1,3/near),Math.sign(b.p.x-eye.x))
   if(b.timer<0||near<4.5){b.mode=0;taken.delete(b.perch);b.perch=-1;b.timer=10+Math.random()*25;b.v.set(Math.sin(b.yaw),1.6,Math.cos(b.yaw)).setLength(4)}
  }
  if(b.mode<2)b.p.addScaledVector(b.v,dt)
  // Wing beat: flapping on climbs and flares, gliding otherwise; folded when perched.
  const climbing=b.v.y>.3||b.flare>0
  b.phase+=dt*s.beat*(b.mode===2?0:climbing||Math.sin(b.phase*.05+i)>-.2?1:.15)
  const beat=b.mode===2?0:(climbing?1.05:.7)*Math.sin(b.phase)+b.flare*.4
  flap.setXY(i,beat,b.mode===2?.28:1)
  if(b.mode<2&&b.v.lengthSq()>.01)E.set(-Math.atan2(b.v.y,Math.hypot(b.v.x,b.v.z))-b.flare*.9,Math.atan2(b.v.x,b.v.z),0)
  else E.set(b.peck*.7,b.yaw,0)
  M.compose(b.p,Q.setFromEuler(E),S.setScalar(s.size));mesh!.setMatrixAt(i,M)
 })
 // Group centres wander slowly over the park, the forecourt and the garden.
 const t=performance.now()/1000;centres.forEach((c,k)=>{c.x+=Math.cos(t*.05+k*2)*dt*1.4;c.z+=Math.sin(t*.043+k)*dt*1.4})
 mesh.instanceMatrix.needsUpdate=true;flap.needsUpdate=true
 return true
}
function nearest(p:T.Vector3){
 let best=-1,score=1e9
 for(let i=0;i<perches.length;i++){if(taken.has(i))continue;const d=perches[i].distanceTo(p)+Math.random()*12;if(d<score&&d<40){score=d;best=i}}
 return best
}
