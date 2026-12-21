import * as T from 'three'
import cfg from '../reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json'
import {W,H} from './atmosphere'
import {software} from './device'
// The sky itself: scattering table, sun and moon, volumetric clouds, city glow and the Alborz skyline. Numbers arrive from environment.ts.
const north=new T.Vector3().fromArray(cfg.north).normalize(),east=new T.Vector3(-north.z,0,north.x)
const c3=()=>({value:new T.Color()}),v3=()=>({value:new T.Vector3(0,1,0)})
const data=new Uint16Array(W*H*4)
export const air=new T.DataTexture(data,W,H,T.RGBAFormat,T.HalfFloatType);air.minFilter=air.magFilter=T.LinearFilter
export const ridges=new T.Texture();ridges.flipY=false;ridges.wrapS=T.RepeatWrapping;ridges.generateMipmaps=false;ridges.minFilter=T.LinearFilter
export const sky={air:{value:air},ridges:{value:ridges},north:{value:north},east:{value:east},steps:{value:10},toSun:v3(),toMoon:v3(),lit:v3(),disc:c3(),moonlight:{value:0},sunlight:c3(),bounce:c3(),haze:c3(),glow:c3(),rock:c3(),rockSun:c3(),cover:{value:0},cirrus:{value:0},drift:{value:new T.Vector2()},clouds:{value:null as T.Texture|null},snowline:{value:0},land:{value:1},clarity:{value:0}}
export const CLOUD={base:3,depth:1}                                      // units of 600 m above the site
const shape=`
 float hash3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float field(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
  return mix(mix(mix(hash3(i),hash3(i+x),f.x),mix(hash3(i+y),hash3(i+x+y),f.x),f.y),mix(mix(hash3(i+z),hash3(i+x+z),f.x),mix(hash3(i+y+z),hash3(i+x+y+z),f.x),f.y),f.z);
 }
 float density(vec3 p){
  if(cover<.01)return 0.;
  p.xz+=drift;float n=.58*field(p)+.28*field(p*2.15)+.14*field(p*5.2),t=mix(.74,.08,pow(cover,.8));
  return smoothstep(t,t+.2,n-.18*pow(abs(p.y-3.5)*2.,2.)*(1.-.6*cover));
 }`
const body=`
 uniform sampler2D air,ridges,clouds;uniform vec3 north,east,toSun,toMoon,lit,disc,sunlight,bounce,haze,glow,rock,rockSun;uniform float cover,cirrus,moonlight,snowline,land,clarity;uniform int steps;uniform vec2 drift;
 ${shape}
 vec3 look(vec3 d){
  float e=asin(clamp(d.y,-1.,1.)),v=sign(e)*sqrt(abs(e)*.63661977),a=length(d.xz)<1e-4||length(toSun.xz)<1e-4?1.5708:acos(clamp(dot(normalize(d.xz),normalize(toSun.xz)),-1.,1.));
  vec3 c=texture2D(air,vec2((a*.31830989*${W-1}.+.5)/${W}.,((v*.5+.5)*${H-1}.+.5)/${H}.)).rgb;
  float up=max(d.y,0.),town=exp(-up*3.2)+.28;c+=glow*town;
  float s=acos(clamp(dot(d,toSun),-1.,1.)),m=acos(clamp(dot(d,toMoon),-1.,1.));
  vec3 bodies=disc*(1.-smoothstep(.0044,.0050,s));
  if(m<.0049){
   vec3 x=normalize(cross(vec3(0,1,0),toMoon)),y=cross(toMoon,x);vec2 q=vec2(dot(d,x),dot(d,y))/.00455;float r=dot(q,q);
   if(r<1.){vec3 n=normalize(x*q.x+y*q.y-toMoon*sqrt(1.-r));float maria=.78+.3*field(vec3(q*2.3,4.)+9.);bodies+=moonlight*maria*(smoothstep(-.02,.25,dot(n,lit))+.006)*vec3(1.,.97,.9)*smoothstep(1.,.9,r);}
  }
  c+=moonlight*.004*exp(-m*16.);
  float clear=1.;
  if(d.y>.03){
   // Clouds come from their own sheet, so that the sun's edge, the moon and the ridges stay sharp.
   vec2 q=vec2(atan(d.x,d.z)*.159154943+.5,asin(clamp(d.y,0.,1.))*.63661977);vec4 k=vec4(0.);for(int i=0;i<4;i++)k+=textureLod(clouds,q+vec2(i<2?-.0006:.0006,i%2==0?-.0012:.0012),0.)*.25;
   float edge=smoothstep(.03,.2,d.y);c=mix(c,c*k.a+k.rgb,edge);clear*=mix(1.,k.a,edge);
  }
  c+=bodies*clear;
  float bearing=atan(dot(d,east),dot(d,north))/6.2831853+.5/2048.,h=d.y/max(.01,length(d.xz));
  c=mix(haze+glow*1.2,c,smoothstep(0.,mix(.14,.045,clarity),h));
  if(land>.5&&h<.1664){
   vec4 land=texture2D(ridges,vec2(bearing,(max(0.,h)/.00065+.5)/256.));vec2 gradient=(land.rg*255.-128.)/112.;vec3 n=normalize(vec3(0,1,0)+gradient.x*east+gradient.y*north);
   vec3 stone=mix(vec3(.5,.44,.38),vec3(1.5),snowline*smoothstep(.06,.11,h+.02*n.x));
   // The near plateau in the height samples stays beneath the urban haze.
   c=mix(c,stone*(rock+rockSun*max(0.,dot(n,toSun)))+glow*.3,land.a*exp(-1.03*land.b)*smoothstep(.012,.10,h));
  }
  return c;
 }`
const march=`
 uniform vec3 toSun,sunlight,bounce,glow;uniform float cover,cirrus;uniform int steps;uniform vec2 drift;varying vec2 st;
 ${shape}
 void main(){
  float a0=st.x*3.14159265,e=(st.y*.5+.5)*1.57079633;vec3 d=vec3(sin(a0)*cos(e),sin(e),cos(a0)*cos(e)),c=vec3(0.);float through=1.;
  if(cirrus>.01){vec2 p=d.xz/(d.y+.08)*1.6+drift*.4;float w=field(vec3(p*vec2(1.,2.6),1.))*.6+field(vec3(p*vec2(3.1,7.),5.))*.4,k=smoothstep(1.-.75*cirrus,1.25-.5*cirrus,w+.25)*.55*smoothstep(.03,.3,d.y);c=(bounce*1.15+sunlight*.16*(1.+2.*pow(max(dot(d,toSun),0.),8.)))*k;through=1.-k;}
  float tr=1.,ds=1./float(steps),start=.25+.5*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),facing=max(dot(d,toSun),0.),hg=.45+1.32*pow(facing,5.);vec3 cloud=vec3(0.);
  for(int i=0;i<40;i++){
   if(i>=steps||tr<.015||cover<.01||d.y<.02)break;
   vec3 p=d*((3.+(float(i)+start)*ds)/max(d.y,.05));float rho=density(p);if(rho<.005)continue;
   float a=1.-exp(-rho*ds*5./max(.28,d.y)),optical=density(p+toSun*.14)+.73*density(p+toSun*.37);if(steps>8)optical+=.4*density(p+toSun*.65);
   cloud+=tr*a*(bounce*(.75+.45*(p.y-3.))*max(1.-.5*cover*(4.-p.y),.35)+sunlight*exp(-1.65*optical)*hg*(1.-.5*exp(-3.*rho))*1.5+glow*1.6);tr*=1.-a;
  }
  gl_FragColor=vec4(c*tr+cloud,through*tr);
 }`
const cloudSheet=new T.WebGLRenderTarget(software?768:1536,software?256:512,{type:T.HalfFloatType,depthBuffer:false});cloudSheet.texture.wrapS=T.RepeatWrapping
// A screen-filling quad at the far plane. A box around the eye needs clipping at zero depth, which breaks on some rasterizers.
const vertex='varying vec3 at;void main(){at=transpose(mat3(viewMatrix))*vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0],(position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.);gl_Position=vec4(position.xy,1.,1.);}',end='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
const ball=new T.PlaneGeometry(2,2)
export const dome=new T.Mesh(ball,new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,uniforms:sky,vertexShader:vertex,fragmentShader:body+'varying vec3 at;void main(){gl_FragColor=vec4(look(normalize(at)),1.);'+end}))
// The same sky drawn once into angles, for headsets, reflections and machines without a GPU.
export const sheet=new T.WebGLRenderTarget(1536,768,{type:T.HalfFloatType,depthBuffer:false});sheet.texture.wrapS=T.RepeatWrapping
const flatQuad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:sky,vertexShader:'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:body+'varying vec2 st;void main(){float a=st.x*3.14159265,e=st.y*1.57079633;gl_FragColor=vec4(look(vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e))),1.);}'}));flatQuad.frustumCulled=false
export const panorama=new T.Mesh(ball,new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,uniforms:{sheet:{value:sheet.texture}},vertexShader:vertex,fragmentShader:`
 varying vec3 at;uniform sampler2D sheet;void main(){vec3 d=normalize(at);gl_FragColor=textureLod(sheet,vec2(atan(d.x,d.z)*.159154943,asin(clamp(d.y,-1.,1.))*.318309886)+.5,0.);`+end}))
for(const m of [dome,panorama]){m.renderOrder=999;m.frustumCulled=false}
sky.clouds.value=cloudSheet.texture
const clouds=new T.Mesh(flatQuad.geometry,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...sky,clouds:{value:null}},vertexShader:flatQuad.material.vertexShader,fragmentShader:march}));clouds.frustumCulled=false
export function drawClouds(renderer:T.WebGLRenderer){const old=renderer.getRenderTarget();renderer.setRenderTarget(cloudSheet);renderer.render(clouds,new T.Camera());renderer.setRenderTarget(old)}
export function drawPanorama(renderer:T.WebGLRenderer){const old=renderer.getRenderTarget();renderer.setRenderTarget(sheet);renderer.render(flatQuad,new T.Camera());renderer.setRenderTarget(old)}
export function setAir(table:Float32Array){for(let i=0;i<table.length;i++)data[i]=T.DataUtils.toHalfFloat(Math.min(6e4,table[i]));air.needsUpdate=true}
// The cloud field once more on the CPU, to let the same clouds cross the sun.
const fr=(x:number)=>x-Math.floor(x),mix=(a:number,b:number,k:number)=>a+(b-a)*k
const hash=(x:number,y:number,z:number)=>{let a=fr(x*.1031),b=fr(y*.103),c=fr(z*.0973);const s=a*(b+33.33)+b*(a+33.33)+c*(c+33.33);a+=s;b+=s;c+=s;return fr((a+b)*c)}
function field(x:number,y:number,z:number){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=(f:number)=>f*f*(3-2*f),u=s(x-i),v=s(y-j),w=s(z-k),h=(a:number,b:number,c:number)=>hash(i+a,j+b,k+c)
 return mix(mix(mix(h(0,0,0),h(1,0,0),u),mix(h(0,1,0),h(1,1,0),u),v),mix(mix(h(0,0,1),h(1,0,1),u),mix(h(0,1,1),h(1,1,1),u),v),w)
}
export function shade(d:T.Vector3){
 const c=sky.cover.value;if(c<.01)return 1
 let depth=0;const y0=Math.max(d.y,.05),t=mix(.74,.08,c**.8),o=sky.drift.value
 for(let i=0;i<8;i++){
 const k=(3+(i+.5)/8)/y0,x=d.x*k+o.x,y=d.y*k,z=d.z*k+o.y,n=.58*field(x,y,z)+.28*field(x*2.15,y*2.15,z*2.15)+.14*field(x*5.2,y*5.2,z*5.2)-.18*(Math.abs(y-3.5)*2)**2*(1-.6*c)
 const f=Math.min(1,Math.max(0,(n-t)/.2));depth+=f*f*(3-2*f)/8
 }
 return Math.exp(-depth*5/Math.max(.28,d.y))
}
// Yale Bright Star Catalogue to magnitude 5.6 (pipelines/stars.py).
export const stars=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{turn:{value:new T.Matrix3()},limit:{value:3},gain:{value:0},ratio:{value:1}},
 vertexShader:`attribute vec3 tone;attribute float mag;uniform mat3 turn;uniform float limit,gain,ratio;varying vec3 hue;varying float round0;
 void main(){vec3 d=turn*position;float f=gain*pow(10.,-.22*(mag-2.))*smoothstep(limit+.4,limit-.6,mag)*smoothstep(.02,.22,d.y);hue=tone*f;
 gl_Position=f<.002?vec4(0,0,-9,1):projectionMatrix*viewMatrix*vec4(cameraPosition+d*650.,1.);gl_PointSize=ratio*clamp(3.2-.42*mag,1.3,4.);round0=1.;}`,
 fragmentShader:'varying vec3 hue;varying float round0;void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(hue*smoothstep(.5,.1,length(p))*round0,1.);'+end}))
stars.frustumCulled=false;stars.renderOrder=1000;stars.visible=false
export function setStars(list:number[],colour:(k:number)=>T.Color){
 const n=list.length/4,p=new Float32Array(n*3),c=new Float32Array(n*3),m=new Float32Array(n),r=Math.PI/180
 for(let i=0;i<n;i++){const [a,d,v,k]=list.slice(i*4,i*4+4),t=colour(k);p.set([Math.cos(d*r)*Math.cos(a*r),Math.cos(d*r)*Math.sin(a*r),Math.sin(d*r)],i*3);c.set([t.r,t.g,t.b],i*3);m[i]=v}
 const g=stars.geometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('tone',new T.BufferAttribute(c,3));g.setAttribute('mag',new T.BufferAttribute(m,1))
}
