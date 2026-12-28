import {Wall,walls as opaqueWalls} from './visibility'
import {sky as daylight} from './daylight'
import {chart,flat,sheets,spots,used} from './light'
import {basinSurface,oilFilm,basinMirror} from './liquids'
import {glazing} from './glazing'
import {mineralDetail} from './mineral'
import {city} from './context'
import {canopy,parkFloor} from './park'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tour,passage,cells,ends,gate,room,edgeWalls,openings,skins,vaulted,ceiling,wallTop,elevation,X,Z,type Cell} from './layout'
import {at,basin,flights,level,mirror,parapets,terraces,tread,type Flight} from './court'
import {hang} from './art'
import {raise,probes,DOOR,LEVELS,annex} from './annex'
import {entrance,SCREEN} from './door'
import {fixtures,lamp,KIND} from './fixtures'
import {grow,plant,planted,type Kind} from './trees'
import {season,snow,wind} from './nature'
import {street} from './street'
import {sow} from './grass'
import {bakedFor} from './light.json'
import {target} from './relight'
import {software,phone} from './device'
import reduced from './phone.json'
import {Reflector} from 'three/addons/objects/Reflector.js'
export const scene=new T.Scene(),wallLines:number[][]=[],obstacles:number[][]=[]
export const manager=new T.LoadingManager(),loader=new T.TextureLoader(manager)
// Phones load the reduced copies written by pipelines/phone.py, through this manager and the default one.
if(phone){const listed=new Set(reduced.files),swap=(url:string)=>listed.has(url)?'phone/'+url:url;manager.setURLModifier(swap);T.DefaultLoadingManager.setURLModifier(swap)}
// Phones: once a file texture is on the GPU, drop the decoded copy its image element holds (250 MB in all, tests/phone_memory.py).
// Nothing uploads these again: phones get no HD swap, no file texture is cloned, and a lost context reloads the page (main.ts).
if(phone){
 const load=T.TextureLoader.prototype.load
 T.TextureLoader.prototype.load=function(this:T.TextureLoader,...a:Parameters<typeof load>){
  const t=load.apply(this,a)
  t.onUpdate=()=>{const i=t.image;if(i instanceof HTMLImageElement)t.image={width:i.naturalWidth,height:i.naturalHeight}}
  return t
 }
}
const P=Math.PI,tau=2*P,H=X(916),W=X(920),D=Z(366)
// Leg of the chamfered atrium corner that opens to the court.
const PORTAL=3.1
// Curved surfaces: three times the earlier number of facets, so chords stay within about 1.3 mm of the true arc.
const ARC=3
const pores=mineralDetail()
const floorAO=software?null:loader.load('floor-ao.png')
// Procedural polish along the guided walk. Same 88 m square as the Cycles receivers.
function footfall(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=704
 const c=canvas.getContext('2d')!
 c.lineCap=c.lineJoin='round'
 for(const [x,z] of tour)c.lineTo((x+60)*8,(76-z)*8)
 for(let i=14;i>=2;i-=2){
  c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=i;c.stroke()
 }
 return new T.CanvasTexture(canvas)
}
const wear=software?null:footfall()
function surface(n:string){
 function tex(end:string){
 const source=n==='concrete'?'concrete_wall_009':n==='oak'?'wood_table_001':n==='plaster'?'white_plaster_02':''
 const path=source?'interior/'+source+'_'+(end==='-r'?'rough':end==='-n'?'nor_gl':'diff'):n+end
 const t=loader.load(path+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=software?4:16
 if(!end)t.colorSpace=T.SRGBColorSpace
 return t
 }
 const m=new T.MeshStandardMaterial({map:tex(''),normalMap:tex('-n'),normalScale:new T.Vector2(.47,.47),roughnessMap:tex('-r'),roughness:1,vertexColors:true,side:T.DoubleSide})
 // The scanned surface is slightly darker than the original concrete used for diffuse transport.
 if(n==='concrete'){m.color.setRGB(1.25,1.27,1.25);m.normalScale.setScalar(.85)}
 if(n==='oak'){m.color.setRGB(1.38,1.52,1.33);m.roughness=.66}
 if(n==='plaster'){m.normalScale.setScalar(.32);m.color.set(0xfaf8f5)}
 if(n==='tile'){
  m.roughness=.64
  m.color.setScalar(1.34)
 }
 // Cavity occlusion from the height of each procedural map (pipelines/textures.py): it scales the baked and sky light in joints
 // and pits, below the resolution of the light atlas.
 if(['rubble','sett','paving','lawn','copper'].includes(n)){m.aoMap=tex('-ao');m.aoMapIntensity=software?0:n==='rubble'?.45:1}   // rubble at 1 outlined every stone in shade (realism-12 court still)
 // Aged copper: the panel colour is in the map; bare oxidised metal between rougher patina.
 if(n==='copper'){m.metalness=.55;m.normalScale.setScalar(.6)}
 // The patch text is the same for every material, so the key must carry the name.
 m.customProgramCacheKey=()=>'surface '+n
 if(['lawn','concrete','rubble','sett','paving'].includes(n))m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{season,snow})
  if(!software&&(n==='concrete'||n==='lawn')){
   if(n==='lawn'){
    Object.assign(shader.uniforms,{canopy,parkSun:daylight.toSun})
    shader.fragmentShader='uniform sampler2D canopy;uniform vec3 parkSun;\n'+shader.fragmentShader
   }
   shader.vertexShader='varying vec3 weatherPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n weatherPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
   shader.fragmentShader='varying vec3 weatherPoint;\n'+shader.fragmentShader
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 broad=mat2(.13,.21,-.21,.13)*vMapUv;
   ${n==='lawn'||n==='rubble'?'diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,mat2(.81,.63,-.63,.81)*vMapUv).rgb,.36);':''}
   ${n==='concrete'?`float streak=texture2D(map,vMapUv*vec2(4.,.23)).r;
   diffuseColor.rgb*=.94+.08*fract(sin(dot(floor(vMapUv*2.),vec2(47.,31.)))*37.)+.08*streak;`:''}
   ${!software&&n==='concrete'?`
   // Vertical runoff collects in recesses. Avoid staining horizontal slabs.
   vec3 face=normalize(cross(dFdx(weatherPoint),dFdy(weatherPoint)));
   float runoff=texture2D(map,vec2(dot(weatherPoint.xz,vec2(.87,1.14)),weatherPoint.y*.08)).r;
   float deposit=(1.-abs(face.y))*(1.-smoothstep(.07,.38,runoff));
   diffuseColor.rgb*=1.-deposit*(.09+.14*season.w);`:''}
   ${!software&&n==='lawn'?`
   ${parkFloor}
   float lawnPatch=texture2D(map,weatherPoint.xz*.019).g;
   float mottling=texture2D(map,weatherPoint.zx*.057).r;
   diffuseColor.rgb*=clamp(.76+1.3*lawnPatch+.8*mottling,.67,1.26);`:''}
   float tone=dot(texture2D(map,broad).rgb,vec3(.3,.55,.15));
   diffuseColor.rgb*=clamp(.85+.6*tone,.85,1.18);${n==='lawn'?'float straw=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(2.9,2.15,1.12)*straw,clamp(season.z*(.65+.9*tone*3.),0.,.95));':''}
   ${n==='concrete'||n==='rubble'?'':'diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.4*season.w),vec3(.78,.8,.84),snow*smoothstep(.02,.16,tone+.08));'}`)
  shader.fragmentShader='uniform vec4 season;uniform float snow;\n'+shader.fragmentShader
  if(n==='sett'||n==='paving')shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor*=1.-.62*season.w*(1.-snow);')
 if(n==='concrete'||n==='rubble'||n==='sett'||n==='paving'){
  shader.uniforms.pores={value:pores}
  shader.fragmentShader='uniform sampler2D pores;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 grain=texture2D(pores,vMapUv*${n==='sett'||n==='paving'?'7.5':'12.03'}).rgb;
    float micro=1.-smoothstep(1.2,5.,length(vViewPosition));
    diffuseColor.rgb*=1.-.53*grain.b*micro;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+micro*(grain.b-.07)*.32,.42,1.);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    #ifdef USE_NORMALMAP_TANGENTSPACE
     normal=normalize(normal+tbn*vec3((grain.rg-.502)*micro*.85,0.));
    #endif`)
 }
 }
 // A fine matte finish on plaster and polished aggregate on gallery tiles.
 if(floorAO&&['tile','carpet','rubber'].includes(n))m.onBeforeCompile=s=>{
  s.uniforms.floorAO={value:floorAO};s.uniforms.wear={value:wear}
  s.vertexShader='varying vec3 floorPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n floorPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader='uniform sampler2D floorAO,wear;varying vec3 floorPoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 lookup=(floorPoint.xz+vec2(60.,12.))/88.;
   vec4 cavity=texture2D(floorAO,lookup);
   float polish=0.;
   if(all(greaterThan(lookup,vec2(0.)))&&all(lessThan(lookup,vec2(1.)))&&abs((vec4(vNormal,0.)*viewMatrix).y)>.94){
    polish=texture2D(wear,lookup).a*cavity.a;
    diffuseColor.rgb*=1.-.16*cavity.a*(1.-cavity.r)+.035*polish;
   }`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor*=1.-.17*polish;`)
 }
 if(!software&&(n==='tile'||n==='plaster')){
  const base=m.onBeforeCompile
  m.onBeforeCompile=(s,renderer)=>{
   base.call(m,s,renderer)
   s.uniforms.pores={value:pores}
   s.fragmentShader='uniform sampler2D pores;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     vec3 fleck=texture2D(pores,vMapUv*${n==='tile'?'10.0':'7.65'}).rgb;
     float closeGrain=1.-smoothstep(.8,3.8,length(vViewPosition));
     diffuseColor.rgb*=1.-closeGrain*fleck.b*${n==='tile'?'.24':'.12'};`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     #ifdef USE_NORMALMAP_TANGENTSPACE
      normal=normalize(normal+tbn*vec3((fleck.rg-.502)*closeGrain*${n==='tile'?'.24':'.42'},0.));
     #endif`)
  }
 }
 return m
}
const concrete=surface('concrete'),rubble=surface('rubble'),carpet=surface('carpet'),paving=surface('paving'),stone=surface('tile'),white=surface('plaster'),sett=surface('sett'),rubber=surface('rubber')
const mat=(color:number,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true,side:T.DoubleSide})
const dark=mat(0x302d28,.48),oak=surface('oak'),zinc=mat(0xa3a8a5,.4,.55),brass=mat(0xc89758,.66,.28),cloth=mat(0x64382d),grass=surface('lawn')
// Opaque glazing; render.ts gives it the sky to reflect.
export const pane=mat(0x8fa3ad,.85,.1)
const opal=mat(0xe4e7e0,0,.45),copper=surface('copper'),plaque=mat(0x93ab9a,0,.25),steel=mat(0xb9bcbc,.9,.3),red=mat(0xb3201c,0,.5)
const kerb=mat(0xb9b1a1,0,.9)
// Grazing-angle brightening on stone, concrete and metal edges: a Fresnel-shaped share of the light already arriving at the point
// (sky and baked bounce), so it fades in recesses, indoors and at night instead of glowing on its own.
function rim(m:T.MeshStandardMaterial,k:number){
 if(software)return
 const base=m.onBeforeCompile,key=m.customProgramCacheKey
 m.onBeforeCompile=(sh,r)=>{base.call(m,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',`
  #if defined( RE_IndirectDiffuse )
  reflectedLight.indirectSpecular+=irradiance*RECIPROCAL_PI*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),4.)*${k.toFixed(2)};
  #endif
  #include <aomap_fragment>`)}
 m.customProgramCacheKey=()=>key.call(m)+' rim'+k
}
for(const [m,k] of [[rubble,.35],[concrete,.3],[copper,.45],[zinc,.45]] as const)rim(m,k)
// Interpretive levels: laminate desk tops, glazed partitions (charted, so they take the light of the room, not of the sky).
const board=surface('board'),partition=new T.MeshStandardMaterial({color:0xc9d6d4,transparent:true,opacity:.16,roughness:.05,metalness:0,depthWrite:false,side:T.DoubleSide})
// Step edges lie flush with the paving they border.
kerb.polygonOffset=true;kerb.polygonOffsetFactor=kerb.polygonOffsetUnits=-2
const liquid=software?null:basinSurface(new T.Vector2(...at([basin.u,basin.v])),basin.half-.4,.42-.3+.02-(level[2]-.1+.01))
if(!software)for(const [m,name] of [[dark,'frame'],[steel,'steel'],[zinc,'zinc'],[oak,'wood']] as const){
 const t=loader.load(name+'-finish.webp')
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 m.roughnessMap=t
}
const water=mat(0x2d4a46,.3,.06)
export const sky=new T.MeshBasicMaterial({color:new T.Color(2.6,3.8,5.5),side:T.DoubleSide})
const glassFallback=new T.MeshStandardMaterial({transparent:true,opacity:.22,color:0x9dbabd,metalness:0,roughness:.075,depthWrite:false,side:T.DoubleSide})
export const physicalGlass=software?null:glazing(pores)
const glass=physicalGlass??glassFallback
export function optics(high:boolean){
 if(!physicalGlass)return
 const pattern=scene.getObjectByName('caustics')
 if(pattern)pattern.visible=high
 scene.traverse(o=>{
  const mesh=o as T.Mesh
  if(liquid&&(mesh.material===liquid||mesh.material===water))mesh.material=high?liquid:water
  if(mesh.material===physicalGlass||mesh.material===glassFallback)mesh.material=high?physicalGlass:glassFallback
 })
}
const free=new Set<T.Material>([glass,sky])
// Unwrap the curved face continuously in metres. Avoid world-axis seams at each octant.
function roundFace(g:T.BufferGeometry,r:number,scale:number){
 const {position:p,normal:n,uv}=g.attributes
 const ref=Math.atan2(-p.getZ(0),-p.getX(0))
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),sign=Math.sign(n.getX(i)*x+n.getZ(i)*z)
  let a=Math.atan2(-z,-x)
  if(a-ref>Math.PI)a-=2*Math.PI
  if(a-ref< -Math.PI)a+=2*Math.PI
  uv.setXY(i,Math.round(tau*r/scale)*a/tau,p.getY(i)/scale)
  n.setXYZ(i,sign*x/r,0,sign*z/r)
 }
}
let batch=new Map<T.Material,T.BufferGeometry[]>()
glassFallback.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),5.);
  diffuseColor.a=mix(diffuseColor.a,.86,edge);
  #include <opaque_fragment>`)
}
export const zones:T.Group[]=[],nightLamps:number[][]=[]
// Sunlight focused by the ripples onto the basin floor: a moving web added on top of the floor, scaled by the sun reaching it.
// A screen-free approximation (two warped cell patterns), not a traced caustic. Desktop only. Kept in the opaque list so the
// transmission pass behind the water sees it.
export const caustic={value:0}
function caustics(x:number,y:number,z:number,size:number,depth:number){
 if(software)return
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{wind,strength:caustic,sun:daylight.toSun,surface:{value:y+depth}},
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec3 spot;
   void main(){
    spot=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec3 spot;uniform vec4 wind;uniform vec3 sun;uniform float strength,surface;
  float web(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),h=fract(sin(vec2(dot(i+o,vec2(127.1,311.7)),dot(i+o,vec2(269.5,183.3))))*43758.5453);h=.5+.45*sin(wind.w*.9+6.2831*h);float d=length(o+h-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
  void main(){
    #include <logdepthbuf_fragment>
    float depth=surface-spot.y;
    if(depth<.001||strength<=0.)discard;
    // Water disperses slightly (n 1.331 red to 1.338 blue): each channel is focused from its own refracted ray, so the bright
    // lines carry faint colour fringes that widen with depth.
    vec3 c;
    for(int k=0;k<3;k++){
     vec3 ray=refract(-sun,vec3(0.,1.,0.),1./(k==0?1.331:k==1?1.333:1.338));
     vec2 p=(spot.xz+depth*ray.xz/min(-.01,ray.y))*2.4;
     c[k]=pow(1.-smoothstep(0.,.1,web(p+vec2(.13*sin(wind.w*.4),0.))),4.)*.6+pow(1.-smoothstep(0.,.08,web(p*1.7+3.1)),4.)*.4;
    }
  gl_FragColor=vec4(vec3(1.,.97,.88)*c*strength*exp(-depth*.8)*.28,1.);}`})
 // Uncharted light overlay just inside the concrete shell.
 const shell=new T.Mesh(new T.BoxGeometry(size,depth,size),m)
 shell.position.set(x,y+depth/2,z);shell.name='caustics';shell.renderOrder=1;scene.add(shell)
}
function flush(){
 const group=new T.Group()
 for(const [m,gs] of batch){
 const geom=mergeGeometries(gs);const mesh=new T.Mesh(geom,m)
 mesh.name=names.get(m)??''
 mesh.receiveShadow=true;mesh.castShadow=m!==pane&&m!==glass&&m!==sky
 group.add(mesh);gs.forEach(g=>g.dispose())
 }
 scene.add(group);zones.push(group);batch.clear()
}
// Photos 0011, 0012 and 0057: outside, the concrete is ochre; indoors it reads grey-brown. Multiplied in linear space.
const OCHRE=[1.1,.91,.66]
let ochre=false,tint=[1,1,1]
function toned(run:()=>void,t?:number[]){const [o,k]=[ochre,tint];ochre=!t;if(t)tint=t;run();ochre=o;tint=k}
function submit(g:T.BufferGeometry,m:T.Material){
 if(g.index)g=g.toNonIndexed()
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),colors=[]
 const scale=m===oak?1.4:m===white?2.45:m===rubber?.64:m===stone?3.2:m===grass?4.1:m===paving||m===sett?2.4:3.85,hue=ochre&&m===concrete?OCHRE:tint
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),y=p.getY(i),z=p.getZ(i),vertical=Math.abs(n.getY(i))<.7
 {
 const nx=n.getX(i),nz=n.getZ(i)
 const diagonal=vertical&&Math.abs(Math.abs(nx)-Math.SQRT1_2)<.0001&&Math.abs(nz)>.7
 const along=diagonal?(x*nz-z*nx)/Math.hypot(nx,nz):vertical&&Math.abs(nx)>.7?z:x
 uv.setXY(i,along/scale,(vertical?y:z)/scale)
 }
 // Setts are laid square to the entrance axis.
 if(m===sett)uv.setXY(i,(x-z)*Math.SQRT1_2/scale,(x+z)*Math.SQRT1_2/scale)
 colors.push(...hue)
 }
 if(p.count===6&&(m===concrete||m===oak)&&Math.abs(n.getY(0))<.001){
  const r=Math.hypot(p.getX(0),p.getZ(0))
  if([5.82,6.04,5.8,6.07,8.84,8.85,9.04].some(v=>Math.abs(v-r)<.0001)&&Math.abs(Math.hypot(p.getX(2),p.getZ(2))-r)<.0001)roundFace(g,r,scale)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 if(free.has(m))flat(g);else chart(g)
 if(!batch.has(m))batch.set(m,[]);batch.get(m)!.push(g)
}
function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,rot=0){
 if(Math.min(w,h,d)<.0001)return
 submit(new T.BoxGeometry(w,h,d).rotateY(-rot).translate(x,y,z),m)
}
function beam(x:number,z:number,u:number,v:number,y:number,h:number,d:number,m:T.Material,solid=false){
 box((x+u)/2,y+h/2,(z+v)/2,Math.hypot(u-x,v-z)+.006,h,d,m,Math.atan2(v-z,u-x))
 if(solid)wallLines.push([x,z,u,v,y,y+h,d/2])
}
function quad(m:T.Material,...a:number[]){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(8),2));g.setIndex([0,1,2,2,3,0]);g.computeVertexNormals();submit(g,m)
}
function cyl(x:number,y:number,z:number,r:number,h:number,m:T.Material,top=r){
 submit(new T.CylinderGeometry(top,r,h,Math.min(256,Math.max(20,Math.ceil(2*P*Math.max(r,top)/.05)))).translate(x,y+h/2,z),m)
}
function pillar(x:number,z:number,y:number,top:number,w=.6,d=.6,rot=0){
 submit(new RoundedBoxGeometry(w,top-y,d,1,.016).rotateY(-rot).translate(x,(top+y)/2,z),concrete);box(x,y+.045,z,w+.02,.09,d+.02,oak,rot)
 obstacles.push([x,z,Math.max(w,d)*.58,y,top])
}
function panel(x:number,y:number,z:number,w:number,d:number,wellHeight=.46){
 box(x,y+wellHeight,z,w,.08,d,sky)
 for(const s of [-1,1]){
 box(x+s*w/2,y+.2,z,.17,.65,d+.2,concrete)
 box(x,y+.2,z+s*d/2,w,.65,.17,concrete)
 }
 for(let k=-1;k<=1;k++)box(x+k*w/4,y+.36,z,.045,.08,d,dark)
}
function track(x:number,z:number,y:number,len:number,along=false){
 box(x,y,z,along?.045:len,.07,along?len:.045,dark)
 for(let i=1;i<=4;i++){
 let offset=len*(i/5-.5),u=x+(along?0:offset),v=z+(along?offset:0)
 lamp(u,y-.29,v)
 }
}
// Single spotlight head.
const head=(x:number,y:number,z:number)=>lamp(x,y+.06,z)
function atrium(){
 // Photos 0071, 0097, 0099 and 0117 show spotlights at the column heads and along the ring; positions are estimated.
 for(let i=0;i<12;i++)head(-10.6*Math.cos(i*P/6+.26),5.2,-10.6*Math.sin(i*P/6+.26))
 for(let i=0;i<8;i++)head(-5.1*Math.cos(i*P/4+P/8),5.35,-5.1*Math.sin(i*P/4+P/8))
 for(const a of [.35,.85,1.35,1.85,2.35])head(-7.4*Math.cos(a),-4*a/tau-.55,-7.4*Math.sin(a))
 // Estimated too: one head on the inner face of each inner pier lights the basin.
 for(let i=0;i<8;i++){const a=(i>>1)*P/2+(i%2?.253:-.253);head(4*Math.cos(a),.6,4*Math.sin(a))}
 // A continuous descending helicoid from the west landing to the return hall.
 const segments=320
 for(let i=0;i<segments;i++){
 const a=tau*i/segments,b=tau*(i+1)/segments
 function p(t:number,r:number,y:number){return [-Math.cos(t)*r,y,-Math.sin(t)*r]}
 const y=-4*i/segments,v=-4*(i+1)/segments
 function strip(r:number,s:number,h:number,k:number,m:T.Material){
 quad(m,...p(a,r,y+h),...p(b,r,v+h),...p(b,s,v+k),...p(a,s,y+k))
 }
 // Photos 0015, 0066, 0121 and 0130: studded rubber on the ramp and the upper ring, slate round the basin.
 strip(5.85,8.85,0,0,rubber);
 if(i>=17&&i/segments<181/192){
 quad(concrete,...p(a,8.85,-4.2),...p(b,8.85,-4.2),...p(b,8.85,v),...p(a,8.85,y))
 }
 quad(stone,...p(a,5.9,-4.03),...p(b,5.9,-4.03),...p(b,9,-4.03),...p(a,9,-4.03))
 strip(5.85,8.85,-.22,-.22,concrete)
 if(i<segments-15){
 for(const r of [5.82,6.04])strip(r,r,-.22,.92,concrete)
 strip(5.8,6.07,.929,.929,oak);strip(6.07,6.07,.865,.93,oak);strip(5.8,5.8,.865,.93,oak)
 }
 if(i>=15&&i<=26){
  for(const r of [5.82,6.04])quad(concrete,...p(a,r,-4.12),...p(b,r,-4.12),...p(b,r,-3.11),...p(a,r,-3.11))
  quad(oak,...p(a,5.8,-3.1),...p(a,6.07,-3.1),...p(b,6.07,-3.1),...p(b,5.8,-3.1))
 }
 function border(t:number){return Math.min(W/Math.abs(Math.cos(t)),D/Math.abs(Math.sin(t)))}
 quad(rubber,...p(a,8.84,0),...p(b,8.84,0),...p(b,border(b),0),...p(a,border(a),0))
 if(i/segments>=11/192){
 quad(concrete,...p(a,8.84,i>=segments-18?-.34:y-.16),...p(b,8.84,i>=segments-18?-.34:v-.16),...p(b,8.84,.93),...p(a,8.84,.93))
 quad(concrete,...p(a,9.04,0),...p(b,9.04,0),...p(b,9.04,.93),...p(a,9.04,.93))
 quad(oak,...p(a,8.81,.94),...p(b,8.81,.94),...p(b,9.07,.94),...p(a,9.07,.94))
 }
 }
 box(0,-.17,-13.3,4,.34,.3,stone);box(-7.35,.29,0,3.1,1.25,.16,concrete);box(-7.35,.93,0,3.12,.06,.18,oak)
 cyl(0,-4.32,0,5.93,.32,stone)
 box(-9,-4.17,1.49,.5,.34,3,stone);box(0,-3.93,0,6.16,.22,6.16,dark)
 for(let i=0;i<8;i++){
 // Plan 87 pairs the inner piers either side of each axis, leaving the diagonals open to the light scoops.
 const a=(i>>1)*P/2+(i%2?.253:-.253),x=4.64*Math.cos(a),z=4.64*Math.sin(a)
 pillar(x,z,-4,7.3,.52,1.04,a)
 const side=Math.abs(x)>Math.abs(z)
 beam(x,z,Math.sign(x)*(side?9.8:6.6),Math.sign(z)*(side?6.6:9.8),5.05,.85,.5,concrete)
 }
 atriumRoof()
 box(0,-4.04,0,6.1,.42,6.1,dark)
 const reflector=new Reflector(new T.PlaneGeometry(6.08,6.08),{color:0x8f8478,textureWidth:software?512:2048,textureHeight:software?512:2048,clipBias:.003})
 if(!software)oilFilm(reflector.material as T.ShaderMaterial)
 reflector.rotation.x=-P/2;reflector.position.y=-3.818;scene.add(reflector);reflector.name='oil'
 box(0,-3.824,0,6.08,.005,6.08,dark)
 for(const s of [-1,1]){
 for(let j=-1;j<=1;j++){track(s*10,7*j,5.49,6,true);track(7*j,s*10,5.49,6)}
 for(let k=0;k<6;k++){const x=8.4+k*.95,short=s<0?Math.max(0,x-W+PORTAL):0;const far=s>0?Math.min(13,W+D-4.2-x):13;box(s*x,5.68,(far-13-short)/2,.07,.14,13+far-short,dark);box(0,5.68,s*(8.4+k*.95),16.4,.14,.07,dark)}
 for(const k of [-1,1]){
 pillar(s*9.8,k*6.6,0,5.8,.55,1.15)
 pillar(s*6.6,k*9.8,0,5.8,1.15,.55)
 }
 clad(0,s*W,s>0?-D:5.2,s>0?D-4:D-PORTAL,s,5.9)
 }
 clad(1,D,5.6,W-4,1,5.9);clad(1,D,-W+PORTAL,X(775),1,5.9);clad(1,-D,9.6,W,-1,5.9)
 for(const s of [-1,1]){
 wall(s>0?-W+PORTAL:-W,s*D,-2.46,s*D);wall(2.46,s*D,s===1?W-4:W,s*D)
 beam(-2.46,s*D,2.46,s*D,3,2.8,.45,concrete)
 wall(s*W,-D,s*W,-1.7)
 wall(s*W,1.7,s*W,s===1?D-4:D-PORTAL)
 beam(s*W,-1.7,s*W,1.7,3,2.8,.4,concrete)
 }
 wall(W,-1.7,W,1.7)
 // The two northern corners are cut as on plan 87: solid towards the tower, glazed between piers on the other side.
 wall(W-PORTAL,-D,W,-D+PORTAL)
 beam(-W+PORTAL,-D,-W,-D+PORTAL,3.5,2.3,.4,concrete);beam(-W+PORTAL,-D,-W,-D+PORTAL,0,3.5,.05,pane,true)
 for(const t of [.09,.36,.64,.91])box(-W+PORTAL*(1-t),1.75,-D+PORTAL*t,t>.3&&t<.7?.09:.7,3.5,t>.3&&t<.7?.14:.6,t>.3&&t<.7?dark:concrete,-P/4)
 flush()
}
// Four concrete scoops on the diagonals, glazed on their outer faces, around a flat central slab.
// Width from photos 0019, 0024 and 0057: 4.6 m over the frame, 12.8 m to the top.
const A=2,T0=4.1,T1=8.6,RISE=5.1,q=Math.SQRT1_2
const arm=(i:number,r:number,w:number)=>{const c=Math.cos(i*P/2+P/4),n=Math.sin(i*P/2+P/4);return [r*c-w*n,r*n+w*c] as const}
function slab(outline:(readonly [number,number])[],y:number,h:number,m:T.Material,hole?:(readonly [number,number])[]){
 const shape=new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b)))
 if(hole)shape.holes.push(new T.Path(hole.map(([a,b])=>new T.Vector2(a,b))))
 submit(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(P/2).translate(0,y+h,0),m)
}
function atriumRoof(){
 const hole=[0,1,2,3].flatMap(i=>[arm(i,T0,-A),arm(i,T1,-A),arm(i,T1,A),arm(i,T0,A)])
 const square=[[-W,-D],[W,-D],[W,D-4],[W-4,D],[-W+PORTAL,D],[-W,D-PORTAL]] as const
 slab([...square],5.82,.14,dark,hole);toned(()=>slab([...square],5.96,.2,concrete,hole))
 hole.forEach((a,i)=>{const b=hole[(i+1)%hole.length];beam(...a,...b,5.3,2.1,.3,concrete)})
 slab([0,1,2,3].flatMap(i=>[arm(i,T0,-A),arm(i,T0,A)]),7.3,.3,concrete)
 for(let i=0;i<4;i++){
 const at=(k:number,out=0)=>{const a=k*P/(36*ARC);return [T0+(T1-T0)*(1-Math.cos(a))-out*Math.cos(a),7.3+RISE*Math.sin(a)+out*Math.sin(a)]}
 const p=(r:number,w:number,y:number)=>{const [x,z]=arm(i,r,w);return [x,y,z]}
 for(let k=0;k<18*ARC;k++){
 const [r,y]=at(k),[t,v]=at(k+1),[ro,yo]=at(k,.16),[to,vo]=at(k+1,.16)
 quad(concrete,...p(r,-A,y),...p(r,A,y),...p(t,A,v),...p(t,-A,v))
 quad(zinc,...p(ro,-A,yo),...p(ro,A,yo),...p(to,A,vo),...p(to,-A,vo))
 for(const w of [-A,A])for(const o of [0,Math.sign(w)*.22])toned(()=>quad(concrete,...p(r,w+o,7.3),...p(t,w+o,7.3),...p(t,w+o,v),...p(r,w+o,y)),o?OCHRE:tint)
 }
 const top=7.3+RISE
 quad(sky,...p(T1-.08,-A,7.4),...p(T1-.08,A,7.4),...p(T1-.08,A,top),...p(T1-.08,-A,top))
 quad(pane,...p(T1,-A,7.4),...p(T1,A,7.4),...p(T1,A,top),...p(T1,-A,top))
 const bar=(r:number,w:number,y:number,ww:number,h:number,m=dark,d=.09)=>{const [x,z]=arm(i,r,w);box(x,y,z,d,h,ww,m,i*P/2+P/4)}
 for(const r of [T1-.13,T1+.05]){for(const w of [-A/3,A/3])bar(r,w,7.35+RISE/2,.07,RISE);for(const k of i?[1,2,3]:[1,2.5])bar(r,0,7.4+k*RISE/4,2*A,.07)}
 // Photos 0011 and 0019: copper panels close the foot of the light facing the entrance.
 if(!i)for(let k=0;k<9;k++)bar(T1+.03,(k-4)*2*A/9,7.4+RISE/8,2*A/9-.02,RISE/4,copper,.04)
 toned(()=>{bar(T1-.1,0,top,2*A+.6,.32,concrete,.5)
 for(const w of [-1,1])bar(T1-.05,w*(A+.14),7.3+RISE/2,.32,RISE,concrete,.36)})
 }
}
// Fixed glazing with dark edges.
function screen(x:number,z:number,u:number,v:number,y:number,top:number){
 beam(x,z,u,v,y,top-y,.03,glass,true)
 for(const h of [y,top-.07])beam(x,z,u,v,h,.07,.12,dark)
 const n=Math.ceil(Math.hypot(u-x,v-z)/1.2);for(let k=0;k<=n;k++)box(x+(u-x)*k/n,(y+top)/2,z+(v-z)*k/n,.07,top-y,.07,dark)
}
// Rubble cladding with a concrete cap. axis 0: plane x=fixed, axis 1: plane z=fixed.
function clad(axis:number,fixed:number,a:number,b:number,out:number,top:number,low=-4.25){
 const f=fixed+out*.23,line=(y:number,h:number,d:number,m:T.Material)=>axis?beam(a,f,b,f,y,h,d,m):beam(f,a,f,b,y,h,d,m)
 line(low,top-.62-low,.14,rubble);toned(()=>line(top-.62,.68,.2,concrete))
}
// Long gallery: dark coffered centre between two quarter-vault light coves with clerestory glazing.
function vaults({id,x,z,r,b,y}:Cell){
 // Plan 87 draws the dark centre slightly off the room axis.
 const u=X(({'2':802,'3':678.5,'4':554,'6':368} as Record<string,number>)[id]),v=(z+b)/2,d=b-z,ci=2.45,ry=2.35,base=y+3.9
 box(u,base+.12,v,2*ci+.2,.24,d,dark);box(u,base+.28,v,2*ci+.3,.1,d,concrete)
 for(let k=0;k<d/1.5-.5;k++)box(u,base-.1,z+.75+k*1.5,2*ci,.2,.08,dark)
 for(const k of [-1,0,1])box(u+k*1.25,base-.1,v,.08,.2,d,dark)
 for(const s of [-1,1]){
 // Photos 0004, 0013, 0029, 0073, 0089 and 0100: both vaults of a hall face the same way, glass to the west and the
 // curved zinc falling east. So the west vault is glazed over the outer wall, the east one over the inner beam.
 const rx=Math.abs((s<0?x:r)-u)-ci,foot=s<0?u-ci:r,e=foot-rx
 box(u+s*ci,base-.2,v,.3,1.1,d,concrete)
 const at=(k:number,out=0)=>{const a=k*P/(28*ARC);return [foot-rx*(1-Math.cos(a))+out*Math.cos(a),base+ry*Math.sin(a)+out*Math.sin(a)]}
 for(let k=0;k<14*ARC;k++){
 const [p,h]=at(k),[t,w]=at(k+1),[po,ho]=at(k,.14),[to,wo]=at(k+1,.14)
 quad(white,p,h,z,p,h,b,t,w,b,t,w,z);quad(zinc,po,ho,z,po,ho,b,to,wo,b,to,wo,z)
 // Standing seams of the zinc.
 const [pr,hr]=at(k,.18),[tr,wr]=at(k+1,.18);for(let g=z+.6;g<b;g+=1.2){quad(zinc,po,ho,g,pr,hr,g,tr,wr,g,to,wo,g);quad(zinc,pr,hr,g,pr,hr,g+.05,tr,wr,g+.05,tr,wr,g)}
 for(const g of [z,b,z-.18,b+.18])toned(()=>quad(concrete,p,base,g,t,base,g,t,w,g,p,h,g),g<z||g>b?OCHRE:tint)
 }
 const lo=y+4.3,hi=base+ry
 quad(sky,e+.06,lo,z,e+.06,lo,b,e+.06,hi,b,e+.06,hi,z);quad(pane,e-.06,lo,z,e-.06,lo,b,e-.06,hi,b,e-.06,hi,z)
 for(const o of [-.1,.1])for(let k=0;k<=d/1.3;k++)box(e+o,(lo+hi)/2,z+k*d/Math.floor(d/1.3),.06,hi-lo,.07,dark)
 toned(()=>box(e,hi+.06,v,.5,.22,d+.3,concrete))
 }
}
// Rounded stone bay closing a gallery axis, as drawn on plan 87.
function apse(u:number,z:number,sign:number,r:number,top:number,solid=false,side=false){
 for(let k=0;k<14*ARC;k++){
 const a=k*P/(14*ARC),b=(k+1)*P/(14*ARC),p=(t:number)=>side?[u+sign*r*Math.sin(t),z-r*Math.cos(t)] as const:[u-r*Math.cos(t),z+sign*r*Math.sin(t)] as const
 const [x,v]=p(a),[t,w]=p(b)
 quad(rubble,x,-4.25,v,t,-4.25,w,t,top-.5,w,x,top-.5,v);toned(()=>{quad(concrete,x,top-.5,v,t,top-.5,w,t,top,w,x,top,v);quad(concrete,u,top,z,x,top,v,t,top,w,u,top,z)})
 if(solid)wallLines.push([x,v,t,w,-4.2,top,.06])
 }
}
// Enterable half-round end: plaster inside, rubble outside, with floor and ceiling.
function niche({id,x,z,r,dx,dz,y}:(typeof ends)[number]){
 const own=cells.find(c=>c.id===id)!,hall=vaulted(own),top=hall?y+3.45:ceiling(own),p=(k:number,s=r)=>{const a=k*P/(16*ARC),c=s*Math.cos(a),n=s*Math.sin(a);return [x+dx*n-dz*c,z+dz*n-dx*c] as const}
 for(let k=0;k<16*ARC;k++){
 const [a,b]=p(k),[c,d]=p(k+1),[e,f]=p(k,r-.03),[g,h]=p(k+1,r-.03)
 quad(white,a,y,b,c,y,d,c,top,d,a,top,b);quad(oak,e,y,f,g,y,h,g,y+.11,h,e,y+.11,f)
 quad(hall?carpet:stone,x,y,z,a,y,b,c,y,d,x,y,z);quad(dark,x,top,z,a,top,b,c,top,d,x,top,z)
 const [i,j]=p(k,r+.08),[l,m]=p(k+1,r+.08);wallLines.push([i,j,l,m,y,top,.08])
 }
 apse(x,z,dx||dz,r+.3,top+.08,false,!!dx)
}
function wall(x:number,z:number,u:number,v:number,y=0,h=5.8,m=white){
 if(h>.5&&Math.hypot(u-x,v-z)>.5&&!m.transparent)opaqueWalls.push(new Wall(zones.length,x,z,u,v,y,h))
 beam(x,z,u,v,y,h,.32,m,true);beam(x,z,u,v,y,.11,.37,oak)
 beam(x,z,u,v,y+h-.75,.75,.41,concrete)
}
// Cladding runs past a free outer corner so the plaster behind it stays covered.
function corner(edge:number,end:number,dir:number,vert:number,f:number,out:number){
 const t=end+dir*.15,g=f+out*.25,[x,z]=vert?[g,t]:[t,g]
 return Math.abs(edge-end)<1e-6&&!cells.some(c=>x>c.x&&x<c.r&&z>c.z&&z<c.b)&&!ends.some(e=>Math.hypot(x-e.x,z-e.z)<e.r+.1)?.3:0
}
// Haunched concrete beams under the four wells, photo 9501.
// The taper radius is inferred. Keep the centreline and soffit on the plan grid.
function coffer(x:number,z:number,top:number,len:number,alongZ:boolean){
 const profile=new T.Shape()
 profile.moveTo(-.68,0)
 profile.bezierCurveTo(-.38,-.04,-.18,-.27,-.14,-.65)
 profile.lineTo(.14,-.65)
 profile.bezierCurveTo(.18,-.27,.38,-.04,.68,0)
 profile.closePath()
 const g=new T.ExtrudeGeometry(profile,{depth:len,steps:1,curveSegments:12,bevelEnabled:false})
 g.translate(0,0,-len/2)
 if(!alongZ)g.rotateY(P/2)
 submit(g.translate(x,top-.12,z),concrete)
}
// The three-way connection is inferred. View 0114 and the Saharchitects
// photograph show a break in the inner rail and a cord facing the oil pool.
function lowerHall(){
 const {x,left,right,foot,steps,run,top,door}=passage
 const span=right-left
 box(-7.47,-4.126,-1.37,2.95,.19,2.75,stone)
 box(-7.45,-2.16,door,2.98,3.8,.18,concrete)
 for(let i=0;i<16;i++){
  const a=i/16,b=(i+1)/16
  const p=(u:number)=>[-5.72,-3.18-.23*Math.sin(P*u),3.37*(u-.5)] as const
  const [u,h,v]=p(a),[j,k,l]=p(b)
  const d=new T.Vector3(j-u,k-h,l-v)
  submit(new T.CylinderGeometry(.019,.019,d.length()+.003,8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(u,(h+k)/2,(l+v)/2),dark)
 }
 box(-5.3,-3.81,0,.26,.42,.29,concrete);box(-5.3,-3.58,0,.27,.046,.31,white)
 head(-5.36,-.63,0);head(-7.46,-.68,-1.42)
 // Each portal is readable from the shared landing. Signs are interpretive.
 function sign(u:number,v:number,rot:number,fa:string,en:string,w=1.65){
  const c=document.createElement('canvas');c.width=768;c.height=192
  const g=c.getContext('2d')!
  g.fillStyle='#302920';g.fillRect(0,0,768,192)
  g.textAlign='center';g.fillStyle='#fff4d8';g.font='bold 76px Tahoma';g.fillText(fa,384,89,720)
  g.font='38px Arial';g.fillStyle='#e6c797';g.fillText(en,384,156,720)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map}))
  m.position.set(u,-1.36,v);m.rotation.y=rot;scene.add(m)
 }
 beam(left,door,right,door,-1.67,1.34,.31,concrete)
 beam(-W,-1.49,-W,1.72,-1.67,1.34,.31,concrete)
 sign(-W+.18,.115,P/2,'گالری ۹','GALLERY  09')
 sign(x,door+.19,0,'سینماتک','CINEMATHEQUE')

 // Approach below the atrium and a side stair into the rear aisle of the cinema.
 const mid=(door+foot)/2
 box(x,-4.12,mid,span,.24,door-foot,stone)
 box(x,-.25,mid,span,.22,door-foot,concrete)
 for(const u of [left,right]){
  beam(u,door,u,foot,-4.15,3.92,.17,white,true)
  beam(u,foot,u,top,-4.15,5.08,.17,concrete,true)
  beam(u,foot,u,top,.93,.055,.195,oak)
  beam(u,door,u,foot,-4,.102,.21,oak)
  for(let i=1;i<5;i++)beam(u,door-i*2.15,u,door-i*2.15-.08,-4,3.6,.245,concrete)
 }
 for(let i=0;i<5;i++)head(x,-.67,door-1.08-2.15*i)
 for(let i=0;i<steps;i++){
  const z=foot-(i+.5)*run,h=-4+4*(i+1)/steps
  box(x,h-.115,z,span,.23,run,stone)
  box(x,h+.002,z+run*.39,span,.004,.033,brass)
 }
 for(const u of [left+.11,right-.11]){
  const rail=new T.Vector3(0,4,top-foot)
  submit(new T.CylinderGeometry(.045,.045,rail.length(),12).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),rail.normalize())).translate(u,-1,(foot+top)/2),oak)
 }
 head(x,2.15,(foot+top)/2)
 beam(left,foot,right,foot,0,.94,.13,concrete,true)
 beam(left,foot,right,foot,.94,.045,.15,oak)
 flush()
}

function galleries(){
 for(const [idx,c] of cells.entries()){
 const {x,z,r,b,y,id}=c,w=r-x,d=b-z,u=x+w/2,v=z+d/2,top=ceiling(c)
 const pt=(a:number,t:number)=>[a,elevation(c,a,t),t]
 if(id==='5')slab([[x,z],at(gate[0]),at(gate[1]),[r,b],[x,b]],y-.1,.1,stone)
 else if(id==='cinema'){
  const {left,right,foot,top}=passage
  slab([[x,z],[r,z],[r,b],[x,b]],-.12,.12,carpet,[[left,foot],[right,foot],[right,top],[left,top]])
 }else quad(vaulted(c)||/^7$|library/.test(id)?carpet:stone,...pt(x,z),...pt(x,b),...pt(r,b),...pt(r,z))
 for(const [vert,f,l,h,low,j,high] of edgeWalls)if(j===idx){
 const coords:[number,number,number,number]=vert?[f,l,f,h]:[l,f,h,f]
 wall(...coords,low-.05,high-low+.05,id==='link'?concrete:white)
 }
 for(const [vert,f,l,h,j,o] of openings)if(j===idx){
 const from=ceiling(cells[o])-.12,to=wallTop(c,!!vert)
 if(to>from)beam(...(vert?[f,l,f,h]:[l,f,h,f]) as [number,number,number,number],from,to-from,.34,concrete)
 }
 for(const [vert,f,l,h,j,out] of skins)if(j===idx)clad(vert?0:1,f,l-corner(vert?z:x,l,-1,vert,f,out),h+corner(vert?b:r,h,1,vert,f,out),out,wallTop(c,!!vert)+.02,/cafe|library|books|cinema/.test(id)?-.35:-4.25)
 // Gallery 4 walls stand above the lower end of this ramp; close the gap beneath them.
 if(id==='link'&&c.r===X(533))for(const t of [z,b])beam(X(502),t,r,t,y-.05,.75,.3,concrete)
 if(id==='2')beam(x,Z(546),X(782),Z(546),-.45,.47,.3,concrete)
 if(id==='6'){
 // Gallery 7 falls below the floor of gallery 6: foundation, and plaster on the ramp side.
 beam(r,z,r,b,-3.5,1.15,.3,concrete);beam(r+.19,z,r+.19,b,-3.5,4.5,.04,white);beam(X(388),b,r,b,-2.6,.3,.3,concrete)
 }
 if(id==='3'){
 // Gallery 3 walls likewise: along the long ramp and above the lower north room.
 beam(x,Z(577),x,Z(702),-1.12,.62,.3,concrete);beam(x,Z(546),r,Z(546),-1.65,1.15,.3,concrete)
 // Plaster on the room side, from its own lower floor.
 const face=(a:number,e:number,top:number)=>{beam(X(a),Z(546)-.2,X(e),Z(546)-.2,-1.65,top+1.65,.06,white);beam(X(a),Z(546)-.22,X(e),Z(546)-.22,-1.65,.17,.07,oak)}
 face(628,660,2.2);face(690,723,2.2);face(660,690,-.5)
 screen(X(660),Z(546),X(690),Z(546),-.5,2.4);screen(x,Z(683),x,Z(693),-.5,2.4)
 for(const t of [546,577]){screen(X(732),Z(t),X(742),Z(t),-.5,1.9);beam(X(732),Z(t),X(742),Z(t),1.9,1.08,.34,concrete);beam(X(732),Z(t),X(742),Z(t),-4.25,3.75,.34,concrete)}
 beam(X(660),Z(546),X(690),Z(546),2.4,.4,.3,concrete);beam(x,Z(683),x,Z(693),2.4,.55,.3,concrete)
 }
 if(id==='return'||id==='9')box(u,-.19,v,w,.36,d,concrete)
 else if(id==='5'){
 // Plan 87: beams on a three-by-three bay grid, eight perimeter piers, four roof lights over the central bay.
 const cx=X(394),cz=Z(654),h=1.7
 slab([[x,z],at(gate[0]),at(gate[1]),[r,b],[x,b]],top-.14,.3,concrete,[[cx-h,cz-h],[cx+h,cz-h],[cx+h,cz+h],[cx-h,cz+h]])
 for(const i of [-1,1])for(const j of [-1,1])panel(cx+i*.9,top,cz+j*.9,1.5,1.5,.16)
 box(cx,top-.02,cz,.36,.6,2*h,concrete);box(cx,top-.02,cz,2*h,.6,.36,concrete)
 for(const k of [378,410])coffer(X(k),v,top,d,true)
 for(const k of [638,670])coffer(u,Z(k),top,w,false)
 for(const p of [[378,612],[410,612],[350,638],[436.5,638],[350,670],[436.5,670],[378,698.5],[410,698.5]] as [number,number][])pillar(...at(p),y,top)
 }else if(vaulted(c)){vaults(c)
 for(const p of ({'2':[[780,396],[824,396],[780,541],[824,541]],'3':[[656,581],[701,581],[656,731],[701,731]],'4':[[531,706],[577.5,706],[531,859],[577.5,859]],'6':[[345,363],[391,363],[345,508],[391,508]]} as Record<string,number[][]>)[id] as [number,number][])pillar(...at(p),y,y+3.9,.4,.7)
 }else{
 const gap=!/^[78]$|^bay(5-.[ab]|[34]-n|2-s|8-[wab]|9-[ab])$|cafe|library|books/.test(id)?0:Math.min(3,w*.42)
 if(gap){
 panel(u,top,v,gap,d*.7)
 for(const s of [-1,1]){
 box(u+s*(w+gap)/4,top,v,(w-gap)/2,.28,d,concrete)
 box(u,top,v+s*d*.425,gap,.28,d*.15,concrete)
 }
 }else{box(u,top,v,w,.34,d,dark);if(id!=='cinema')box(u,top+.2,v,w,.1,d,concrete)}
 }
 if(id!=='return'){
 const t=vaulted(c)?y+3.28:top-.48
 for(const s of id.startsWith('bay')?[0]:[-1,1])track(u+s*(vaulted(c)?2.7:w*.31),v,t,d*.93,true)
 }
 if(id==='9')for(const s of [-1,0,1])track(u,v+s*d*.22,top-.48,w*.5)
 if(id==='return')for(const s of [-1,1])track(u+s*w*.25,v,-.75,d*.8,true)
 if(id==='9')for(const s of [-1,1])beam(x,v+s*d*.34,r,v+s*d*.34,top-.5,.58,.36,concrete)
 if(id==='cafe'||id==='library'||id==='books'){
 for(let j=0;j<3;j++){
 let a=x+1.3+j*2.35
 if(id!=='cafe'){
 box(a,y+1.1,z+.41,2.2,2.2,.46,oak)
 for(let row=0;row<5;row++)for(let k=0;k<24;k++){
 const h=.23+.13*Math.abs(Math.sin(k*57+row))
 box(a-1+k*.086,y+.1+row*.416+h/2,z+.68,.078,h,.22,[cloth,dark,white,oak][(k*7+row)%4])
 }
 }
 }
 if(id==='cafe'){
 for(let j=0;j<3;j++){
 box(x+3.4+j*2.1,1.2,z+.23,1.9,2.17,.09,dark)
 box(x+3.4+j*2.1,1.2,z+.32,1.78,2.07,.06,oak)
 for(let row=0;row<5;row++){
 box(x+3.4+j*2.1,.29+.39*row,z+.42,1.8,.045,.31,dark)
 for(let k=0;k<8;k++)cyl(x+2.67+j*2.1+k*.2,.32+.39*row,z+.46,.058,.095,white)
 }
 }
 }
 if(id==='library'){
 const a=x+1.4
 box(a,y+.78,v,1.3,.09,5.4,oak)
 for(const j of [-2,0,2])box(a,y+.39,v+j,1,.76,.14,dark)
 wallLines.push([a,v-2.7,a,v+2.7,0,.8,.66])
 }
 for(const s of [-1,1]){
 if(id!=="cafe")continue
 // Clear of the plan's axis from the atrium to the terrace.
 const a=X(s<0?612:666),v=Z(s<0?271:273)
 box(a,y+.75,v,2,.09,1,oak)
 for(const k of [-1,1]){
 box(a+k*.83,y+.36,v,.09,.72,.76,dark)
 box(a,y+.46,v+k*.93,1.65,.1,.48,oak)
 box(a,y+.24,v+k*.93,1.5,.45,.28,dark)
 }
 obstacles.push([a,v,1.3,y,y+1])
 }
 }
 if(/^\d/.test(id)){
 const face=id==='6'?1:-1
 const wallZ=face>0?b:z,signZ=wallZ-.19*face
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#12100e';ctx.font='500 328px Arial';ctx.textAlign='center'
 ctx.fillText('0'+id,256,320);ctx.font='42px Arial';ctx.fillText('T M o C A    /    گالری',256,410)
 const label=new T.Mesh(new T.PlaneGeometry(1.35,1.35),new T.MeshBasicMaterial({map:Object.assign(new T.CanvasTexture(canvas),{colorSpace:T.SRGBColorSpace}),transparent:true}))
 const sign=({'5':[X(394),signZ,0],'7':[x+.21,v,P/2],'8':[r-.19,Z(404),-P/2],'9':[X(520),b-.19,P]} as Record<string,number[]>)[id]??[x+1,signZ,face>0?P:0]
 label.position.set(sign[0],elevation(c,sign[0],sign[1])+1.72,sign[1]);label.rotation.y=sign[2]
 scene.add(label)
 if(['2','3','4','5','6'].includes(id)){
 const a=r-1.6
 const t=id==='5'?Z(654):v
 box(a,y+.4,t,1,.12,3,oak)
 box(a,y+.18,t,.62,.36,2.6,dark)
 for(const k of [-1,1])box(a+k*.38,y+.51,t,.12,.1,3,oak)
 wallLines.push([a,t-1.5,a,t+1.5,y,y+.55,.52])
 }
 }
 if(id==='cinema'){
 box(u,y+2.35,z+.27,8.5,3.85,.21,dark);box(u,y+2.35,z+.4,8.2,3.55,.09,white)
 for(let i=-9;i<=9;i++)if(Math.abs(i)>1)for(let k=0;k<5;k++){
 const a=i*.87,t=v-1.6+k*1.1
 box(a,y+.43,t,.76,.19,.57,cloth);box(a,y+.72,t+.24,.77,.94,.18,cloth);box(a,y+.2,t,.4,.4,.35,dark)
 obstacles.push([a,t,.38,y,y+1.2])
 }
 }
 // Rooms of one gallery, with the ramps before them, share a zone and its draw calls.
 const next=cells[idx+1]
 if(!next||id!=='link'&&room(next.id)!==room(id))flush()
 }
}
let seed=17
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function tree(x:number,y:number,z:number,kind:Kind='broad',size=1){plant(kind,x,y,z,size);obstacles.push([x,z,.24*size,y,y+5])}
// Closed volume beside the court for a wing that is drawn on plan 87 but not enterable here.
function wing(u:number,v:number,r:number,b:number,top:number){
 const [x,z]=at([u,v]),[w,d]=at([r,b]),cx=(x+w)/2,cz=(z+d)/2
 box(cx,(top-.62-4.25)/2,cz,w-x,top-.62+4.25,d-z,rubble);box(cx,top-.31,cz,w-x+.08,.62,d-z+.08,concrete)
 for(const [a,e,f,g] of [[x,z,w,z],[w,z,w,d],[w,d,x,d],[x,d,x,z]])wallLines.push([a,e,f,g,-4.2,top,.06])
}
// Quarter-round roof light: tall glazed face on the side given by sign, zinc back.
function scoop(u:number,v:number,w:number,d:number,y:number,h:number,sign:number){
 const [x,z]=at([u,v]),p=(k:number)=>[x+sign*(w/2-w*Math.sin(k*P/(24*ARC))),y+h*Math.cos(k*P/(24*ARC))] as const
 for(let k=0;k<12*ARC;k++){
 const [a,e]=p(k),[f,g]=p(k+1)
 quad(zinc,a,e,z-d/2,a,e,z+d/2,f,g,z+d/2,f,g,z-d/2)
 for(const s of [-1,1])quad(concrete,a,y,z+s*d/2,f,y,z+s*d/2,f,g,z+s*d/2,a,e,z+s*d/2)
 }
 const e=x+sign*w/2
 box(e,y+h/2,z,.06,h,d,pane);box(e,y+h-.1,z,.3,.24,d+.1,concrete)
 for(const s of [-1,1])box(e,y+h/2,z+s*(d/2-.1),.3,h,.24,concrete)
}
function stairs({a,b,d,top,n,r}:Flight){
 const [x,z]=at(a),[u,v]=at(b)
 // The first slab is the nosing, flush with the terrace above.
 for(let k=-1;k<n-1;k++){
 const o=(k+.5)*tread,y=top-(k+1)*r,low=top-n*r-.1
 beam(x+d[0]*o,z+d[1]*o,u+d[0]*o,v+d[1]*o,low,y-low,tread,kerb)
 }
}
function planter(u:number,v:number,r:number,b:number,y:number,trees:[number,number][]=[]){
 const [x,z]=at([u,v]),[w,d]=at([r,b])
 for(const s of [z,d])beam(x,s,w,s,y-.1,.4,.2,concrete,true)
 for(const s of [x,w])beam(s,z,s,d,y-.1,.4,.2,concrete,true)
 box((x+w)/2,y+.12,(z+d)/2,w-x,.2,d-z,grass)
 for(let k=0;k<(w-x)*(d-z)*1.4;k++){
 const s=.28+rand()*.3;plant('bush',x+.3+rand()*(w-x-.6),y+.25+s*.5,z+.3+rand()*(d-z-.6),s)
 }
 for(const t of trees){const [tx,tz]=at(t);tree(tx,y+.1,tz,'broad',.82)}
}
// Glazed screen between two points with a clear opening in the middle.
function portal(x:number,z:number,u:number,v:number,y:number,door:number,top:number,post:number,gap:number){
 const a=Math.atan2(v-z,u-x),len=Math.hypot(u-x,v-z),p=(t:number)=>[x+Math.cos(a)*t,z+Math.sin(a)*t] as const
 for(const t of [post/2,len-post/2]){const [i,j]=p(t);box(i,(y-.5+top)/2,j,post,top-y+.5,.9,concrete,a);obstacles.push([i,j,post*.55,y-.5,top])}
 beam(...p(0),...p(len),door,top-door,.7,concrete)
 beam(...p(post),...p(len-post),door-.16,.16,.16,dark);beam(...p(post),...p(len-post),y+2.3,.07,.12,dark)
 beam(...p(post),...p(len-post),y+2.37,door-y-2.53,.03,glass)
 for(const [s,e] of [[post,(len-gap)/2],[(len+gap)/2,len-post]]){
 beam(...p(s),...p(e),y,2.3,.03,glass);wallLines.push([...p(s),...p(e),y,y+2.3,.04])
 for(const t of [s,e]){const [i,j]=p(t);box(i,y+1.15,j,.08,2.3,.14,dark,a)}
 }
}
function court(){
 ochre=true
 ends.forEach(niche)
 // Roof lights over the gallery 5 alcoves, and the closed room north of them.
 for(const [u,v] of [[331,654],[331,718.5],[394,718.5],[456,718.5]])scoop(u,v,2.6,3.2,1.95,1.7,-1)
 scoop(551,655,3.6,3,2.8,1.8,1)
 wing(315,515,345,606,1.5);wing(440,297,471,356,.6);wing(822,366,878,391,3.5);wing(822,546,846,577,3.4)
 // Closed half of the round stair beside gallery 2.
 apse(X(846),Z(561.5),1,1.95,3.4,true,true)
 for(const [u,v,y] of [[458,404,1.3],[519,343,1.3],[519,404,1.3],[456,217,.7],[456,280,.7]])scoop(u,v,2.6,3.2,y,1.7,-1)
 scoop(800,594,3.6,3.2,3.7,1.8,1)
 for(const {y,p} of terraces)slab(p.map(at),y-.22,.22,paving)
 flights.forEach(stairs)
 for(const {y,p} of parapets)for(let i=1;i<p.length;i++){
 const [x,z]=at(p[i-1]),[u,v]=at(p[i]),h=Math.hypot(u-x,v-z),e=.225,dx=(u-x)/h*e,dz=(v-z)/h*e
 beam(x-dx,z-dz,u+dx,v+dz,y-.9,1.24,.45,rubble)
 beam(x-dx*1.2,z-dz*1.2,u+dx*1.2,v+dz*1.2,y+.33+i*.002,.11,.54,concrete)
 wallLines.push([x,z,u,v,y-.8,y+.44,.23])
 }
 // Basin: a deep concrete box whose corner points at the atrium portal.
 const [bx,bz]=at([basin.u,basin.v]),b=basin.half,low=level[2]-.1,rim=.42
 for(const s of [-1,1]){
 box(bx+s*(b-.2),(low+rim)/2,bz,.4,rim-low,2*b,concrete);box(bx,(low+rim)/2,bz+s*(b-.2),2*b-.8,rim-low,.4,concrete)
 box(bx+s*(b-.23),rim+.05,bz,.54,.12,2*b+.08,kerb);box(bx,rim+.05,bz+s*(b-.23),2*b-1,.12,.54,kerb)
 wallLines.push([bx+s*(b-.2),bz-b+.2,bx+s*(b-.2),bz+b-.2,low,rim+.1,.2],[bx-b+.2,bz+s*(b-.2),bx+b-.2,bz+s*(b-.2),low,rim+.1,.2])
 }
 box(bx,rim-.3,bz,2*b-.8,.04,2*b-.8,water)
 if(!software){
  // Planar reflection over the water for Cinematic Ultra; render.ts shows it only near the court.
  const mirror=new Reflector(new T.PlaneGeometry(2*b-.8,2*b-.8),{textureWidth:1024,textureHeight:1024,clipBias:.003,shader:basinMirror})
  const ms=mirror.material as T.ShaderMaterial;ms.uniforms.wind=wind;ms.transparent=true;ms.depthWrite=false
  mirror.rotation.x=-P/2;mirror.position.set(bx,rim-.3+.021,bz);mirror.renderOrder=2;mirror.name='basin mirror';mirror.visible=false;scene.add(mirror)
 }
 // The basin bed under the water, for the refraction to show. Its own uncharted material keeps the light atlas and its layout unchanged.
 const bed=concrete.clone();bed.onBeforeCompile=concrete.onBeforeCompile;bed.customProgramCacheKey=concrete.customProgramCacheKey;bed.color.setRGB(.55,.52,.47);free.add(bed);names.set(bed,'basin bed')
 box(bx,low+.005,bz,2*b-.8,.01,2*b-.8,bed)
 caustics(bx,low+.012,bz,2*b-.82,rim-.3-low-.012)
 wing(503,297,535,326,1.1)
 scoop(426,530,3.2,3,1.2,1.7,1);scoop(609,562,3.4,3,3,1.9,1);scoop(650,530,4.6,3.2,3.1,2,-1)
 // Head of the court door to gallery 3's north room.
 beam(X(628),Z(533),X(628),Z(545),.75,2.23,.5,concrete)
 planter(543,334,563,353,level[1],[[553,343]]);planter(543,393,563,415,level[1],[[553,404]]);planter(599,303,620,346,level[1],[[610,325]])
 planter(701,430,747,508,level[1],[[724,450],[722,488]]);planter(727,510,748,541,level[1])
 planter(448,429,468,510,level[3],[[458,470]]);planter(570,583,592,633,level[3])
 planter(449,641,496,666,level[4],[[466,652]]);planter(386,554,411,601,level[4],[[398.5,578]])
 // Atrium corner portal. Paving replaces the hall floor outside the glass.
 slab([[-W,D-PORTAL],[-W+PORTAL,D],[-W,D]],-.188,.2,paving)
 portal(-W,D-PORTAL,-W+PORTAL,D,0,3.5,5.95,.75,2)
 // Gallery 5 corner door, glazed between two piers.
 const [g0,g1]=gate.map(at);portal(...g0,...g1,-1.8,.9,2.45,.42,1.7);scoop(424,630,2.2,2.4,2.5,1.7,1)
 // Restaurant terrace: glazed side with a door, low walls and tables.
 const tx=X(593);screen(tx,Z(210),tx,Z(240),0,2.5);screen(tx,Z(256),tx,Z(288),0,2.5)
 beam(tx,Z(210),tx,Z(288),2.5,2.1,.04,glass);beam(tx,Z(210),tx,Z(288),2.5,.1,.14,dark);beam(tx,Z(210),tx,Z(288),4.6,.74,.34,concrete)
 for(const [i,j,k,l] of [[540,202,593,202],[540,202,540,296],[540,296,593,296]])beam(X(i),Z(j),X(k),Z(l),-.3,1.25,.24,concrete,true)
 for(const j of [222,272]){const a=X(562),e=Z(j);cyl(a,0,e,.06,.72,dark);cyl(a,.72,e,.55,.05,oak);for(const k of [-1,1])box(a+k*.95,.24,e,.5,.48,.5,dark);obstacles.push([a,e,1.15,0,.8])}
 // Café front: full-height glazing with one door to the upper terrace.
 const cz=Z(296),u=[594,612,630,646,658].map(X)
 beam(X(535),cz+.1,X(680),cz+.1,-4.25,4.24,.2,concrete)
 for(let i=0;i<5;i++)box(u[i],2.6,cz,i===0||i===4?.35:.12,5.2,.3,i===0||i===4?concrete:dark)
 beam(u[0],cz,u[4],cz,2.5,.1,.14,dark);beam(u[0],cz,u[4],cz,2.6,2.1,.04,glass);beam(u[0],cz,u[4],cz,4.6,.74,.42,concrete)
 for(const i of [0,1,3])beam(u[i],cz,u[i+1],cz,0,2.5,.04,glass,true)
 flush();ochre=false
}
function exterior(){
 ochre=true
 const q=Math.SQRT1_2
 // t runs out along the entrance axis, s to the right of someone facing the door.
 function place(t:number,s:number){return [(t+s)*q,(t-s)*q] as const}
 // Closed triangular rooms either side of the lobby, and the round-ended tower at the atrium's far corner.
 for(const s of [-1,1]){
 const tri=[place(18.9,s*5.75),place(22.35,s*9.3),place(25,s*5.75)]
 slab(tri,-.1,3.25,concrete);slab(tri,3.13,.93,concrete)
 for(let i=0;i<2;i++)wallLines.push([...tri[i],...tri[i+1],0,4.1,.1])
 }
 box(14.5,1.7,-14.1,2.7,11.5,2.2,concrete,-P/4);cyl(15.3,-4.1,-14.9,1.35,11.55,concrete)
 function block(t:number,s:number,y:number,w:number,h:number,d:number,m:T.Material){
 const [x,z]=place(t,s);box(x,y,z,w,h,d,m,-P/4)
 }
 // Proportions from photos 0019 and 0024, height from the people in 0069: 11.8 m wide, 4.3 m high, opening 6.2 by 3.1 m.
 const FACE=25.34,HALF=3.1,HEAD=3.1,TOP=4.3
 for(const s of [-1,1]){
 beam(...place(15.95,s*2.85),...place(18.9,s*5.6),0,4.2,.36,concrete,true)
 beam(...place(18.9,s*5.6),...place(25,s*5.6),0,4.2,.46,concrete,true)
 beam(...place(25,s*5.6),...place(25,s*HALF),0,HEAD+.05,.68,concrete,true)
 // Steel reveal, and the folding grille stacked against it.
 beam(...place(FACE-.02,s*(HALF-.03)),...place(SCREEN,s*(HALF-.03)),0,HEAD,.06,dark,true)
 for(let j=0;j<4;j++){
 const t=FACE-.1-j*.2,u=s*(HALF-.1-(j%2)*.07)
 for(const h of [.08,1.15,2.52])block(t,u,h,.045,.045,.2,dark)
 for(const k of [-.07,0,.07])block(t+k,u,1.3,.03,2.46,.022,dark)
 }
 // Fixed side lights on a low sill.
 beam(...place(SCREEN,s*.98),...place(SCREEN,s*HALF),.13,2.22,.014,glass)
 beam(...place(SCREEN,s*.98),...place(SCREEN,s*HALF),0,.13,.16,dark)
 wallLines.push([...place(SCREEN,s*1),...place(SCREEN,s*HALF),0,HEAD,.05])
 block(SCREEN,s*.99,HEAD/2,.06,HEAD,.11,dark)
 block(FACE-.02,s*(HALF+1.3),HEAD+.07,2.6,.025,.02,dark)
 block(FACE-.02,s*(HALF+.01),(HEAD+TOP)/2,.02,TOP-HEAD,.02,dark)
 }
 // Screen head: transom light over the doors, and the open steel rails at the mouth of the opening.
 block(SCREEN,0,2.4,2*HALF,.11,.12,dark);block(SCREEN,0,2.74,2*HALF,.6,.014,glass);block(SCREEN,0,2.72,2*HALF,.035,.05,dark);block(SCREEN,0,HEAD-.04,2*HALF,.1,.14,dark)
 for(const y of [2.6,2.84])block(FACE-.1,0,y,2*HALF-.1,.05,.05,dark)
 for(const s of [-1.55,0,1.55])block(FACE-.1,s,2.85,.05,.5,.05,dark)
 block(20,0,4.02,11.8,.34,10,concrete);block(25,0,(HEAD+TOP)/2,11.8,TOP-HEAD,.68,concrete);block(25,0,TOP+.025,11.94,.05,.82,dark)
 // The lobby is lower than the atrium behind it.
 beam(W,D-4,W-4,D,4,1.9,.4,concrete)
 track(14,14,3.6,3)
 for(let k=0;k<8;k++)block(16.8+k*.94,0,3.78,10,.1,.085,dark)
 sign(place(FACE+.005,0),[[-1.62,3.72,2.65,.72,['Tehran Museum of','Contemporary Art'],'900 92px "Arial Black",Arial'],[1.45,3.72,2.95,.72,['موزه هنرهای معاصر تهران'],'bold 150px "Arabic Typesetting","Sakkal Majalla",Tahoma']],'#4a3b2f',.012)
 sign(place(FACE+.075,4.65),[[0,2.15,1.15,.42,['موزه هنرهای معاصر تهران'],'bold 92px "Arabic Typesetting",Tahoma'],[0,1.75,1.15,.42,['Tehran Museum of','Contemporary Art'],'bold 60px Arial']],'#d8c377',0)
 block(FACE+.06,4.65,1.95,1.25,1.15,.02,plaque)
 for(const s of [-.55,.55])for(const y of [1.45,2.45])block(FACE+.03,4.65+s,y,.03,.03,.07,steel)
 // Poster case on two legs, left of the opening; its content changes, so it stays blank.
 for(const s of [-5.72,-3.78])block(FACE+.5,s,1.2,.14,2.4,.16,dark)
 block(FACE+.5,-4.75,1.63,2.06,1.6,.16,dark);block(FACE+.585,-4.75,1.63,1.72,1.28,.01,cloth);block(FACE+.595,-4.95,1.68,.62,.86,.006,opal)
 // Forecourt of small setts with grey margins and the pale rosette before the door.
 const L=-6.2,R=3.6,NEAR=FACE-.35,FAR=44.5
 block((NEAR+FAR)/2,(L+R)/2,-.1,R-L,.2,FAR-NEAR,sett)
 toned(()=>{for(const s of [L+.5,R-.5])block((NEAR+FAR)/2,s,-.094,.95,.2,FAR-NEAR,sett);block(FAR-.5,(L+R)/2,-.094,R-L-1.9,.2,1,sett)},[.72,.82,.92])
 slab([place(15.6,-2.5),place(18.8,-5.6),place(NEAR,-5.6),place(NEAR,5.6),place(18.8,5.6),place(15.6,2.5)],-.1,.102,stone)
 toned(()=>{for(let k=0;k<8;k++){
 const a=k*P/4,pts:number[]=[],n=9,edge=(i:number,o:number)=>{const r=.35+2.15*i/n,w=o*.62*Math.sin(P*i/n)**.8,[x,z]=place(29.4+r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a));return [x,.008,z]}
 for(let i=0;i<n;i++)pts.push(...edge(i,-1),...edge(i+1,1),...edge(i,1),...edge(i,-1),...edge(i+1,-1),...edge(i+1,1))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(pts.map((_,i)=>i%3===1?1:0),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pts.length/3*2),2));submit(g,sett)
 }},[1.75,1.85,1.75])
 // Photos 0001 and 0019: exposed-aggregate posts with framed opal lanterns, tall and short in turn, and steel lattice between.
 for(const s of [L+.12,R-.12]){
 const inner=s<0?1:-1,end=43.4
 for(let t=FACE+(s<0?1.1:.5),j=0;t<=end;t+=1.7,j++){
 // Photo 0019: grey exposed aggregate, cooler than the facade concrete.
 toned(()=>block(t,s,.6,.24,1.2,.24,concrete),[.86,.84,.8]);lantern(t,s,1.2,.25)
 if(t+1.7>end)break
 const m=t+.85;toned(()=>block(m,s+inner*.2,.36,.17,.72,.17,concrete),[.86,.84,.8]);lantern(m,s+inner*.2,.72,.17)
 // Photo 0019 (seen with the camera of pipelines/pnp.py): square frames of stout dark members, three uprights and four rails per
 // half, not a light lattice. Member size about a quarter of the lantern head, so 7 cm; spacing estimated.
 for(const [o,h] of [[-.42,1.02],[.42,.9]]){
 for(const k of [-.355,0,.355])block(m+o+k,s,h/2+.04,.07,h,.07,dark)
 for(const y of [.14,h*.42,h*.72,h])block(m+o,s,y,.065,.07,.78,dark)
 }
 }
 wallLines.push([...place(FACE,s),...place(end,s),0,1.1,.08])
 }
 function lantern(t:number,s:number,y:number,w:number){
 block(t,s,y+w*.55,w*.86,w*.9,w*.86,opal);block(t,s,y+w*1.04,w*1.08,w*.1,w*1.08,dark);block(t,s,y+w*.05,w*1.08,w*.1,w*1.08,dark)
 for(const a of [-1,1])for(const b of [-1,1])block(t+a*w*.48,s+b*w*.48,y+w*.55,w*.1,w,w*.1,dark)
 }
  // Photos 0063, 0064 and 0070: lawn east of the building, a narrow path along its wall, and the street pavement across the forecourt.
 box(15.4,-.2,1,3.6,.38,34,paving);box(9.8,-.23,32.6,7.4,.38,39,paving)
 // The lawn ends at the fence along the street.
 terrain();slab([[14,-102],[116,-102],[116,-50.2],[14,51.8]],-.44,.4,grass)
 flush()
 for(const s of [-1,1]){
 const inside=s<0?L:R;block(36.2,inside+s*5.85,-.09,11.6,.12,20.6,grass)
 for(let i=0;i<8;i++){const [x,z]=place(28+i*2.5,inside+s*(2.2+rand()*6));tree(x,.06,z,'plane',.78+.2*rand())}
 // Clipped round shrubs behind the fence.
 for(let i=0;i<9;i++){
 const r=.42+rand()*.2,[x,z]=place(27.2+i*1.9+rand()*.5,inside+s*(.9+rand()*.35));plant('bush',x,.08+r*.75,z,r);obstacles.push([x,z,r,0,1])
 }
 }
 for(let i=0;i<8;i++){
 const x=39.8+rand()*6,z=rand()*32-12
 tree(x,-.04,z,i%3?'pine':'broad',.9+.25*rand())
 }
 // Peripheral planting outside the walkable footprint, clustered along the site edges.
 for(let i=0;i<32;i++){
  const x=-76+rand()*85,z=i%2?-23-rand()*12:79+rand()*13
  tree(x,-4.3,z,i%3?'plane':'pine',.9+.3*rand())
 }
 // Rows of pines with bare trunks stand on the eastern lawn (Commons, sculpture garden, winter).
 for(let i=0;i<13;i++){const x=24+(i%2)*7+rand()*1.6,z=-6-i*6.2+rand()*2;if(x+z<60)tree(x,-.04,z,'pine',.92+.25*rand())}
 for(let i=0;i<46;i++){const x=50+rand()*62,z=-96+rand()*140;if((x+z)*q<40)tree(x,-.04,z,(['plane','pine','broad'] as const)[i%3],.85+.4*rand())}
 flush();ochre=false
 entrance(scene,glass,steel,red)
 street(scene,manager,dark,kerb,opal,wallLines,nightLamps)
}
// Raised lettering: the same text on a few planes in front of one another.
function sign([x,z]:readonly [number,number],lines:[number,number,number,number,string[],string][],color:string,depth:number){
 for(const [s,y,w,h,text,font] of lines){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w)
 const g=c.getContext('2d')!;g.font=font;g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle'
 const wide=Math.max(...text.map(t=>g.measureText(t).width)),k=Math.min(1000/wide,1.6);g.scale(k,Math.min(k,c.height/(text.length*105)))
 text.forEach((t,i)=>g.fillText(t,512/k,(i+.5)*c.height/text.length/Math.min(k,c.height/(text.length*105))))
 const map=new T.CanvasTexture(c);map.anisotropy=software?1:8
 for(let i=0;i<(depth?4:1);i++){
 const m=new T.Mesh(flat(new T.PlaneGeometry(w,h)),new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(i===3||!depth?1:.5),alphaMap:map,transparent:true,alphaTest:.35,roughness:.7}))
 const out=.004+i*depth;m.position.set(x+(s+out)*Math.SQRT1_2,y,z+(out-s)*Math.SQRT1_2);m.rotation.y=P/4;m.receiveShadow=true;scene.add(m)
 }
 }
}
// Every still material shares the baked light. The file name carries the layout it was made for.
const named={concrete,rubble,carpet,paving,stone,white,sett,rubber,dark,oak,zinc,brass,cloth,grass,opal,copper,plaque,steel,red,kerb,water,pane,glass,sky,board,partition}
const names=new Map<T.Material,string>(Object.entries(named).map(([k,m])=>[m,k]))
export const light={id:'',map:null as T.Texture|null}
function illuminate(){
 light.id=used().join('-')
 const map=light.map=target.texture
 scene.traverse(o=>{const m=(o as T.Mesh).material as T.MeshStandardMaterial;if(m?.isMeshStandardMaterial){m.lightMap=map;m.lightMapIntensity=1}})
 if(light.id!==bakedFor)console.warn('the light pages were baked for another layout: run pipelines/light.py',light.id,bakedFor)
 Object.assign(window,{light,spots,sheets,cells:[...cells,...probes],planted})
}
// Night photographs (Commons, 2009 and 2015) show warm light from the ground on the rubble walls, the portal and the scoops, and lit
// lanterns along the forecourt. Places between those seen in the photographs are estimates.
function nightLights(){
 const put=(t:number,s:number,y:number,dt:number,ds:number,dy:number)=>lamp((t+s)*q,y,(t-s)*q,(dt+ds)*q,dy,(dt-ds)*q,KIND.ground)
 for(const s of [-4.9,4.9])put(26.6,s,.1,-.3,0,1)
 for(const s of [-1,1])put(24.1,s*9.7,.1,-.4,-s*.4,1)
 // Along the rubble walls either side of the lobby.
 for(const z of [5,0,-5,-10])lamp(15.5,.1,z,-.45,1,0,KIND.ground)
 for(const z of [17,22,27,32])lamp(7,.1,z,-.45,1,0,KIND.ground)
 for(let i=0;i<4;i++){const a=i*P/2+P/4,c=Math.cos(a),n=Math.sin(a);for(const w of [-1,1]){const [x,z]=arm(i,T1-1.1,w*(A+1.5));lamp(x,6.3,z,w*n*.45,1,-w*c*.45,KIND.ground)}}
 for(const s of [-6.08,3.48])for(let t=27.8;t<43;t+=3.4)lamp((t+s)*q,1.34,(t-s)*q,0,-1,0,KIND.globe)
 for(const n of nightLamps)lamp(n[0],n[1],n[2],0,-1,0,KIND.globe)
 for(const [u,v,y] of [[553,360,-.5],[610,352,-.5],[466,674,-1.8],[404,590,-1.8]] as number[][]){const [x,z]=at([u,v]);lamp(x,y+.12,z,0,1,.35,KIND.ground)}
}
export const art=new T.Group(),late={run(){}}
function dress(root?:T.Object3D){root?.traverse(o=>{
 const mesh=o as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>;if(!mesh.isMesh||!('lightMap' in mesh.material))return
 if(!mesh.geometry.getAttribute('uv1'))flat(mesh.geometry);mesh.material.lightMap=light.map;mesh.material.lightMapIntensity=1
})}
// The modeled lower hall is at -4. The following three storeys are explicitly hypothetical.
function terrain(){
 // Site 6048 and garden photos. Keep the public walk surface and court levels intact.
 const g=new T.PlaneGeometry(700,700,70,70).rotateX(-P/2),p=g.getAttribute('position')
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)
  p.setY(i,x>=-30&&x<=-10&&z>=0&&z<=10?-26:-4.3+T.MathUtils.smoothstep(r,80,105)*(4.15+.09*Math.sin(x*.044)*Math.cos(z*.067))-((x+z)*Math.SQRT1_2>30&&r<230?1.2:0))
 }
 // A separate material keeps the distant height field out of the building atlas.
 const ground=grass.clone()
 ground.onBeforeCompile=grass.onBeforeCompile;ground.customProgramCacheKey=grass.customProgramCacheKey
 free.add(ground)
 names.set(ground,'terrain')
 g.computeVertexNormals()
 // The interpretive levels pass below the ground sheet; it stops above them.
 const flatG=g.index?g.toNonIndexed():g,q=flatG.getAttribute('position'),keep:number[]=[],nn=flatG.getAttribute('normal'),kn:number[]=[],uv=flatG.getAttribute('uv'),ku:number[]=[]
 for(let i=0;i<q.count;i+=3){
  const cx=(q.getX(i)+q.getX(i+1)+q.getX(i+2))/3,cz=(q.getZ(i)+q.getZ(i+1)+q.getZ(i+2))/3
  if(annex.on&&cx>-40&&cx<-10&&cz>-21&&cz<1)continue
  for(let k=i;k<i+3;k++){keep.push(q.getX(k),q.getY(k),q.getZ(k));kn.push(nn.getX(k),nn.getY(k),nn.getZ(k));ku.push(uv.getX(k),uv.getY(k))}
 }
 const cut=new T.BufferGeometry();cut.setAttribute('position',new T.Float32BufferAttribute(keep,3));cut.setAttribute('normal',new T.Float32BufferAttribute(kn,3));cut.setAttribute('uv',new T.Float32BufferAttribute(ku,2))
 submit(cut,ground)
}
// Small printed notice on a wall, charted like the wall so it takes the same light.
const notices=new Map<string,T.MeshStandardMaterial>()
function label(x:number,y:number,z:number,rot:number,lines:string[],w:number,h:number){
 const key=lines.join('|');let m=notices.get(key)
 if(!m){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const g=c.getContext('2d')!
  g.fillStyle='#efece4';g.fillRect(0,0,c.width,c.height);g.fillStyle='#2a2824';g.textAlign='center';g.textBaseline='middle'
  lines.forEach((t,i)=>{g.direction=i?'ltr':'rtl';let size=44;do{g.font=`${size}px Tahoma, sans-serif`;size-=2}while(g.measureText(t).width>980&&size>14);g.fillText(t,512,(i+.5)*c.height/lines.length)})
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=software?1:8
  m=new T.MeshStandardMaterial({map,roughness:.8});notices.set(key,m)
 }
 const g=new T.PlaneGeometry(w,h).rotateY(rot).translate(x,y,z).toNonIndexed();g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(1),3));chart(g)
 if(!batch.has(m))batch.set(m,[]);batch.get(m)!.push(g)
}
function annexLevels(){
 const groups=raise({box,beam,submit,quad,flush:()=>{flush();return zones.at(-1)!},lamp,toned,label,walls:wallLines,mats:{concrete,white,carpet,stone,oak,steel,dark,cloth,partition,brass,board}})
 // A closed leaf stands in the doorway when the interpretive layer is switched off.
 box((DOOR.x0+DOOR.x1)/2,(LEVELS[0]+DOOR.top)/2,DOOR.z,DOOR.x1-DOOR.x0,DOOR.top-LEVELS[0],.05,oak);flush();zones.at(-1)!.userData.closed=true
 return groups
}
export function build(){
 atrium();lowerHall();galleries();annexLevels();court();exterior();hang(scene);scene.add(art);nightLights();fixtures(scene,dark)
 // The quarter and everything planted arrive after the museum. Their own materials take open-air light from the reserved patch.
 new T.FileLoader(manager).load('context.json',raw=>{
  scene.add(city(JSON.parse(String(raw)),manager,paving.map!));grow(scene,manager);if(!software)sow(scene)
  for(const name of ['Mapped context','Planting','Grass blades'])dress(scene.getObjectByName(name))
  late.run()
 })
 illuminate()
 Object.assign(window,{wallLines,obstacles})
}
