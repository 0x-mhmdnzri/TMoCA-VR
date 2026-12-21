import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {perches} from './trees'
import {twig,season} from './nature'
import {state} from './environment'
import {cells,ceiling} from './layout'
import {birdCall,stomp} from './sound'

const species=[
 ['House sparrow',.16,0x80634b,3300],['Common myna',.24,0x503932,1900],
 ['Feral pigeon',.33,0x778292,410],['Hooded crow',.46,0x444448,270]
] as const
const V=T.Vector3,pose=new T.Object3D(),eye=new V(),delta=new V()
const clock={value:0},group=new T.Group()
function make(i:number){
 const [name,size,colour,hz]=species[i]
 const oval=(x:number,y:number,z:number,w:number,h:number,l:number)=>
  new T.SphereGeometry(1,10,7).scale(w,h,l).translate(x,y,z)
 const geometry=mergeGeometries([oval(0,0,0,.16,.17,.35),oval(0,.15,.25,.13,.13,.14),
  oval(0,.14,.4,.04,.033,.1),oval(0,0,-.37,.11,.025,.24),
  ...[-1,1].map(s=>oval(s*.46,.05,-.05,.47,.03,.19))])
 const wing=new T.InstancedBufferAttribute(new Float32Array(2),1)
 geometry.setAttribute('flight',wing)
 const m=new T.MeshStandardMaterial({color:colour})
 m.onBeforeCompile=s=>{
  s.uniforms.clock=clock
  s.vertexShader='uniform float clock;attribute float flight;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float reach=max(0.,abs(position.x)-.16);
   float phase=clock*${(3.9/size).toFixed(2)}+float(gl_InstanceID);
   transformed.y+=reach*sin(phase)*min(1.,flight)*.78;
   transformed.x-=sign(position.x)*reach*.96*(1.-min(1.,flight));
   if(position.z<-.35)transformed.x*=1.+max(0.,flight-1.);`)
 }
 m.customProgramCacheKey=()=>name
 const mesh=new T.InstancedMesh(geometry,m,2);mesh.name=name;mesh.frustumCulled=false;group.add(mesh)
 return Array.from({length:2},(_,j)=>{
  const home=perches[(i+j*4)%perches.length].clone().add(new V(0,size*.17,0))
  return {mesh,wing,size,hz,j,home,p:home.clone().add(new V(4,4+j,3)),v:new V(),mode:'approach',time:0}
 })
}
let birds:ReturnType<typeof make>=[]
export function flock(scene:T.Scene,camera:T.Camera,dt:number,enabled:boolean,open:boolean){
 const w=state.weather
 group.visible=enabled&&state.sun.el>2&&!w.rain&&!w.snow&&w.wind<9&&perches.length>0
 if(!group.visible){twig.value.w=0;return false}
 if(!birds.length){group.name='Park birds';scene.add(group);birds=species.flatMap((_,i)=>make(i))}
 clock.value+=dt;camera.getWorldPosition(eye)
 twig.value.w*=Math.exp(-dt*7)
 for(const b of birds){
  const {mesh,j,p,v,home,size,wing}=b
  mesh.count=season.value.x<.4?1:2
  if(j>=mesh.count)continue
  b.time+=dt
  const rest=b.mode==='perch',near=p.distanceTo(eye)<(stomp&&performance.now()-stomp<350?8:4)
  const change=(mode:string)=>{
   b.time=0;b.mode=mode
   if(mode==='perch'||mode==='depart'){
    twig.value.set(home.x,home.y,home.z,.065)
    const q=camera.worldToLocal(p.clone())
    birdCall(q.x,q.y,q.z,mode==='perch'?b.hz:0,open)
   }
  }
  if(rest){
   p.copy(home);p.y+=.045*Math.max(0,Math.sin(b.time*6)-.6)
   if(near||b.time>6+size*10+j)change('depart')
  }else{
   const out=b.mode==='depart',target=home.clone()
   if(out)target.add(new V(7,5,Math.sin(clock.value*.8)*7))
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
  wing.setX(j,rest?0:b.mode==='flare'?1.8:1);wing.needsUpdate=true
  pose.position.copy(p);pose.scale.setScalar(size)
  pose.rotation.set(rest?.38*Math.max(0,Math.sin(b.time*4)):0,Math.atan2(v.x,v.z),0,'YXZ')
  pose.updateMatrix();mesh.setMatrixAt(j,pose.matrix);mesh.instanceMatrix.needsUpdate=true
 }
 return open
}
