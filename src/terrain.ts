import * as T from 'three'
import cfg from '../reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json'
import {software} from './device'
import {sky,sheet} from './daylight'
import {settings as time,state} from './environment'
import {civil} from './astro'
import {town} from './context'
// The Alborz and the Tehran plain as measured terrain: Copernicus DEM in the site's ENU frame (pipelines/terrain.py).
// Heights are never scaled. Curvature is in the data; refraction (k) is a display setting. The mesh is a polar grid about the
// site drawn after the opaque scene at a fixed depth just short of the far plane, far rings first, so it never clips at 800 m,
// sits behind every modelled object and works unchanged for each eye of a headset.
const north=new T.Vector3().fromArray(cfg.north).normalize(),east=new T.Vector3(-north.z,0,north.x)
export type Snow='seasonal'|'summer'|'winter'|'showcase'
export const land={ready:false,snow:'seasonal' as Snow,failed:''}
type Meta={levels:{name:string,size:number,spacing_m:number}[],encoding:{offset:number,scale:number},refraction_k:number}
const R=6371000
const u={fine:{value:null as T.Texture|null},coarse:{value:null as T.Texture|null},fineN:{value:null as T.Texture|null},coarseN:{value:null as T.Texture|null},
 spans:{value:new T.Vector2(2048*24,2048*150)},north:{value:north},east:{value:east},k:{value:.13},sheet:{value:sheet.texture},
 toSun:{value:new T.Vector3(0,1,0)},sun:{value:new T.Color()},ambient:{value:new T.Color()},beta:{value:new T.Vector4()},snowline:{value:2400},steps:{value:24},lit:{value:0},haze:sky.haze,glow:sky.glow}
const heights=`
 uniform highp sampler2D fine,coarse;uniform vec2 spans;
 float tap(highp sampler2D t,vec2 en,float span){
  vec2 f=vec2((en.x/span+.5)*2048.-.5,(.5-en.y/span)*2048.-.5);f=clamp(f,vec2(0.),vec2(2046.999));ivec2 i=ivec2(floor(f));vec2 w=f-vec2(i);
  float a=texelFetch(t,i,0).r,b=texelFetch(t,i+ivec2(1,0),0).r,c=texelFetch(t,i+ivec2(0,1),0).r,d=texelFetch(t,i+ivec2(1,1),0).r;
  return mix(mix(a,b,w.x),mix(c,d,w.x),w.y);
 }
 float near(vec2 en){return 1.-smoothstep(.41,.48,max(abs(en.x),abs(en.y))/spans.x);}
 float height(vec2 en){float w=near(en),c=tap(coarse,en,spans.y);return w>0.?mix(c,tap(fine,en,spans.x),w):c;}`
const vertex=`
 attribute vec2 polar;uniform vec3 north,east;uniform float k;uniform sampler2D fineN;
 varying vec2 en;varying float up,range;varying vec3 world;
 ${heights}
 void main(){
  float r=polar.y;vec2 d=vec2(sin(polar.x),cos(polar.x));en=d*r;
  float h=height(en);
  // 30 m cells turn single buildings and trees into needles, so the DSM massing on the plain is shown as albedo, not geometry:
  // the surface drawn there is the opened ground estimate. OSM footprints with estimated heights cover the first 510 m.
  h-=texture2D(fineN,vec2(en.x/spans.x+.5,.5-en.y/spans.x)).b*63.75*near(en);
  h=mix(-.2,h,smoothstep(330.,700.,r))+k*r*r/(2.*${R}.);
  up=h;world=north*en.y+east*en.x+vec3(0,h,0);
  vec4 p=projectionMatrix*viewMatrix*vec4(world,1.);range=distance(world,cameraPosition);
  p.z=p.w*.99999;gl_Position=p;
 }`
const fragment=`
 uniform sampler2D fineN,coarseN,sheet;uniform vec3 north,east,toSun,sun,ambient,haze,glow;uniform vec4 beta;uniform float snowline,lit;uniform int steps;
 varying vec2 en;varying float up,range;varying vec3 world;
 ${heights}
 float hash(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 // Octaves stop at the pixel footprint so distant slopes do not sparkle; the missing part is replaced by its mean.
 float fp;
 float fbm(vec2 p,float wl){float s=0.,a=.5;for(int i=0;i<5;i++){if(wl<fp*2.5){s+=a*.5;}else s+=a*noise(p);p=p*2.03+17.1;a*=.5;wl/=2.03;}return s;}
 void main(){
  fp=range*.0011;float w=near(en);vec2 fu=vec2(en.x/spans.x+.5,.5-en.y/spans.x),cu=vec2(en.x/spans.y+.5,.5-en.y/spans.y);
  vec4 f=texture2D(fineN,fu),c=texture2D(coarseN,cu);vec4 s=mix(c,f,w);
  vec2 g=s.rg*2.-1.;vec3 nE=vec3(g,sqrt(max(0.,1.-dot(g,g))));
  // Procedural detail below the 24 m cell, kept apart from the measured normal: it only perturbs shading.
  float detail=smoothstep(6000.,600.,range)*.35;vec2 q=en/38.;nE.xy+=detail*(vec2(fbm(q,38.),fbm(q+9.3,38.))-.5);nE=normalize(nE);
  vec3 n=east*nE.x+north*nE.y+vec3(0,nE.z,0);
  float r=length(en),alt=up+r*r/(2.*${R}.)+1244.,slope=1.-nE.z,massing=f.b*63.75*w;
  // Albedo, linear. Rock and soil after the colours of the southern Alborz flank in daylight photographs; urban albedo is procedural.
  float m1=fbm(en/900.,900.),m2=fbm(en/170.+3.1,170.);
  vec3 soil=mix(vec3(.21,.175,.13),vec3(.17,.15,.12),m1),rock=mix(vec3(.15,.145,.125),vec3(.25,.23,.2),smoothstep(.3,.75,m2)),scree=vec3(.23,.21,.18);
  vec3 a=mix(soil,mix(scree,rock,smoothstep(.25,.5,slope)),smoothstep(.08,.3,slope+.15*(m1-.5)));
  float urban=smoothstep(1.,5.,massing)*(1.-smoothstep(1700.,1950.,alt))*(1.-smoothstep(.12,.3,slope));
  float plain=(1.-smoothstep(1250.,1500.,alt))*(1.-smoothstep(.04,.12,slope))*(1.-w);
  vec2 cell=floor(en/34.);vec3 roofs=mix(mix(vec3(.27,.25,.22),vec3(.3,.22,.16),step(.62,hash(cell)))*(.75+.45*hash(cell+5.)),vec3(.25,.225,.195),smoothstep(10.,40.,fp));
  a=mix(a,roofs,urban);a=mix(a,mix(vec3(.24,.2,.15),vec3(.16,.16,.12),smoothstep(.4,.7,m1)),plain*.7);
  // Snow: elevation, then slope (steep faces shed), then aspect (north faces hold more; the shift is a setting, not a survey).
  float line=snowline-280.*nE.y+480.*(fbm(en/420.,420.)-.5);
  float snow=smoothstep(line-120.,line+180.,alt)*(1.-smoothstep(.5,.78,slope));snow*=smoothstep(.25,.55,fbm(en/260.,260.)+.3*smoothstep(line,line+900.,alt));
  a=mix(a,vec3(.82,.84,.88),snow);
  // Sun: Lambert, and the terrain's own shadow marched through the height fields toward the sun.
  vec3 L=toSun;float lambert=max(dot(n,L),0.),shade=step(0.,L.y);
  vec2 sh=vec2(dot(L,east),dot(L,north));float hl=length(sh);
  if(steps>0&&L.y>-.02&&hl>1e-4&&lambert>0.){
   vec2 dir=sh/hl;float tanE=L.y/hl,low=1.,d=30.,start=max(up,height(en))+2.+.002*range;
   for(int i=0;i<40;i++){if(i>=steps)break;vec2 p=en+dir*d;float e=(start+d*tanE-height(p))/d;low=min(low,e);d*=1.33;}
   shade*=smoothstep(-.006,.006,low);
  }
  vec3 radiance=a*(sun*lambert*shade/3.14159+ambient*(.55+.45*nE.z));
  radiance+=lit*urban*mix(step(.93,hash(floor(en/9.))),.07,smoothstep(3.,12.,fp))*vec3(1.,.72,.42)*.0016;
  // Aerial perspective along the slant path: Rayleigh with an 8 km scale height, aerosol with 1.2 km, from the visibility setting.
  vec3 v=world-cameraPosition;float dh=alt-(cameraPosition.y+1244.);
  float fR=abs(dh)<1.?1.:(1.-exp(-dh/8000.))/(dh/8000.),fM=abs(dh)<1.?1.:(1.-exp(-dh/1200.))/(dh/1200.);
  vec3 tau=(beta.xyz*fR+beta.w*fM)*range,tr=exp(-tau);
  vec3 d=normalize(v);d.y=max(d.y,.004);d=normalize(d);
  vec3 air=textureLod(sheet,vec2(atan(d.x,d.z)*.159154943,asin(d.y)*.318309886)+.5,0.).rgb;
  air=min(air,(haze+glow*1.2)*2.5);                     // the panorama also holds the sun and moon discs
  gl_FragColor=vec4(radiance*tr+air*(1.-tr),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
export const mountains=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,depthWrite:true,fog:false}))
mountains.name='Alborz terrain (Copernicus DEM)';mountains.frustumCulled=false;mountains.renderOrder=998;mountains.visible=false
// Columns around the site and rings outward. Rings are never finer than the data (about 20 m), nor coarser than the ratio.
const DETAIL:[number,number][]=[[2048,.006],[1536,.008],[1024,.012],[768,.018],[3072,.0045],[1024,.012]]
let built=''
export function detail(profile:number){
 const [cols,ratio]=software?[768,.02]:DETAIL[profile]??DETAIL[1];u.steps.value=software?0:[24,16,10,0,32,10][profile]??16
 const id=cols+':'+ratio;if(id===built)return;built=id
 const rings:number[]=[];for(let r=300;r<150000;r+=Math.max(software?60:20,r*ratio*(r>35000?1+(r-35000)/60000:1)))rings.push(r);rings.push(150000)
 const polar=new Float32Array(rings.length*cols*2)
 rings.forEach((r,i)=>{for(let j=0;j<cols;j++){const o=(i*cols+j)*2;polar[o]=j/cols*Math.PI*2;polar[o+1]=r}})
 const index=new Uint32Array((rings.length-1)*cols*6);let o=0
 for(let i=rings.length-2;i>=0;i--)for(let j=0;j<cols;j++){const a=i*cols+j,b=i*cols+(j+1)%cols,c=a+cols,d=b+cols;index.set([c,d,a,a,d,b],o);o+=6}
 const g=new T.BufferGeometry();g.setAttribute('polar',new T.BufferAttribute(polar,2));g.setIndex(new T.BufferAttribute(index,1))
 mountains.geometry.dispose();mountains.geometry=g
}
async function field(url:string,size:number,e:Meta['encoding']){
 const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status)
 const raw=new Uint16Array(await new Response(r.body!.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),out=new Float32Array(size*size)
 for(let y=0;y<size;y++){let v=0;for(let x=0;x<size;x++){v=(v+raw[y*size+x])&65535;out[y*size+x]=v/e.scale-e.offset}}
 const t=new T.DataTexture(out,size,size,T.RedFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t
}
const image=(url:string)=>new Promise<T.Texture>((ok,fail)=>new T.TextureLoader().load(url,t=>{t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;t.needsUpdate=true;ok(t)},undefined,fail))
export async function load(scene:T.Scene,changed:()=>void){
 try{
  const meta=await (await fetch('/terrain/terrain.json')).json() as Meta
  const [f,c,fn,cn]=await Promise.all([field('/terrain/fine.bin',meta.levels[0].size,meta.encoding),field('/terrain/coarse.bin',meta.levels[1].size,meta.encoding),image('/terrain/fine.webp'),image('/terrain/coarse.webp')])
  u.fine.value=f;u.coarse.value=c;u.fineN.value=fn;u.coarseN.value=cn;u.k.value=meta.refraction_k
  u.spans.value.set(meta.levels[0].size*meta.levels[0].spacing_m,meta.levels[1].size*meta.levels[1].spacing_m)
  scene.add(mountains);mountains.visible=true;land.ready=true;sky.land.value=0;changed()
 }catch(e){land.failed=String(e);console.warn('terrain',e)}
}
// Snow line in metres for each mode. These are scene settings after the usual seasonal pattern, not observations.
export function snowline(){
 const c=civil(time.ms),day=Math.floor((Date.UTC(c.year,c.month-1,c.day)-Date.UTC(c.year,0,0))/864e5)
 const seasonal=3350-1250*Math.cos(2*Math.PI*(day-30)/365.25)
 const v={seasonal,summer:4700,winter:2100,showcase:1750}[land.snow]
 return state.weather.snow>0?Math.min(v,1350):v
}
// Called by environment refresh through render: the same sun, sky light and visibility as the rest of the scene.
export function update(){
 if(!land.ready)return
 u.toSun.value.copy(state.direction);u.sun.value.copy(state.direct);u.ambient.value.copy(sky.rock.value).multiplyScalar(1.35)
 const V=Math.max(500,state.weather.visibility),rayleigh=Math.exp(-1244/8000),green=13.558e-6*rayleigh
 u.beta.value.set(5.802e-6*rayleigh,green,33.1e-6*rayleigh,Math.max(1.5e-6,3.912/V-green))
 u.snowline.value=snowline();u.lit.value=town.lit.value
}
