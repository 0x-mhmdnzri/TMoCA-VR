import * as T from 'three'
import {sky} from './daylight'
import {site} from './astro'
import {software,preferAdaptive,phone,failures} from './device'

// Local east and south in metres. The two grids share a centre and exact sample positions.
const grids=[30,120].map(()=>({value:null as T.DataTexture|null}))
export const localElevation=()=>grids[0].value&&grids[1].value?grids[0].value:null
export const visibility={value:120000}
const relief=`
 uniform sampler2D localGrid,regional;
 uniform vec3 east,north;
 float elevation(vec2 p){
   float edge=max(abs(p.x),abs(p.y));
   vec2 packedHeight=texture2D(regional,.5+p/(120.*2049.)).rg;
   if(edge<30720.)packedHeight=mix(texture2D(localGrid,.5+p/(30.*2049.)).rg,packedHeight,smoothstep(29000.,30720.,edge));
   return dot(packedHeight,vec2(63.75,16320.))-128.;
 }
 vec3 world(vec2 p,float h){
   return east*p.x-north*p.y+vec3(0.,h-${site.altitude_m}.0-dot(p,p)/12742000.,0.);
 }`
// Integrate a falling density along the sight line. Same extinction for
// structures and the ground beneath them, including below the site datum.
const aerial=`
 vec3 transmission(float d,float rise){
   float x=rise/6500.;
   float column=abs(x)<.001?1.-.5*x:(1.-exp(-x))/x;
   return exp(-vec3(.75,1.,1.43)*3.912*d*column/max(visibility,100.));
 }`
const material=new T.ShaderMaterial({
 uniforms:{...sky,localGrid:grids[0],regional:grids[1],visibility},
 side:T.DoubleSide,
 vertexShader:`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 ${relief}
 varying vec2 ground;
 varying vec3 point;
 void main(){
   ground=position.xy;
   point=world(ground,elevation(ground));
   gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   #include <logdepthbuf_vertex>
 }`,
 fragmentShader:`
 #include <logdepthbuf_pars_fragment>
 ${relief}
 uniform vec3 rock,rockSun,haze,glow,toSun;
 uniform float visibility,snowline;
 ${aerial}
 varying vec2 ground;
 varying vec3 point;
 // Continuous local-metre noise, attenuated before a cell becomes subpixel.
 float hashRock(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float outcrop(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return (mix(mix(hashRock(i),hashRock(i+vec2(1,0)),f.x),
               mix(hashRock(i+vec2(0,1)),hashRock(i+1.),f.x),f.y)-.5)
          *(1.-smoothstep(.25,.95,length(fwidth(p))));
 }
 void main(){
   #include <logdepthbuf_fragment>
   vec2 p=ground;
   float d=distance(cameraPosition,point), h=elevation(p);
   float stepM=mix(30.,120.,smoothstep(29000.,31000.,max(abs(p.x),abs(p.y))));
   vec2 dx=vec2(stepM,0.),dz=dx.yx;
   float l=elevation(p-dx),r=elevation(p+dx),u=elevation(p-dz),b=elevation(p+dz);
   vec3 N=normalize(vec3(0.,2.*stepM,0.)+east*(l-r)+north*(b-u));
   float hollow=clamp((l+r+u+b-4.*h)/stepM,-1.,1.);
   float lit=max(dot(N,toSun),0.),shadow=1.;
   vec2 sun=vec2(dot(east,toSun),-dot(north,toSun));
   if(lit>0. && toSun.y>0.){
     float t=stepM;
     for(int i=0;i<${software?4:14};i++){
       vec2 sampleAt=p+t*sun;
       if(max(abs(sampleAt.x),abs(sampleAt.y))>122880.)break;
       float drop=dot(sampleAt-p,sampleAt+p)/12742000.;
       float slope=(elevation(sampleAt)-drop-h-2.)/t;
       shadow=min(shadow,smoothstep(slope-.014,slope+.014,toSun.y));
       if(shadow==0.)break;
       t*=1.53;
     }
   }
   // The wider stencil follows valleys several cells across. No height edits.
   float basin=hollow;
   ${software?'':`
   float shoulders=elevation(p-6.*dx)+elevation(p+6.*dx)+elevation(p-6.*dz)+elevation(p+6.*dz);
   basin=clamp((shoulders-4.*h)/(6.*stepM),-1.,1.);`}
   // Rotated bedding coordinates. Erosion exposes darker rock along gullies.
   vec2 bed=mat2(.8,-.6,.6,.8)*p;
   float fold=outcrop(bed/1750.)+.48*outcrop(bed/630.);
   vec2 seam=vec2(bed.x+h*.86+fold*320.,bed.y);
   float bedding=outcrop(seam/vec2(108.,385.));
   float grit=0.;
   ${software?'':`
   grit=outcrop((seam+83.*bedding)/vec2(29.,73.))+.45*outcrop(bed/13.);
   `}
   float strata=clamp(.47+.6*fold+.52*bedding+.32*grit-.29*basin,0.,1.);
   vec3 mineral=mix(vec3(.29,.213,.16),vec3(.105,.114,.137),strata);
   vec3 soil=mix(vec3(.30,.224,.155),vec3(.115,.145,.075),smoothstep(.0,.45,hollow));
   vec3 albedo=mix(mineral,soil,smoothstep(.72,.98,N.y));
   // Seasonal cover responds to aspect and shelter, not the moving sun.
   float exposure=max(0.,dot(N,normalize(vec3(0.,1.,0.)-north)));
   float line=mix(5100.,2180.,snowline)+250.*exposure-245.*hollow-175.*basin-210.*dot(N,north);
   // Break the snow edge at exposed rock bands. Keep the DSM silhouette intact.
   line+=(bedding+.65*grit)*(145.+185.*(1.-N.y));
   float snow=smoothstep(line-150.,line+180.,h)*smoothstep(.48,.88,N.y);
   // Keep the snow in shade cool and soften microrelief under deep cover.
   albedo=mix(albedo*(1.+.24*grit),vec3(.94,.97,1.)*(1.+.05*grit),snow);
   float facet=(.19*grit+.075*bedding)*(1.-.78*snow)*(1.-N.y*N.y);
   vec3 surface=normalize(N+facet*(east*.8-north*.6));
   lit=max(0.,dot(surface,toSun))*smoothstep(0.,.08,lit);
   float ao=1.-.38*max(hollow,0.)-.34*max(basin,0.);
   vec3 V=normalize(cameraPosition-point);
   float rough=mix(.89,.52,snow);
   float spec=pow(max(0.,dot(surface,normalize(toSun+V))),2./pow(rough,4.));
   vec3 colour=albedo*rock*ao*(.38+.62*N.y)+(albedo+.035*spec)*rockSun*lit*shadow;
   vec3 trans=transmission(d,point.y-cameraPosition.y);
   gl_FragColor=vec4(mix(haze*vec3(.72,.82,1.)+glow*1.2,colour,trans),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
})
let adaptive=preferAdaptive
let rebuild:()=>void
export function terrainQuality(fast:boolean){
 if(adaptive===fast)return
 adaptive=fast
 rebuild?.()
}
// Concentric clipmap tiles. Collapse alternate boundary vertices onto the next grid.
// The entire walkable site fits inside the innermost ring, so its origin never moves.
export function geography(scene:T.Scene,manager:T.LoadingManager){
 // A phone that failed twice in this tab goes without the mountains and the city (src/device.ts): 17 MB of height data and their tiles.
 if(failures>=2)return
 const group=new T.Group()
 group.name='Alborz DEM'
 const loader=new T.FileLoader(manager).setResponseType('arraybuffer')
 // A fresh checkout has no data yet, and the dev server answers a missing file with index.html.
 // Check the size, so that the scene loads without terrain rather than failing.
 const missing=(name:string)=>console.warn(name+' is missing or incomplete: run pipelines/geography.py and pipelines/skyline.py (README, Geographic data)')
 grids.forEach((g,i)=>loader.load('tehran-'+[30,120][i]+'.bin',bytes=>{
   if((bytes as ArrayBuffer).byteLength!==2049*2049*2)return missing('tehran-'+[30,120][i]+'.bin')
   const t=new T.DataTexture(new Uint8Array(bytes as ArrayBuffer),2049,2049,T.RGFormat)
   t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;g.value=t
   if(grids.every(g=>g.value))scene.add(group,city)
 }))
 const city=new T.Group();city.name='Distant skyline'
 loader.load('skyline.bin',bytes=>(bytes as ArrayBuffer).byteLength%24?missing('skyline.bin'):skyline(city,bytes as ArrayBuffer))
 let last=0
 function tessellate(){
   const focal=innerHeight*devicePixelRatio/(2*Math.tan(Math.PI/6))
   // Phones: a tall portrait screen at ratio 3 asked for 512 segments, 586 MB of tiles (tests/phone_memory.py); 128 keeps 55 MB.
   const segments=software||adaptive?64:Math.min(phone?128:Infinity,2**Math.ceil(Math.log2(Math.max(64,focal/5))))
   if(last===segments)return
   last=segments
   for(const tile of group.children)(tile as T.Mesh).geometry.dispose()
   group.clear()
   for(let size=240;size<=61440;size*=2){
     const n=Math.max(8,Math.min(segments,size/30))
     const pitch=size/n
     for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
       if((i===-1||i===0)&&(j===-1||j===0))continue
       const g=new T.PlaneGeometry(size,size,n,n).translate((i+.5)*size,(j+.5)*size,0)
       const a=g.attributes.position
       if(n===segments&&size<61440)for(let k=0;k<a.count;k++){
         const x=a.getX(k),z=a.getY(k)
         if(Math.abs(x)===2*size)a.setY(k,Math.round(z/(2*pitch))*2*pitch)
         if(Math.abs(z)===2*size)a.setX(k,Math.round(x/(2*pitch))*2*pitch)
       }
       const centre=new T.Vector3().addScaledVector(sky.east.value,(i+.5)*size).addScaledVector(sky.north.value,-(j+.5)*size)
       g.boundingSphere=new T.Sphere(centre,Math.hypot(size*.71,size<3840?700:5000))
       group.add(new T.Mesh(g,material))
     }
   }
 }
 rebuild=tessellate;tessellate();window.addEventListener('resize',tessellate)
}

// Oriented footprint envelopes, batched by kilometre for frustum culling.
function skyline(group:T.Group,bytes:ArrayBuffer){
 const data=new Float32Array(bytes),tiles=new Map<string,number[]>()
 for(let i=0;i<data.length;i+=6){
   const key=Math.floor(data[i]/1000)+','+Math.floor(data[i+1]/1000)
   if(!tiles.has(key))tiles.set(key,[])
   tiles.get(key)!.push(i)
 }
 const blocks=new T.ShaderMaterial({
  uniforms:material.uniforms,
  vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  ${relief}
  varying vec3 normalW,point,tint; varying vec2 facade;
  void main(){
    vec3 local=(instanceMatrix*vec4(position,1.)).xyz;
    vec2 p=instanceMatrix[3].xz;
    point=world(local.xz,elevation(p)+local.y);
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    normalW=n.x*east-n.z*north+vec3(0.,n.y,0.);
    tint=instanceColor;
    facade=vec2(dot(local.xz-p,vec2(-n.z,n.x)),local.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    #include <logdepthbuf_vertex>
  }`,
  fragmentShader:`
  #include <logdepthbuf_pars_fragment>
  uniform vec3 rock,rockSun,toSun,haze,glow;
  uniform float visibility;
  ${aerial}
  varying vec3 normalW,point,tint; varying vec2 facade;
  void main(){
    #include <logdepthbuf_fragment>
    float d=distance(cameraPosition,point);
    vec3 base=tint*(rock+rockSun*max(0.,dot(normalW,toSun)));
    // Inferred window bays fade as the pixel footprint approaches a storey.
    vec2 moduleSize=vec2(2.2+1.2*fract(tint.r*21.),3.15);
    vec2 bay=abs(fract(facade/moduleSize)-.5);
    float footprint=max(fwidth(facade.x),fwidth(facade.y));
    float glass=(1.-smoothstep(.19,.31,max(bay.x,bay.y*1.14)))*(1.-smoothstep(.5,2.,footprint));
    float wall=1.-abs(normalW.y);
    float facing=abs(dot(normalW,normalize(cameraPosition-point)));
    float blinds=fract(sin(dot(floor(facade/moduleSize),vec2(2.43,6.13)))*186.3);
    vec3 glazing=mix((.14+.34*blinds)*base,.38*haze,pow(1.-clamp(facing,0.,1.),5.));
    base*=mix(.64,1.,wall);
    base=mix(base,glazing,glass*wall);
    // Keep average window coverage when bays become subpixel.
    base*=1.-.18*wall*smoothstep(.5,2.,footprint);
    gl_FragColor=vec4(mix(haze*vec3(.72,.82,1.)+glow*1.2,base,transmission(d,point.y-cameraPosition.y)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
 })
 const box=new T.BoxGeometry(),m=new T.Matrix4(),colour=new T.Color()
 for(const entries of tiles.values()){
   const mesh=new T.InstancedMesh(box,blocks,entries.length)
   entries.forEach((i,j)=>{
     const x=data[i],z=data[i+1],w=data[i+2],d=data[i+3],t=Math.abs(Math.sin(x*13+z*17))
     const h=data[i+5]||3.15*(Math.min(w,d)<8?2:3+Math.floor(3*t))
     m.makeRotationY(-data[i+4]*Math.PI/180).scale(new T.Vector3(w,h+5,d)).setPosition(x,(h-5)/2,z)
     mesh.setMatrixAt(j,m);mesh.setColorAt(j,colour.setRGB(.42+.21*t,.38+.2*t,.33+.17*t))
   })
   const i=entries[0],centre=sky.east.value.clone().multiplyScalar(data[i]).addScaledVector(sky.north.value,-data[i+1])
   mesh.boundingSphere=new T.Sphere(centre,2500)
   mesh.name='OSM massing';group.add(mesh)
 }
}
