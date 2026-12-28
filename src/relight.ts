import * as T from 'three'
import {SIZE} from './light'
import info from './light.json'
import {phone} from './device'
// Puts the baked light pages together for the present sun, sky and lamps. Runs on the GPU and only when one of them changes.
export const PAGES=info.names.length,rows=info.rows
export const weights=Array.from({length:PAGES},()=>new T.Vector3())
export const target=new T.WebGLRenderTarget(SIZE,SIZE,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false})
target.texture.channel=1;target.texture.name='light'
const eye=new T.OrthographicCamera(-1,1,1,-1,0,1),vertexShader='void main(){gl_Position=vec4(position.xy,0.,1.);}'
const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false
const packs=[0,1,2].map(()=>new T.WebGLRenderTarget(SIZE,rows,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}))
const hue={value:null as T.Texture|null}
const mixer=new T.ShaderMaterial({vertexShader,depthTest:false,depthWrite:false,uniforms:{p0:{value:packs[0].texture},p1:{value:packs[1].texture},p2:{value:packs[2].texture},hue,w:{value:weights},size:{value:info.scale}},fragmentShader:`
 uniform sampler2D p0,p1,p2,hue;uniform vec3 w[12];uniform float size[12];
 void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=pow(texelFetch(p0,p,0),vec4(2.2)),b=pow(texelFetch(p1,p,0),vec4(2.2)),c=pow(texelFetch(p2,p,0),vec4(2.2));
 vec3 e=w[0]*a.r*size[0]+w[1]*a.g*size[1]+w[2]*a.b*size[2]+w[3]*a.a*size[3]+w[4]*b.r*size[4]+w[5]*b.g*size[5]+w[6]*b.b*size[6]+w[7]*b.a*size[7]+w[8]*c.r*size[8]+w[9]*c.g*size[9]+w[10]*c.b*size[10]+w[11]*c.a*size[11];
 gl_FragColor=vec4(e*texelFetch(hue,p,0).rgb*2.,1.);}`})
function draw(renderer:T.WebGLRenderer,to:T.WebGLRenderTarget,m:T.Material){
 const old=renderer.getRenderTarget(),auto=renderer.autoClear;renderer.autoClear=false;quad.material=m;renderer.setRenderTarget(to);renderer.render(quad,eye);renderer.setRenderTarget(old);renderer.autoClear=auto
}
let ready=false
// Each download holds six grey pages one above the other; every page becomes one channel.
export function unpack(renderer:T.WebGLRenderer,manager:T.LoadingManager,done:()=>void){
 const loader=new T.ImageLoader(manager);let left=3
 const copy=new T.ShaderMaterial({vertexShader,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,uniforms:{page:{value:null},mask:{value:new T.Vector4()}},fragmentShader:'uniform sampler2D page;uniform vec4 mask;void main(){gl_FragColor=mask*texelFetch(page,ivec2(gl_FragCoord.xy),0).r;}'})
 const colour=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();renderer.setClearColor(0,0);for(const p of packs){renderer.setRenderTarget(p);renderer.clear()}renderer.setRenderTarget(null);renderer.setClearColor(colour,alpha)
 const finish=()=>{if(!--left){copy.dispose();ready=true;done()}}
 // Each download decodes to about 98 MB. Phones take them one after the other, so only one is held at a time.
 const page=(file:'a'|'b',first:number,then?:()=>void)=>loader.load(`light-${file}.webp`,image=>{
 const c=document.createElement('canvas');c.width=SIZE;c.height=rows;const g=c.getContext('2d',{willReadFrequently:true})!
 for(let i=0;i<6;i++){
 g.drawImage(image,0,-i*rows);const t=new T.CanvasTexture(c);t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=T.NearestFilter
 const n=first+i;copy.uniforms.page.value=t;copy.uniforms.mask.value.set(0,0,0,0).setComponent(n%4,1);draw(renderer,packs[n>>2],copy);t.dispose()
 }
 c.width=c.height=0                                     // release the canvas backing store now, not at the next collection
 finish();then?.()
 })
 // The held item keeps the manager from reporting completion between the two pages.
 if(phone){manager.itemStart('light pages');page('a',0,()=>{page('b',6);manager.itemEnd('light pages')})}else{page('a',0);page('b',6)}
 loader.load('light-hue.webp',image=>{const t=new T.Texture(image);t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;hue.value=t;finish()})
}
export function compose(renderer:T.WebGLRenderer){if(ready)draw(renderer,target,mixer)}
// The same sum for the mean light of one room.
export function roomLight(id:string){
 const probes=info.probes as Record<string,number[]>
 const p=probes[id]??(id==='cinemaLink'?probes.return:null)
 if(!p)return null
 return p.reduce((n,v,i)=>n+v*(weights[i].x*.3+weights[i].y*.55+weights[i].z*.15),0)
}
export const suns=info.suns
