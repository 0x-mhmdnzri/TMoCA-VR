import * as T from 'three'
// Orthographic contact term. Generate both levels from the collision representation.
export function bake(materials:T.Material[],walls:number[][],objects:number[][]){
 const maps=[0,-3.9].map(level=>{
 const c=document.createElement('canvas');c.width=c.height=1536
 const g=c.getContext('2d')!
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height)
 g.scale(12,12);g.translate(68,40)
 g.strokeStyle='#282828';g.fillStyle='#242424'
 g.shadowColor='#080808'
 for(const blur of [20,7]){
 g.shadowBlur=blur
 for(const [x,z,u,v,y,top,r] of walls){
 if(top<level||y>level+.2)continue
 g.lineWidth=r*2;g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.stroke()
 }
 for(const [x,z,r,y,top] of objects){
 if(top<level||y>level+.2)continue
 g.beginPath();g.arc(x,z,r*.72,0,Math.PI*2);g.fill()
 }
 g.lineWidth=.2;g.beginPath();g.arc(0,0,8.94,0,Math.PI*2);g.stroke()
 }
 const t=new T.CanvasTexture(c);t.flipY=false;return t
 })
 for(const material of materials)material.onBeforeCompile=shader=>{
 shader.uniforms.contactA={value:maps[0]};shader.uniforms.contactB={value:maps[1]}
 shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;')
 shader.fragmentShader='varying vec3 localPos; uniform sampler2D contactA,contactB;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec2 coords=(localPos.xz+vec2(68.,40.))/128.;
 float damp=mix(texture2D(contactA,coords).r, texture2D(contactB,coords).r,smoothstep(.15,2.,-localPos.y));
 diffuseColor.rgb*=mix(.32,1.,damp);`)
 }
 return maps
}
