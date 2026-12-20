import * as T from 'three'
import {atmosphere,direction,cacheSky} from './daylight'
import {scene,pane,zones,manager} from './build'
import {software} from './device'
export const renderer=new T.WebGLRenderer({antialias:!software,powerPreference:'high-performance'})
renderer.xr.enabled=true;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
renderer.shadowMap.type=software?T.BasicShadowMap:T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
document.body.prepend(renderer.domElement)
export const camera=new T.PerspectiveCamera(68,1,.045,800),rig=new T.Group()
camera.rotation.order='YXZ';rig.add(camera);scene.add(rig)
const sky=atmosphere()
new T.ImageLoader(manager).load('/alborz.png',image=>{
 const ridges=sky.material.uniforms.ridges.value as T.Texture
 ridges.image=image;ridges.needsUpdate=true
 if(software)cacheSky(renderer,sky)
 else{
  const dome=new T.Scene()
  dome.add(sky)
  const pm=new T.PMREMGenerator(renderer)
  scene.environment=pane.envMap=pm.fromScene(dome,0,1,1000).texture
  pane.envMapIntensity=.5;pm.dispose()
 }
 sky.renderOrder=999;scene.add(sky)
 invalidate()
})
scene.fog=new T.Fog(0xd3dce4,54,332)
const sun=new T.DirectionalLight(0xfff1de,1.85)
sun.target.position.set(-7,0,26);sun.position.copy(sun.target.position).addScaledVector(direction,92)
Object.assign(sun.shadow.camera,{left:-76,right:76,bottom:-62,top:62,near:.2,far:185})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=software?-.0006:-.0003;sun.castShadow=true
scene.add(sun,sun.target)
scene.environmentIntensity=.8
export function simplify(){
 if(!software)return
 const swapped=new Map<T.Material,T.Material>()
 scene.traverse(o=>{
 const mesh=o as T.Mesh,m=mesh.material as T.MeshStandardMaterial
 if(!mesh.isMesh||!m.isMeshStandardMaterial)return
 if(!swapped.has(m)){
 const l=new T.MeshLambertMaterial({map:m.map,color:m.color,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,alphaTest:m.alphaTest,alphaMap:m.alphaMap,lightMap:m.lightMap,lightMapIntensity:m.lightMapIntensity,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity})
 l.onBeforeCompile=m.onBeforeCompile as typeof l.onBeforeCompile;l.customProgramCacheKey=m.customProgramCacheKey
 swapped.set(m,l)
 }
 mesh.material=swapped.get(m)!
 })
 pane.color.set(0x1b2429);scene.environment=null
}
let dirty=3
export const invalidate=()=>{dirty=3}
export const take=()=>dirty>0&&dirty-->0
export let profile=1
// Keep the first four indices stable for the XR session and existing settings.
const budgets=[
 {steps:16,shadow:4096,ratio:2},
 {steps:12,shadow:3072,ratio:1.45},
 {steps:8,shadow:2048,ratio:1},
 {steps:5,shadow:1024,ratio:.8},
 {steps:24,shadow:4096,ratio:2.5},
 {steps:9,shadow:2048,ratio:1.5}
]
export const detailed=()=>!software&&(profile<2||profile===4)&&!renderer.xr.isPresenting
export function quality(i:number){
 profile=i;renderer.shadowMap.enabled=true
 sky.material.uniforms.steps.value=software?5:budgets[i].steps
 sampleTime=count=0
 const size=Math.min(renderer.capabilities.maxTextureSize,software?2048:budgets[i].shadow)
 // The offset must span the filter: about two and a half shadow texels, or grazing beams stripe themselves.
 sun.shadow.normalBias=software?.09:1.65*152/size;sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null
 renderer.shadowMap.needsUpdate=true
 scene.getObjectByName('oil')!.visible=detailed()
 resize()
}
export function resize(){
 if(renderer.xr.isPresenting)return
 low=Math.min(cap(),software?.6:9);renderer.setPixelRatio(low);invalidate()
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
const cap=()=>Math.min(profile===4&&!software?Math.max(1.5,devicePixelRatio):devicePixelRatio,budgets[profile].ratio)
let low=1
window.onresize=resize
// Retain adjacent zones in a buffer around the visitor. The shadow pass sees all zones.
const bounds=new Map<T.Group,T.Box3>()
export function cull(all=false,open=false){
 const context=scene.getObjectByName('Mapped context')
 if(context)context.visible=all||open||rig.position.x>13||rig.position.z>72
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
 if(renderer.xr.isPresenting||(profile===0||profile===4)&&!software||document.hidden||ms>3000)return
 sampleTime+=ms;count++
 if(count<(software?4:12))return
 const mean=sampleTime/count
 const target=mean>(software?70:profile===5?23:35)?Math.max(software?.4:.5,low*.8):mean<(software?35:15)?Math.min(cap(),low+.05):low
 low=target
 count=0;sampleTime=0
}
// Reduced resolution while moving, one full-resolution frame once the view rests.
export function sharpen(still:boolean){
 const target=still?cap():low
 if(Math.abs(target-renderer.getPixelRatio())<.02)return false
 renderer.setPixelRatio(target);return true
}
