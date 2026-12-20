import {bake} from './bake'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cells,ends,gate,room,edgeWalls,openings,skins,vaulted,ceiling,wallTop,elevation,X,Z,type Cell} from './layout'
import {at,basin,flights,level,mirror,parapets,terraces,tread,type Flight} from './court'
import {hang} from './art'
import {software} from './device'
import {Reflector} from 'three/addons/objects/Reflector.js'
export const scene=new T.Scene(),wallLines:number[][]=[],obstacles:number[][]=[],lights:T.Vector3[]=[]
export const manager=new T.LoadingManager(),loader=new T.TextureLoader(manager)
const P=Math.PI,tau=2*P,H=X(916),W=X(920),D=Z(366)
// Leg of the chamfered atrium corner that opens to the court.
const PORTAL=3.1
function surface(n:string){
 function tex(end:string){
 const t=loader.load('/'+n+end+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=software?1:4
 if(!end)t.colorSpace=T.SRGBColorSpace
 return t
 }
 return new T.MeshStandardMaterial({map:tex(''),normalMap:tex('-n'),normalScale:new T.Vector2(.47,.47),roughnessMap:tex('-r'),roughness:1,vertexColors:true,side:T.DoubleSide})
}
const concrete=surface('concrete'),rubble=surface('rubble'),carpet=surface('carpet'),paving=surface('paving'),stone=surface('tile'),white=surface('plaster')
const mat=(color:number,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true,side:T.DoubleSide})
const dark=mat(0x302d28,.48),oak=mat(0x96481f,0,.58),zinc=mat(0x8b918e,.55,.5),brass=mat(0xc89758,.66,.28),cloth=mat(0x64382d),leaves=mat(0x607439),grass=mat(0x83915b)
// Opaque glazing; render.ts gives it the sky to reflect.
export const pane=mat(0x8fa3ad,.85,.1)
const kerb=mat(0xb9b1a1,0,.9),shrub=mat(0x55702f,0,.9)
// Step edges lie flush with the paving they border.
kerb.polygonOffset=true;kerb.polygonOffsetFactor=kerb.polygonOffsetUnits=-2
const water=mat(0x2d4a46,.3,.06),glow=new T.MeshBasicMaterial({color:new T.Color(3.2,2.95,2.45),side:T.DoubleSide}),sky=new T.MeshBasicMaterial({color:new T.Color(2.6,3.8,5.5),side:T.DoubleSide})
const glass=new T.MeshStandardMaterial({transparent:true,opacity:.22,color:0x9dbabd,metalness:.6,roughness:.13,depthWrite:false,side:T.DoubleSide})
let batch=new Map<T.Material,T.BufferGeometry[]>()
export const zones:T.Group[]=[]
function flush(){
 const group=new T.Group()
 for(const [m,gs] of batch){
 const geom=mergeGeometries(gs);const mesh=new T.Mesh(geom,m)
 mesh.receiveShadow=true;mesh.castShadow=m!==glass&&m!==glow&&m!==sky
 group.add(mesh);gs.forEach(g=>g.dispose())
 }
 scene.add(group);zones.push(group);batch.clear()
}
// Open-air surfaces below grade keep full brightness.
let outdoors=false
function submit(g:T.BufferGeometry,m:T.Material,ao=0){
 if(g.index)g=g.toNonIndexed()
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),colors=[]
 const scale=m===stone?3.2:m===paving?2.4:3.85
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),y=p.getY(i),z=p.getZ(i),vertical=Math.abs(n.getY(i))<.7
 uv.setXY(i,(vertical&&Math.abs(n.getX(i))>.7?z:x)/scale,(vertical?y:z)/scale)
 const c=(ao&&y<ao-10+.05?.69:1)*(y<-.5&&!outdoors?.78:1)
 colors.push(c,c,c)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 if(!batch.has(m))batch.set(m,[]);batch.get(m)!.push(g)
}
function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,rot=0){
 if(Math.min(w,h,d)<.0001)return
 submit(new T.BoxGeometry(w,h,d).rotateY(-rot).translate(x,y,z),m,10+y-h/2)
}
function beam(x:number,z:number,u:number,v:number,y:number,h:number,d:number,m:T.Material,solid=false){
 box((x+u)/2,y+h/2,(z+v)/2,Math.hypot(u-x,v-z)+.006,h,d,m,Math.atan2(v-z,u-x))
 if(solid)wallLines.push([x,z,u,v,y,y+h,d/2])
}
function quad(m:T.Material,...a:number[]){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(8),2));g.setIndex([0,1,2,2,3,0]);g.computeVertexNormals();submit(g,m)
}
function cyl(x:number,y:number,z:number,r:number,h:number,m:T.Material,top=r){
 submit(new T.CylinderGeometry(top,r,h,20).translate(x,y+h/2,z),m)
}
function pillar(x:number,z:number,y:number,top:number,w=.6,d=.6,rot=0){
 box(x,(top+y)/2,z,w,top-y,d,concrete,rot);box(x,y+.045,z,w+.02,.09,d+.02,oak,rot)
 obstacles.push([x,z,Math.max(w,d)*.58,y,top])
}
function panel(x:number,y:number,z:number,w:number,d:number,lamp=true){
 box(x,y+.46,z,w,.08,d,sky)
 for(const s of [-1,1]){
 box(x+s*w/2,y+.2,z,.17,.65,d+.2,concrete)
 box(x,y+.2,z+s*d/2,w,.65,.17,concrete)
 }
 for(let k=-1;k<=1;k++)box(x+k*w/4,y+.36,z,.045,.08,d,dark)
 if(lamp)lights.push(new T.Vector3(x,y-.8,z))
}
function track(x:number,z:number,y:number,len:number,along=false){
 box(x,y,z,along?.045:len,.07,along?len:.045,dark)
 for(let i=1;i<=4;i++){
 let offset=len*(i/5-.5),u=x+(along?0:offset),v=z+(along?offset:0)
 cyl(u,y-.26,v,.09,.24,dark);cyl(u,y-.27,v,.076,.015,glow)
 }
}
function atrium(){
 // A continuous descending helicoid from the west landing to the return hall.
 for(let i=0;i<192;i++){
 const a=tau*i/192,b=tau*(i+1)/192
 function p(t:number,r:number,y:number){return [-Math.cos(t)*r,y,-Math.sin(t)*r]}
 const y=-4*i/192,v=-4*(i+1)/192
 function strip(r:number,s:number,h:number,k:number,m:T.Material){
 quad(m,...p(a,r,y+h),...p(b,r,v+h),...p(b,s,v+k),...p(a,s,y+k))
 }
 strip(5.85,8.85,0,0,stone);
 if(i<181){
 quad(concrete,...p(a,8.85,-4.2),...p(b,8.85,-4.2),...p(b,8.85,v),...p(a,8.85,y))
 }
 quad(stone,...p(a,5.9,-4.03),...p(b,5.9,-4.03),...p(b,9,-4.03),...p(a,9,-4.03))
 strip(5.85,8.85,-.22,-.22,concrete)
 for(const r of [5.82,6.04])strip(r,r,-.22,.92,concrete)
 strip(5.8,6.07,.929,.929,oak);strip(6.07,6.07,.865,.93,oak);strip(5.8,5.8,.865,.93,oak)
 function border(t:number){return Math.min(W/Math.abs(Math.cos(t)),D/Math.abs(Math.sin(t)))}
 quad(stone,...p(a,8.84,0),...p(b,8.84,0),...p(b,border(b),0),...p(a,border(a),0))
 if(i>10){
 quad(concrete,...p(a,8.84,y-.16),...p(b,8.84,v-.16),...p(b,8.84,.93),...p(a,8.84,.93))
 quad(concrete,...p(a,9.04,0),...p(b,9.04,0),...p(b,9.04,.93),...p(a,9.04,.93))
 quad(oak,...p(a,8.81,.94),...p(b,8.81,.94),...p(b,9.07,.94),...p(a,9.07,.94))
 }
 }
 box(0,-.17,-13.3,4,.34,.3,stone);box(-7.35,-1.56,0,3.1,4.95,.16,concrete);box(-7.35,.93,0,3.12,.06,.18,oak)
 cyl(0,-4.32,0,5.93,.32,stone)
 box(-9,-4.17,1.49,.5,.34,3,stone);box(0,-3.93,0,6.16,.22,6.16,dark)
 for(let i=0;i<8;i++){
 // Plan 87 pairs the inner piers either side of each axis, leaving the diagonals open to the light scoops.
 const a=(i>>1)*P/2+(i%2?.253:-.253),x=4.64*Math.cos(a),z=4.64*Math.sin(a)
 pillar(x,z,-4,7.3,.52,1.04,a)
 const side=Math.abs(x)>Math.abs(z)
 beam(x,z,Math.sign(x)*(side?9.8:6.6),Math.sign(z)*(side?6.6:9.8),5.05,.85,.5,concrete)
 }
 atriumRoof()
 box(0,-4.04,0,6.1,.42,6.1,dark)
 const reflector=new Reflector(new T.PlaneGeometry(6.08,6.08),{color:0x382e26,textureWidth:512,textureHeight:512,clipBias:.003})
 reflector.rotation.x=-P/2;reflector.position.y=-3.818;scene.add(reflector);reflector.name='oil'
 box(0,-3.824,0,6.08,.005,6.08,dark)
 for(const s of [-1,1]){
 for(let j=-1;j<=1;j++){track(s*10,7*j,5.49,6,true);track(7*j,s*10,5.49,6)}
 for(let k=0;k<6;k++){const x=8.4+k*.95,short=s<0?Math.max(0,x-W+PORTAL):0;box(s*x,5.68,-short/2,.07,.14,26-short,dark);box(0,5.68,s*(8.4+k*.95),16.4,.14,.07,dark)}
 for(const k of [-1,1]){
 pillar(s*9.8,k*6.6,0,5.8,.55,1.15)
 pillar(s*6.6,k*9.8,0,5.8,1.15,.55)
 }
 clad(0,s*W,s>0?-D:5.2,s>0?D-4:D-PORTAL,s,5.9)
 }
 clad(1,D,5.6,W-4,1,5.9);clad(1,D,-W+PORTAL,X(775),1,5.9);clad(1,-D,9.6,W,-1,5.9)
 for(const s of [-1,1]){
 wall(s>0?-W+PORTAL:-W,s*D,-2.46,s*D);wall(2.46,s*D,s===1?W-4:W,s*D)
 beam(-2.46,s*D,2.46,s*D,3,2.8,.45,concrete)
 wall(s*W,-D,s*W,-1.7)
 wall(s*W,1.7,s*W,s===1?D-4:D-PORTAL)
 beam(s*W,-1.7,s*W,1.7,3,2.8,.4,concrete)
 }
 wall(W,-1.7,W,1.7)
 // The two northern corners are cut as on plan 87: solid towards the tower, glazed between piers on the other side.
 wall(W-PORTAL,-D,W,-D+PORTAL)
 beam(-W+PORTAL,-D,-W,-D+PORTAL,3.5,2.3,.4,concrete);beam(-W+PORTAL,-D,-W,-D+PORTAL,0,3.5,.05,pane,true)
 for(const t of [.09,.36,.64,.91])box(-W+PORTAL*(1-t),1.75,-D+PORTAL*t,t>.3&&t<.7?.09:.7,3.5,t>.3&&t<.7?.14:.6,t>.3&&t<.7?dark:concrete,-P/4)
 flush()
}
// Four concrete scoops on the diagonals, glazed on their outer faces, around a flat central slab.
const A=2.75,T0=4.1,T1=8.6,RISE=5.1,q=Math.SQRT1_2
const arm=(i:number,r:number,w:number)=>{const c=Math.cos(i*P/2+P/4),n=Math.sin(i*P/2+P/4);return [r*c-w*n,r*n+w*c] as const}
function slab(outline:(readonly [number,number])[],y:number,h:number,m:T.Material,hole?:(readonly [number,number])[]){
 const shape=new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b)))
 if(hole)shape.holes.push(new T.Path(hole.map(([a,b])=>new T.Vector2(a,b))))
 submit(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(P/2).translate(0,y+h,0),m)
}
function atriumRoof(){
 const hole=[0,1,2,3].flatMap(i=>[arm(i,T0,-A),arm(i,T1,-A),arm(i,T1,A),arm(i,T0,A)])
 const square=[[-W,-D],[W,-D],[W,D],[-W+PORTAL,D],[-W,D-PORTAL]] as const
 slab([...square],5.82,.14,dark,hole);slab([...square],5.96,.2,concrete,hole)
 hole.forEach((a,i)=>{const b=hole[(i+1)%hole.length];beam(...a,...b,5.3,2.1,.3,concrete)})
 slab([0,1,2,3].flatMap(i=>[arm(i,T0,-A),arm(i,T0,A)]),7.3,.3,concrete)
 for(let i=0;i<4;i++){
 const at=(k:number,out=0)=>{const a=k*P/36;return [T0+(T1-T0)*(1-Math.cos(a))-out*Math.cos(a),7.3+RISE*Math.sin(a)+out*Math.sin(a)]}
 const p=(r:number,w:number,y:number)=>{const [x,z]=arm(i,r,w);return [x,y,z]}
 for(let k=0;k<18;k++){
 const [r,y]=at(k),[t,v]=at(k+1),[ro,yo]=at(k,.16),[to,vo]=at(k+1,.16)
 quad(concrete,...p(r,-A,y),...p(r,A,y),...p(t,A,v),...p(t,-A,v))
 quad(zinc,...p(ro,-A,yo),...p(ro,A,yo),...p(to,A,vo),...p(to,-A,vo))
 for(const w of [-A,A])for(const o of [0,Math.sign(w)*.22])quad(concrete,...p(r,w+o,7.3),...p(t,w+o,7.3),...p(t,w+o,v),...p(r,w+o,y))
 }
 const top=7.3+RISE
 quad(sky,...p(T1-.08,-A,7.4),...p(T1-.08,A,7.4),...p(T1-.08,A,top),...p(T1-.08,-A,top))
 quad(pane,...p(T1,-A,7.4),...p(T1,A,7.4),...p(T1,A,top),...p(T1,-A,top))
 const bar=(r:number,w:number,y:number,ww:number,h:number,m=dark,d=.09)=>{const [x,z]=arm(i,r,w);box(x,y,z,d,h,ww,m,i*P/2+P/4)}
 for(const r of [T1-.13,T1+.05]){for(const w of [-.92,.92])bar(r,w,7.35+RISE/2,.07,RISE);for(let k=1;k<4;k++)bar(r,0,7.4+k*RISE/4,2*A,.07)}
 bar(T1-.1,0,top+.14,2*A+.6,.34,concrete,.5)
 for(const w of [-1,1])bar(T1-.05,w*(A+.14),7.3+RISE/2,.32,RISE,concrete,.36)
 lights.push(new T.Vector3(...p(7.2,0,9)))
 }
}
// Fixed glazing with dark edges.
function screen(x:number,z:number,u:number,v:number,y:number,top:number){
 beam(x,z,u,v,y,top-y,.03,glass,true)
 for(const h of [y,top-.07])beam(x,z,u,v,h,.07,.12,dark)
 const n=Math.ceil(Math.hypot(u-x,v-z)/1.2);for(let k=0;k<=n;k++)box(x+(u-x)*k/n,(y+top)/2,z+(v-z)*k/n,.07,top-y,.07,dark)
}
// Rubble cladding with a concrete cap. axis 0: plane x=fixed, axis 1: plane z=fixed.
function clad(axis:number,fixed:number,a:number,b:number,out:number,top:number,low=-4.25){
 const f=fixed+out*.23,line=(y:number,h:number,d:number,m:T.Material)=>axis?beam(a,f,b,f,y,h,d,m):beam(f,a,f,b,y,h,d,m)
 line(low,top-.62-low,.14,rubble);line(top-.62,.68,.2,concrete)
}
// Long gallery: dark coffered centre between two quarter-vault light coves with clerestory glazing.
function vaults({id,x,z,r,b,y}:Cell){
 // Plan 87 draws the dark centre slightly off the room axis.
 const u=X(({'2':802,'3':678.5,'4':554,'6':368} as Record<string,number>)[id]),v=(z+b)/2,d=b-z,ci=2.45,ry=2.35,base=y+3.9
 box(u,base+.12,v,2*ci+.2,.24,d,dark);box(u,base+.28,v,2*ci+.3,.1,d,concrete)
 for(let k=0;k<d/1.5-.5;k++)box(u,base-.1,z+.75+k*1.5,2*ci,.2,.08,dark)
 for(const k of [-1,0,1])box(u+k*1.25,base-.1,v,.08,.2,d,dark)
 for(const s of [-1,1]){
 const e=s<0?x:r,rx=Math.abs(e-u)-ci
 box(u+s*ci,base-.2,v,.3,1.1,d,concrete)
 const at=(k:number,out=0)=>{const a=k*P/28;return [u+s*(ci+rx*(1-Math.cos(a))-out*Math.cos(a)),base+ry*Math.sin(a)+out*Math.sin(a)]}
 for(let k=0;k<14;k++){
 const [p,h]=at(k),[t,w]=at(k+1),[po,ho]=at(k,.14),[to,wo]=at(k+1,.14)
 quad(white,p,h,z,p,h,b,t,w,b,t,w,z);quad(zinc,po,ho,z,po,ho,b,to,wo,b,to,wo,z)
 for(const g of [z,b,z-.18,b+.18])quad(concrete,p,base,g,t,base,g,t,w,g,p,h,g)
 }
 const lo=y+4.3,hi=base+ry
 quad(sky,e-s*.06,lo,z,e-s*.06,lo,b,e-s*.06,hi,b,e-s*.06,hi,z);quad(pane,e+s*.06,lo,z,e+s*.06,lo,b,e+s*.06,hi,b,e+s*.06,hi,z)
 for(const o of [-.1,.1])for(let k=0;k<=d/1.3;k++)box(e+o,(lo+hi)/2,z+k*d/Math.floor(d/1.3),.06,hi-lo,.07,dark)
 box(e,hi+.06,v,.5,.22,d+.3,concrete)
 for(let k=0;k<3;k++)lights.push(new T.Vector3(u+s*(ci+rx*.45),y+4.3,z+d*(k+.5)/3))
 }
}
// Rounded stone bay closing a gallery axis, as drawn on plan 87.
function apse(u:number,z:number,sign:number,r:number,top:number,solid=false,side=false){
 for(let k=0;k<14;k++){
 const a=k*P/14,b=(k+1)*P/14,p=(t:number)=>side?[u+sign*r*Math.sin(t),z-r*Math.cos(t)] as const:[u-r*Math.cos(t),z+sign*r*Math.sin(t)] as const
 const [x,v]=p(a),[t,w]=p(b)
 quad(rubble,x,-4.25,v,t,-4.25,w,t,top-.5,w,x,top-.5,v);quad(concrete,x,top-.5,v,t,top-.5,w,t,top,w,x,top,v);quad(concrete,u,top,z,x,top,v,t,top,w,u,top,z)
 if(solid)wallLines.push([x,v,t,w,-4.2,top,.06])
 }
}
// Enterable half-round end: plaster inside, rubble outside, with floor and ceiling.
function niche({id,x,z,r,dx,dz,y}:(typeof ends)[number]){
 const own=cells.find(c=>c.id===id)!,hall=vaulted(own),top=hall?y+3.45:ceiling(own),p=(k:number,s=r)=>{const a=k*P/16,c=s*Math.cos(a),n=s*Math.sin(a);return [x+dx*n-dz*c,z+dz*n-dx*c] as const}
 for(let k=0;k<16;k++){
 const [a,b]=p(k),[c,d]=p(k+1),[e,f]=p(k,r-.03),[g,h]=p(k+1,r-.03)
 quad(white,a,y,b,c,y,d,c,top,d,a,top,b);quad(oak,e,y,f,g,y,h,g,y+.11,h,e,y+.11,f)
 quad(hall?carpet:stone,x,y,z,a,y,b,c,y,d,x,y,z);quad(dark,x,top,z,a,top,b,c,top,d,x,top,z)
 const [i,j]=p(k,r+.08),[l,m]=p(k+1,r+.08);wallLines.push([i,j,l,m,y,top,.08])
 }
 apse(x,z,dx||dz,r+.3,top+.08,false,!!dx)
}
function wall(x:number,z:number,u:number,v:number,y=0,h=5.8,m=white){
 beam(x,z,u,v,y,h,.32,m,true);beam(x,z,u,v,y,.11,.37,oak)
 beam(x,z,u,v,y+h-.75,.75,.41,concrete)
}
// Cladding runs past a free outer corner so the plaster behind it stays covered.
function corner(edge:number,end:number,dir:number,vert:number,f:number,out:number){
 const t=end+dir*.15,g=f+out*.25,[x,z]=vert?[g,t]:[t,g]
 return Math.abs(edge-end)<1e-6&&!cells.some(c=>x>c.x&&x<c.r&&z>c.z&&z<c.b)&&!ends.some(e=>Math.hypot(x-e.x,z-e.z)<e.r+.1)?.3:0
}
function galleries(){
 for(const [idx,c] of cells.entries()){
 const {x,z,r,b,y,id}=c,w=r-x,d=b-z,u=x+w/2,v=z+d/2,top=ceiling(c)
 const pt=(a:number,t:number)=>[a,elevation(c,a,t),t]
 if(id==='5')slab([[x,z],at(gate[0]),at(gate[1]),[r,b],[x,b]],y-.1,.1,stone)
 else quad(vaulted(c)||/^7$|cinema|library/.test(id)?carpet:stone,...pt(x,z),...pt(x,b),...pt(r,b),...pt(r,z))
 for(const [vert,f,l,h,low,j,high] of edgeWalls)if(j===idx){
 const coords:[number,number,number,number]=vert?[f,l,f,h]:[l,f,h,f]
 wall(...coords,low-.05,high-low+.05,id==='link'?concrete:white)
 }
 for(const [vert,f,l,h,j,o] of openings)if(j===idx){
 const from=ceiling(cells[o])-.12,to=wallTop(c,!!vert)
 if(to>from)beam(...(vert?[f,l,f,h]:[l,f,h,f]) as [number,number,number,number],from,to-from,.34,concrete)
 }
 for(const [vert,f,l,h,j,out] of skins)if(j===idx)clad(vert?0:1,f,l-corner(vert?z:x,l,-1,vert,f,out),h+corner(vert?b:r,h,1,vert,f,out),out,wallTop(c,!!vert)+.02,/cafe|library|books|cinema/.test(id)?-.35:-4.25)
 // Gallery 4 walls stand above the lower end of this ramp; close the gap beneath them.
 if(id==='link'&&c.r===X(533))for(const t of [z,b])beam(X(502),t,r,t,y-.05,.75,.3,concrete)
 if(id==='2')beam(x,Z(546),X(782),Z(546),-.45,.47,.3,concrete)
 if(id==='6'){
 // Gallery 7 falls below the floor of gallery 6: foundation, and plaster on the ramp side.
 beam(r,z,r,b,-3.5,1.15,.3,concrete);beam(r+.19,z,r+.19,b,-3.5,4.5,.04,white);beam(X(388),b,r,b,-2.6,.3,.3,concrete)
 }
 if(id==='3'){
 // Gallery 3 walls likewise: along the long ramp and above the lower north room.
 beam(x,Z(577),x,Z(702),-1.12,.62,.3,concrete);beam(x,Z(546),r,Z(546),-1.65,1.15,.3,concrete)
 // Plaster on the room side, from its own lower floor.
 const face=(a:number,e:number,top:number)=>{beam(X(a),Z(546)-.2,X(e),Z(546)-.2,-1.65,top+1.65,.06,white);beam(X(a),Z(546)-.22,X(e),Z(546)-.22,-1.65,.17,.07,oak)}
 face(628,660,2.2);face(690,723,2.2);face(660,690,-.5)
 screen(X(660),Z(546),X(690),Z(546),-.5,2.4);screen(x,Z(683),x,Z(693),-.5,2.4)
 for(const t of [546,577]){screen(X(732),Z(t),X(742),Z(t),-.5,1.9);beam(X(732),Z(t),X(742),Z(t),1.9,1.08,.34,concrete);beam(X(732),Z(t),X(742),Z(t),-4.25,3.75,.34,concrete)}
 beam(X(660),Z(546),X(690),Z(546),2.4,.4,.3,concrete);beam(x,Z(683),x,Z(693),2.4,.55,.3,concrete)
 }
 if(id==='return'||id==='9')box(u,-.19,v,w,.36,d,concrete)
 else if(id==='5'){
 // Plan 87: beams on a three-by-three bay grid, eight perimeter piers, four roof lights over the central bay.
 const cx=X(394),cz=Z(654),h=1.7
 slab([[x,z],at(gate[0]),at(gate[1]),[r,b],[x,b]],top-.14,.3,concrete,[[cx-h,cz-h],[cx+h,cz-h],[cx+h,cz+h],[cx-h,cz+h]])
 for(const i of [-1,1])for(const j of [-1,1])panel(cx+i*.9,top,cz+j*.9,1.5,1.5,false)
 // One lamp well below the beams: four level with them raked the board relief into stripes and bleached the walls.
 lights.push(new T.Vector3(cx,top-1.9,cz))
 box(cx,top-.02,cz,.36,.6,2*h,concrete);box(cx,top-.02,cz,2*h,.6,.36,concrete)
 for(const k of [378,410])box(X(k),top-.4,v,.46,.8,d,concrete)
 for(const k of [638,670])box(u,top-.4,Z(k),w,.8,.46,concrete)
 for(const p of [[378,612],[410,612],[350,638],[436.5,638],[350,670],[436.5,670],[378,698.5],[410,698.5]] as [number,number][])pillar(...at(p),y,top)
 }else if(vaulted(c)){vaults(c)
 for(const p of ({'2':[[780,396],[824,396],[780,541],[824,541]],'3':[[656,581],[701,581],[656,731],[701,731]],'4':[[531,706],[577.5,706],[531,859],[577.5,859]],'6':[[345,363],[391,363],[345,508],[391,508]]} as Record<string,number[][]>)[id] as [number,number][])pillar(...at(p),y,y+3.9,.4,.7)
 }else{
 const gap=!/^[78]$|^bay(5-.[ab]|[34]-n|2-s|8-[wab]|9-[ab])$|cafe|library|books/.test(id)?0:Math.min(3,w*.42)
 if(gap){
 // A lamp this close would bleach the small alcoves; the room lights reach them.
 panel(u,top,v,gap,d*.7,!/^bay|^[78]$/.test(id))
 for(const s of [-1,1]){
 box(u+s*(w+gap)/4,top,v,(w-gap)/2,.28,d,concrete)
 box(u,top,v+s*d*.425,gap,.28,d*.15,concrete)
 }
 }else{box(u,top,v,w,.34,d,dark);if(id!=='cinema')box(u,top+.2,v,w,.1,d,concrete)}
 }
 if(id!=='return'){
 const t=vaulted(c)?y+3.28:top-.48
 for(const s of id.startsWith('bay')?[0]:[-1,1])track(u+s*(vaulted(c)?2.7:w*.31),v,t,d*.93,true)
 }
 if(id==='9')for(const s of [-1,1])beam(x,v+s*d*.34,r,v+s*d*.34,top-.5,.58,.36,concrete)
 if(id==='cafe'||id==='library'||id==='books'){
 for(let j=0;j<3;j++){
 let a=x+1.3+j*2.35
 if(id!=='cafe'){
 box(a,y+1.1,z+.41,2.2,2.2,.46,oak)
 for(let row=0;row<5;row++)for(let k=0;k<24;k++){
 const h=.23+.13*Math.abs(Math.sin(k*57+row))
 box(a-1+k*.086,y+.1+row*.416+h/2,z+.68,.078,h,.22,[cloth,dark,white,oak][(k*7+row)%4])
 }
 }
 }
 if(id==='cafe'){
 for(let j=0;j<3;j++){
 box(x+3.4+j*2.1,1.2,z+.23,1.9,2.17,.09,dark)
 box(x+3.4+j*2.1,1.2,z+.32,1.78,2.07,.06,oak)
 for(let row=0;row<5;row++){
 box(x+3.4+j*2.1,.29+.39*row,z+.42,1.8,.045,.31,dark)
 for(let k=0;k<8;k++)cyl(x+2.67+j*2.1+k*.2,.32+.39*row,z+.46,.058,.095,white)
 }
 }
 }
 if(id==='library'){
 const a=x+1.4
 box(a,y+.78,v,1.3,.09,5.4,oak)
 for(const j of [-2,0,2])box(a,y+.39,v+j,1,.76,.14,dark)
 wallLines.push([a,v-2.7,a,v+2.7,0,.8,.66])
 }
 for(const s of [-1,1]){
 if(id!=="cafe")continue
 // Clear of the plan's axis from the atrium to the terrace.
 const a=X(s<0?612:666),v=Z(s<0?271:273)
 box(a,y+.75,v,2,.09,1,oak)
 for(const k of [-1,1]){
 box(a+k*.83,y+.36,v,.09,.72,.76,dark)
 box(a,y+.46,v+k*.93,1.65,.1,.48,oak)
 box(a,y+.24,v+k*.93,1.5,.45,.28,dark)
 }
 obstacles.push([a,v,1.3,y,y+1])
 }
 }
 if(/^\d/.test(id)){
 const face=id==='6'?1:-1
 const wallZ=face>0?b:z,signZ=wallZ-.19*face
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#12100e';ctx.font='500 328px Arial';ctx.textAlign='center'
 ctx.fillText('0'+id,256,320);ctx.font='42px Arial';ctx.fillText('T M o C A    /    گالری',256,410)
 const label=new T.Mesh(new T.PlaneGeometry(1.35,1.35),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true}))
 const sign=({'5':[X(394),signZ,0],'7':[x+.21,v,P/2],'8':[r-.19,Z(404),-P/2],'9':[X(520),b-.19,P]} as Record<string,number[]>)[id]??[x+1,signZ,face>0?P:0]
 label.position.set(sign[0],elevation(c,sign[0],sign[1])+1.72,sign[1]);label.rotation.y=sign[2]
 scene.add(label)
 if(['2','3','4','5','6'].includes(id)){
 const a=r-1.6
 const t=id==='5'?Z(654):v
 box(a,y+.4,t,1,.12,3,oak)
 box(a,y+.18,t,.62,.36,2.6,dark)
 for(const k of [-1,1])box(a+k*.38,y+.51,t,.12,.1,3,oak)
 wallLines.push([a,t-1.5,a,t+1.5,y,y+.55,.52])
 }
 }
 if(id==='cinema'){
 box(u,y+2.35,z+.27,8.5,3.85,.21,dark);box(u,y+2.35,z+.4,8.2,3.55,.09,white)
 for(let i=-9;i<=9;i++)if(Math.abs(i)>1)for(let k=0;k<5;k++){
 const a=i*.87,t=v-1.6+k*1.1
 box(a,y+.43,t,.76,.19,.57,cloth);box(a,y+.72,t+.24,.77,.94,.18,cloth);box(a,y+.2,t,.4,.4,.35,dark)
 obstacles.push([a,t,.38,y,y+1.2])
 }
 }
 // Rooms of one gallery, with the ramps before them, share a zone and its draw calls.
 const next=cells[idx+1]
 if(!next||id!=='link'&&room(next.id)!==room(id))flush()
 }
}
let seed=17
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function tree(x:number,y:number,z:number){
 cyl(x,y,z,.22,4.8,dark,.095);obstacles.push([x,z,.24,y,y+5])
 const pts:number[]=[],colors:number[]=[]
 for(let i=0;i<18;i++){
 const a=rand()*tau,r=rand()*2.13,h=3.8+rand()*2.6-r*.35
 const base=new T.Vector3(x,y+2.35,z),tip=new T.Vector3(x+r*Math.cos(a),y+h,z+r*Math.sin(a))
 const branch=tip.clone().sub(base),mid=base.lerp(tip,.5)
 submit(new T.CylinderGeometry(.025,.092,branch.length(),7).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),branch.normalize())).translate(mid.x,mid.y,mid.z),dark)
 for(let j=0;j<(software?40:175);j++){
 const u=tip.x+rand()*2-1,v=tip.y+rand()*1.7-.85,w=tip.z+rand()*2-1
 const k=.48+rand()*.8,sz=(.06+rand()*.18)*(software?2:1)
 const t=rand()*tau;pts.push(u-sz*Math.cos(t),v,w+sz*Math.sin(t),u+sz*Math.cos(t),v+rand()*.1,w-sz*Math.sin(t),u,v+sz,w)
 for(let c=0;c<3;c++)colors.push(k,k,k*(.5+rand()*.5))
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pts.length/3*2),2));g.computeVertexNormals()
 submit(g,leaves);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}
// Closed volume beside the court for a wing that is drawn on plan 87 but not enterable here.
function wing(u:number,v:number,r:number,b:number,top:number){
 const [x,z]=at([u,v]),[w,d]=at([r,b]),cx=(x+w)/2,cz=(z+d)/2
 box(cx,(top-.62-4.25)/2,cz,w-x,top-.62+4.25,d-z,rubble);box(cx,top-.31,cz,w-x+.08,.62,d-z+.08,concrete)
 for(const [a,e,f,g] of [[x,z,w,z],[w,z,w,d],[w,d,x,d],[x,d,x,z]])wallLines.push([a,e,f,g,-4.2,top,.06])
}
// Quarter-round roof light: tall glazed face on the side given by sign, zinc back.
function scoop(u:number,v:number,w:number,d:number,y:number,h:number,sign:number){
 const [x,z]=at([u,v]),p=(k:number)=>[x+sign*(w/2-w*Math.sin(k*P/24)),y+h*Math.cos(k*P/24)] as const
 for(let k=0;k<12;k++){
 const [a,e]=p(k),[f,g]=p(k+1)
 quad(zinc,a,e,z-d/2,a,e,z+d/2,f,g,z+d/2,f,g,z-d/2)
 for(const s of [-1,1])quad(concrete,a,y,z+s*d/2,f,y,z+s*d/2,f,g,z+s*d/2,a,e,z+s*d/2)
 }
 const e=x+sign*w/2
 box(e,y+h/2,z,.06,h,d,pane);box(e,y+h-.1,z,.3,.24,d+.1,concrete)
 for(const s of [-1,1])box(e,y+h/2,z+s*(d/2-.1),.3,h,.24,concrete)
}
function stairs({a,b,d,top,n,r}:Flight){
 const [x,z]=at(a),[u,v]=at(b)
 // The first slab is the nosing, flush with the terrace above.
 for(let k=-1;k<n-1;k++){
 const o=(k+.5)*tread,y=top-(k+1)*r,low=top-n*r-.1
 beam(x+d[0]*o,z+d[1]*o,u+d[0]*o,v+d[1]*o,low,y-low,tread,kerb)
 }
}
function planter(u:number,v:number,r:number,b:number,y:number,trees:[number,number][]=[]){
 const [x,z]=at([u,v]),[w,d]=at([r,b])
 for(const s of [z,d])beam(x,s,w,s,y-.1,.4,.2,concrete,true)
 for(const s of [x,w])beam(s,z,s,d,y-.1,.4,.2,concrete,true)
 box((x+w)/2,y+.12,(z+d)/2,w-x,.2,d-z,grass)
 for(let k=0;k<(w-x)*(d-z)*1.4;k++){
 const s=.28+rand()*.3,g=new T.IcosahedronGeometry(s,1).scale(1,.75,1)
 submit(g.translate(x+.3+rand()*(w-x-.6),y+.3,z+.3+rand()*(d-z-.6)),shrub)
 }
 for(const t of trees){const [tx,tz]=at(t);tree(tx,y+.1,tz)}
}
// Glazed screen between two points with a clear opening in the middle.
function portal(x:number,z:number,u:number,v:number,y:number,door:number,top:number,post:number,gap:number){
 const a=Math.atan2(v-z,u-x),len=Math.hypot(u-x,v-z),p=(t:number)=>[x+Math.cos(a)*t,z+Math.sin(a)*t] as const
 for(const t of [post/2,len-post/2]){const [i,j]=p(t);box(i,(y-.5+top)/2,j,post,top-y+.5,.9,concrete,a);obstacles.push([i,j,post*.55,y-.5,top])}
 beam(...p(0),...p(len),door,top-door,.7,concrete)
 beam(...p(post),...p(len-post),door-.16,.16,.16,dark);beam(...p(post),...p(len-post),y+2.3,.07,.12,dark)
 beam(...p(post),...p(len-post),y+2.37,door-y-2.53,.03,glass)
 for(const [s,e] of [[post,(len-gap)/2],[(len+gap)/2,len-post]]){
 beam(...p(s),...p(e),y,2.3,.03,glass);wallLines.push([...p(s),...p(e),y,y+2.3,.04])
 for(const t of [s,e]){const [i,j]=p(t);box(i,y+1.15,j,.08,2.3,.14,dark,a)}
 }
}
function court(){
 outdoors=true
 ends.forEach(niche)
 // Roof lights over the gallery 5 alcoves, and the closed room north of them.
 for(const [u,v] of [[331,654],[331,718.5],[394,718.5],[456,718.5]])scoop(u,v,2.6,3.2,1.95,1.7,-1)
 scoop(551,655,3.6,3,2.8,1.8,1)
 wing(315,515,345,606,1.5);wing(440,297,471,356,.6);wing(822,366,878,391,3.5);wing(822,546,846,577,3.4)
 // Closed half of the round stair beside gallery 2.
 apse(X(846),Z(561.5),1,1.95,3.4,true,true)
 for(const [u,v,y] of [[458,404,1.3],[519,343,1.3],[519,404,1.3],[456,217,.7],[456,280,.7]])scoop(u,v,2.6,3.2,y,1.7,-1)
 scoop(800,594,3.6,3.2,3.7,1.8,1)
 for(const {y,p} of terraces)slab(p.map(at),y-.22,.22,paving)
 flights.forEach(stairs)
 for(const {y,p} of parapets)for(let i=1;i<p.length;i++){
 const [x,z]=at(p[i-1]),[u,v]=at(p[i]),h=Math.hypot(u-x,v-z),e=.225,dx=(u-x)/h*e,dz=(v-z)/h*e
 beam(x-dx,z-dz,u+dx,v+dz,y-.9,1.24,.45,rubble)
 beam(x-dx*1.2,z-dz*1.2,u+dx*1.2,v+dz*1.2,y+.33+i*.002,.11,.54,concrete)
 wallLines.push([x,z,u,v,y-.8,y+.44,.23])
 }
 // Basin: a deep concrete box whose corner points at the atrium portal.
 const [bx,bz]=at([basin.u,basin.v]),b=basin.half,low=level[2]-.1,rim=.42
 for(const s of [-1,1]){
 box(bx+s*(b-.2),(low+rim)/2,bz,.4,rim-low,2*b,concrete);box(bx,(low+rim)/2,bz+s*(b-.2),2*b-.8,rim-low,.4,concrete)
 box(bx+s*(b-.23),rim+.05,bz,.54,.12,2*b+.08,kerb);box(bx,rim+.05,bz+s*(b-.23),2*b-1,.12,.54,kerb)
 wallLines.push([bx+s*(b-.2),bz-b+.2,bx+s*(b-.2),bz+b-.2,low,rim+.1,.2],[bx-b+.2,bz+s*(b-.2),bx+b-.2,bz+s*(b-.2),low,rim+.1,.2])
 }
 box(bx,rim-.3,bz,2*b-.8,.04,2*b-.8,water)
 wing(503,297,535,326,1.1)
 scoop(426,530,3.2,3,1.2,1.7,1);scoop(609,562,3.4,3,3,1.9,1);scoop(650,530,4.6,3.2,3.1,2,-1)
 // Head of the court door to gallery 3's north room.
 beam(X(628),Z(533),X(628),Z(545),.75,2.23,.5,concrete)
 planter(543,334,563,353,level[1],[[553,343]]);planter(543,393,563,415,level[1],[[553,404]]);planter(599,303,620,346,level[1],[[610,325]])
 planter(701,430,747,508,level[1],[[724,450],[722,488]]);planter(727,510,748,541,level[1])
 planter(448,429,468,510,level[3],[[458,470]]);planter(570,583,592,633,level[3])
 planter(449,641,496,666,level[4],[[466,652]]);planter(386,554,411,601,level[4],[[398.5,578]])
 // Atrium corner portal. Paving replaces the hall floor outside the glass.
 slab([[-W,D-PORTAL],[-W+PORTAL,D],[-W,D]],-.188,.2,paving)
 portal(-W,D-PORTAL,-W+PORTAL,D,0,3.5,5.95,.75,2)
 // Gallery 5 corner door, glazed between two piers.
 const [g0,g1]=gate.map(at);portal(...g0,...g1,-1.8,.9,2.45,.42,1.7);scoop(424,630,2.2,2.4,2.5,1.7,1)
 // Restaurant terrace: glazed side with a door, low walls and tables.
 const tx=X(593);screen(tx,Z(210),tx,Z(240),0,2.5);screen(tx,Z(256),tx,Z(288),0,2.5)
 beam(tx,Z(210),tx,Z(288),2.5,2.1,.04,glass);beam(tx,Z(210),tx,Z(288),2.5,.1,.14,dark);beam(tx,Z(210),tx,Z(288),4.6,.74,.34,concrete)
 for(const [i,j,k,l] of [[540,202,593,202],[540,202,540,296],[540,296,593,296]])beam(X(i),Z(j),X(k),Z(l),-.3,1.25,.24,concrete,true)
 for(const j of [222,272]){const a=X(562),e=Z(j);cyl(a,0,e,.06,.72,dark);cyl(a,.72,e,.55,.05,oak);for(const k of [-1,1])box(a+k*.95,.24,e,.5,.48,.5,dark);obstacles.push([a,e,1.15,0,.8])}
 // Café front: full-height glazing with one door to the upper terrace.
 const cz=Z(296),u=[594,612,630,646,658].map(X)
 beam(X(535),cz+.1,X(680),cz+.1,-4.25,4.24,.2,concrete)
 for(let i=0;i<5;i++)box(u[i],2.6,cz,i===0||i===4?.35:.12,5.2,.3,i===0||i===4?concrete:dark)
 beam(u[0],cz,u[4],cz,2.5,.1,.14,dark);beam(u[0],cz,u[4],cz,2.6,2.1,.04,glass);beam(u[0],cz,u[4],cz,4.6,.74,.42,concrete)
 for(const i of [0,1,3])beam(u[i],cz,u[i+1],cz,0,2.5,.04,glass,true)
 flush();outdoors=false
}
function exterior(){
 const q=Math.SQRT1_2
 function place(t:number,s:number){return [(t+s)*q,(t-s)*q] as const}
 // Closed triangular rooms either side of the lobby, and the round-ended tower at the atrium's far corner.
 for(const s of [-1,1]){
 const tri=[place(18.9,s*5.75),place(22.35,s*9.3),place(25,s*5.75)]
 slab(tri,-.1,4.4,rubble);slab(tri,4.3,.7,concrete)
 for(let i=0;i<2;i++)wallLines.push([...tri[i],...tri[i+1],0,5,.1])
 }
 box(14.5,1.7,-14.1,2.7,11.5,2.2,concrete,-P/4);cyl(15.3,-4.1,-14.9,1.35,11.55,concrete)
 function block(t:number,s:number,y:number,w:number,h:number,d:number,m:T.Material){
 const [x,z]=place(t,s);box(x,y,z,w,h,d,m,-P/4)
 }
 for(const s of [-1,1]){
 beam(...place(15.95,s*2.85),...place(18.9,s*5.6),0,5,.36,concrete,true)
 beam(...place(18.9,s*5.6),...place(25,s*5.6),0,5,.46,concrete,true)
 beam(...place(25,s*5.6),...place(25,s*2.65),0,5,.55,concrete,true)
 for(let j=0;j<13;j++)block(24.65,s*(1.55+j*.086),1.46,.025,2.95,.065,dark)
 for(const h of [.12,2.55,2.96])block(24.61,s*2.08,h,1.12,.05,.06,dark)
 for(let j=0;j<9;j++){
 const t=25.15+j*.78
 block(t,s*2.7,.49,.07,.98,.07,dark)
 block(t,s*2.7,.99,.085,.075,.82,dark)
 block(t,s*2.7,.42,.045,.045,.82,dark)
 }
 wallLines.push([...place(25,s*2.7),...place(31.5,s*2.7),0,1,.04])
 block(24.8,s*2.09,1.56,1.12,3,.08,glass)
 wallLines.push([...place(24.8,s*1.52),...place(24.8,s*2.7),0,3,.06])
 for(let j=0;j<3;j++)block(24.72,s*(1.53+j*.56),1.6,.065,3.2,.13,dark)
 }
 for(let i=-6;i<=6;i++)block(25.35,i*.89,4.14,.006,1.8,.012,dark)
 block(25.34,0,3.2,11.8,.04,.05,dark)
 block(20.45,0,5.16,11.8,.46,10,concrete);block(25,0,4.08,11.7,1.92,.68,concrete)
 block(24.75,0,3.07,5.3,.18,.28,dark)
 track(14,14,4.72,3)
 for(let k=0;k<8;k++)block(17+k*.94,0,4.84,10,.1,.085,dark)
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=235
 const ctx=canvas.getContext('2d')!;ctx.font='bold 54px Arial';ctx.fillText('Tehran Museum of',60,100);ctx.fillText('Contemporary Art',60,164);ctx.font='bold 66px Tahoma';ctx.fillText('موزه هنرهای معاصر تهران',672,142)
 const sign=new T.Mesh(new T.PlaneGeometry(6.6,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true}))
 sign.position.set(17.94,4.04,17.94);sign.rotation.y=P/4;scene.add(sign)
 box(39,-.21,24,51,.38,92,paving);box(9.8,-.21,36,7.4,.38,45.8,paving)
 outdoors=true;box(0,-4.5,0,700,.4,700,grass);outdoors=false;box(182,-.24,0,336,.4,700,grass)
 box(43,.02,4,9,.08,34,grass)
 flush()
 for(const s of [-1,1]){
 block(37,s*10,.025,11.6,.12,22,grass)
 for(let i=0;i<8;i++){const [x,z]=place(28+i*3.1,s*(6.4+rand()*4));tree(x,.08,z)}
 }
 for(let i=0;i<8;i++){
 const x=39.8+rand()*6,z=rand()*32-12
 tree(x,0,z)
 }
 flush()
}
export const art=new T.Group()
export function build(){atrium();galleries();court();exterior();hang(art);scene.add(art);Object.assign(window,{maps:bake([stone,carpet],wallLines,obstacles),wallLines,obstacles})}
