import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {Sky} from 'three/addons/objects/Sky.js'
import {scene,lights,pane,zones} from './build'
import {software} from './device'
export const renderer=new T.WebGLRenderer({antialias:!software,powerPreference:'high-performance'})
renderer.xr.enabled=true;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
renderer.shadowMap.type=software?T.BasicShadowMap:T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
document.body.prepend(renderer.domElement)
export const camera=new T.PerspectiveCamera(68,1,.045,800),rig=new T.Group()
camera.rotation.order='YXZ';rig.add(camera);scene.add(rig)
const sky=new Sky();sky.scale.setScalar(900);sky.material.uniforms.sunPosition.value.set(70,80,40);sky.material.uniforms.turbidity.value=4
if(!software){const pm=new T.PMREMGenerator(renderer),s=new T.Scene();s.add(sky);pane.envMap=pm.fromScene(s,0,1,1000).texture;pane.envMapIntensity=.5;pm.dispose()}
scene.add(sky);scene.fog=new T.Fog(0xdfe8ee,70,330)
const env=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
scene.environment=env.fromScene(room,.04).texture;env.dispose();room.dispose()
const sun=new T.DirectionalLight(0xffedcd,2.1)
sun.position.set(24,43,21);sun.target.position.set(-5,0,0)
Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-45,top:45,near:.2,far:115})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=software?-.0006:-.0003;sun.castShadow=true
const fill=new T.HemisphereLight(0xe4efff,0xecc19d,.5)
scene.add(fill,sun,sun.target)
scene.environmentIntensity=.21
const points=Array.from({length:software?1:5},(_,i)=>{
 const l=new T.PointLight(i?0xffdda8:0xe9f5ff,i?45:155,17,1.8);scene.add(l);return l
})
export function illuminate(){
 const p=rig.position
 const lamps=lights.concat([new T.Vector3(0,5,0),new T.Vector3(-9.6,3.7,0),new T.Vector3(9.6,3.7,0),new T.Vector3(0,3.7,9.6),new T.Vector3(0,3.7,-9.6),new T.Vector3(-7,-1,0),new T.Vector3(13.2,2.2,13.2)])
 lamps.sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p))
 points.forEach((l,i)=>l.position.copy(lamps[i]))
 // Lamps cast no shadows, so the main one is dimmed before it spills through the entrance wall.
 points[0].intensity=(p.x+p.z)*Math.SQRT1_2>23?30:155
}
export function simplify(){
 if(!software)return
 const swapped=new Map<T.Material,T.Material>()
 scene.traverse(o=>{
 const mesh=o as T.Mesh,m=mesh.material as T.MeshStandardMaterial
 if(!mesh.isMesh||!m.isMeshStandardMaterial)return
 if(!swapped.has(m)){
 const l=new T.MeshLambertMaterial({map:m.map,color:m.color,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,alphaTest:m.alphaTest,alphaMap:m.alphaMap,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity})
 l.onBeforeCompile=m.onBeforeCompile as typeof l.onBeforeCompile;l.customProgramCacheKey=m.customProgramCacheKey;swapped.set(m,l)
 }
 mesh.material=swapped.get(m)!
 })
 pane.color.set(0x1b2429);scene.environment=null;fill.intensity=1.5;fill.color.set(0xf4f2ee)
}
let dirty=3
export const invalidate=()=>{dirty=3}
export const take=()=>dirty>0&&dirty-->0
export let profile=1
export function quality(i:number){
 profile=i;renderer.shadowMap.enabled=true
 const size=software?2048:[4096,3072,2048,1024][i]
 // The offset must span the filter: about two and a half shadow texels, or grazing beams stripe themselves.
 sun.shadow.normalBias=software?.09:2.5*96/size;sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null
 renderer.shadowMap.needsUpdate=true
 scene.getObjectByName('oil')!.visible=!software&&i<2&&!renderer.xr.isPresenting
 resize()
}
export function resize(){
 if(renderer.xr.isPresenting)return
 low=Math.min(cap(),software?.6:9);renderer.setPixelRatio(low);invalidate()
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
const cap=()=>Math.min(devicePixelRatio,[2,1.45,1,.8][profile])
let low=1
window.onresize=resize
// Retain adjacent zones in a buffer around the visitor. The shadow pass sees all zones.
const bounds=new Map<T.Group,T.Box3>()
export function cull(all=false,open=false){
 for(const g of zones){
 if(!bounds.has(g))bounds.set(g,new T.Box3().setFromObject(g))
 const d=bounds.get(g)!.distanceToPoint(rig.position)
 const indoors=rig.position.x<13.7&&(rig.position.x+rig.position.z)*Math.SQRT1_2<15
 const hiddenGarden=g===zones[zones.length-1]&&indoors
 g.visible=all||renderer.shadowMap.needsUpdate||(!hiddenGarden&&(open||d<(g.visible?43:39)*(software?.6:1)))
 }
}
let sampleTime=0,count=0
export function adapt(ms:number){
 if(renderer.xr.isPresenting||profile===0&&!software||document.hidden||ms>3000)return
 sampleTime+=ms;count++
 if(count<(software?4:12))return
 const mean=sampleTime/count
 const target=mean>(software?70:35)?Math.max(software?.4:.5,low*.8):mean<(software?35:15)?Math.min(cap(),low+.05):low
 low=target
 count=0;sampleTime=0
}
// Reduced resolution while moving, one full-resolution frame once the view rests.
export function sharpen(still:boolean){
 const target=still?cap():low
 if(Math.abs(target-renderer.getPixelRatio())<.02)return false
 renderer.setPixelRatio(target);return true
}
