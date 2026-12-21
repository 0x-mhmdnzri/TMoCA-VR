import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {software} from './device'
import {plant} from './trees'
type Point=[number,number]
type MapData={park:Point[],blocks:[number,Point[]][],roads:[number,Point[]][]}

export const town={lit:{value:0}}                                     // share of flats with a light on, set by environment.ts
const inside=(x:number,z:number,ring:Point[])=>{
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [u,v]=ring[i],[a,b]=ring[j];if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)hit=!hit}
 return hit
}
const FLOOR=3.15,DETAIL=software?120:235
// Footprints are OpenStreetMap's (alignment in pipelines/context.py). Heights, bays, openings and cladding are estimates after street
// photographs of the quarter: four and five storeys of stone, buff brick or plaster. See reports/SURROUNDING_ARCHITECTURE_REPORT.md.
export function city(data:MapData,manager:T.LoadingManager){
 const group=new T.Group()
 group.name='Mapped context'
 const far:T.BufferGeometry[]=[],roofs:T.BufferGeometry[]=[],roads:T.BufferGeometry[]=[]
 const bays:{m:T.Matrix4,c:T.Color,kind:number,wall:number}[]=[],boxes:{m:T.Matrix4,c:T.Color}[]=[]
 const up=new T.Vector3(0,1,0),put=(x:number,y:number,z:number,turn:number,w:number,h:number,d:number)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(up,turn),new T.Vector3(w,h,d))
 const paint=(g:T.BufferGeometry,c:T.Color,low=1)=>{
  const p=g.attributes.position,list=[]
  for(let i=0;i<p.count;i++){const k=p.getY(i)<0?low:1;list.push(c.r*k,c.g*k,c.b*k)}
  g.setAttribute('color',new T.Float32BufferAttribute(list,3));return g
 }
 for(const [height,ring] of data.blocks){
  const [x,z]=ring[0],d=Math.hypot(x,z)
  // All mapped footprints (to about 510 m): with clear air they are seen against the measured terrain.
  if(d>560)continue
  const key=Math.abs(Math.sin(x*13.1+z*7.7)*437.5)%1,floors=height?Math.max(1,Math.round(height/FLOOR)):4+(key>.55?1:0),h=height||floors*FLOOR+.9
  const color=new T.Color([0xcfc4b0,0xc2b49c,0xd8d2c6,0xb9ab98][Math.floor(key*4)]),shape=new T.Shape(ring.map(([a,b])=>new T.Vector2(a,b)))
  const near=d<DETAIL&&ring.length<60
  if(!near){far.push(paint(new T.ExtrudeGeometry(shape,{depth:h+5,bevelEnabled:false}).rotateX(Math.PI/2).translate(0,h,0),color,.53));continue}
  roofs.push(paint(new T.ShapeGeometry(shape).rotateX(Math.PI/2).translate(0,h-.95,0),new T.Color(.2,.19,.18)))
  let area=0;ring.forEach(([a,b],i)=>{const [u,v]=ring[(i+1)%ring.length];area+=a*v-u*b})
  const wall=Math.floor(key*7.3)%3,step=height?(h-.9)/floors:FLOOR,grand=ring.reduce((m,[a,b],i)=>{const [u,v]=ring[(i+1)%ring.length];return Math.max(m,Math.hypot(u-a,v-b))},0)
  ring.forEach(([a,b],i)=>{
   const [u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-a,v-b);if(len<.3)return
   const s=area>0?1:-1,nx=(v-b)/len*s,nz=-(u-a)/len*s,turn=Math.atan2(nx,nz),mx=(a+u)/2,mz=(b+v)/2
   // Walls shared with a neighbour stay blank.
   const party=data.blocks.some(([,r])=>r!==ring&&Math.abs(r[0][0]-mx)<90&&inside(mx+nx*1.2,mz+nz*1.2,r)),n=Math.max(1,Math.round(len/3.3)),w=len/n,open=!party&&len>2.6
   boxes.push({m:put(mx,h,mz,turn,len+.3,.12,.42),c:color.clone().multiplyScalar(.8)})
   if(open&&floors>1)for(let f=1;f<floors;f++)if((f+(key*9|0))%2===0||f===1)boxes.push({m:put(mx+nx*.04,f*step-.06,mz+nz*.04,turn,len+.1,.13,.16),c:color.clone().multiplyScalar(.88)})
   for(let f=-1;f<=floors;f++){
    const y=f<0?-5:f*step,high=f<0?5:f===floors?h-floors*step:step;if(high<.05)continue
    for(let k=0;k<(open&&f>=0&&f<floors?n:1);k++){
     const t=open&&f>=0&&f<floors?(k+.5)/n:.5,px=a+(u-a)*t,pz=b+(v-b)*t,glazed=open&&f>=0&&f<floors&&w>2.1,front=len>grand*.6
     const kind=!glazed?0:f===0&&front?2:1,balcony=glazed&&f>0&&front&&key>.38&&k%3===(key*31|0)%3
     bays.push({m:put(px,y,pz,turn,glazed?w:open&&f>=0&&f<floors?w:len,high,1),c:color,kind,wall})
     if(balcony){
      boxes.push({m:put(px+nx*.55,y+.02,pz+nz*.55,turn,w*.92,.16,1.15),c:color.clone().multiplyScalar(.9)})
      for(const r of [.35,.68,1.02])boxes.push({m:put(px+nx*1.09,y+r,pz+nz*1.09,turn,w*.92,.035,.035),c:new T.Color(.05,.05,.05)})
      for(const e of [-.45,-.15,.15,.45])boxes.push({m:put(px+nx*1.09-nz*w*e*-1,y+.54,pz+nz*1.09-nx*w*e,turn,.035,1,.035),c:new T.Color(.05,.05,.05)})
     }
    }
   }
  })
  // Evaporative coolers on the roof, as on most buildings of this age in the city.
  const c=ring.reduce((m,p)=>[m[0]+p[0]/ring.length,m[1]+p[1]/ring.length],[0,0])
  if(inside(c[0],c[1],ring))for(let k=0;k<2;k++)boxes.push({m:put(c[0]+k*1.9-1,h-.35,c[1]+k*.8,key*3,.95,1.05,.95),c:new T.Color(.5,.52,.5)})
 }
 for(const [width,path] of data.roads)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],length=Math.hypot(u-x,v-z)
  if(length<.1||length>260)continue
  const mx=(x+u)/2,mz=(z+v)/2,t=(mx+mz)*Math.SQRT1_2
  // src/street.ts draws the street in front of the museum.
  if(t>44&&t<72&&Math.abs(mx-mz)*Math.SQRT1_2<150+(Math.abs(u-x+v-z)>length?length/2:0))continue
  if(Math.hypot(mx,mz)<53&&width<8)continue
  if(Math.hypot(mx,mz)<38||Math.hypot(mx,mz)>330)continue
  const g=new T.PlaneGeometry(length+.3,width).rotateX(-Math.PI/2)
  g.rotateY(-Math.atan2(v-z,u-x)).translate(mx,-.021+width*.001,mz)
  roads.push(paint(g,new T.Color(width<3?0xb7ad9a:0x57595b)).toNonIndexed())
 }
 const plain=(list:T.BufferGeometry[])=>{if(list.length)group.add(new T.Mesh(mergeGeometries(list),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))}
 plain(roofs.map(g=>g.index?g.toNonIndexed():g));plain(roads)
 if(far.length){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 sitePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n sitePos=position;')
   s.fragmentShader='varying vec3 sitePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uv=vec2((sitePos.x+sitePos.z)*.41,sitePos.y/3.15);
    vec2 mask=abs(fract(uv)-.5);
    vec2 windowMask=1.-smoothstep(vec2(.22),vec2(.24)+fwidth(uv),mask);
    float facade=step(.02,fwidth(sitePos.y));
    diffuseColor.rgb*=1.-.54*windowMask.x*windowMask.y*facade;`)
  }
  group.add(new T.Mesh(mergeGeometries(far),m))
 }
 facades(bays,boxes,group,manager)
 trees(data)
 return group
}
// One storey-high bay, one unit wide and high, facing +z. The opening is cut through the wall and the glass stands .24 m behind it.
function bay(x0:number,x1:number,y0:number,y1:number){
 const pos:number[]=[],nor:number[]=[],pane:number[]=[],D=-.24
 const q=(to:number[],n:number[],...p:number[][])=>{for(const k of [0,1,2,0,2,3])to.push(...p[k]);if(to===pos)for(let i=0;i<6;i++)nor.push(...n)}
 const flat=(a:number,b:number,c:number,d:number)=>{if(c-a>1e-4&&d-b>1e-4)q(pos,[0,0,1],[a,b,0],[c,b,0],[c,d,0],[a,d,0])}
 if(x1<=x0)flat(-.5,0,.5,1)
 else{
  flat(-.5,0,.5,y0);flat(-.5,y1,.5,1);flat(-.5,y0,x0,y1);flat(x1,y0,.5,y1)
  q(pos,[1,0,0],[x0,y0,0],[x0,y0,D],[x0,y1,D],[x0,y1,0]);q(pos,[-1,0,0],[x1,y0,D],[x1,y0,0],[x1,y1,0],[x1,y1,D])
  q(pos,[0,1,0],[x0,y0,0],[x1,y0,0],[x1,y0,D],[x0,y0,D]);q(pos,[0,-1,0],[x0,y1,D],[x1,y1,D],[x1,y1,0],[x0,y1,0])
  q(pane,[],[x0,y0,D],[x1,y0,D],[x1,y1,D],[x0,y1,D])
 }
 const g=new T.BufferGeometry(),w=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 if(!pane.length)return [g,null] as const
 w.setAttribute('position',new T.Float32BufferAttribute(pane,3));w.computeVertexNormals();w.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));return [g,w] as const
}
function facades(bays:{m:T.Matrix4,c:T.Color,kind:number,wall:number}[],boxes:{m:T.Matrix4,c:T.Color}[],group:T.Group,manager:T.LoadingManager){
 const loader=new T.TextureLoader(manager),sizes=[2,2,2]
 const walls=['facebrick','facestone','faceplaster'].map((n,i)=>{
  const tex=(end:string)=>{const t=loader.load('/'+n+end+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=software?1:8;if(!end)t.colorSpace=T.SRGBColorSpace;return t}
  const m=software?new T.MeshLambertMaterial({map:tex('')}):new T.MeshStandardMaterial({map:tex(''),normalMap:tex('-n'),roughnessMap:tex('-r')})
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;vec2 run=normalize(instanceMatrix[0].xz);vec2 metres=vec2(dot(wp.xz,run)+wp.y*0.+(abs(normal.x)>.5?wp.x+wp.z:0.),wp.y)/${sizes[i]}.;
   vMapUv=metres;
   #ifdef USE_NORMALMAP
    vNormalMapUv=metres;
   #endif
   #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv=metres;
   #endif`)
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.7)*1.25;')}
  m.customProgramCacheKey=()=>'facade'+i;return m
 })
 const glass=software?new T.MeshLambertMaterial({color:0xffffff}):new T.MeshStandardMaterial({color:0xffffff,roughness:.08,metalness:.55})
 glass.onBeforeCompile=s=>{
  s.uniforms.lit=town.lit
  s.vertexShader='varying vec3 cell;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cell=vec3(uv,fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*437.5));')
  s.fragmentShader='uniform float lit;varying vec3 cell;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 e=min(cell.xy,1.-cell.xy);float frame=max(step(min(e.x,e.y),.045),step(abs(cell.x-.5),.02)),cloth=step(.45,cell.z)*step(abs(cell.x-.5),.5)*smoothstep(.1,.2,abs(cell.x-.5+.3*(cell.z-.7)));
   diffuseColor.rgb=mix(mix(vec3(.055,.065,.075),vec3(.34,.31,.27),cloth*.55),vec3(.3,.29,.27),frame);`)
   .replace('#include <emissivemap_fragment>',`float on=step(1.-lit,fract(cell.z*17.3));
   totalEmissiveRadiance+=on*(1.-frame)*mix(vec3(.05,.034,.016),vec3(.032,.034,.03),step(.75,fract(cell.z*7.1)))*(.6+.6*cloth);`)
 }
 glass.customProgramCacheKey=()=>'facadeglass'
 const shapes=[bay(0,0,0,0),bay(-.28,.28,.28,.8),bay(-.4,.4,.02,.8)]
 const instanced=(g:T.BufferGeometry,m:T.Material,list:{m:T.Matrix4,c:T.Color}[])=>{
  if(!list.length)return
  const mesh=new T.InstancedMesh(g,m,list.length);list.forEach((b,i)=>{mesh.setMatrixAt(i,b.m);mesh.setColorAt(i,b.c)});mesh.computeBoundingSphere();group.add(mesh)
 }
 for(let k=0;k<3;k++){
  for(let w=0;w<3;w++)instanced(shapes[k][0],walls[w],bays.filter(b=>b.kind===k&&b.wall===w))
  if(shapes[k][1])instanced(shapes[k][1]!,glass,bays.filter(b=>b.kind===k).map(b=>({m:b.m,c:new T.Color(1,1,1)})))
 }
 instanced(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),boxes)
}

// Individual trunks are inferred. Restrict planting to the surveyed park
// boundary, leaving mapped paths and building footprints clear.
function trees(data:MapData){
 let seed=6048
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const trunks:Point[]=[]
 const segments=data.roads.flatMap(([w,p])=>p.slice(1).map(([a,b],i)=>{
  const [u,v]=p[i],dx=a-u,dz=b-v
  return {u,v,dx,dz,rr:(w/2+1.6)**2,inv:1/Math.max(.001,dx*dx+dz*dz)}
 }))
 for(let i=0;i<4600;i++){
  const x=random()*600-300,z=random()*600-300,r=Math.hypot(x,z)
  if(r<82||r>295||(x+z)*Math.SQRT1_2>40||!inside(x,z,data.park))continue
  if(Math.sin(x*.066)*Math.cos(z*.095)>.46&&random()<.86)continue
  if(segments.some(({u,v,dx,dz,rr,inv})=>{
   const t=T.MathUtils.clamp(((x-u)*dx+(z-v)*dz)*inv,0,1)
   return (x-u-dx*t)**2+(z-v-dz*t)**2<rr
  }))continue
  if(data.blocks.some(([,ring])=>inside(x,z,ring)))continue
  trunks.push([x,z])
 }
 // About a third are pines, after the aerial and street photographs.
 trunks.forEach(([x,z],i)=>plant((['plane','broad','pine','plane','broad','pine','plane'] as const)[i%7],x,-.02,z,.8+.5*random()))
}
