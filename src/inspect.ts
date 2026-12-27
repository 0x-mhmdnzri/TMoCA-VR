import * as T from 'three'
// Diagnostic views for finding why a surface looks artificial. Hidden from visitors: ?inspect or ?curator in the address.
// Baked = everything in the light pages (sky, windows, lamps and their bounces) without the live sun; live = the sun and gloss only.
export const MODES=['off','live light only','baked light only','albedo','normals','roughness','ambient occlusion','baked irradiance','depth','wireframe','uv','material id','geometry confidence'] as const
export type Mode=typeof MODES[number]
export const inspection={mode:'off' as Mode}
const originals=new Map<T.Mesh,T.Material|T.Material[]>()
const made=new Map<string,T.Material>()
const raw=(frag:string)=>new T.RawShaderMaterial({side:T.DoubleSide,uniforms:{tex:{value:null},k:{value:1}},vertexShader:`precision highp float;
 uniform mat4 modelViewMatrix,projectionMatrix;attribute vec3 position;attribute vec2 uv;attribute vec2 uv1;varying vec2 vUv,vUv1;
 void main(){vUv=uv;vUv1=uv1;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:'precision highp float;uniform sampler2D tex;uniform float k;varying vec2 vUv,vUv1;void main(){'+frag+'}'})
const hash=(s:string)=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return new T.Color().setHSL((h>>>0)%360/360,.65,.55)}
// Which layer a mesh belongs to, for the confidence view.
function layer(o:T.Object3D){
 for(let p:T.Object3D|null=o;p;p=p.parent){
  if(p.userData.interpretive)return ['interpretive',0xd0453a]
  const n=p.name
  if(n==='Artworks')return ['artwork placeholder',0x4a7fd6]
  if(n==='Planting'||n==='Grass blades')return ['invented planting',0xa05bd6]
  if(n==='Mapped context'||n==='Street')return ['mapped outline, guessed height',0xe0a030]
 }
 return ['plan-derived, inferred volume',0x58b368]
}
export const legend=()=>inspection.mode==='geometry confidence'?[['plan-derived, inferred volume','#58b368'],['mapped outline, guessed height','#e0a030'],['invented planting','#a05bd6'],['artwork placeholder','#4a7fd6'],['interpretive','#d0453a']]:[]
function replacement(mesh:T.Mesh,m:T.MeshStandardMaterial,mode:Mode,light:T.Texture|null):T.Material|null{
 const instanced=(mesh as T.InstancedMesh).isInstancedMesh,base={side:T.DoubleSide,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity}
 const key=mode+'|'+m.uuid+'|'+instanced
 if(made.has(key))return made.get(key)!
 let r:T.Material|null=null
 if(mode==='albedo')r=new T.MeshBasicMaterial({...base,map:m.map,color:m.color,vertexColors:m.vertexColors})
 else if(mode==='normals')r=new T.MeshNormalMaterial({side:T.DoubleSide,normalMap:m.normalMap??null,normalScale:m.normalScale})
 else if(mode==='depth')r=new T.MeshDepthMaterial({side:T.DoubleSide})
 else if(mode==='wireframe')r=new T.MeshBasicMaterial({wireframe:true,color:0x9fd3ff})
 else if(mode==='material id')r=new T.MeshBasicMaterial({color:hash(mesh.name||m.name||m.uuid)})
 else if(mode==='geometry confidence')r=new T.MeshBasicMaterial({color:layer(mesh)[1] as number,transparent:true,opacity:.92})
 else if(instanced)r=new T.MeshBasicMaterial({color:0x777777})
 else if(mode==='roughness'){const s=raw('gl_FragColor=vec4(vec3(k*texture2D(tex,vUv).g),1.);');s.uniforms.tex.value=m.roughnessMap??blank();s.uniforms.k.value=m.roughness??1;r=s}
 else if(mode==='ambient occlusion'){const s=raw('gl_FragColor=vec4(vec3((texture2D(tex,vUv).r-1.)*k+1.),1.);');s.uniforms.tex.value=m.aoMap??blank();s.uniforms.k.value=m.aoMap?m.aoMapIntensity:0;r=s}
 else if(mode==='baked irradiance'){const s=raw('vec3 e=texture2D(tex,vUv1).rgb;gl_FragColor=vec4(e/(1.+e),1.);');s.uniforms.tex.value=light;r=mesh.geometry.getAttribute('uv1')?s:null}
 else if(mode==='uv'){r=mesh.geometry.getAttribute('uv')?raw('gl_FragColor=vec4(fract(vUv),.0,1.);'):null}
 if(r)made.set(key,r)
 return r
}
let white:T.DataTexture|null=null
const blank=()=>white??=Object.assign(new T.DataTexture(new Uint8Array([255,255,255,255]),1,1),{needsUpdate:true})
// Apply a mode to everything in the scene; 'off' puts the original materials back.
export function inspect(scene:T.Scene,mode:Mode,light:T.Texture|null,sun:T.DirectionalLight){
 for(const [mesh,m] of originals)mesh.material=m
 originals.clear()
 scene.traverse(o=>{const m=(o as T.Mesh).material as T.MeshStandardMaterial;if(m&&'lightMapIntensity' in m&&m.userData.bakedIntensity!==undefined){m.lightMapIntensity=m.userData.bakedIntensity;delete m.userData.bakedIntensity}})
 sun.intensity=sun.userData.intensity??sun.intensity;delete sun.userData.intensity
 inspection.mode=mode
 if(mode==='off')return
 if(mode==='live light only'){scene.traverse(o=>{const m=(o as T.Mesh).material as T.MeshStandardMaterial;if(m&&'lightMapIntensity' in m&&m.userData.bakedIntensity===undefined){m.userData.bakedIntensity=m.lightMapIntensity;m.lightMapIntensity=0}});return}
 if(mode==='baked light only'){sun.userData.intensity=sun.intensity;sun.intensity=0;return}
 scene.traverse(o=>{
  const mesh=o as T.Mesh;if(!mesh.isMesh&&!(o as unknown as T.Points).isPoints)return
  const m=(Array.isArray(mesh.material)?mesh.material[0]:mesh.material) as T.MeshStandardMaterial
  if(!m||(m as unknown as T.ShaderMaterial).isShaderMaterial&&mode!=='wireframe'&&mode!=='geometry confidence')return
  const r=replacement(mesh,m,mode,light);if(!r)return
  originals.set(mesh,mesh.material);mesh.material=r
 })
}
