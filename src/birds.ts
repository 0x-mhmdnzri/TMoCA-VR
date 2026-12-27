import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {flat} from './light'
import {target} from './relight'
import {perches} from './trees'
import {twig,season} from './nature'
import {state} from './environment'
import {cells,ceiling} from './layout'
import {birdCall,stomp} from './sound'

const species=[
 ['House sparrow',.16,0x80634b,3300],['Common myna',.24,0x503932,1900],
 ['Feral pigeon',.33,0x778292,410],['Hooded crow',.46,0x444448,270]
] as const
const V=T.Vector3,pose=new T.Object3D(),eye=new V(),delta=new V(),aim=new V(),heard=new V()
const clock={value:0},group=new T.Group()
function make(i:number){
 const [name,size,colour,hz]=species[i]
 // Procedural plumage and silhouettes. Part IDs keep bill, feet and tail
 // separate from the wing joints even where their bounds overlap.
 const dark=[0x453128,0x211e20,0x363b45,0x17181b][i]
 const bill=i===1?0xe1a12a:i===0?0x96714b:0x282528
 const parts:T.BufferGeometry[]=[]
 const oval=(x:number,y:number,z:number,w:number,h:number,l:number,tint:number,joint=0)=>{
  const g=new T.SphereGeometry(1,12,8).scale(w,h,l).translate(x,y,z)
  const pos=g.getAttribute('position'),c=new T.Color(tint)
  const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  for(let k=0;k<pos.count;k++)colors.setXYZ(k,c.r,c.g,c.b)
  g.setAttribute('color',colors)
  g.setAttribute('joint',new T.BufferAttribute(new Float32Array(pos.count).fill(joint),1))
  parts.push(g)
  return g
 }
 oval(0,.01,0,.16,.16,.315,i===3?0x89898b:colour)
 oval(0,.065,.18,.116,.144,.13,i===2?0x415e59:dark)
 oval(0,.169,.24,.115,.111,.125,i===0?0x755240:dark)
 const beak=oval(0,.153,.39,.046,.036,i===3?.12:.085,bill)
 const tip=beak.attributes.position
 for(let k=0;k<tip.count;k++){
  const taper=1-4.7*(tip.getZ(k)-.32)
  tip.setX(k,tip.getX(k)*taper)
 }
 beak.computeVertexNormals()
 oval(0,.015,-.343,.107,.025,.165,dark,2)
 for(const side of [-1,1]){
  oval(.096*side,.19,.289,.019,.025,.027,i===1?bill:0x917662)
  oval(.107*side,.19,.29,.014,.017,.018,0x090909)
  oval(.057*side,-.14,-.01,.012,.052,.012,bill)
  oval(.057*side,-.184,.016,.013,.009,.049,bill)
  oval(.292*side,.066,0,.19,.037,.132,i===2?0x858d97:dark,side)
  for(let k=0;k<6;k++)
   oval((.53-.012*k)*side,.057,.083-k*.043,.32-.022*k,.012,.033,
        i===1&&k===1?0xdedcd4:dark,side)
 }
 // The flock is created after the static light pass. Use the open-air patch.
 const geometry=flat(mergeGeometries(parts))
 const wing=new T.InstancedBufferAttribute(new Float32Array(2),1)
 geometry.setAttribute('flight',wing)
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,lightMap:target.texture})
 m.onBeforeCompile=s=>{
  s.uniforms.clock=clock
  s.vertexShader=`uniform float clock;
   attribute float flight,joint;
   mat3 wingPose(){
    if(abs(joint)!=1.)return mat3(1.);
    float phase=clock*${(3.9/size).toFixed(2)}+float(gl_InstanceID);
    float spread=min(1.,flight);
    float a=joint*mix(-1.24,.81*sin(phase)+.32*max(0.,flight-1.),spread);
    float b=joint*(1.-spread)*1.32;
    mat3 flap=mat3(cos(a),sin(a),0.,-sin(a),cos(a),0.,0.,0.,1.);
    mat3 sweep=mat3(cos(b),0.,-sin(b),0.,1.,0.,sin(b),0.,cos(b));
    return flap*sweep;
   }
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   mat3 poseWing=wingPose();
   objectNormal=poseWing*objectNormal;`).replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 pivot=vec3(.127*joint,.074,.076);
   transformed=pivot+poseWing*(position-pivot);
   if(joint==2.)transformed.x*=1.+max(0.,flight-1.);`)
 }
 m.customProgramCacheKey=()=>name
 const mesh=new T.InstancedMesh(geometry,m,2);mesh.name=name;mesh.frustumCulled=false;group.add(mesh)
 return Array.from({length:2},(_,j)=>{
  const {point,direction}=perches[(i+j*4)%perches.length]
  const home=point.clone().add(new V(0,size*.19,0))
  return {mesh,wing,size,hz,j,home,direction,p:home.clone().add(new V(4,4+j,3)),v:new V(),mode:'approach',time:0}
 })
}
let impact=0
let birds:ReturnType<typeof make>=[]
// The virtual film camera is not a visitor. Cue one approach at the cut.
let filming=false
export function flock(scene:T.Scene,camera:T.Camera,dt:number,enabled:boolean,open:boolean,closeUp=false){
 const w=state.weather
 group.visible=enabled&&state.sun.el>2&&!w.rain&&!w.snow&&w.wind<9&&perches.length>0
 if(!group.visible){twig.value.w=0;return false}
 if(!birds.length){group.name='Park birds';scene.add(group);birds=species.flatMap((_,i)=>make(i))}
 if(closeUp&&!filming){
  const bird=birds[3*2]
  bird.mode='approach';bird.time=0;bird.v.set(0,0,0)
  bird.p.copy(bird.home).addScaledVector(perches[3%perches.length].outward,2.2)
  bird.p.y+=1.1
 }
 filming=closeUp
 clock.value+=dt;camera.getWorldPosition(eye)
 impact+=dt
 twig.value.w=.045*Math.exp(-impact*6)*Math.cos(impact*17)
 for(const b of birds){
  const {mesh,j,p,v,home,size,wing}=b
  mesh.count=season.value.x<.4?1:2
  if(j>=mesh.count)continue
  b.time+=dt
  const rest=b.mode==='perch',near=!closeUp&&p.distanceTo(eye)<(stomp&&performance.now()-stomp<350?8:4)
  const change=(mode:string)=>{
   b.time=0;b.mode=mode
   if(mode==='perch'||mode==='depart'){
    impact=0;twig.value.set(home.x,home.y,home.z,.045)
    const q=camera.worldToLocal(heard.copy(p))
    birdCall(q.x,q.y,q.z,mode==='perch'?b.hz:0,open)
   }
  }
  if(rest){
   const hop=T.MathUtils.smoothstep(b.time,1.2,1.48)-T.MathUtils.smoothstep(b.time,3.6,3.88)
   p.copy(home).addScaledVector(b.direction,-size*.39*hop)
   p.y+=size*.22*4*hop*(1-hop)
   if(Math.hypot(p.x-twig.value.x,p.z-twig.value.z)<.3)p.y-=twig.value.w
   v.set(0,0,0)
   if(near||b.time>6+size*10+j)change('depart')
  }else{
   const out=b.mode==='depart',target=aim.copy(home)
   if(out){target.x+=7;target.y+=5;target.z+=Math.sin(clock.value*.8)*7}
   const steering=target.sub(p),dist=steering.length()
   if(out&&b.time>4)change('approach')
   if(!out&&dist<1&&b.mode!=='flare')change('flare')
   steering.setLength(Math.min(5,dist*3))
   if(dist>1){
    for(const a of birds)if(a!==b&&a.j<a.mesh.count){
     delta.subVectors(a.p,p)
     const d=delta.length()
     if(d<6)steering.addScaledVector(delta,d<1?-2:.06).addScaledVector(a.v,.06)
    }
    for(const c of cells)if(p.x>c.x-2&&p.x<c.r+2&&p.z>c.z-2&&p.z<c.b+2&&p.y<ceiling(c)+2)steering.y=5
   }
   v.lerp(steering,1-Math.exp(-dt*9));p.addScaledVector(v,dt)
   if(!out&&dist<.055)change('perch')
  }
  const spread=b.mode==='perch'?1.8*(1-T.MathUtils.smoothstep(b.time,0,.32)):
   b.mode==='depart'?T.MathUtils.smoothstep(b.time,0,.16):
   b.mode==='flare'?1+.8*T.MathUtils.smoothstep(b.time,0,.24):1
  wing.setX(j,spread);wing.needsUpdate=true
  pose.position.copy(p);pose.scale.setScalar(size)
  const facing=rest?b.direction:v
  const preen=rest?Math.max(0,Math.sin(b.time*2.4))**4:0
  pose.rotation.set(rest?.38*Math.max(0,Math.sin(b.time*4)):0,Math.atan2(facing.x,facing.z)+.6*preen,.28*preen,'YXZ')
  pose.updateMatrix();mesh.setMatrixAt(j,pose.matrix);mesh.instanceMatrix.needsUpdate=true
 }
 return open
}
