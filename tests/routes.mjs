import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {Vector3} from 'three'
const collision=JSON.parse(readFileSync('reports/collision.json'))
const bundled=await build({entryPoints:['src/motion.ts'],bundle:true,format:'esm',write:false,plugins:[{name:'fixture',setup(b){
 b.onResolve({filter:/^\.\/build$/},()=>({path:'collision',namespace:'test'}))
 b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export const {wallLines,obstacles}='+JSON.stringify(collision)}))
}}]})
const {floor,move,clear}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'))
const built=await build({entryPoints:['src/layout.ts'],bundle:true,format:'esm',write:false})
const {tour}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'))
const routes=[
[[800,355],[800,565],[678,562],[612,562],[612,687.5],[550,687.5],[364,686],[364,530],[427,530],[427,372],[488,372],[488,248],[520,248],[670,258],[700,258],[717,259],[735,259]],
[[800,138],[800,95]],[[689,250],[608,250],[608,174],[615,174],[615,153],[654,153]],[[638,249],[588,249]],[[800,369],[800,345]]
]
function check(points,level){
 const p=new Vector3(points[0][0],level,points[0][1])
 for(const [x,z] of points.slice(1)){
 const n=Math.ceil(Math.hypot(p.x-x,p.z-z)*24),dx=(x-p.x)/n,dz=(z-p.z)/n
 for(let i=0;i<n;i++)move(p,dx,dz)
 if(Math.hypot(x-p.x,z-p.z)>.1)return {fail:[x,z],at:p.toArray(),plan:[800+8.8*p.x,250+8.8*p.z]}
 }
 return {end:p.toArray()}
}
let result=routes.map((r,i)=>check(r.map(([x,z])=>[(x-800)/8.8,(z-250)/8.8]),i===3?-4:0))
result.push(check([[-10,-1.4],...Array.from({length:160},(_,i)=>[-7.4*Math.cos(.18+i*.0372),-7.4*Math.sin(.18+i*.0372)]),[-14,1.0]],0))
result.push(check([[25,25],[8,8]],0))
// Court: both sides of the basin, both directions, gallery 5 door, and the café door.
const down=[[692,356],[640,409],[584,409],[584,462],[542,506],[508,540],[466,582],[449,599],[424,624],[394,654]],other=down.map(([u,v],i)=>i>1&&i<4?[1048.4-v,1048.4-u]:[u,v])
const plan=r=>r.map(([x,z])=>[(x-800)/8.8,(z-250)/8.8])
for(const r of [down,other]){result.push(check(plan(r),0));result.push(check(plan(r.toReversed()),-1.8))}
result.push(check(plan([[638,280],[638,330]]),0),check(plan([[638,330],[638,280]]),0))
// Gallery 5: each rounded niche and its alcove, there and back.
for(const r of [[[394,654],[370,623],[305,623],[331,625],[331,658]],[[394,686],[305,686],[331,686],[331,722]],[[394,686],[363,686],[363,745],[363,720],[394,720]],[[394,686],[425,686],[425,745],[425,720],[458,720]]])result.push(check(plan([...r,...r.toReversed()]),-1.8))
// Gallery 4: crossing, vaulted hall with its south end, north room with its court-side end.
const four=[[553,687.5],[553,872],[553,656],[515,656],[551,656],[551,632],[551,656],[585,656],[551,656]]
result.push(check(plan(four),-1.15));result.push(check(plan(four.toReversed()),-1.15))
// Gallery 3: hall with its south end, west turn, long ramp; then the north room from the court.
const three=[[678,562],[678,690],[675,690],[675,745],[675,690],[678,690],[678,562],[588,562],[612,562],[612,686]],north=[[508,540],[560,539],[640,539],[675,534],[675,505],[675,530],[710,530]]
result.push(check(plan(three),-.55),check(plan(three.toReversed()),-1.06),check(plan(north),-1.595),check(plan(north.toReversed()),-1.595))
// Galleries 2, 6, 8 and 9: every arm, alcove and rounded end, there and back. Then the restaurant terrace.
for(const [level,r] of [[0,[[800,460],[800,562],[796,594],[796,620],[796,594],[835,594],[796,594],[765,594]]],[-2.36,[[366,430],[365,347],[366,430],[366,530],[427,530],[452,531]]],
 [-3.568,[[488,372],[488,430],[488,404],[458,404],[488,404],[488,372],[519,372],[545,372],[519,372],[519,340],[519,372],[519,405]]],
 [-4,[[560,248],[488,248],[488,190],[488,248],[430,248],[456,248],[456,215],[456,248],[456,282]]],[0,[[640,248],[610,248],[575,248],[545,248]]]])result.push(check(plan([...r,...r.toReversed()]),level))
// The guided walk, plus the gallery circuit in the opposite direction.
result.push(check([[7.35,7.35],...tour],0))
// The entrance is in the return hall. Walk the full stair in both directions and enter all 18 rooms.
const spiral=[[-9.55,1.42],[-11.65,1.42],[-11.65,3.72]]
for(let floor=1;floor<=3;floor++){
 for(let j=0;j<=80;j++){
  const t=-Math.PI/3+5*Math.PI*j/240
  spiral.push([-11.65+1.36*Math.cos(t),6.48+1.36*Math.sin(t)])
 }
 spiral.push([-12.33,3.72],[-11.65,3.72])
 for(const [id,[x,y,z]] of Object.entries(collision.stops)){
  if(id.startsWith('office')&&Math.abs(y+4+3.4*floor)<.01)result.push(check([[-12.33,3.72],[x,3.72],[x,z],[x,3.72],[-12.33,3.72]],y))
 }
}
result.push(check(spiral,-4),check(spiral.toReversed(),-14.2))
// Walk from the top of the original ramp through each branch and all the way back.
const descent=[[-10,-1.4],...Array.from({length:161},(_,i)=>[-7.4*Math.cos(.18+i*.0372),-7.4*Math.sin(.18+i*.0372)]),[-7.45,.04],[-11.65,.04]]
const toCinema=[[-11.65,-4.5],[-11.65,-13.7],[-11.65,-21.45],[-9.35,-21.45],[-9.35,-14.5],[0,-14.5]]
for(const [route,y] of [[toCinema,0],[[[-15,.04],[-22,.04]],-4],[spiral.slice(2),-14.2]]){
 const path=[...descent,...route]
 result.push(check(path,0),check(path.toReversed(),y))
}
for(const [id,[x,y,z]] of Object.entries(collision.stops))if(!floor(x,z,y)||!clear(x,z,y))result.push({fail:id})
console.log(result);writeFileSync('reports/routes.json',JSON.stringify(result))
if(result.some(r=>r.fail))process.exitCode=1
