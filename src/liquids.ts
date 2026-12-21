import * as T from 'three'
import {wind} from './nature'
import {sky} from './daylight'
export const rainRate={value:0}
export function basinSurface(centre:T.Vector2,half:number){
 const m=new T.MeshPhysicalMaterial({ior:1.333,transmission:.92,thickness:.96,attenuationColor:0x538f89,attenuationDistance:1.45,roughness:.065})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{wind,rainRate,toSun:sky.toSun,centre:{value:centre},halfSpan:{value:half}})
  s.fragmentShader='uniform vec4 wind;uniform vec3 toSun;uniform vec2 centre;uniform float rainRate,halfSpan;\n'+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 p=vWorldPosition.xz-centre;
   float t=wind.w;
   vec2 cell=p*2.7;
   float age=fract(t*1.7+fract(sin(dot(floor(cell),vec2(12.,57.)))*4321.));
   vec2 q=fract(cell)-.5;
   float ring=length(q)-age*.46;
   vec2 slope=.009*min(wind.z+1.,6.)*vec2(sin(dot(p,wind.xy)*11.-t*2.),cos(p.x*7.+p.y*13.+t));
   slope+=rainRate*q*sin(ring*95.)*exp(-abs(ring)*28.)*(1.-age);
   normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));`)
   .replace('#include <transmission_fragment>',`#include <transmission_fragment>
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
