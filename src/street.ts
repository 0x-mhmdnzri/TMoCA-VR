import * as T from 'three'
import {flat} from './light'
import {software} from './device'
import {plant} from './trees'
import {season} from './nature'
// North Kargar Street before the museum. Lines from OpenStreetMap (ways 1365498443 and 1281136630, four lanes one way, asphalt, plus a
// separate counter-flow lane; crossing nodes near s=69). Widths, dash lengths and the median rail are estimates: ROAD_MARKING_VALIDATION.md.
// t runs out from the door, s to the right of someone facing it; the mapped street runs along s within two metres over 300 m.
const q=Math.SQRT1_2,LENGTH=150
export const place=(t:number,s:number)=>[(t+s)*q,(t-s)*q] as const
export const EDGE=46.6,WALK=47,KERB=50.1,FAR=66.3,ROAD=-.14
const noise=`
 float h2(vec2 p){p=fract(p*vec2(.1031,.1173));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
 float fbm(vec2 p){return .5*n2(p)+.27*n2(p*2.1+7.)+.15*n2(p*4.3+3.)+.08*n2(p*9.1);}`
// World-anchored detail: every mesh of a material shares one scale in metres.
export function worldly(m:T.MeshStandardMaterial,colour:string,rough=''){
 m.onBeforeCompile=s=>{
 s.uniforms.season=season
 s.vertexShader='varying vec2 site;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec3 w0=(modelMatrix*vec4(position,1.)).xyz;site=vec2(w0.x+w0.z,w0.x-w0.z)*.70710678;')
 s.fragmentShader='varying vec2 site;uniform vec4 season;float paint=0.,puddle=0.;\n'+noise+"\n"+s.fragmentShader
 .replace('#include <map_fragment>','#include <map_fragment>\n'+colour+'\n float damp=season.w;puddle=damp*smoothstep(.56,.68,fbm(site*.42+4.))*smoothstep(.35,1.,damp);diffuseColor.rgb*=1.-.45*damp;')
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough+'\n roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.55,season.w),.05,puddle);')
 .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,normalize(vNormal)*faceDirection,max(paint*.45,puddle*.96)));')
 }
 m.customProgramCacheKey=()=>colour+rough;return m
}
const asphaltCode=`
 float t=site.x,s=site.y,lane=(t-50.6)/2.92,across=abs(fract(lane)-.5)*2.92;
 vec3 other=texture2D(map,mat2(.83,.56,-.56,.83)*vMapUv*.71+.37).rgb;float mixer=smoothstep(.35,.65,n2(site*.55));
 diffuseColor.rgb=mix(diffuseColor.rgb,other,mixer);float grit=dot(diffuseColor.rgb,vec3(.333));
 float macro=fbm(vec2(t*.5,s*.11)),broad=fbm(site*.045);
 diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.333))),diffuseColor.rgb,.45)*(.68+.42*macro+.3*broad);
 float tracks=exp(-pow((across-.82)/.3,2.))*step(t,62.3),oil=exp(-pow(across/.28,2.))*step(t,62.3);
 diffuseColor.rgb*=1.+.1*tracks-.13*oil*(.4+n2(vec2(t*3.,s*.6)));
 vec2 cell=vec2(floor(lane),floor(s/7.5+3.7*floor(lane)));float pick=h2(cell+17.);
 vec2 inside=vec2(fract(lane)*2.92,fract(s/7.5+3.7*floor(lane))*7.5),lo=vec2(.35,1.)+1.1*h2(cell+3.),hi=lo+vec2(.9,1.2)+vec2(.9,3.)*h2(cell+9.);
 if(pick>.88){vec2 e=min(inside-lo,hi-inside)+.03*(n2(site*9.)-.5);float d=min(e.x,e.y);diffuseColor.rgb*=1.-.24*smoothstep(0.,.02,d);diffuseColor.rgb*=1.-.45*smoothstep(.035,.0,abs(d));}
 float joint=abs(fract(lane+.5)-.5)*2.92+.05*(fbm(vec2(s*.4,3.))-.5);diffuseColor.rgb*=1.-.35*smoothstep(.018,.004,joint);
 float crack=abs(fbm(site*.36+9.)-.5);diffuseColor.rgb*=1.-.5*smoothstep(.0035,.0008,crack)*smoothstep(.52,.66,n2(site*.12+31.));
 diffuseColor.rgb*=1.-.25*smoothstep(.55,.0,t-50.1);
 float line=0.;
 for(int i=1;i<4;i++)line=max(line,step(abs(t-50.6-2.92*float(i)),.06)*step(fract(s/9.),.3333));
 line=max(line,max(step(abs(t-50.82),.05),step(abs(t-62.02),.05)));
 float zebra=step(abs(s-69.1),1.6)*step(.5,fract((t-50.55)/1.))*step(50.6,t)*step(t,62.1);line*=step(2.2,abs(s-69.1));line=max(line,zebra);
 float wear=smoothstep(.2,.62,fbm(site*1.7+50.)*.55+grit*1.5+.22-.16*tracks-.1*zebra);paint=line*wear*.86;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.555,.52)*(.72+.8*grit),paint);`
const slabCode=`
 float t=site.x;diffuseColor.rgb*=.62+.42*fbm(site*.3);
 if(abs(t-48.72)<.21){vec2 g=abs(fract(vec2((t-48.51)/.06,site.y/.06))-.5);float dome=1.-smoothstep(.24,.36,length(g));vec2 tile=abs(fract(vec2((t-48.51)/.42,site.y/.42))-.5);
 diffuseColor.rgb=vec3(.2,.085,.06)*(.75+.5*dome)*(.8+.4*n2(site*3.))*(1.-.5*smoothstep(.475,.49,max(tile.x,tile.y)));}`
export function street(scene:T.Scene,manager:T.LoadingManager,fence:T.Material,kerb:T.Material,opal:T.Material,walls:number[][],night:number[][]){
 const loader=new T.TextureLoader(manager),group=new T.Group();group.name='Street';scene.add(group)
 const surface=(n:string)=>{const tex=(end:string)=>{const t=loader.load('/'+n+end+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=software?1:16;if(!end)t.colorSpace=T.SRGBColorSpace;return t};return new T.MeshStandardMaterial({map:tex(''),normalMap:tex('-n'),roughnessMap:tex('-r'),normalScale:new T.Vector2(.9,.9)})}
 const white=<G extends T.BufferGeometry>(g:G)=>{g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(1),3));return flat(g)}
 const add=(g:T.BufferGeometry,m:T.Material,cast=false)=>{const mesh=new T.Mesh(flat(g),m);mesh.receiveShadow=true;mesh.castShadow=cast;group.add(mesh);return mesh}
 // Horizontal sheet between two t and two s, with texture coordinates in metres over the scan's size.
 const sheet=(t0:number,t1:number,s0:number,s1:number,y:number,size:number)=>{
 const g=new T.PlaneGeometry(1,1,1,12).rotateX(-Math.PI/2),p=g.getAttribute('position'),uv=g.getAttribute('uv')
 for(let i=0;i<p.count;i++){const t=t0+(p.getX(i)+.5)*(t1-t0),s=s1+(p.getZ(i)+.5)*(s0-s1),[x,z]=place(t,s);p.setXYZ(i,x,y,z);uv.setXY(i,t/size,s/size)}
 g.computeVertexNormals();if(g.getAttribute('normal').getY(0)<0){const k=g.index!.array;for(let i=0;i<k.length;i+=3)[k[i],k[i+1]]=[k[i+1],k[i]];g.computeVertexNormals()}
 return g
 }
 const asphalt=worldly(surface('asphalt'),asphaltCode,'roughnessFactor=mix(roughnessFactor,.58,paint);'),slabs=worldly(surface('slabs'),slabCode),soil=surface('soil'),kerbs=worldly(surface('faceplaster'),'diffuseColor.rgb*=vec3(.52,.5,.46)*(.7+.5*fbm(site*1.3));')
 add(sheet(KERB,FAR,-LENGTH,LENGTH,ROAD,2.08),asphalt)
 add(sheet(WALK,KERB-.16,-LENGTH,LENGTH,0,1.7),slabs);add(sheet(FAR+.16,FAR+3.2,-LENGTH,LENGTH,0,1.7),slabs)
 add(sheet(44.45,WALK,-6.2,3.6,-.002,1.7),slabs)
 add(sheet(FAR+3.2,FAR+90,-LENGTH,LENGTH,-.08,2),soil)
 // Ground falls from the pavement to the level of the lower garden behind it.
 for(const [a,b] of [[-LENGTH,-27]]){const g=new T.BufferGeometry(),p=[[WALK,a,0],[WALK,b,0],[WALK-7,b,-4.4],[WALK-7,a,-4.4]].map(([t,s,y])=>{const [x,z]=place(t,s);return [x,y,z]});g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>p[i]),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,40,0,40,4,0,0,40,4,0,4],2));g.computeVertexNormals();soil.side=T.DoubleSide;add(g,soil)}
 const metres=(g:T.BufferGeometry,l:number)=>{const uv=g.getAttribute('uv'),n=g.getAttribute('normal');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(Math.abs(n.getX(i))>.5?.3:l)/2,uv.getY(i)*(Math.abs(n.getY(i))>.5?.3:2.1)/2);return g}
 // Low brick wall on the far side, where the map shows no building; its height is a guess.
 const brick=worldly(surface('facebrick'),'diffuseColor.rgb*=.75+.4*fbm(site*.6);')
 for(const [a,b] of [[-66,62]])add(metres(new T.BoxGeometry(b-a,2.1,.3),b-a).rotateY(Math.PI/4).translate(...(([x,z])=>[x,1.05,z] as [number,number,number])(place(FAR+3.4,(a+b)/2))),brick,true)
 for(let s=-64;s<62;s+=6.4){const [x,z]=place(FAR+7+3*Math.abs(Math.sin(s*1.9)),s);plant(s%3?'broad':'pine',x,-.06,z,1.05+.3*Math.abs(Math.sin(s)))}
 // Kerb stones with a worn upper edge, laid in one-metre pieces.
 const profile=new T.Shape();profile.moveTo(0,-.3);profile.lineTo(.16,-.3);profile.lineTo(.16,-.045);profile.quadraticCurveTo(.155,-.004,.115,0);profile.lineTo(0,0);profile.closePath()
 const stone=new T.ExtrudeGeometry(profile,{depth:.988,bevelEnabled:false,curveSegments:3}).translate(0,0,-.494),count=LENGTH*2*2,rows=new T.InstancedMesh(flat(stone),kerbs,count),m=new T.Matrix4(),e=new T.Object3D()
 for(let i=0;i<count;i++){const far=i%2,s=-LENGTH+(i>>1)+.5,[x,z]=place(far?FAR+.16:KERB-.16,s);e.position.set(x,.004*Math.sin(i*7.3),z);e.rotation.set(0,-Math.PI/4+(far?Math.PI:0)+.004*Math.sin(i*3.1),0);e.updateMatrix();rows.setMatrixAt(i,e.matrix)}
 rows.receiveShadow=true;rows.frustumCulled=false;group.add(rows)
 // Street planes in open pits at the kerb (Commons, "On The Way To Contemporary Museum Of Arts").
 const pits:T.Matrix4[]=[]
 for(let s=-118;s<120;s+=7){
 const [x,z]=place(49.35,s+.4*Math.sin(s*5)),wide=Math.abs(s+1.3)<6;if(wide)continue
 plant('plane',x,-.03,z,1.02+.22*Math.abs(Math.sin(s*3.7)));walls.push([x-.1,z,x+.1,z,0,3,.2]);e.position.set(x,.005,z);e.rotation.set(-Math.PI/2,0,0);e.rotation.order='YXZ';e.rotation.y=-Math.PI/4;e.updateMatrix();pits.push(e.matrix.clone())
 const [u,v]=place(FAR+1,s+2.6);plant('plane',u,-.03,v,.95+.25*Math.abs(Math.sin(s*2.3)))
 }
 const pit=new T.InstancedMesh(flat(new T.PlaneGeometry(1.05,1.05)),soil,pits.length);pits.forEach((p,i)=>pit.setMatrixAt(i,p));pit.receiveShadow=true;pit.frustumCulled=false;group.add(pit)
 // Hedge and steel fence on the museum side, open at the forecourt.
 const bars:T.Matrix4[]=[],bar=(t:number,s:number,y:number,a:number,h:number,d:number)=>{const [x,z]=place(t,s);m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/4),new T.Vector3(a,h,d));bars.push(m.clone())}
 for(const [a,b] of [[-92,-6.6],[4,112]]){
 for(let s=a+.5;s<b;s++){const [x,z]=place(EDGE-.25,s);plant('hedge',x,-.02,z,1,Math.PI/4)}
 for(let s=a;s<=b;s+=2.4)bar(EDGE+.08,s,.62,.05,1.24,.05)
 for(const y of [.25,.72,1.2])bar(EDGE+.08,(a+b)/2,y,.03,.03,b-a)
 walls.push([...place(EDGE-.25,a),...place(EDGE-.25,b),0,1.2,.25])
 }
 // Low rail on the strip between the street and the counter-flow lane.
 bar(62.35,0,ROAD+.06,.34,.14,2*LENGTH)
 for(let s=-LENGTH;s<=LENGTH;s+=2)if(Math.abs(s-69)>2.4)bar(62.35,s,ROAD+.55,.045,.95,.045)
 for(const y of [.45,.95])for(const [a,b] of [[-LENGTH,66.6],[71.4,LENGTH]])bar(62.35,(a+b)/2,ROAD+y,.035,.035,b-a)
 const rail=new T.InstancedMesh(white(new T.BoxGeometry(1,1,1)),fence,bars.length);bars.forEach((b,i)=>rail.setMatrixAt(i,b));rail.castShadow=rail.receiveShadow=true;rail.frustumCulled=false;group.add(rail)
 // Globe lamps on thin posts along the walk, seen in the same photograph; spacing estimated.
 const posts:T.Matrix4[]=[],globes:T.Matrix4[]=[]
 for(let s=-109;s<120;s+=28){const [x,z]=place(47.5,s);posts.push(new T.Matrix4().makeTranslation(x,1.75,z));globes.push(new T.Matrix4().makeTranslation(x,3.68,z));walls.push([x-.05,z,x+.05,z,0,3,.06]);if(Math.abs(s)<70)night.push([x,3.68,z])}
 for(const [g,mat,list] of [[new T.CylinderGeometry(.04,.065,3.5,8),fence,posts],[new T.SphereGeometry(.2,14,10),opal,globes]] as const){const i=new T.InstancedMesh(white(g),mat,list.length);list.forEach((p,k)=>i.setMatrixAt(k,p));i.castShadow=true;i.frustumCulled=false;group.add(i)}
 return {soil,kerb}
}
