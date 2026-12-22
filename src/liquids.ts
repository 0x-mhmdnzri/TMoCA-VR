import * as T from 'three'
import {wind} from './nature'
import {sky} from './daylight'
export const rainRate={value:0}
export function basinSurface(centre:T.Vector2,half:number,depth:number){
 const m=new T.MeshPhysicalMaterial({ior:1.333,transmission:.92,thickness:depth,attenuationColor:0x538f89,attenuationDistance:1.45,roughness:.065})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{wind,rainRate,toSun:sky.toSun,centre:{value:centre},halfSpan:{value:half}})
  s.fragmentShader='uniform vec4 wind;uniform vec3 toSun;uniform vec2 centre;uniform float rainRate,halfSpan;\n'+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 p=vWorldPosition.xz-centre;
   float t=wind.w;
   // Two staggered showers avoid synchronized rings on a regular grid.
   vec2 rainSlope=vec2(0.);
   for(int i=0;i<2;i++){
   vec2 cell=p*(2.3+.72*float(i))+float(i)*.47;
   float age=fract(t*1.7+fract(sin(dot(floor(cell),vec2(12.,57.)))*4321.));
   vec2 jitter=fract(sin(floor(cell)*mat2(18.,37.,41.,29.))*1741.);
   vec2 q=fract(cell)-.5+.29*(jitter-.5);
   float ring=length(q)-age*.34;
   rainSlope+=q*sin(ring*95.)*exp(-abs(ring)*28.)*(1.-age)*smoothstep(0.,.08,age);
   }
   vec2 slope=.009*min(wind.z+1.,6.)*vec2(sin(dot(p,wind.xy)*11.-t*2.),cos(p.x*7.+p.y*13.+t));
   slope+=rainRate*rainSlope;
   normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));`)
   .replace('#include <transmission_fragment>',`${T.ShaderChunk.transmission_fragment.replace('material.thickness = thickness;',`
   // Clip the refracted path to the first submerged wall or the bed.
   vec3 rayWater=refract(normalize(vWorldPosition-cameraPosition),
                         inverseTransformDirection(normal,viewMatrix),1./ior);
   vec2 walls=(halfSpan-sign(rayWater.xz)*p)/max(abs(rayWater.xz),vec2(.0001));
   material.thickness=max(.001,min(thickness/max(-rayWater.y,.001),min(walls.x,walls.y)));`)}
   vec2 ca=p-toSun.xz/max(.3,toSun.y)+slope;
   float folds=sin(ca.x*9.+t)+cos(ca.y*8.-t*.7)+sin(dot(ca,vec2(7.,5.)));
   totalDiffuse*=mix(.54,1.,smoothstep(0.,.16,halfSpan-max(abs(p.x),abs(p.y))))*(1.+.22*max(0.,toSun.y)*exp(-9.*abs(folds)));`)
 }
 return m
}
export function oilFilm(m:T.ShaderMaterial){
 m.uniforms.wind=wind
 m.fragmentShader='uniform vec4 wind;\n'+m.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 p=vUv.xy/vUv.w;
 p.y+=.00036*sin(p.x*62.+wind.w*.45);
 vec2 d=vec2(.00042,0.);
 vec4 base=.5*texture2D(tDiffuse,p)+.125*(texture2D(tDiffuse,p+d)+texture2D(tDiffuse,p-d)+texture2D(tDiffuse,p+d.yx)+texture2D(tDiffuse,p-d.yx));`)
}
