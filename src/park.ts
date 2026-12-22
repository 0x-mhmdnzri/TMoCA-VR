import * as T from 'three'
import {plant,planted,plantGrove} from './trees'
import {software} from './device'
import {site} from './astro'
import {sky} from './daylight'
import {season} from './nature'

type Point=[number,number]
export type MapData={park:Point[],blocks:[number,Point[]][],roads:[number,Point[]][]}

// World XZ extent -560..240 m. One mask for the ground, independent of tree LOD.
export const canopy={value:null as T.CanvasTexture|null}
export const parkFloor=`
 vec2 parkUV=(weatherPoint.xz+560.)/800.;
 float shelter=texture2D(canopy,parkUV).r;
 vec2 offset=parkSun.xz*(7./800.)/max(.32,parkSun.y);
 float shade=texture2D(canopy,parkUV+offset).r*smoothstep(.01,.22,parkSun.y);
 // Use the sun map near the museum and a soft canopy projection beyond it.
 shade*=smoothstep(55.,100.,length(weatherPoint.xz))*(.52+.48*season.x);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.80,.63),shelter)*(1.-shade*.48);
`

// The path edges collect soil and leaf litter. Project the existing procedural
// paving in world metres so that short and long segments share a single scale.
export function parkPath(paving:T.Texture){
 const material=new T.MeshLambertMaterial({color:0x958973,side:T.DoubleSide})
 if(software)return material
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{canopy,parkSun:sky.toSun,season,paving:{value:paving}})
  s.vertexShader='varying vec3 weatherPoint;varying float across;\n'+s.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    weatherPoint=position;
    across=uv.y;`)
  s.fragmentShader=`varying vec3 weatherPoint;
   varying float across;
   uniform sampler2D canopy,paving;
   uniform vec3 parkSun;
   uniform vec4 season;
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 stone=texture2D(paving,weatherPoint.xz/2.4).rgb;
    float soil=texture2D(paving,weatherPoint.xz/8.3).g;
    float edge=smoothstep(.32,.5,abs(across-.5)+.12*soil);
    diffuseColor.rgb*=clamp(.64+1.6*stone,.64,1.28);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.60,.39),edge);
    ${parkFloor}`)
 }
 return material
}

export function plantPark(data:MapData){
 const canvas=document.createElement('canvas')
 const size=1600,px=size/800
 canvas.width=canvas.height=size
 const pen=canvas.getContext('2d')!
 pen.scale(px,px);pen.translate(560,560)
 pen.lineCap=pen.lineJoin='round'
 function path(ring:Point[],closed=true){
  pen.beginPath()
  for(const [x,z] of ring)pen.lineTo(x,z)
  if(closed)pen.closePath()
 }
 // Rasterise the OSM exclusions once. Reject antialiased boundary pixels too.
 path(data.park);pen.fillStyle='#fff';pen.fill('evenodd')
 pen.lineWidth=4;pen.stroke()
 pen.fillStyle='#000'
 for(const [,ring] of data.blocks){path(ring);pen.fill();pen.stroke()}
 for(const [width,road] of data.roads){
  path(road,false);pen.lineWidth=width+3.4;pen.stroke()
 }
 const mask=pen.getImageData(0,0,size,size).data
 function clear(x:number,z:number){
  const index=Math.floor((x+560)*px)+size*Math.floor((z+560)*px)
  return mask[index*4]===255&&Math.hypot(x,z)>47&&(x+z)*Math.SQRT1_2<40
 }
 pen.fillRect(-560,-560,800,800)
 let seed=6048
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 // A smooth seed field makes neighbouring trees share species and age.
 const field=Array.from({length:64*64},random)
 const patch=(x:number,z:number,metres:number)=>{
  const a=(x+560)/metres,b=(z+560)/metres
  const i=Math.floor(a),j=Math.floor(b),k=i+64*j
  const u=T.MathUtils.smoothstep(a-i,0,1),v=T.MathUtils.smoothstep(b-j,0,1)
  return T.MathUtils.lerp(T.MathUtils.lerp(field[k],field[k+1],u),T.MathUtils.lerp(field[k+64],field[k+65],u),v)
 }
 // Reserve space for trunks while allowing adjacent crowns to interlock.
 const bins=new Map<number,{x:number,z:number,r:number}[]>()
 function reserve(x:number,z:number,r:number){
  const key=Math.floor(x/8)+128*Math.floor(z/8)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const bucket=bins.get(key+i+128*j)
   if(bucket?.some(p=>(x-p.x)**2+(z-p.z)**2<(r+p.r)**2))return false
  }
  if(!bins.has(key))bins.set(key,[])
  bins.get(key)!.push({x,z,r})
  return true
 }
 for(const p of planted())reserve(p.x,p.z,2.4)
 for(let i=0;i<182000;i++){
  const x=random()*800-560,z=random()*800-560
  if(!clear(x,z))continue
  const density=.68*patch(x,z,36)+.32*patch(x,z,14)
  // Even lighter patches keep scattered canopy trees.
  if(random()>.14+.86*T.MathUtils.smoothstep(density,.12,.47))continue
  const grove=patch(x,z,51),mix=.61*grove+.39*random()
  const kind=mix<.425?'pine':mix>.53?'plane':'broad'
  const young=random()<.12
  const scale=young?.53+.35*random():1.03+.49*random()+.24*patch(x,z,23)
  const radius=(kind==='plane'?2.1:kind==='pine'?1.58:1.68)*scale
  if(!reserve(x,z,Math.max(1.08,radius*.62)))continue
  plant(kind,x,-.12,z,scale,undefined,true)
  // Patchy, shorter broadleaf growth in the gaps under mature crowns.
  if(!young&&density>.34&&random()<.56){
   const angle=random()*2*Math.PI
   for(let j=0;j<3;j++){
    const a=angle+j*.55,r=radius*.62+1+random()*1.2
    const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
    if(clear(u,v)&&reserve(u,v,.75))
     plant('broad',u,-.12,v,.22+.29*random(),undefined,true)
   }
  }
  if(software)continue
  const width=radius*(kind==='pine'?2.1:2.55)
  const gradient=pen.createRadialGradient(x,z,0,x,z,width)
  gradient.addColorStop(0,'rgba(255,255,255,.96)')
  gradient.addColorStop(.52,'rgba(255,255,255,.63)')
  gradient.addColorStop(1,'rgba(255,255,255,0)')
  pen.fillStyle=gradient;pen.fillRect(x-width,z-width,2*width,2*width)
 }
 // Fill the mapped planting area without moving the established trees.
 // Shuffle jittered sites so the requested count does not bias one end of the park.
 const target=14251*12
 const remaining=target-planted().filter(t=>t.park).length
 const sites:number[]=[]
 const spacing=.68
 const stride=Math.ceil(800/spacing)
 for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
  const x=(i+.5)*spacing-560,z=(j+.5)*spacing-560
  if(clear(x,z))sites.push(i+j*stride)
 }
 let added=0
 while(sites.length&&added<remaining){
  const k=Math.floor(random()*sites.length),id=sites[k]
  sites[k]=sites[sites.length-1];sites.pop()
  const x=(id%stride+.2+.6*random())*spacing-560
  const z=(Math.floor(id/stride)+.2+.6*random())*spacing-560
  if(!clear(x,z))continue
  const nearby=bins.get(Math.floor(x/8)+128*Math.floor(z/8))
  if(nearby?.some(t=>(x-t.x)**2+(z-t.z)**2<.16))continue
  const grove=patch(x,z,27),age=random()
  const kind=grove+.48*random()<.57?'pine':age>.94?'plane':'broad'
  const scale=age>.96?1.08+.57*random():age>.78?.49+.44*random():.12+.31*random()
  plantGrove(kind,x,z,scale,random()*Math.PI*2,random())
  added++
  if(!software&&scale>.78){
   pen.fillStyle='rgba(255,255,255,.22)'
   pen.beginPath();pen.arc(x,z,scale*2.6,0,Math.PI*2);pen.fill()
  }
 }
 if(!software){
  canopy.value=new T.CanvasTexture(canvas)
  canopy.value.flipY=false
 }
}

// Set root heights after the shared loading manager finishes both terrain grids.
export function seatPark(grid:T.DataTexture|null){
 const bytes=grid?.image.data
 const heights=bytes&&new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
 for(const p of planted()){
  if(!p.park)continue
  const {x,z}=p,d=Math.hypot(x,z)
  let y=-4.3+T.MathUtils.smoothstep(d,80,105)*(4.15+.09*Math.sin(x*.044)*Math.cos(z*.067))
  if(x>=14&&x<=116&&z>=-102&&x+z<=65.8)y=-.04
  const beyond=Math.max(Math.abs(x),Math.abs(z))>350
  if(beyond)y=-Infinity
  const u=(x*sky.east.value.x+z*sky.east.value.z)/30
  const v=-(x*sky.north.value.x+z*sky.north.value.z)/30
  if(heights&&Math.max(Math.abs(u),Math.abs(v))>=8){
   const i=Math.floor(u),j=Math.floor(v),k=1024+i+2049*(1024+j)
   const h=T.MathUtils.lerp(T.MathUtils.lerp(heights[k],heights[k+1],u-i),
     T.MathUtils.lerp(heights[k+2049],heights[k+2050],u-i),v-j)
   y=Math.max(y,h*.25-128-site.altitude_m-d*d/12742000)
  }
  p.y=y
 }
}
