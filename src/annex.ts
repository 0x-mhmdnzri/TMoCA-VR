import * as T from 'three'
// INTERPRETIVE_ARCHITECTURE. Three office levels below Gallery 9, asked for by the project owner. No public plan, photograph or
// description of the museum's offices was found (reports/LOWER_LEVEL_RECONSTRUCTION_REPORT.md), so their place, size, rooms and
// furniture are invented in the building's language: board-marked concrete, white plaster, oak and grey stone. Nothing here
// reproduces a real office, person, document or security arrangement. The menu can switch the whole layer off.
export const annex={on:true}
export const LEVELS=[-4,-7.6,-11.2,-14.8]               // the stair lobby beside Gallery 9, then levels −1 to −3
export const DOOR={x0:-15.85,x1:-14.75,z:-5.568,top:-1.85}
// Stair shaft: landing to the south, two flights of twelve risers, half landing to the north.
const S={x0:-17.6,x1:-13.8,z0:-13.6,z1:-5.78,land:-8.2,turn:-11.8,mid:-15.7}
// Office plate below level 0.
const PLATE={x0:-34,x1:-13.8,z0:-20,z1:0},HALL={z0:-8.2,z1:-5.8}
export const names:Record<string,[string,string]>={
 stair:['پلکان طبقات تفسیری','Stair to the interpretive levels'],
 annex1:['طبقهٔ ۱− · دفترهای اداری (تفسیری)','Level −1 · offices (interpretive)'],
 annex2:['طبقهٔ ۲− · تالار مطالعه (تفسیری)','Level −2 · reading room (interpretive)'],
 annex3:['طبقهٔ ۳− · فضای کارکنان (تفسیری)','Level −3 · staff spaces (interpretive)']
}
export const note:[string,string]=['این طبقه‌ها تفسیری‌اند: نقشهٔ فضاهای اداری موزه منتشر نشده و این چیدمان ساختگی است.','These levels are interpretive: the museum’s office plan is not public, and this layout is invented.']
// Rooms for the eye's adaptation in the light bake.
export const probes=[1,2,3].map(k=>({id:'annex'+k,x:PLATE.x0,r:PLATE.x1,z:PLATE.z0,b:PLATE.z1,y:LEVELS[k],dy:0,dx:0})).concat([{id:'stair',x:S.x0,r:S.x1,z:S.z0,b:S.z1,y:LEVELS[0],dy:0,dx:0}])
const inside=(x:number,z:number,a:{x0:number,x1:number,z0:number,z1:number})=>x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1
// Walkable height under (x, z) near y, or null.
export function annexFloor(x:number,z:number,y:number){
 if(!annex.on||y>LEVELS[0]+.7)return null
 const near=(h:number,id:string)=>Math.abs(h-y)<.65?{y:h,id}:null
 // Threshold under the door from Gallery 9.
 if(x>=DOOR.x0&&x<=DOOR.x1&&z>S.z1&&z<=DOOR.z+.03)return near(LEVELS[0],'stair')
 if(inside(x,z,{x0:S.x0,x1:S.x1,z0:S.z0,z1:S.z1})){
  const k=LEVELS.findIndex(L=>Math.abs(L-y)<1.95),id=(k:number)=>k?'annex'+k:'stair'
  if(z>=S.land){for(let i=0;i<4;i++){const r=near(LEVELS[i],id(i));if(r)return r}return null}
  if(z<S.turn){for(let i=0;i<3;i++){const r=near(LEVELS[i]-1.8,'stair');if(r)return r}return null}
  for(let i=0;i<3;i++){
   if(x<S.mid-.05){const r=near(LEVELS[i]-1.8*(S.land-z)/3.6,'stair');if(r)return r}
   else if(x>S.mid+.05){const r=near(LEVELS[i]-1.8-1.8*(z-S.turn)/3.6,'stair');if(r)return r}
  }
  // The lowest level has floor where a flight would go down.
  if(x<S.mid-.05)return near(LEVELS[3],'annex3')
  return null
 }
 if(inside(x,z,PLATE))for(let i=1;i<4;i++){const r=near(LEVELS[i],'annex'+i);if(r)return r}
 return null
}
type Mats={concrete:T.Material,white:T.Material,carpet:T.Material,stone:T.Material,oak:T.Material,steel:T.Material,dark:T.Material,cloth:T.Material,partition:T.Material,brass:T.Material,board:T.Material}
export type Api={box:(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,rot?:number)=>void,beam:(x:number,z:number,u:number,v:number,y:number,h:number,d:number,m:T.Material,solid?:boolean)=>void,
 submit:(g:T.BufferGeometry,m:T.Material)=>void,quad:(m:T.Material,...a:number[])=>void,flush:()=>T.Group,lamp:(x:number,y:number,z:number,dx?:number,dy?:number,dz?:number,kind?:number)=>void,
 toned:(run:()=>void,t?:number[])=>void,mats:Mats,walls:number[][],label:(x:number,y:number,z:number,rot:number,lines:string[],w:number,h:number)=>void}
type Room={x0:number,x1:number,z0:number,z1:number,use:string,door:number,glass?:boolean}
const H=3.0               // clear height under the suspended ceiling
export function raise(a:Api){
 const {box,beam,submit,lamp,mats:m}=a
 let seed=7
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const floorAt=(y:number,x0:number,x1:number,z0:number,z1:number,mat:T.Material)=>{a.quad(mat,x0,y,z0,x0,y,z1,x1,y,z1,x1,y,z0)}
 // Solid partition with a door gap: wall line from (x,z) to (u,v), opening centred at t along it.
 const partition=(x:number,z:number,u:number,v:number,y:number,door:number|null,mat:T.Material,thick=.12,top=H,into=1)=>{
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len,P=(t:number)=>[x+dx*t,z+dz*t]
  const spans=door===null?[[0,len]]:[[0,door-.5],[door+.5,len]]
  for(const [s,e] of spans)if(e-s>.02){const [p,q]=P(s),[r,w]=P(e);beam(p,q,r,w,y,top,thick,mat,true);skirt(p,q,r,w,y,thick)}
  if(door!==null){const [p,q]=P(door-.5),[r,w]=P(door+.5);beam(p,q,r,w,y+2.12,top-2.12,thick,mat);frame(P(door),dx,dz,y,thick,into)}
 }
 const skirt=(x:number,z:number,u:number,v:number,y:number,thick:number)=>beam(x,z,u,v,y,.08,thick+.024,m.dark)
 // Oak door frame, a leaf standing open against the wall, lever handles and three hinges.
 const frame=([cx,cz]:number[],dx:number,dz:number,y:number,thick:number,into=1)=>{
  const nx=-dz*into,nz=dx*into
  for(const s of [-1,1])beam(cx+dx*s*.5,cz+dz*s*.5,cx+dx*s*.53,cz+dz*s*.53,y,2.15,thick+.04,m.oak)
  beam(cx-dx*.53,cz-dz*.53,cx+dx*.53,cz+dz*.53,y+2.12,.06,thick+.04,m.oak)
  const hx=cx-dx*.47+nx*(thick/2+.02),hz=cz-dz*.47+nz*(thick/2+.02)
  beam(hx,hz,hx+nx*.9,hz+nz*.9,y+.01,2.08,.042,m.board,true)
  for(const k of [.25,1.05,1.85])box(hx,y+k,hz,.03,.12,.03,m.steel)
  const ex=hx+nx*.82,ez=hz+nz*.82
  for(const s of [-1,1]){box(ex+dx*s*.045,y+1.02,ez+dz*s*.045,.022,.022,.022,m.steel);box(ex+dx*s*.07+nx*.05,y+1.02,ez+dz*s*.07+nz*.05,Math.abs(nx)*.12+.02,.018,Math.abs(nz)*.12+.02,m.steel)}
 }
 // Glazed partition: aluminium frame, two panes 6 mm apart, a door in it.
 const glazed=(x:number,z:number,u:number,v:number,y:number,door:number,into=1)=>{
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len,P=(t:number)=>[x+dx*t,z+dz*t]
  for(const [s,e] of [[0,door-.5],[door+.5,len]])if(e-s>.05){
   const [p,q]=P(s),[r,w]=P(e);beam(p,q,r,w,y,.1,.1,m.steel,true);beam(p,q,r,w,y+H-.06,.06,.1,m.steel)
   for(const o of [-.006,.006])beam(p-dz*o,q+dx*o,r-dz*o,w+dx*o,y+.1,H-.16,.006,m.partition)
   a.walls.push([p,q,r,w,y,y+H,.06])
   for(let t=s;t<=e+.001;t+=Math.max(.9,(e-s)/Math.max(1,Math.round((e-s)/1.2)))){const [g,h]=P(Math.min(t,e));box(g,y+H/2,h,.05,H,.08,m.steel)}
  }
  const [p,q]=P(door-.5),[r,w]=P(door+.5);beam(p,q,r,w,y+2.12,H-2.12,.1,m.steel);frame(P(door),dx,dz,y,.1,into)
 }
 const desk=(x:number,y:number,z:number,rot:number)=>{
  const c=Math.cos(rot),s=Math.sin(rot),at=(u:number,v:number)=>[x+u*c-v*s,z+u*s+v*c] as const
  box(x,y+.735,z,1.6,.03,.8,m.board,rot)
  for(const u of [-.78,.78]){const [p,q]=at(u,0);box(p,y+.36,q,.03,.72,.76,m.white,rot)}
  {const [p,q]=at(0,.34);box(p,y+.5,q,1.5,.4,.02,m.white,rot)}
  {const [p,q]=at(.1,.18);box(p,y+1.0,q,.56,.34,.025,m.dark,rot);const [r,w]=at(.1,.24);box(r,y+.83,w,.06,.17,.04,m.dark,rot)}
  {const [p,q]=at(.05,-.12);box(p,y+.757,q,.44,.014,.14,m.dark,rot)}
  {const [p,q]=at(0,-.62);chair(p,y,q,rot)}
 }
 const chair=(x:number,y:number,z:number,rot:number)=>{
  const c=Math.cos(rot),s=Math.sin(rot)
  box(x,y+.46,z,.48,.07,.46,m.cloth,rot);box(x-s*-.24,y+.78,z+c*-.24,.46,.5,.05,m.cloth,rot)
  submit(new T.CylinderGeometry(.025,.03,.36,8).translate(x,y+.25,z),m.steel)
  for(let k=0;k<5;k++){const a=rot+k*Math.PI*.4;box(x+Math.sin(a)*.15,y+.05,z+Math.cos(a)*.15,.035,.035,.3,m.dark,-a)}
 }
 const table=(x:number,y:number,z:number,w:number,d:number,rot=0,seats=true)=>{
  const c=Math.cos(rot),s=Math.sin(rot),at=(u:number,v:number)=>[x+u*c-v*s,z+u*s+v*c] as const
  box(x,y+.735,z,w,.035,d,m.oak,rot)
  for(const u of [-w/2+.12,w/2-.12])for(const v of [-d/2+.12,d/2-.12]){const [p,q]=at(u,v);box(p,y+.36,q,.05,.72,.05,m.steel,rot)}
  if(seats)for(let u=-w/2+.5;u<w/2-.3;u+=.75)for(const v of [-1,1]){const [p,q]=at(u,v*(d/2+.32));chair(p,y,q,rot+(v>0?Math.PI:0))}
 }
 // Open shelving with books of mixed size and colour, none legible.
 const shelf=(x:number,y:number,z:number,len:number,rot:number,h=2.1)=>{
  const c=Math.cos(rot),s=Math.sin(rot),at=(u:number)=>[x+u*c,z+u*s] as const
  for(const u of [-len/2,len/2]){const [p,q]=at(u);box(p,y+h/2,q,.025,h,.34,m.oak,rot)}
  box(x-s*.16,y+h/2,z+c*.16,len,h,.012,m.oak,rot)
  for(let k=0;k<5;k++){
   const yy=y+.05+k*(h-.1)/4;box(x,yy,z,len,.025,.34,m.oak,rot)
   if(k===4)continue
   for(let u=-len/2+.04;u<len/2-.06;){
    const w=.02+.035*rand(),hh=.2+.13*rand(),gap=rand()<.08?.12:0,[p,q]=at(u+w/2)
    const tone=[[.55,.22,.16],[.2,.27,.38],[.72,.66,.52],[.24,.32,.24],[.82,.8,.74]][Math.floor(rand()*5)]
    a.toned(()=>box(p,yy+.0125+hh/2,q,w,hh,.22+.06*rand(),m.cloth,rot),tone)
    u+=w+.003+gap
   }
  }
 }
 const sofa=(x:number,y:number,z:number,w:number,rot:number)=>{
  const c=Math.cos(rot),s=Math.sin(rot)
  box(x,y+.22,z,w,.3,.85,m.cloth,rot);box(x-s*-.35,y+.55,z+c*-.35,w,.45,.18,m.cloth,rot)
  for(const u of [-1,1])box(x+c*u*(w/2-.08),y+.42,z+s*u*(w/2-.08),.16,.42,.85,m.cloth,rot)
 }
 const counter=(x0:number,x1:number,y:number,z:number,dir:number)=>{
  box((x0+x1)/2,y+.44,z,x1-x0,.88,.6,m.white);box((x0+x1)/2,y+.9,z,x1-x0+.02,.04,.62,m.stone)
  box(x0+.8,y+.905,z,.5,.03,.38,m.steel);box((x0+x1)/2,y+1.85,z-dir*.13,x1-x0,.7,.35,m.white)
  a.walls.push([x0,z,x1,z,y,y+1,.3])
 }
 // Suspended ceiling of 60 cm tiles on a light grid, with air grilles and downlights.
 const ceiling=(y:number,x0:number,x1:number,z0:number,z1:number,lights=true)=>{
  a.quad(m.white,x0,y+H,z0,x1,y+H,z0,x1,y+H,z1,x0,y+H,z1)
  for(let x=x0+.6;x<x1-.1;x+=.6)box(x,y+H-.006,(z0+z1)/2,.024,.012,z1-z0,m.steel)
  for(let z=z0+.6;z<z1-.1;z+=.6)box((x0+x1)/2,y+H-.006,z,x1-x0,.012,.024,m.steel)
  const nx=Math.max(1,Math.round((x1-x0)/2.8)),nz=Math.max(1,Math.round((z1-z0)/2.8))
  if(lights)for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)lamp(x0+(i+.5)*(x1-x0)/nx,y+H-.02,z0+(j+.5)*(z1-z0)/nz)
  box(x0+.9,y+H-.01,z0+.9,.6,.02,.6,m.dark)
 }
 const level=(k:number)=>{
  const y=LEVELS[k],rooms:Room[]=k===1?[
   {x0:-34,x1:-25.8,z0:-20,z1:-8.2,use:'open',door:-27},{x0:-25.8,x1:-17.6,z0:-20,z1:-8.2,use:'meeting',door:-19,glass:true},{x0:-17.6,x1:-13.8,z0:-20,z1:-13.6,use:'copy',door:-17.6},
   {x0:-34,x1:-27.5,z0:-5.8,z1:0,use:'office2',door:-28.5},{x0:-27.5,x1:-21,z0:-5.8,z1:0,use:'office2',door:-22},{x0:-21,x1:-17.6,z0:-5.8,z1:0,use:'office1',door:-18.6},{x0:-17.6,x1:-13.8,z0:-5.8,z1:0,use:'kitchen',door:-16.4}
  ]:k===2?[
   {x0:-34,x1:-17.6,z0:-20,z1:-8.2,use:'reading',door:-20,glass:true},{x0:-17.6,x1:-13.8,z0:-20,z1:-13.6,use:'stacks',door:-17.6},
   {x0:-34,x1:-27.5,z0:-5.8,z1:0,use:'meeting',door:-28.5,glass:true},{x0:-27.5,x1:-21,z0:-5.8,z1:0,use:'office2',door:-22},{x0:-21,x1:-17.6,z0:-5.8,z1:0,use:'office1',door:-18.6},{x0:-17.6,x1:-13.8,z0:-5.8,z1:0,use:'kitchen',door:-16.4}
  ]:[
   {x0:-34,x1:-25.8,z0:-20,z1:-8.2,use:'conference',door:-27,glass:true},{x0:-25.8,x1:-17.6,z0:-20,z1:-8.2,use:'lounge',door:-19},{x0:-17.6,x1:-13.8,z0:-20,z1:-13.6,use:'quiet',door:-17.6},
   {x0:-34,x1:-27.5,z0:-5.8,z1:0,use:'workshop',door:-28.5},{x0:-27.5,x1:-21,z0:-5.8,z1:0,use:'office2',door:-22},{x0:-21,x1:-17.6,z0:-5.8,z1:0,use:'office1',door:-18.6},{x0:-17.6,x1:-13.8,z0:-5.8,z1:0,use:'kitchen',door:-16.4}
  ]
  // Shell: board-marked concrete outside walls, floor slab, corridor in grey stone.
  const P=PLATE
  for(const [x,z,u,v] of [[P.x0,P.z0,P.x1,P.z0],[P.x1,P.z0,P.x1,S.z0],[P.x0,P.z1,P.x1,P.z1],[P.x0,P.z0,P.x0,P.z1],[P.x1,S.z1,P.x1,P.z1]] as number[][])beam(x,z,u,v,y,3.6,.3,m.concrete,true)
  box((P.x0+P.x1)/2,y-.15,(P.z0+P.z1)/2,P.x1-P.x0,.3,P.z1-P.z0,m.concrete)
  floorAt(y+.002,P.x0,S.x0,HALL.z0,HALL.z1,m.stone)
  ceiling(y,P.x0,S.x0,HALL.z0,HALL.z1)
  // Slab above the plate, outside the shaft.
  box((P.x0+S.x0)/2,y+3.45,(P.z0+P.z1)/2,S.x0-P.x0,.3,P.z1-P.z0,m.concrete);box((S.x0+P.x1)/2,y+3.45,(P.z0+S.z0)/2,P.x1-S.x0,.3,S.z0-P.z0,m.concrete);box((S.x0+P.x1)/2,y+3.45,(S.z1+P.z1)/2,P.x1-S.x0,.3,P.z1-S.z1,m.concrete)
  for(const r of rooms){
   const north=r.z1<=HALL.z0+.01,fixedZ=north?HALL.z0:HALL.z1
   floorAt(y+.002,r.x0,r.x1,r.z0,r.z1,r.use==='kitchen'||r.use==='workshop'||r.use==='copy'?m.stone:m.carpet)
   ceiling(y,r.x0,r.x1,r.z0,r.z1)
   const into=north?-1:1
   if(r.use==='copy'||r.use==='stacks'||r.use==='quiet')partition(r.x0,r.z0+.01,r.x0,r.z1,y,(r.z1-r.z0)/2,m.white,.12,H,-1)
   else if(r.glass)glazed(r.x0,fixedZ,r.x1,fixedZ,y,r.door-r.x0,into)
   else partition(r.x0,fixedZ,r.x1,fixedZ,y,r.door-r.x0,m.white,.12,H,into)
   if(r.x1<S.x0-.01)partition(r.x1,r.z0,r.x1,r.z1,y,null,m.white)
   furnish(r,y)
  }
  // Shaft wall on the plate side; the kitchen partition closes the landing to the south.
  beam(S.x0,S.z0,S.x0,HALL.z0,y,3.6,.25,m.concrete,true)
  a.label(-24,y+1.62,HALL.z0+.07,0,[note[0],note[1]],1.5,.32)
 }
 function furnish(r:Room,y:number){
  const w=r.x1-r.x0,d=r.z1-r.z0,cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2,north=r.z1<=HALL.z0+.01,away=north?-1:1
  if(r.use==='open')for(let i=0;i<2;i++)for(let j=0;j<4;j++)desk(r.x0+2.1+i*3.9,y,r.z0+2+j*2.6,j%2?0:Math.PI)
  if(r.use==='office1'){desk(cx,y,r.z1-1.4,Math.PI);shelf(r.x0+.25,y,cz,2.4,Math.PI/2,1.9)}
  if(r.use==='office2'){desk(cx-1.4,y,cz+away*-.9,north?0:Math.PI);desk(cx+1.4,y,cz+away*-.9,north?0:Math.PI);shelf(cx,y,north?r.z0+.25:r.z1-.25,3.6,0,1.9);sofa(r.x1-.8,y,north?r.z1-1.2:r.z0+1.4,1.4,-Math.PI/2)}
  if(r.use==='meeting'){table(cx,y,cz,Math.min(4.8,w-2.6),1.2);box(cx,y+1.55,north?r.z0+.06:r.z1-.06,2.2,1.2,.04,m.dark)}
  if(r.use==='conference'){table(cx,y,cz,1.4,Math.min(8,d-2.8),Math.PI/2);box(r.x0+.06,y+1.55,cz,.04,1.4,2.6,m.dark)}
  if(r.use==='reading'){
   for(const x of [-30.5,-24.6])for(const z of [-16.4,-12.1])table(x,y,z,4.2,1.3)
   for(let x=r.x0+1;x<r.x1-1.2;x+=2.05)shelf(x,y,r.z0+.25,1.95,0,2.4)
   for(let z=r.z0+1.5;z<r.z1-1.2;z+=2.05)shelf(r.x0+.25,y,z,1.95,Math.PI/2,2.4)
  }
  if(r.use==='stacks')for(let x=r.x0+.9;x<r.x1-.5;x+=1.3)for(const z of [cz-1.2,cz+1.2])shelf(x,y,z,2.2,Math.PI/2,2.25)
  if(r.use==='copy'){box(cx,y+.48,r.z0+.55,1.2,.96,.7,m.white);box(r.x1-.5,y+.45,cz,.7,.9,1.6,m.white);shelf(cx,y,r.z0+.25,2.4,0,1.2)}
  if(r.use==='kitchen'){counter(r.x0+.15,r.x1-.15,y,r.z1-.32,1);table(cx,y,cz-.6,1.6,.8)}
  if(r.use==='lounge'){sofa(cx-1.6,y,cz-2,2.2,0);sofa(cx-1.6,y,cz+2,2.2,Math.PI);sofa(cx+1.9,y,cz,1.6,-Math.PI/2);box(cx-1.6,y+.2,cz,1.2,.4,.7,m.oak);shelf(r.x1-.25,y,cz-3.5,2.4,Math.PI/2,1.4)}
  if(r.use==='quiet'){sofa(cx,y,r.z0+1,2,0);box(cx,y+.2,cz,.9,.4,.6,m.oak)}
  if(r.use==='workshop'){table(cx,y,cz,3,1.2,0,false);box(cx,y+.98,cz,3,.04,1.2,m.oak);shelf(r.x0+.25,y,cz,3.6,Math.PI/2,1.6)}
 }
 // Shaft: concrete walls, landings, flights with treads and risers, steel balustrade with an oak rail.
 const shaft=()=>{
  const top=LEVELS[0]+3.3
  for(const [x,z,u,v] of [[S.x0,S.z0,S.x1,S.z0],[S.x1,S.z0,S.x1,S.z1]] as number[][])beam(x,z,u,v,LEVELS[3],top-LEVELS[3],.25,m.concrete,true)
  beam(S.x0,S.z0,S.x0,S.z1,LEVELS[0]-.3,3.6,.25,m.concrete,true)
  for(let k=0;k<4;k++){
   const y=LEVELS[k]
   box((S.x0+S.x1)/2,y-.15,(S.land+S.z1)/2,S.x1-S.x0,.3,S.z1-S.land,m.concrete)
   floorAt(y+.003,S.x0,S.x1,S.land,S.z1,m.stone)
   lamp((S.x0+S.x1)/2,y+(k?3.25:3.25),(S.land+S.z1)/2-.2)
   if(k===3){floorAt(y+.003,S.x0,S.x1,S.z0,S.turn,m.stone);box((S.x0+S.mid)/2,y-.15,(S.turn+S.land)/2,S.mid-S.x0,.3,S.land-S.turn,m.concrete);floorAt(y+.003,S.x0,S.mid,S.turn,S.land,m.stone);continue}
   box((S.x0+S.x1)/2,y-1.95,(S.z0+S.turn)/2,S.x1-S.x0,.3,S.turn-S.z0,m.concrete);floorAt(y-1.797,S.x0,S.x1,S.z0,S.turn,m.stone)
   lamp((S.x0+S.x1)/2,y+1.45,S.z0+.6)
   for(const [x0,x1,from,dir] of [[S.x0,S.mid-.05,y,-1],[S.mid+.05,S.x1,y-1.8,1]] as number[][]){
    for(let i=0;i<12;i++){
     const zA=dir<0?S.land-i*.3:S.turn+i*.3,yy=from-(i+1)*.15
     box((x0+x1)/2,yy+.075-.02,zA+dir*.15,x1-x0,.04,.32,m.stone)
     box((x0+x1)/2,yy+.15,zA,x1-x0,.15,.02,m.concrete)
    }
    // Sloping slab under the flight.
    const g=new T.BoxGeometry(x1-x0,.2,Math.hypot(3.6,1.8)).rotateX(dir<0?-Math.atan2(1.8,3.6):Math.atan2(1.8,3.6)).translate((x0+x1)/2,from-.9-.2,(S.land+S.turn)/2);submit(g,m.concrete)
   }
   // Balustrade between the flights and round the well; rail 0.9 m above the pitch line.
   // y0 at the landing end, y1 at the turn.
   const railZ=[S.land,S.turn],rail=(y0:number,y1:number,x:number)=>{
    const len=Math.hypot(3.6,y0-y1),g=new T.CylinderGeometry(.022,.022,len,10).rotateX(Math.PI/2).rotateX(-Math.atan2(y0-y1,3.6)).translate(x,(y0+y1)/2+.9,(railZ[0]+railZ[1])/2);submit(g,m.oak)
    for(let t=0;t<=1.0001;t+=1/6){const yy=y0+(y1-y0)*t;box(x,yy+.45,railZ[0]+(railZ[1]-railZ[0])*t,.016,.9,.016,m.steel)}
   }
   rail(y,y-1.8,S.mid-.03);rail(y-3.6,y-1.8,S.mid+.03)
   a.walls.push([S.mid,S.land,S.mid,S.turn,y-3.7,y+.95,.06])
  }
  // Well guard at the lobby, where the first flight up would be.
  for(const x of [S.mid+.06,S.x1-.04]){box(x,LEVELS[0]+.5,(S.land+S.turn)/2,.02,1,S.land-S.turn,m.steel)}
  box((S.mid+S.x1)/2,LEVELS[0]+1,S.land,S.x1-S.mid,.05,.05,m.oak);a.walls.push([S.mid,S.land,S.x1,S.land,LEVELS[0]-.1,LEVELS[0]+1.05,.05])
  a.walls.push([S.x1-.04,S.land,S.x1-.04,S.turn,LEVELS[0]-.1,LEVELS[0]+1.05,.05])
  // Lobby: ceiling under the reading room above, the door from Gallery 9 with its lintel.
  box((S.x0+S.x1)/2,top+.15,(S.z0+S.z1)/2,S.x1-S.x0,.3,S.z1-S.z0,m.concrete)
  beam(DOOR.x0,DOOR.z,DOOR.x1,DOOR.z,DOOR.top,-.29-DOOR.top,.42,m.concrete)
  for(const x of [DOOR.x0,DOOR.x1])box(x,(LEVELS[0]+DOOR.top)/2,DOOR.z,.06,DOOR.top-LEVELS[0],.46,m.oak)
  floorAt(LEVELS[0]+.003,DOOR.x0,DOOR.x1,S.z1,DOOR.z,m.stone)
  a.label((S.x0+S.mid)/2,LEVELS[0]+1.62,-5.745,Math.PI,[note[0],note[1]],1.4,.3)
 }
 shaft()
 const groups:T.Group[]=[a.flush()]
 for(const k of [1,2,3]){level(k);groups.push(a.flush())}
 for(const g of groups){g.userData.interpretive=true;g.name='Interpretive level'}
 return groups
}
