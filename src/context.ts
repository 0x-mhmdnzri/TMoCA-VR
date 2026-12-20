import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
type Point=[number,number]
type MapData={park:Point[],blocks:[number,Point[]][],roads:[number,Point[]][]}

// World alignment in pipelines/context.py. Keep cadastral context out of the
// interior shadow pass and collision geometry. Unknown heights are estimates.
export function city(data:MapData){
 const group=new T.Group()
 group.name='Mapped context'
 const blocks:T.BufferGeometry[]=[],roads:T.BufferGeometry[]=[]
 for(const [height,ring] of data.blocks){
  const [x,z]=ring[0]
  // Beyond the visibility range a fully fogged roof still occludes the sky.
  if(Math.hypot(x,z)>320)continue
  const h=height||3.2*(2+Math.floor(4*Math.abs(Math.sin(x*13+z))))
  const shape=new T.Shape(ring.map(([a,b])=>new T.Vector2(a,b)))
  const g=new T.ExtrudeGeometry(shape,{depth:h+5,bevelEnabled:false})
  g.rotateX(Math.PI/2).translate(0,h,0)
  const p=g.attributes.position
  const color=new T.Color([0xbcab96,0xab9e91,0x928982,0xd1c4b2][Math.abs(Math.round(x))%4])
  const colors=[]
  for(let i=0;i<p.count;i++){
   const k=p.getY(i)<0?.53:1
   colors.push(color.r*k,color.g*k,color.b*k)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  blocks.push(g)
 }
 for(const [width,path] of data.roads)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],length=Math.hypot(u-x,v-z)
  if(length<.1||length>260)continue
  const mx=(x+u)/2,mz=(z+v)/2
  if(Math.hypot(mx,mz)<53&&width<8)continue
  if(Math.hypot(mx,mz)<38||Math.hypot(mx,mz)>330)continue
  const g=new T.PlaneGeometry(length+.3,width).rotateX(-Math.PI/2)
  g.rotateY(-Math.atan2(v-z,u-x)).translate(mx,-.021+width*.001,mz)
  const c=new T.Color(width<3?0xb7ad9a:0x57595b)
  g.setAttribute('color',new T.Float32BufferAttribute(Array(4).fill(c.toArray()).flat(),3))
  roads.push(g.toNonIndexed())
 }
 for(const list of [blocks,roads]){
  if(!list.length)continue
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  if(list===blocks)m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 sitePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n sitePos=position;')
   s.fragmentShader='varying vec3 sitePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uv=vec2((sitePos.x+sitePos.z)*.41,sitePos.y/3.2);
    vec2 mask=abs(fract(uv)-.5);
    vec2 windowMask=1.-smoothstep(vec2(.22),vec2(.24)+fwidth(uv),mask);
    float facade=step(.02,fwidth(sitePos.y));
    diffuseColor.rgb*=1.-.54*windowMask.x*windowMask.y*facade;
   `)
  }
  group.add(new T.Mesh(mergeGeometries(list),m))
 }
 trees(data,group)
 return group
}

// Individual trunks are inferred. Restrict planting to the surveyed park
// boundary, leaving mapped paths and building footprints clear.
function trees(data:MapData,group:T.Group){
 const inside=(x:number,z:number,ring:Point[])=>{
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [u,v]=ring[i],[a,b]=ring[j]
   if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)hit=!hit
  }
  return hit
 }
 let seed=6048
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const trunks:Point[]=[]
 const segments=data.roads.flatMap(([w,p])=>p.slice(1).map(([a,b],i)=>{
  const [u,v]=p[i],dx=a-u,dz=b-v
  return {u,v,dx,dz,rr:(w/2+1.6)**2,inv:1/Math.max(.001,dx*dx+dz*dz)}
 }))
 for(let i=0;i<4600;i++){
  const x=random()*600-300,z=random()*600-300,r=Math.hypot(x,z)
  if(r<82||r>295||!inside(x,z,data.park))continue
  if(Math.sin(x*.066)*Math.cos(z*.095)>.46&&random()<.86)continue
  if(segments.some(({u,v,dx,dz,rr,inv})=>{
   const t=T.MathUtils.clamp(((x-u)*dx+(z-v)*dz)*inv,0,1)
   return (x-u-dx*t)**2+(z-v-dz*t)**2<rr
  }))continue
  if(data.blocks.some(([,ring])=>inside(x,z,ring)))continue
  trunks.push([x,z])
 }
 // The nearest park crown is over 80 m from the atrium. Use crossed
 // cutouts with a tilted upper layer to retain volume from aerial views.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')!
 let grain=15
 const noise=()=>{grain=grain*16807%2147483647;return grain/2147483647}
 for(let i=0;i<115;i++){
  const theta=noise()*Math.PI*2,r=178*Math.sqrt(noise())
  const x=256+Math.cos(theta)*r,y=256+Math.sin(theta)*r
  ctx.lineWidth=2;ctx.strokeStyle='#69605a'
  ctx.beginPath();ctx.moveTo(256,443);ctx.quadraticCurveTo(256,318,x,y);ctx.stroke()
  const tone=125+noise()*58+(400-y)*.16
  for(let j=0;j<320;j++){
   const a=noise()*6.28,d=noise()*75,l=Math.floor(tone+noise()*45)
   ctx.fillStyle='rgb('+l+','+l+','+l+')'
   ctx.beginPath();ctx.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d,3+noise()*7,2+noise()*3,a,0,Math.PI*2);ctx.fill()
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const layers=[]
 for(let i=0;i<4;i++){
  const g=new T.PlaneGeometry(8,9,2,2)
  g.rotateX(i===3?-1.35:.18).rotateY(i*Math.PI/3).translate(0,i===3?7.4:6.25,0)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const n=new T.Vector3(p.getX(j),p.getY(j)-4,p.getZ(j)).normalize()
   g.attributes.normal.setXYZ(j,n.x,n.y,n.z)
  }
  layers.push(g)
 }
 const leaves=new T.InstancedMesh(mergeGeometries(layers),new T.MeshLambertMaterial({map,alphaTest:.32,side:T.DoubleSide}),trunks.length)
 const shadeCanvas=document.createElement('canvas')
 shadeCanvas.width=shadeCanvas.height=64
 const c=shadeCanvas.getContext('2d')!,shade=c.createRadialGradient(32,32,1,32,32,32)
 shade.addColorStop(0,'#0e160ad0');shade.addColorStop(1,'#0e160a00')
 c.fillStyle=shade;c.fillRect(0,0,64,64)
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(11,10).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,opacity:.66,depthWrite:false}),trunks.length)
 const wood=new T.InstancedMesh(new T.CylinderGeometry(.14,.28,10,5).translate(0,1,0),new T.MeshLambertMaterial({color:0x544235}),trunks.length)
 const obj=new T.Object3D()
 trunks.forEach(([x,z],i)=>{
  obj.position.set(x,0,z);obj.rotation.y=random()*6.28
  obj.scale.set(.7+.6*random(),.68+.72*random(),.65+.65*random());obj.updateMatrix()
  wood.setMatrixAt(i,obj.matrix);leaves.setMatrixAt(i,obj.matrix)
  obj.position.set(x,-.027,z);obj.updateMatrix();shadows.setMatrixAt(i,obj.matrix)
  leaves.setColorAt(i,new T.Color().setHSL(.19+.08*random(),.28+.18*random(),.29+.17*random(),T.SRGBColorSpace))
 })
 group.add(wood,leaves,shadows)
}
