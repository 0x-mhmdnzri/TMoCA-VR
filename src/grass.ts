import * as T from 'three'
import {flat} from './light'
import {season,snow,wind} from './nature'
// Blades around the visitor. A plan of the open lawn and its height is drawn once from above, so blades never cross paving or walls.
const SIZE=150,CENTRE=new T.Vector2(38,4)
const uniforms={lawn:{value:null as T.Texture|null},origin:{value:new T.Vector2()},reach:{value:9},frame:{value:new T.Vector3(CENTRE.x,CENTRE.y,SIZE)},season,snow,wind}
let field:T.InstancedMesh|null=null
export function survey(renderer:T.WebGLRenderer,scene:T.Scene,isLawn:(m:T.Mesh)=>boolean){
 const target=new T.WebGLRenderTarget(1536,1536,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const paint=(v:number)=>new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying float y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying float y;void main(){gl_FragColor=vec4(${v.toFixed(1)},y,0.,1.);}`})
 const yes=paint(1),no=paint(0),old=new Map<T.Mesh,T.Material|T.Material[]>(),hidden:T.Object3D[]=[]
 scene.traverse(o=>{const m=o as T.Mesh;if((m as unknown as T.Points).isPoints||(m as unknown as T.Sprite).isSprite||m.renderOrder===999||m.name==='grown'||m.parent?.name==='Planting'){if(m.visible){m.visible=false;hidden.push(m)}return}if(m.isMesh){old.set(m,m.material);m.material=isLawn(m)?yes:no}})
 const camera=new T.OrthographicCamera(-SIZE/2,SIZE/2,SIZE/2,-SIZE/2,1,80);camera.position.set(CENTRE.x,60,CENTRE.y);camera.rotation.x=-Math.PI/2
 const before=renderer.getClearAlpha(),colour=renderer.getClearColor(new T.Color()),shadows=renderer.shadowMap.enabled;renderer.setClearColor(0,0);renderer.shadowMap.enabled=false
 renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.setClearColor(colour,before);renderer.shadowMap.enabled=shadows
 old.forEach((m,o)=>{o.material=m});hidden.forEach(o=>{o.visible=true});uniforms.lawn.value=target.texture
}
export function sow(scene:T.Scene){
 const pos:number[]=[],nor:number[]=[],uv:number[]=[]
 for(let b=0;b<8;b++){
 const a=b*2.4,c=Math.cos(a),s=Math.sin(a),r=.018+.034*((b*.618)%1),x=r*Math.cos(b*1.7),z=r*Math.sin(b*1.7),h=.55+.45*((b*.37)%1),w=.0042,out=.4+.5*((b*.71)%1)
 const at=(u:number,v:number)=>{const k=v*v*out*.055;pos.push(x+c*u*w*(1-v*.85)+s*k,v*h,z+s*u*w*(1-v*.85)*-1+c*k);nor.push(s*.45,.85,c*.45);uv.push((b+.5)/8,v)}
 for(const [p,q,e] of [[[-1,0],[1,0],[1,.5]],[[-1,0],[1,.5],[-1,.5]],[[-1,.5],[1,.5],[0,1]]] as number[][][])for(const [u,v] of [p,q,e])at(u,v)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));flat(g)
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.7,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
 Object.assign(s.uniforms,uniforms)
 s.vertexShader='uniform sampler2D lawn;uniform vec2 origin;uniform float reach;uniform vec3 frame;uniform vec4 wind,season;varying vec3 blade;attribute vec2 cell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vec3 stalk=vec3(uv,0.);').replace('#include <begin_vertex>',`
 vec2 id=floor(origin/.115)+cell,rnd=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
 vec2 here=(id+rnd)*.115;vec4 spot=texture2D(lawn,vec2((here.x-frame.x)/frame.z+.5,.5-(here.y-frame.y)/frame.z));
 float far=length(here-origin)/reach,tall=(.034+.034*rnd.x)*(.75+.6*fract(sin(dot(floor(here*.7),vec2(12.9,78.2)))*437.5))*step(.5,spot.r)*(1.-smoothstep(.72,1.,far))*mix(1.,.72,season.z);
 float wear=.5+.24*sin(here.x*1.6+sin(here.y*1.3))+.26*cos(here.y*.83-here.x*.41);
 tall*=smoothstep(.06,.32,wear+.13*rnd.y);
 bool weed=rnd.y>.955;
 if(weed)tall*=1.6;
 float turn=rnd.y*6.283;mat2 spin=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
 float gust=.6+.4*sin(wind.w*.9-dot(here,wind.xy)*.5)+.2*sin(wind.w*2.6+rnd.x*9.);
 vec3 transformed=vec3(spin*position.xz*(.8+.5*rnd.x)*(weed?1.45:1.),position.y*tall).xzy;transformed.xz+=wind.xy*min(wind.z,8.)*gust*.0035*position.y*position.y;
 // Reuse the first three blades of scattered tufts as low clover leaflets.
 if(rnd.y<.075&&uv.x<.375){
  float a=turn+floor(8.*uv.x)*2.094395;
  vec2 radial=vec2(cos(a),sin(a));
  float side=mod(float(gl_VertexID),9.);
  float signAcross=(side==1.||side==2.||side==4.||side==7.)?1.:-1.;
  transformed.xz=radial*(.004+.032*uv.y)+vec2(-radial.y,radial.x)*signAcross*.012*(1.-abs(2.*uv.y-1.));
  transformed.y=tall*(.48+.12*uv.y)+gust*.001;
 }
 transformed=tall<.004?vec3(0.,-99.,0.):transformed+vec3(here.x,spot.g-.004,here.y);blade=vec3(uv.y,fract(rnd.x*5.3+uv.x),rnd.y);`)
 s.fragmentShader='uniform vec4 season;uniform float snow;varying vec3 blade;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 fresh=mix(vec3(.075,.115,.026),vec3(.15,.19,.05),blade.y),straw=mix(vec3(.27,.2,.1),vec3(.4,.31,.17),blade.y);
 diffuseColor.rgb=mix(fresh,straw,clamp(season.z*1.25-.35*blade.z+(blade.y>.9?.3:0.),0.,1.))*mix(.34,1.12,blade.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),snow*blade.x*.8);`)
 .replace('#include <lights_fragment_end>',`
 #if NUM_DIR_LIGHTS>0
 reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(diffuseColor.rgb)*vec3(1.2,1.25,.5)*pow(saturate(dot(-normalize(vViewPosition),directLight.direction)),4.)*.7*blade.x;
 #endif
 #include <lights_fragment_end>`).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);nonPerturbedNormal=normal;')
 }
 const N=158,cells=new Float32Array(N*N*2),order:[number,number][]=[]
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)order.push([i-N/2,j-N/2])
 order.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));order.forEach((c,i)=>cells.set(c,i*2))
 g.setAttribute('cell',new T.InstancedBufferAttribute(cells,2));field=new T.InstancedMesh(g,m,N*N);const one=new T.Matrix4();for(let i=0;i<N*N;i++)field.setMatrixAt(i,one)
 field.frustumCulled=false;field.receiveShadow=true;field.name='Grass blades';scene.add(field);return field
}
// Radius by quality; nothing is drawn away from lawns.
export function mow(x:number,z:number,radius:number){
 if(!field)return
 const near=x>-12&&z>-70&&z<60;field.visible=radius>0&&near;if(!field.visible)return
 uniforms.origin.value.set(x,z);uniforms.reach.value=radius;field.count=Math.min(158*158,Math.ceil(Math.PI*(radius/.115)**2))
}
