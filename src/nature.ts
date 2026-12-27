import * as T from 'three'
import {software} from './device'
// Values shared by everything that grows or gets wet. src/environment.ts sets them.
export const wind={value:new T.Vector4(.6,.8,1.5,0)}                 // direction x z, speed in m/s, time in s
export const season={value:new T.Vector4(1,0,0,0)}                  // leaves left, autumn colour, dry lawn, surface wetness
export const snow={value:0}
// Season over the museum by day of the year. Photographs: green 2017-08 (Commons, sculpture garden), bare planes and a few brown
// leaves in January (entrance, 2018-01), straw-coloured lawn in winter (sculpture garden, north-east corner). Dates between are estimates.
export function seasonal(day:number){
 const k=(a:number,b:number)=>T.MathUtils.smoothstep(day,a,b)
 return {leaves:Math.min(1,k(80,112)+(day>200?1:0))*(1-.94*k(316,362)),autumn:k(292,330)*(1-k(362,366)),dry:Math.max(k(318,350),1-k(62,95))*.85}
}
const load=new T.TextureLoader()
export const atlas=(manager:T.LoadingManager)=>{load.manager=manager;const a=load.load('foliage.webp'),b=load.load('foliage-n.webp');a.colorSpace=T.SRGBColorSpace;for(const t of [a,b]){t.flipY=false;t.anisotropy=software?1:4}return [a,b] as const}
export const twig={value:new T.Vector4()}
export const bend=`
 #ifdef USE_INSTANCING
  mat3 turnBack=transpose(mat3(instanceMatrix));vec3 stand=instanceMatrix[3].xyz;
 #else
  mat3 turnBack=mat3(1.);vec3 stand=vec3(0.);
 #endif
 #ifdef USE_INSTANCING
 transformed.y-=twig.w*(1.-smoothstep(.05,1.,distance((instanceMatrix*vec4(position,1.)).xyz,twig.xyz)));
 #endif
 float along=dot(stand.xz,wind.xy),gust=.5+.5*sin(wind.w*.55-along*.085)+.28*sin(wind.w*1.31-along*.21+stand.x*.4);
 vec3 lean=turnBack*vec3(wind.x,0.,wind.y)/dot(turnBack[0],turnBack[0]);float push=min(wind.z,9.)*max(gust,0.);
 transformed+=lean*push*(sway.x*.011+sway.y*.017*sin(wind.w*1.7+sway.z*6.28));
 transformed.y+=sway.y*push*.012*sin(wind.w*2.3+sway.z*19.);`
const head='uniform vec4 wind,season,twig;attribute vec4 sway;varying vec3 leafy;\n'
const leafVertex=bend+`
 transformed+=normal*sway.w*push*.012*sin(wind.w*6.1+sway.z*41.);leafy=vec3(sway.z,sway.w,DECIDUOUS);
 if(DECIDUOUS>.5&&fract(sway.z*7.13)>season.x)transformed=vec3(0.,-3.,0.);`
export function foliage(map:T.Texture,normals:T.Texture,deciduous:boolean){
 const patch=(shader:T.WebGLProgramParametersWithUniforms,lit:boolean)=>{
 Object.assign(shader.uniforms,{wind,season,twig,leafNormals:{value:normals}})
 shader.vertexShader=head+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+leafVertex.replaceAll('DECIDUOUS',deciduous?'1.':'0.'))
 if(!lit)return
 shader.fragmentShader='uniform vec4 season;uniform sampler2D leafNormals;varying vec3 leafy;\n'+shader.fragmentShader
 .replace('#include <map_fragment>',`#include <map_fragment>
 if(!gl_FrontFacing)diffuseColor.rgb*=vec3(1.13,1.08,.94);
 if(leafy.z>.5&&fract(leafy.x*17.)>.967)diffuseColor.rgb*=vec3(1.6,.79,.43);
 float green=dot(diffuseColor.rgb,vec3(.3,.55,.15)),key=fract(leafy.x*3.7);
 diffuseColor.rgb=mix(diffuseColor.rgb,green*mix(vec3(2.3,1.45,.28),vec3(1.5,.72,.3),key),leafy.z*season.y*smoothstep(-.2,.6,season.y*1.4-key*.6));`)
 // Crown-shaped normals, kept even on the back of a card, with the tilt of each drawn leaf added.
 .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
 vec3 tilt=texture2D(leafNormals,vMapUv).xyz*2.-1.;normal=normalize(normalize(vNormal)+vec3(tilt.xy*.85,0.));nonPerturbedNormal=normal;`)
 // Light through the blade: yellower than the reflected light, strongest when looking towards the sun.
 .replace('#include <lights_fragment_end>',`
 #if NUM_DIR_LIGHTS>0
 {float through=saturate(.25-dot(normal,directLight.direction)),ahead=pow(saturate(dot(-normalize(vViewPosition),directLight.direction)),6.);
 reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(diffuseColor.rgb)*vec3(1.25,1.3,.5)*(through*.75+ahead*.5);}
 #endif
 #include <lights_fragment_end>`)
 }
 const m=new T.MeshStandardMaterial({map,alphaTest:software?.4:.32,alphaToCoverage:!software,roughness:.62,vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>patch(s,true);m.customProgramCacheKey=()=>'leaf'+deciduous
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.4,side:T.DoubleSide})
 depth.onBeforeCompile=s=>patch(s as T.WebGLProgramParametersWithUniforms,false);depth.customProgramCacheKey=()=>'leafdepth'+deciduous
 return {m,depth}
}
export function closeLeaves(){
 const m=new T.MeshStandardMaterial({color:0x739043,roughness:.64,side:T.DoubleSide,vertexColors:true})
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 for(const material of [m,depth]){
  material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{wind,season,twig})
   s.vertexShader=head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+leafVertex.replaceAll('DECIDUOUS','1.'))
   if(material===m)s.fragmentShader='uniform vec4 season;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.7,.84,.35),season.y);
    if(!gl_FrontFacing)diffuseColor.rgb*=vec3(1.18,1.14,.95);`)
    // Light through the leaf, as on the crown cards: directLight.color already carries the shadow here.
    .replace('#include <lights_fragment_end>',`
    #if NUM_DIR_LIGHTS>0
    {float through=saturate(.25-dot(normal,directLight.direction)),ahead=pow(saturate(dot(-normalize(vViewPosition),directLight.direction)),6.);
    reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(diffuseColor.rgb)*vec3(1.25,1.3,.5)*(through*.75+ahead*.5);}
    #endif
    #include <lights_fragment_end>`)
  }
 }
 return {m,depth}
}
export function barkOf(name:string,manager:T.LoadingManager,tint=0xffffff){
 load.manager=manager
 const tex=(end:string)=>{const t=load.load(name+end+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=software?1:4;if(!end)t.colorSpace=T.SRGBColorSpace;return t}
 const m=new T.MeshStandardMaterial({map:tex(''),normalMap:tex('-n'),roughnessMap:tex('-r'),normalScale:new T.Vector2(1.1,1.1),color:tint,vertexColors:true})
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{wind,season,twig});s.vertexShader='uniform vec4 wind,season,twig;attribute vec4 sway;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+bend)}
 m.customProgramCacheKey=()=>'bark';return m
}
