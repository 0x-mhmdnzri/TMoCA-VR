import * as T from 'three'
import {cones} from './fixtures'
import {spots} from './light'
import {state} from './environment'
import {cells} from './layout'
import {roomLight} from './relight'
// Light scattered by the air, marched along every line of sight at half resolution: the sun through its shadow map, and the nearest
// heads by their own cone. Beer-Lambert extinction, Henyey-Greenstein phase. Then a restrained bloom and the tone curve. Desktop only.
const GAIN=3,MAX=10,half=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}),soft=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
let full:T.WebGLRenderTarget|null=null
const eye=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2)),vs='varying vec2 st;void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';quad.frustumCulled=false
export const cinematic={value:false}
export const grade={value:0}
const u={projectionY:{value:1},grade,cinematic,cones:{value:cones},clock:{value:0},depthScale:{value:1},colour:{value:null as T.Texture|null},depth:{value:null as T.Texture|null},shadow:{value:null as T.Texture|null},shadowMatrix:{value:new T.Matrix4()},inverse:{value:new T.Matrix4()},eyeAt:{value:new T.Vector3()},toSun:{value:new T.Vector3()},sunlight:{value:new T.Color()},ambient:{value:new T.Color()},density:{value:new T.Vector2(.006,.0)},steps:{value:20},n:{value:0},
 at:{value:Array.from({length:MAX},()=>new T.Vector4())},aim:{value:Array.from({length:MAX},()=>new T.Vector4())},room:{value:Array.from({length:MAX},()=>new T.Vector4())},lampColour:{value:new T.Color()},air:{value:half.texture},soft:{value:soft.texture},texel:{value:new T.Vector2()}}
const march=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:vs,fragmentShader:`
 #include <packing>
 varying vec2 st;uniform vec4 cones[4];uniform float clock,depthScale;uniform sampler2D depth,shadow;uniform mat4 shadowMatrix,inverse;uniform vec3 eyeAt,toSun,sunlight,ambient,lampColour;uniform vec2 density;uniform int steps,n;uniform vec4 at[${MAX}],aim[${MAX}],room[${MAX}];
 // Smooth, drifting particles in world space. The envelope goes to zero
 // at every cell face so particles neither jump nor switch on at a boundary.
 float moteAt(vec3 p){
  vec3 cell=floor(p),q=fract(p)-.5;
  float h=fract(sin(dot(cell,vec3(12.1,37.4,78.2)))*417.3);
  return smoothstep(.953,1.,h)*(1.-smoothstep(.015,.245,dot(q,q)));
 }
 float hg(float c,float g){return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
 void main(){
 vec4 h=inverse*vec4(st*2.-1.,0.,1.);
 vec3 ray=h.xyz-eyeAt*h.w;
 float surface=length(ray)*(exp2(texture2D(depth,st).r*depthScale)-1.);
 float len=min(surface,46.);
 ray=normalize(ray);
 float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),ds=len/float(steps),sunPhase=hg(dot(ray,toSun),.62);vec3 got=vec3(0.);float tr=1.;
 float step0=exp(-density.x*ds);
 for(int i=0;i<24;i++){
 if(i>=steps)break;
 vec3 p=eyeAt+ray*(float(i)+jitter)*ds;vec3 L=ambient;
 vec4 c=shadowMatrix*vec4(p,1.);if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z>0.&&c.z<1.){
   float beam=step(c.z-.0015,unpackRGBAToDepth(texture2D(shadow,c.xy)));
   if(beam>0.){
   float speck=moteAt(p*16.+vec3(clock,.6*clock,0.));
   L+=sunlight*(sunPhase*(1.+4.*speck)+vec3(.009,.005,.002)*(1.-smoothstep(.1,1.5,surface-(float(i)+jitter)*ds)));
   }
 }
 for(int k=0;k<${MAX};k++){
  if(k>=n)break;
  if(p.x<room[k].x||p.x>room[k].y||p.z<room[k].z||p.z>room[k].w)continue;
  vec3 d=p-at[k].xyz;float r2=max(dot(d,d),.04),r=sqrt(r2),down=dot(d,aim[k].xyz)/r;if(r>7.)continue;
  vec4 limits=cones[int(aim[k].w)];
  if(down<=limits.x-limits.z)continue; // Both core and halo vanish here.
  float core=smoothstep(limits.x,limits.y,down);
  float halo=smoothstep(limits.x-limits.z,limits.y,down);
  // Azimuth is around the optical axis even on tilted track heads.
  vec3 axis=aim[k].xyz;
  vec3 tangent=normalize(cross(axis,abs(axis.y)<.95?vec3(0.,1.,0.):vec3(1.,0.,0.)));
  vec2 radial=vec2(dot(d,tangent),dot(d,cross(axis,tangent)));
  float scallop=1.+.055*cos(6.*atan(radial.y,radial.x+.00001))*(1.-core);
  float mote=core>0.?moteAt(p*18.+vec3(0.,clock,0.)):0.;
  // The flat core and halo carry far more energy than the old squared falloff; .25 keeps the room from fogging (tests/volume.py).
  L+=lampColour*limits.w*.25*(.83*core+.17*halo)*scallop*(1.+mote*3.*core)*hg(dot(ray,-d/r),.45)/r2*(1.-r/7.);
 }
 got+=tr*L*(1.-step0);tr*=step0;
 }
 gl_FragColor=vec4(got,tr);}`})
// Only light above scene white spreads (lamps, glints, sky through glass): a soft knee from 0.8 to 1.6 in linear units before the
// tone curve, so the rest of the frame keeps its contrast instead of being veiled.
const halve=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 st;uniform sampler2D colour;void main(){vec3 c=min(texture2D(colour,st).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b)),k=clamp(l-.8,0.,.8),over=max(k*k/3.2,l-1.6)/max(l,1e-4);gl_FragColor=vec4(c*over,1.);}'})
const finish=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:vs,fragmentShader:`
 varying vec2 st;uniform sampler2D colour,air,soft,depth;uniform vec2 texel;uniform float depthScale;
 uniform float projectionY;uniform bool cinematic;uniform float grade;
 uniform float clock;
 float metres(vec2 uv){return exp2(texture2D(depth,uv).r*depthScale)-1.;}
 float contact(float z){
  if(z>25.)return 1.;
  float occ=0.;
  for(int i=0;i<6;i++){
   float phi=float(i)*.5235988;
   vec2 offset=vec2(cos(phi),sin(phi))*texel*clamp(.055*projectionY/max(z,.045),1.,18.);
   float a=z-metres(st+offset),b=z-metres(st-offset);
   occ+=smoothstep(.008,.08,a+b)*(1.-smoothstep(.12,.45,max(abs(a),abs(b))));
  }
  return 1.-occ*.036*(1.-smoothstep(15.,25.,z));
 }
 void main(){
 vec4 a=vec4(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)a+=texture2D(air,st+vec2(float(i),float(j))*texel)/9.;
 float z=metres(st);
 vec3 imageColour=texture2D(colour,st).rgb;
 if(grade>0.){
  vec2 off=(st-.5)*grade*.0016;
  imageColour.rb=vec2(texture2D(colour,st+off).r,texture2D(colour,st-off).b);
  vec2 e=(st-.5)*vec2(1.,.72);
  imageColour*=1.-.32*grade*smoothstep(.18,.98,dot(e,e)*2.1);
 }else if(cinematic){
  float focus=metres(vec2(.5));
  float radius=min(5.,6.*abs(1./max(z,.3)-1./max(focus,.3)));
  vec2 shift=(st-.5)*texel*.4;
  float weights=1.;
  for(int i=0;i<12;i++){
   float phi=float(i)*2.39996;
   vec2 uv=st+texel*.5*radius*sqrt((float(i)+.5)/12.)*vec2(cos(phi),sin(phi));
   // Keep a focused foreground silhouette out of a distant blur disc.
   float sampleZ=metres(uv);
   float edge=1.-smoothstep(.02,.15,(z-sampleZ)/max(z,.3));
   weights+=edge;
   imageColour+=edge*vec3(texture2D(colour,uv+shift).r,texture2D(colour,uv).g,texture2D(colour,uv-shift).b);
  }
  imageColour*=(1.-.29*dot(st-.5,st-.5))/weights;
 }
 vec3 c=imageColour*contact(z)*a.a+a.rgb,b=vec3(0.);
 for(int i=0;i<4;i++){float l=2.+float(i);vec2 o=texel*exp2(l)*.5;b+=(textureLod(soft,st+o*vec2(1,.4),l).rgb+textureLod(soft,st+o*vec2(-.4,1),l).rgb+textureLod(soft,st-o*vec2(1,.4),l).rgb+textureLod(soft,st-o*vec2(-.4,1),l).rgb)*.0625;}
 gl_FragColor=vec4(c+b*.1,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(grade>0.){
  float n=fract(sin(dot(gl_FragCoord.xy+floor(clock*24.),vec2(12.9898,78.233)))*43758.5453);
  gl_FragColor.rgb+=(n-.5)*.022*grade*(1.2-dot(gl_FragColor.rgb,vec3(.33)));
 }else if(cinematic)gl_FragColor.rgb+=.009*(fract(sin(dot(gl_FragCoord.xy,vec2(12.,35.))+floor(clock*24.))*471.)-.5);
 }`})
for(const m of [finish])m.toneMapped=true
export const dust={scale:1}
const size=new T.Vector2(),P=new T.Vector3()
export function compose(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,sun:T.DirectionalLight,outside:boolean,fine:boolean,id:string){
 u.clock.value=performance.now()*.001
 renderer.getDrawingBufferSize(size)
 u.projectionY.value=.25*size.y*camera.projectionMatrix.elements[5]
 if(!full||full.width!==size.x||full.height!==size.y){
 full?.depthTexture?.dispose();full?.dispose();full=new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(size.x,size.y,T.UnsignedIntType)})
 const w=Math.max(1,size.x>>1),h=Math.max(1,size.y>>1);half.setSize(w,h);soft.setSize(w,h);u.texel.value.set(1/w,1/h);u.colour.value=full.texture;u.depth.value=full.depthTexture
 }
 renderer.setRenderTarget(full);renderer.clear();renderer.render(scene,camera);const calls=renderer.info.render.calls,tris=renderer.info.render.triangles
 const draw=(to:T.WebGLRenderTarget|null,m:T.Material)=>{quad.material=m;renderer.setRenderTarget(to);renderer.render(quad,eye)}
 u.depthScale.value=Math.log2(camera.far+1);camera.getWorldPosition(u.eyeAt.value);u.inverse.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
 u.shadow.value=sun.shadow.map?.texture??null;u.shadowMatrix.value.copy(sun.shadow.matrix);u.toSun.value.copy(state.direction);u.sunlight.value.copy(state.direct).multiplyScalar(outside?1:GAIN)
 // Filtered museum air shows no beams. A thin dust and a threefold gain on them indoors are a choice of style; outdoors the haze of the day. The mean light of the
 // room is scattered back as well, so that the air does not merely darken what lies behind it.
 u.density.value.x=dust.scale*(outside?state.weather.visibility>80000?0:.0007+.0035*state.weather.aod*(state.weather.humidity>.8?1.6:1):.008);u.ambient.value.setRGB(1,.93,.82).multiplyScalar(outside?0:(roomLight(id)??roomLight('1')??0)*.04);if(outside)u.ambient.value.copy(state.sky).multiplyScalar(.8);u.steps.value=fine?24:14;u.lampColour.value.setRGB(13,10.6,7.8).multiplyScalar(state.lamps*GAIN)
 const e=u.eyeAt.value,near=(outside?[]:spots.filter(s=>s[6]<2&&Math.abs(s[1]-e.y)<5)).map(s=>({s,d:P.set(s[0],s[1],s[2]).distanceTo(e)})).filter(x=>x.d<15).sort((a,b)=>a.d-b.d).slice(0,MAX)
 u.n.value=near.length;near.forEach(({s},i)=>{const c=cells.find(c=>s[0]>c.x&&s[0]<c.r&&s[2]>c.z&&s[2]<c.b)??{x:-13.6,r:13.6,z:-13.1,b:13.1};u.at.value[i].set(s[0],s[1],s[2],1);u.aim.value[i].set(s[3],s[4],s[5],s[6]);u.room.value[i].set(c.x,c.r,c.z,c.b)})
 if(u.shadow.value&&u.density.value.x!==0)draw(half,march);else{
  const background=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  renderer.setRenderTarget(half);renderer.setClearColor(0,1);renderer.clear()
  renderer.setClearColor(background,alpha)
 }
 draw(soft,halve);draw(null,finish);return [calls,tris]
}
