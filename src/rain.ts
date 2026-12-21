import * as T from 'three'
import {wind} from './nature'
// Rain and snow in a box that travels with the visitor; only under the open sky and only with a GPU.
const N=2600,SIDE=16,TALL=10,u={wind,kind:{value:0},light:{value:new T.Color()},centre:{value:new T.Vector3()}}
const p=new Float32Array(N*6),end=new Float32Array(N*2)
for(let i=0;i<N;i++){const a=[0,1,2].map(k=>{const v=Math.sin(i*12.9+k*78.2)*43758.5;return v-Math.floor(v)});p.set([...a,...a],i*6);end.set([0,1],i*2)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('end',new T.BufferAttribute(end,1))
const lines=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float end;uniform vec4 wind;uniform float kind;uniform vec3 centre;varying float fade;
 void main(){float speed=kind>1.5?1.1:7.5;vec3 v=vec3(wind.x*wind.z*.6,-speed,wind.y*wind.z*.6),box=vec3(${SIDE}.,${TALL}.,${SIDE}.);vec3 q=position*box+v*wind.w;if(kind>1.5)q.xz+=.25*sin(wind.w*1.3+position.yx*40.);
 q=mod(q-centre,box)-box*.5+centre;q-=v*end*(kind>1.5?.012:.035);vec4 m=viewMatrix*vec4(q,1.);fade=smoothstep(8.,3.,-m.z)*(kind>1.5?.8:.3);gl_Position=projectionMatrix*m;
#include <logdepthbuf_vertex>
}`,
 fragmentShader:'#include <logdepthbuf_pars_fragment>\nuniform vec3 light;varying float fade;void main(){\n#include <logdepthbuf_fragment>\ngl_FragColor=vec4(light,fade);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}))
lines.frustumCulled=false;lines.visible=false;lines.renderOrder=1001;lines.name='Precipitation'
export function fall(scene:T.Scene,eye:T.Vector3,kind:number,light:T.Color){if(!lines.parent)scene.add(lines);lines.visible=kind>0;u.kind.value=kind;u.centre.value.copy(eye);u.light.value.copy(light).multiplyScalar(1.1);return kind>0}
