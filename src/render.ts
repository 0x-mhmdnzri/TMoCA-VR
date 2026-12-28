import * as T from 'three'
import {annex} from './annex'
import {reach} from './trees'
import {sharpen as hd} from './hd'
import {sky as air} from './daylight'
import {begin} from './environment'
import {scene,pane,sky,zones,manager,optics} from './build'
import {terrainQuality} from './geography'
import {software,phone,cpu} from './device'
// Contact-hardening sun shadows (PCSS) for Cinematic Ultra. The penumbra of a directional light grows with the distance between
// blocker and receiver times the sun's angular diameter (0.53 degrees). The light's shadow.radius, unused by PCF soft, carries the
// switch and the scale: above 1.5 it is the penumbra width in texels per unit of light-space depth; at 1 the stock filter runs.
{
 const chunk=T.ShaderChunk.shadowmap_pars_fragment,key='#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',at=chunk.indexOf(key),end=chunk.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',at)
 const pcss=`
 float sunPCSS(sampler2D map,vec2 size,float scale,vec3 c){
  vec2 texel=1./size;float search=min(scale*.12,28.),sum=0.,found=0.;
  for(int i=0;i<16;i++){float r=sqrt((float(i)+.5)/16.),a=float(i)*2.39996;vec2 uv=c.xy+vec2(cos(a),sin(a))*r*search*texel;
   float d=unpackRGBAToDepth(texture2D(map,uv));if(d<c.z){sum+=d;found+=1.;}}
  if(found<1.)return 1.;
  float width=clamp((c.z-sum/found)*scale*.5,1.,24.),lit=0.;            // disc radius: half the penumbra width
  for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),a=float(i)*2.39996;lit+=texture2DCompare(map,c.xy+vec2(cos(a),sin(a))*r*width*texel,c.z);}
  return lit/24.;
 }
 float getShadow(`
 if(at>0&&end>at&&!chunk.includes('sunPCSS')){
  const body=chunk.slice(at+key.length,end)
  T.ShaderChunk.shadowmap_pars_fragment=chunk.slice(0,at).replace('float getShadow(',pcss.trim())+key+`
   if(shadowRadius>1.5)shadow=sunPCSS(shadowMap,shadowMapSize,shadowRadius,shadowCoord.xyz);else{`+body+`}
  `+chunk.slice(end)
 }
}
export const renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true,antialias:!software,powerPreference:'high-performance'})
renderer.xr.enabled=true;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
renderer.shadowMap.type=software?T.BasicShadowMap:T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
document.body.prepend(renderer.domElement)
export const desktop={eye:1.65,verticalFov:60}
export const camera=new T.PerspectiveCamera(desktop.verticalFov,1,.045,180000),rig=new T.Group()
camera.rotation.order='YXZ';rig.add(camera);scene.add(rig)
// Sun by day, moon by night: src/environment.ts moves and colours it.
export const sun=new T.DirectionalLight(0xffffff,1)
sun.target.position.set(-7,0,26)
Object.assign(sun.shadow.camera,{left:-76,right:76,bottom:-62,top:62,near:.2,far:185})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=software?-.0006:-.0003;sun.castShadow=true
scene.add(sun,sun.target)
export const start=()=>begin({renderer,scene,pane,windows:sky,lamp:sun,manager})
export function simplify(){
 if(!software)return
 const swapped=new Map<T.Material,T.Material>()
 scene.traverse(o=>{
 const mesh=o as T.Mesh,m=mesh.material as T.MeshStandardMaterial
 if(!mesh.isMesh||!m.isMeshStandardMaterial)return
 if(!swapped.has(m)){
 // Transmissive glass and water need a GPU; here they become a tinted transparent sheet.
 const clear=(m as T.MeshPhysicalMaterial).transmission>0
 const l=new T.MeshLambertMaterial({map:m.map,color:clear?new T.Color(0x9dbabd):m.color,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent||clear,opacity:m.opacity,depthWrite:m.depthWrite&&!clear,alphaTest:m.alphaTest,alphaMap:m.alphaMap,lightMap:m.lightMap,lightMapIntensity:m.lightMapIntensity,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity})
 l.onBeforeCompile=m.onBeforeCompile as typeof l.onBeforeCompile;l.customProgramCacheKey=m.customProgramCacheKey
 swapped.set(m,l)
 }
 mesh.material=swapped.get(m)!
 })
 pane.color.set(0x55626a)
}
let dirty=3
export const invalidate=()=>{dirty=3}
export const take=()=>dirty>0&&dirty-->0
export let profile=1
// Keep the first four indices stable for the XR session and existing settings.
const budgets=[
 {steps:32,shadow:4096,ratio:2},
 {steps:24,shadow:3072,ratio:1.45},
 {steps:18,shadow:2048,ratio:1},
 {steps:12,shadow:1024,ratio:.8},
 {steps:48,shadow:8192,ratio:3},          // Cinematic Ultra: no budget; still bounded by the GPU's largest texture
 {steps:18,shadow:2048,ratio:1.5}
]
export const grassReach=()=>renderer.xr.isPresenting?3.5:[8,6.5,5,0,12,6.5][profile]
export const detailed=()=>!software&&(profile<2||profile===4)&&!renderer.xr.isPresenting
export const localReflections=()=>profile===4&&detailed()
export function quality(i:number){
 profile=i;terrainQuality(i===5);optics(detailed());renderer.shadowMap.enabled=true
 air.steps.value=software?10:budgets[i].steps
 sampleTime=count=0
 const size=Math.min(renderer.capabilities.maxTextureSize,software?(phone?1024:2048):budgets[i].shadow)   // lite phones: 1024, 22 MB less
 // The offset must span the filter: about two and a half shadow texels, or grazing beams stripe themselves.
 sun.shadow.normalBias=software?.2:1.65*152/size;           // software: .09 left light speckle on the zinc vaults; .2 and .35 give the same clean result
 sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null
 // PCSS scale: light-space depth spans the shadow camera's 185 m; one texel covers 152 m / size; the sun subtends tan(0.53 deg) = .0093.
 sun.shadow.radius=i===4&&!software?185*.0093*size/152:1
 renderer.shadowMap.needsUpdate=true
 scene.getObjectByName('oil')!.visible=detailed()
 // The oil mirror sharpens with Cinematic Ultra.
 const oil=scene.getObjectByName('oil') as T.Mesh&{getRenderTarget?:()=>T.WebGLRenderTarget},r=software?512:i===4?2048:1024;oil.getRenderTarget?.().setSize(r,r)
 reach.blades=detailed()
 reach.near=i===4&&!software?44:i===5?12:26;reach.mid=software?20:i===4?140:i===5?39:78
 void hd(scene,i===4&&!software&&!phone,renderer.capabilities.getMaxAnisotropy(),invalidate)
 resize()
}
export function resize(){
 if(renderer.xr.isPresenting)return
 low=Math.min(cap(),cpu?.6:software?1:9);renderer.setPixelRatio(low);invalidate()
 renderer.setSize(innerWidth,innerHeight)
 camera.fov=desktop.verticalFov;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
// Phones: at most 2 device pixels per CSS pixel and 2.4 MP in all. At ratio 3 the multisampled canvas alone took 107 MB.
const pocket=()=>phone?Math.min(2,Math.sqrt(2.4e6/Math.max(1,innerWidth*innerHeight))):Infinity
const cap=()=>Math.min(pocket(),profile===5&&!software
 ?Math.min(devicePixelRatio,budgets[5].ratio,Math.sqrt(1920*1080/Math.max(1,innerWidth*innerHeight)))
 :!software&&profile!==3?devicePixelRatio:Math.min(devicePixelRatio,budgets[profile].ratio))
let low=1
window.onresize=resize
// Retain adjacent zones in a buffer around the visitor. The shadow pass sees all zones.
const bounds=new Map<T.Group,T.Box3>()
let context:T.Object3D|undefined,basin:T.Object3D|undefined
export function cull(all=false,open=false){
 context??=scene.getObjectByName('Mapped context')
 // The court basin's planar reflection renders the scene once more: only on Cinematic Ultra and within sight of the court.
 basin??=scene.getObjectByName('basin mirror')
 if(basin)basin.visible=localReflections()&&!all&&rig.position.distanceTo(basin.position)<38
 // The depth buffer occludes the horizon. A room threshold cannot
 // distinguish a solid wall from glazing or a view through an open door.
 if(context)context.visible=all||open||rig.position.x>13||rig.position.z>72
 for(const g of zones){
 if(!bounds.has(g))bounds.set(g,new T.Box3().setFromObject(g))
 const d=bounds.get(g)!.distanceToPoint(rig.position)
 const indoors=rig.position.x<13.7&&(rig.position.x+rig.position.z)*Math.SQRT1_2<15
 const hiddenGarden=g===zones[zones.length-1]&&indoors
 g.visible=all||renderer.shadowMap.needsUpdate||(!hiddenGarden&&(open||d<(g.visible?43:39)*(software?.6:1)))
 if(g.userData.interpretive&&!annex.on||g.userData.closed&&annex.on)g.visible=false
 }
}
let sampleTime=0,count=0
export function adapt(ms:number){
 if(renderer.xr.isPresenting||!software&&profile!==3&&profile!==5||document.hidden||ms>3000)return
 sampleTime+=ms;count++
 if(count<(software?4:12))return
 const mean=sampleTime/count
 if(profile===5&&!software){
  // Use a dead band around a 60 Hz display interval, and recover slowly.
  const max=cap()
  if(mean>18)low=Math.max(max*.65,low*.85)
  else if(mean<14)low=Math.min(max,low+max*.04)
  sampleTime=count=0
  return
 }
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
// Reference stills larger than the window (3840×2160, 5120×2880, 7680×4320). Each tile is a
// setViewOffset window of one large frustum, so the projection is that of a single frame at the
// target size: nothing is upscaled or sharpened. Tiles are only needed past the GPU's viewport and
// texture limits; screen-space passes (bloom, volume) then run per tile and can show at the seams.
export function still(width:number,height:number,draw:()=>void,side=4096){
 const dims=renderer.getContext().getParameter(renderer.getContext().MAX_VIEWPORT_DIMS) as Int32Array
 side=Math.min(side,renderer.capabilities.maxTextureSize,dims[0],dims[1])
 const cols=Math.ceil(width/side),rows=Math.ceil(height/side),tw=Math.ceil(width/cols),th=Math.ceil(height/rows)
 const out=document.createElement('canvas');out.width=width;out.height=height
 const ctx=out.getContext('2d')!
 renderer.setPixelRatio(1);renderer.setSize(tw,th,false)
 camera.fov=desktop.verticalFov;camera.aspect=width/height
 try{
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   camera.setViewOffset(width,height,c*tw,r*th,tw,th);camera.updateProjectionMatrix()
   draw()
   const w=Math.min(tw,width-c*tw),h=Math.min(th,height-r*th)
   ctx.drawImage(renderer.domElement,0,0,w,h,c*tw,r*th,w,h)       // same task as the draw, so the buffer is still intact
  }
 }finally{camera.clearViewOffset();resize()}
 return {canvas:out,tiles:cols*rows,tile:[tw,th]}
}
