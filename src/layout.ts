import {rooms,level} from './offices'
// Plan 87 rectified by prepare.py. Local X,Z in metres, origin at the oil pool.
export const unit=8.8,X=(u:number)=>(u-800)/unit,Z=(v:number)=>(v-250)/unit
export type Cell={id:string,x:number,z:number,r:number,b:number,y:number,dy:number,dx:number}
export const cells:Cell[]=[]
function add(id:string,u:number,v:number,r:number,b:number,y:number,dy=0,dx=0){
 cells.push({id,x:X(u),z:Z(v),r:X(r),b:Z(b),y,dy,dx})
}
// Gallery 2: passage from the atrium, vaulted hall, crossing, south room and the ramp down to gallery 3.
add('2',750,391,846,546,0)
add('bay2-e',775,366,822,391,0)
add('bay2-h',782,546,822,577,0)
add('bay2-s',750,577,846,611,0)
add('link',700,546,782,577,-.55,0,.55)
// Gallery 3: vaulted hall, crossing, rounded west turn and the ramps down to gallery 4.
add('3',628,577,723,735,-.55)
add('bay3-h',657,546,700,577,-.55)
add('link',628,546,657,577,-.67,0,.12)
add('bay3-w',596,546,628,577,-.67)
add('link',596,577,628,670,-.67,-.39)
// North room: level with the third court terrace and entered from there.
add('bay3-n',628,514,723,546,-1.595)
// Gallery 4: landing, short ramp, vaulted hall, crossing and north room.
add('bay4-l',596,670,628,702,-1.06)
add('link',575,670,596,702,-1.15,0,.09)
add('4',502,702,596,864,-1.15)
add('bay4-h',533,670,575,702,-1.15)
add('bay4-n',502,640,596,670,-1.15)
add('link',440,670,533,702,-1.8,0,.65)
add('5',347,608.4,440,702,-1.8)
// Gallery 5 niches (1, 2) and the alcoves reached through them (a, b), west and south.
add('bay5-w1',315,608.4,347,638,-1.8)
add('bay5-wa',315,638,347,670,-1.8)
add('bay5-w2',315,670,347,702,-1.8)
add('bay5-wb',315,702,347,735,-1.8)
add('bay5-s1',347,702,378,735,-1.8)
add('bay5-sa',378,702,410,735,-1.8)
add('bay5-s2',410,702,440,735,-1.8)
add('bay5-sb',440,702,472,735,-1.8)
add('link',347,546,380,608.4,-2.36,.56)
// Gallery 6, then gallery 7: the long ramp beside the court, entered from a rounded turn.
// The 1.64 m from gallery 6 to gallery 9 is spread evenly over the ramps drawn on the plan.
add('6',317,358,410,513,-2.36)
add('bay6-h',347,513,388,546,-2.36)
add('link',388,513,410,546,-2.36,0,-.155)
add('bay6-t',410,513,443,546,-2.515)
add('7',410,387,443,513,-3.355,.84)
add('bay7-l',410,358,443,387,-3.355)
add('link',443,358,473,387,-3.355,0,-.213)
// Gallery 8: centre, east arm and three alcoves.
add('8',473,358,503,421,-3.568)
add('bay8-w',443,387,473,421,-3.568)
add('bay8-e',503,358,535,387,-3.568)
add('bay8-a',503,327,535,358,-3.568)
add('bay8-b',503,387,535,421,-3.568)
add('link',473,325,503,358,-3.781,.213)
add('bay9-l',473,296,503,325,-3.781)
add('link',473,263,503,296,-4,.219)
// Gallery 9: the hall below the restaurant, and the western cross with its alcoves.
add('9',503,201,680,296,-4)
add('bay9-c',473,233,503,263,-4)
add('bay9-n',473,201,503,233,-4)
add('bay9-w',440,233,473,263,-4)
add('bay9-a',440,201,473,233,-4)
add('bay9-b',440,263,473,296,-4)
add('return',680,226,722,276,-4)
add('cafe',593,201,680,296,0)
add('library',540,100,624,201,0)
add('books',624,100,680,201,0)
add('cinema',680,48,884,132,0)
export const elevation=(c:Cell,x:number,z:number)=>c.y+c.dy*(z-c.z)/(c.b-c.z)+c.dx*(x-c.x)/(c.r-c.x)
// Chamfered corner of gallery 5 with the court door, in plan pixels.
export const gate:[number,number][]=[[419.9,608.4],[440,628.5]]
export const beyond=(c:Cell,x:number,z:number)=>c.id==='5'&&z-x<Z(gate[0][1])-X(gate[0][0])
// Neighbours separated by a wall although they share an edge. The first one named builds it.
// Proposed passage to the cinema. Both surfaces and navigation use these limits.
const run=.285,steps=24,foot=-13.85
export const passage={x:-11.65,left:-12.65,right:-10.65,door:Z(226),foot,steps,run,top:foot-steps*run}
const shut=new Set(['5/bay5-wa','5/bay5-sa','bay5-wa/bay5-w2','bay5-wb/bay5-s1','bay5-sa/bay5-s2','link/bay5-sb','4/link','bay4-n/link','3/link','link/bay3-n','2/link','link/bay2-s',
 '6/link','6/7','6/bay7-l','bay8-w/7','link/bay8-w','link/bay8-a','8/bay8-b','bay9-a/bay9-n','link/bay9-b','9/bay9-n','9/link'])
// Openings narrower than the shared edge, in plan pixels. The first one named builds the remaining wall.
const doors:Record<string,[number,number]>={'2/bay2-e':[782,822],'bay2-s/bay2-h':[782,810],'3/bay4-l':[683,693],'bay3-h/bay3-n':[660,690],'bay4-n/bay4-h':[533,566]}
// Rounded room ends: centre and radius in plan pixels, outward direction (x, z).
export const ends=([['bay5-w1',315,623.2,14.8,-1,0],['bay5-w2',315,686,16,-1,0],['bay5-s1',362.5,735,15.5,0,1],['bay5-s2',425,735,15,0,1],['bay4-n',551.5,640,15.5,0,-1],['4',552,864,17,0,1],['3',675,735,15.5,0,1],['bay3-n',675,514,15.5,0,-1],['bay3-w',596,561.5,15.5,-1,0],
 ['bay2-s',796,611,15,0,1],['6',365,358,16,0,-1],['bay6-t',443,531.5,14.5,1,0],['8',488,421,15,0,1],['bay8-e',535,372.5,14.5,1,0],['bay9-n',488,201,15,0,-1],['bay9-w',440,248,15,-1,0]] as [string,number,number,number,number,number][]).map(([id,u,v,r,dx,dz])=>({id,x:X(u),z:Z(v),r:r/unit,dx,dz,y:cells.find(c=>c.id===id)!.y}))
export const room=(id:string)=>id.startsWith('bay')?id[3]:id
export const edgeWalls:number[][]=[]
// Openings that need a lintel up to the taller room: vertical, fixed, from, to, cell, neighbour.
export const openings:number[][]=[]
// Outward-facing wall spans that carry stone cladding: vertical, fixed, from, to, cell, outward sign.
export const skins:number[][]=[]
export const vaulted=(c:Cell)=>['2','3','4','6'].includes(c.id)
const heights:Record<string,number>={link:3.45,'5':4.15,'7':4.4,'8':4.6,'bay3-n':4.5,bay8:4.6,bay9:4.4,bay:3.45}
export const ceiling=(c:Cell)=>['9','return'].includes(c.id)?-.29:vaulted(c)?c.y+3.9:c.y+(heights[c.id]??heights[c.id.slice(0,4)]??heights[c.id.slice(0,3)]??5.25)
export const wallTop=(c:Cell,vertical:boolean)=>vaulted(c)?c.y+(vertical?4.3:3.95):ceiling(c)+.08
// Subtract shared openings. Keep short portals between large adjacent rooms.
for(const c of cells)for(const vertical of [true,false])for(const end of [true,false]){
 const key=vertical?(end?'r':'x'):(end?'b':'z'),opp=vertical?(end?'x':'r'):(end?'z':'b')
 const low=vertical?'z':'x',high=vertical?'b':'r',fixed=c[key]
 let spans=[[c[low],c[high]]]
 function cut(a:number,b:number){
 spans=spans.flatMap(([l,h])=>[[l,Math.min(h,a)],[Math.max(l,b),h]].filter(([s,t])=>t-s>1e-6))
 }
 for(const other of cells){
 if(fixed!==other[opp])continue
 let a=Math.max(c[low],other[low]),b=Math.min(c[high],other[high])
 if(b<=a)continue
 // A shared solid wall is built once.
 if(shut.has(c.id+'/'+other.id))continue
 if(shut.has(other.id+'/'+c.id)){cut(a,b);continue}
 const own=doors[c.id+'/'+other.id],theirs=doors[other.id+'/'+c.id]
 if(!own&&!theirs&&Math.abs(c.y-other.y)>1)continue
 if(theirs)cut(a,b)
 const door=own??theirs;if(door)[a,b]=door.map(vertical?Z:X)
 if(b-a>5){let m=(a+b)/2;a=m-1.6;b=m+1.6}
 cut(a,b);openings.push([+vertical,fixed,a,b,cells.indexOf(c),cells.indexOf(other)])
 }
 if(c.id==='bay2-e'&&!vertical&&!end)cut(X(778),X(822))
 if(c.id==='cinema'&&!vertical&&end)cut(-2,2)
 if(c.id==='cafe'&&vertical&&end)cut(-1.7,1.7)
 if(c.id==='return'&&!vertical&&end)cut(-12.65,-10.65)
 if(c.id==='return'&&vertical&&end)cut(c.z,c.b)
 if(c.id==='return'&&!vertical&&!end)cut(passage.left,passage.right)
 // Court side: gallery 5 corner and the glazed café front.
 for(const e of ends)if(e.id===c.id&&vertical===!!e.dx&&end===(e.dx+e.dz>0)){
 const m=vertical?e.z:e.x;cut(m-e.r,m+e.r)
 // The vaulted hall is taller than its rounded end.
 if(vaulted(c))openings.push([+vertical,fixed,m-e.r,m+e.r,cells.indexOf(c),cells.findIndex(o=>o.id==='bay'+c.id+'-h')])
 }
 if(c.id==='5'&&vertical&&end)cut(Z(gate[0][1]),Z(gate[1][1]))
 if(c.id==='5'&&!vertical&&!end)cut(X(gate[0][0]),X(gate[1][0]))
 // Gallery 3 north room door, and the window slots of the ramp to gallery 2.
 if(c.id==='bay3-n'&&vertical&&!end)cut(Z(533),Z(545))
 if(c.id==='link'&&c.r===X(782)&&!vertical)cut(X(732),X(742))
 if(c.id==='cafe'&&vertical&&!end)cut(Z(210),Z(288))
 if(c.id==='cafe'&&!vertical&&end)cut(X(594),X(658))
 const wallSpans=spans
 // A wall shared with a taller neighbour rises to that neighbour's roof.
 const top=(a:number,b:number)=>Math.max(wallTop(c,vertical),...cells.filter(o=>o[opp]===fixed&&shut.has(c.id+'/'+o.id)&&Math.min(b,o[high])-Math.max(a,o[low])>.05).map(o=>wallTop(o,vertical)))
 for(const [a,b] of spans)edgeWalls.push([+vertical,fixed,a,b,Math.min(c.y,c.y+c.dx+c.dy),cells.indexOf(c),top(a,b)])
 if(Math.abs(Math.abs(fixed)-(vertical?X(920):Z(366)))<.25)continue
 for(const other of cells)if(other[opp]===fixed&&Math.abs(other.y-c.y)<2)cut(other[low],other[high])
 for(const [a,b] of spans)if(b-a>.05&&wallSpans.length)skins.push([+vertical,fixed,a,b,cells.indexOf(c),end?1:-1])
}
export const stops:Record<string,[number,number,number,number]>={
 '1':[7.35,0,7.35,.785],entry:[27.6,0,30,.684],pool:[-7.5,-3.94,.72,-1.66],return:[-7.48,-4,-.23,Math.PI/2],cinemaLink:[passage.x,-4,-4.5,0],
 garden:[37,0,4,1.5],terrace:[X(668),0,Z(380),Math.PI*.75],court:[X(462),-2.175,Z(586),-Math.PI/4],
 cafe:[-16,0,0,1.57],books:[-16.6,0,-9,.12],library:[-22,0,-7.6,.35],cinema:[0,0,-15,0]
}
for(const c of cells)if(/^\d/.test(c.id))stops[c.id]=[(c.x+c.r)/2,c.y+c.dy*.7,c.z*.3+c.b*.7,c.id==='5'?-.6:0]

// Guided walk: round the atrium, down the spiral, then back up through the gallery circuit.
export const tour:[number,number][]=[
 ...Array.from({length:12},(_,i):[number,number]=>{const a=Math.PI*(1.25+i*.75/11);return [-10.1*Math.cos(a),-10.1*Math.sin(a)]}),[-10,-1.4],
 ...Array.from({length:161},(_,i):[number,number]=>[-7.4*Math.cos(.18+i*.0372),-7.4*Math.sin(.18+i*.0372)]),[-14,1],
 ...([[700,258],[670,258],[520,248],[488,248],[488,372],[427,372],[427,530],[366,530],[366,430],[366,530],[364,686],[553,687.5],[553,790],[553,687.5],[612,687.5],[612,562],[678,562],[678,690],[678,562],[800,565],[800,352],
 // Out through the court portal, past the basin and down to the lowest terrace.
 [692,356],[640,409],[584,409],[584,462],[542,506],[508,540],[466,582]] as const).map(([u,v]):[number,number]=>[X(u),Z(v)])
]

for(let i=0;i<4;i++)stops['admin'+i]=[-11.65,level(i),3.7,i?Math.PI/2:Math.PI]
for(const r of rooms)stops[r.id]=[r.x,r.y,r.z+r.side*.61,r.side>0?Math.PI:0]
