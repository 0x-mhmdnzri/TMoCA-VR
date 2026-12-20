import * as T from 'three'
import {Sky} from 'three/addons/objects/Sky.js'
import cfg from '../reports/SOLAR_LIGHTING_CONFIGURATION.json'


const rad=Math.PI/180, lat=cfg.latitude*rad, b=2*Math.PI*(cfg.dayOfYear-81)/364
const minutes=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b)
const hour=rad*(15*(cfg.localHour-12-cfg.utcOffset)+cfg.longitude+minutes/4)
const dec=23.45*rad*Math.sin(b)
const north=new T.Vector3().fromArray(cfg.north).normalize(),east=new T.Vector3(-north.z,0,north.x)
export const direction=north.clone().multiplyScalar(Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(hour))
 .addScaledVector(east,-Math.cos(dec)*Math.sin(hour))
direction.y=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour)

export function atmosphere(){
 const sky=new Sky(),m=sky.material
 sky.scale.setScalar(900)
 m.uniforms.sunPosition.value.copy(direction)
 m.uniforms.turbidity.value=5
 m.uniforms.rayleigh.value=1.65
 const ridges=new T.Texture()
 ridges.flipY=false;ridges.wrapS=T.RepeatWrapping
 ridges.generateMipmaps=false;ridges.minFilter=T.LinearFilter
 Object.assign(m.uniforms,{ridges:{value:ridges},north:{value:north},east:{value:east},steps:{value:10}})
 m.fragmentShader=`
 uniform sampler2D ridges;
 uniform vec3 north,east;
 uniform int steps;
 float hash3(vec3 p){
  p=fract(p*vec3(.1031,.103,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
 }
 float field(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
  return mix(mix(mix(hash3(i),hash3(i+x),f.x),mix(hash3(i+y),hash3(i+x+y),f.x),f.y),
             mix(mix(hash3(i+z),hash3(i+x+z),f.x),mix(hash3(i+y+z),hash3(i+x+y+z),f.x),f.y),f.z);
 }
 float density(vec3 p){
  float n=.58*field(p)+.28*field(p*2.15)+.14*field(p*5.2);
  return smoothstep(.53,.74,n-.18*pow(abs(p.y-3.5)*2.,2.));
 }
 `+m.fragmentShader.replace('sunAngularDiameterCos, sunAngularDiameterCos + 0.00002','0.999987, 0.999991')
 .replace('gl_FragColor = vec4( retColor, 1.0 );',`
 vec3 d=direction;
 if(d.y>.04){
  float tr=1.,ds=1./float(steps);
  vec3 cloud=vec3(0.);
  for(int i=0;i<24;i++){
   if(i>=steps||tr<.015)break;
   vec3 p=cameraPosition/600.+d*((3.+(float(i)+.5)*ds-cameraPosition.y/600.)/d.y);
   float rho=density(p);
   if(rho<.005)continue;
   float a=1.-exp(-rho*ds*5./max(.28,d.y));
   float optical=density(p+vSunDirection*.14)+.73*density(p+vSunDirection*.37);
   if(steps>8)optical+=.4*density(p+vSunDirection*.65);
   float sunlit=exp(-1.65*optical);
   cloud+=tr*a*(vec3(.44,.52,.65)+vec3(1.7,1.55,1.35)*sunlit*(.7+pow(max(cosTheta,0.),6.)));
   tr*=1.-a;
  }
  retColor=mix(retColor,retColor*tr+cloud,smoothstep(.04,.22,d.y));
 }
 float bearing=atan(dot(d,east),dot(d,north))/(2.*pi)+.5/2048.;
 float h=d.y/max(.01,length(d.xz));
 vec3 haze=vec3(.69,.755,.84);
 retColor=mix(haze,retColor,smoothstep(.0,.18,h));
 if(h<.1664){
  vec4 land=texture2D(ridges,vec2(bearing,(max(0.,h)/.00065+.5)/256.));
  vec2 gradient=(land.rg*255.-128.)/112.;
  vec3 n=normalize(up+gradient.x*east+gradient.y*north);
  float daylight=max(0.,dot(n,vSunDirection));
  vec3 rock=vec3(.074,.095,.135)+vec3(.34,.27,.198)*daylight;
  // Block out the near, low-gradient DEM samples beneath the urban haze.
  // They represent the plateau, not a second mountain range.
  float transmission=exp(-1.03*land.b)*smoothstep(.012,.10,h);
  retColor=mix(retColor,rock,land.a*transmission);
 }
 gl_FragColor=vec4(retColor,1.);
 `)
 return sky
}

// Integrate the static sky in angular coordinates once on software rasterizers.
// Store linear HDR so that indoor exposure adaptation still affects windows.
export function cacheSky(renderer:T.WebGLRenderer,sky:Sky){
 const target=new T.WebGLRenderTarget(1536,512,{type:T.HalfFloatType,depthBuffer:false})
 target.texture.wrapS=T.RepeatWrapping
 const material=sky.material.clone()
 material.side=T.DoubleSide
 material.uniforms.steps.value=5
 material.vertexShader=material.vertexShader.replace('gl_Position.z = gl_Position.w;',`
  gl_Position=vec4(position.xy,0.,1.);
  vWorldPosition=position;`)
 material.fragmentShader=material.fragmentShader.replace('normalize( vWorldPosition - cameraPosition )',`
  vec3(sin(pi*vWorldPosition.x)*cos(pi*.5*vWorldPosition.y),
       sin(pi*.5*vWorldPosition.y),cos(pi*vWorldPosition.x)*cos(pi*.5*vWorldPosition.y))`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false
 renderer.setRenderTarget(target);renderer.render(quad,new T.Camera());renderer.setRenderTarget(null)
 quad.geometry.dispose();material.dispose()
 sky.material.uniforms.panorama={value:target.texture}
 sky.material.fragmentShader=`
  varying vec3 vWorldPosition;
  uniform sampler2D panorama;
  void main(){
   vec3 d=normalize(vWorldPosition-cameraPosition);
   vec2 st=vec2(atan(d.x,d.z)*.159154943,asin(clamp(d.y,-1.,1.))*.318309886)+.5;
   gl_FragColor=texture2D(panorama,st);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
}
