import * as T from 'three'
// One lightmap for everything that stands still, baked offline by pipelines/light.py. It holds sky, window and lamp
// light with its bounces; only direct sun is added live. Charts are laid out here, in build order, at load time.
export const SIZE=2048
const DENSITY=4.2,GAP=1,FLAT=8
// A reserved patch holds open-air light for leaves, glass and moving parts.
export const flat=(g:T.BufferGeometry)=>{g.setAttribute('uv1',new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*2).fill(FLAT/2/SIZE),2));return g}
// Single sheets, seen from either face; everything else is a closed solid.
export const sheets:number[]=[]
const shelves:{y:number,h:number,x:number}[]=[]
let top=FLAT+GAP,sum=0
export const used=()=>[top,sum]
function place(w:number,h:number){
 let s=shelves.find(s=>s.h>=h&&s.h<=h*1.25+1&&s.x+w<=SIZE)
 if(!s){s={y:top,h,x:0};top+=h+GAP;shelves.push(s)}
 const x=s.x;s.x+=w+GAP;return [x,s.y]
}
// Each run of coplanar triangles becomes a rectangle whose edges fall on texel centres, so neighbours meet without seams.
export function chart(g:T.BufferGeometry){
 const p=g.getAttribute('position'),uv=new Float32Array(p.count*2),v=(i:number)=>new T.Vector3().fromBufferAttribute(p,i)
 const plane=(i:number)=>{const a=v(i),n=v(i+1).sub(a).cross(v(i+2).sub(a)).normalize();return {n,d:n.dot(a)}}
 for(let i=0;i<p.count;){
 const {n,d}=plane(i);let j=i+3
 // The two halves of a sheet stay together even where the ramp twists it slightly.
 for(;j<p.count;j+=3){const q=plane(j);if(p.count===6)continue;if(q.n.dot(n)<.9999&&q.n.lengthSq()>.5||Math.abs(q.d-d)>.002)break}
 const edges=[[0,1],[1,2],[2,0]].map(([a,b])=>v(i+b).sub(v(i+a))).sort((a,b)=>b.lengthSq()-a.lengthSq())
 // The shorter sides of a half rectangle run along it; the longest is its diagonal.
 const a=Math.abs(n.y)<.9?new T.Vector3(n.z,0,-n.x).normalize():edges[1].normalize(),b=n.clone().cross(a)
 let lo=[1e9,1e9],hi=[-1e9,-1e9]
 for(let k=i;k<j;k++){const q=v(k),s=[q.dot(a),q.dot(b)];for(const c of [0,1]){lo[c]=Math.min(lo[c],s[c]);hi[c]=Math.max(hi[c],s[c])}}
 const size=[0,1].map(c=>{const l=hi[c]-lo[c];return l<.12?1:Math.min(l>60?48:220,Math.max(2,Math.round(l*DENSITY)+1))})
 const [x,y]=place(size[0],size[1]);if(p.count===6)sheets.push(y*SIZE+x)
 for(let k=i;k<j;k++){
 const q=v(k),s=[q.dot(a),q.dot(b)]
 ;[x,y].forEach((o,c)=>{uv[k*2+c]=(o+.5+(size[c]>1?(s[c]-lo[c])/(hi[c]-lo[c])*(size[c]-1):0))/SIZE;sum=(sum*31+Math.round(uv[k*2+c]*SIZE*8))%1000003})
 }
 i=j
 }
 g.setAttribute('uv1',new T.BufferAttribute(uv,2));return g
}
// Fixtures for the bake: position of each spotlight head.
export const spots:number[][]=[]
// Baked light already contains the surroundings; the environment only adds gloss, held down where the bake is dark.
const chunk=T.ShaderChunk as unknown as Record<string,string>
chunk.lights_fragment_maps=chunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','').replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );',`vec3 gloss=getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
 #ifdef USE_LIGHTMAP
 gloss*=min(1.,dot(lightMapIrradiance,vec3(.3,.5,.2))*1.1);
 #endif
 radiance += gloss;`)
