import {X,Z,gate} from './layout'
// Sculpture court. Outlines are traced from plan 87 (plan pixels); it is symmetric about the diagonal u+v=1048.4.
// Riser counts come from photographs 14, 82, 84 and 128. The riser height is an estimate.
type P=[number,number]
export const riser=.145,tread=.42
export const level=[0,-4*riser,-7*riser,-11*riser,-15*riser]
export const mirror=([u,v]:P):P=>[1048.4-v,1048.4-u]
export const at=([u,v]:P):P=>[X(u),Z(v)]
const both=(p:P[])=>[p,p.map(mirror)]
const upper:P[]=[[535,296],[625,296],[625,351.5],[595,351.5],[595,395],[611.2,395],[611.2,423.3],[598.4,423.3],[598.4,441],[570,441],[570,419.5],[535,419.5]]
// The rounded end of gallery 3's north room stands in the edge of the southern terrace.
const bite:P[]=Array.from({length:13},(_,i)=>{const a=Math.PI*i/12;return [675-17*Math.cos(a),513.4-17*Math.sin(a)]})
// So do those of galleries 6 and 8, whose floors lie below the court. Angles in degrees from plan +u towards +v.
const arc=(u:number,v:number,from:number,to:number)=>Array.from({length:13},(_,i):P=>{const a=(from+(to-from)*i/12)*Math.PI/180;return [u+17*Math.cos(a),v+17*Math.sin(a)]})
// First match wins.
export const terraces:{y:number,p:P[]}[]=[
 {y:level[0],p:[[625,296],[680,296],[680,338.7],[707.3,366],[775,366],[775,391],[750,391],[750,423.4],[696.9,423.4],[696.9,453.4],[653.4,453.4],[653.4,426],[625.1,426],[625.1,423.3],[622.4,423.3],[622.4,395],[595,395],[595,351.5],[625,351.5]]},
 {y:level[1],p:[...upper,...arc(535,372.5,90,-90)]},{y:level[1],p:[...upper.map(mirror),...bite]},
 {y:level[2],p:[[535,419.5],[570,419.5],[570,448.4],[598.4,448.4],[598.4,450],[600,450],[600,478.4],[628.9,478.4],[628.9,513.4],[564.9,513.4],[564.9,528.4],[520,483.5],[535,483.5]]},
 {y:level[3],p:[[443,421],...arc(488,421,180,0),[535,421],[535,483.5],[520,483.5],[564.9,528.4],[564.9,513.4],[628.9,513.4],[628.9,548],[598,548],[598,640],[516.9,640],[516.9,563.4],[531.9,563.4],[485,516.5],[485,531.4],...arc(443,531.4,0,-90)]},
 {y:level[4],p:[[380,547],...arc(443,531.4,90,0),[485,531.4],[485,516.5],[531.9,563.4],[516.9,563.4],[516.9,640],[502,640],[502,670],[440,670],gate[1],gate[0],[380,608.4]]},
 // Open terrace beside the restaurant, on the roof of gallery 9.
 {y:0,p:[[540,202],[593,202],[593,296],[540,296]]}
]
// a-b is the edge of the top riser, d the plan direction of descent.
export type Flight={a:P,b:P,d:P,top:number,n:number,r:number}
const q=Math.SQRT1_2,flight=(a:P,b:P,d:P,top:number,n:number,r=riser):Flight=>({a,b,d,top,n,r})
const pair=(a:P,b:P,d:P,top:number,n:number)=>[flight(a,b,d,top,n),flight(mirror(a),mirror(b),[-d[1],-d[0]],top,n)]
export const flights=[
 ...pair([622.4,395],[622.4,423.3],[-1,0],level[0],4),
 ...pair([570,441],[598.4,441],[0,1],level[1],3),
 flight([520,483.5],[564.9,528.4],[-q,q],level[2],4),
 flight([485,516.5],[531.9,563.4],[-q,q],level[3],4),
 flight(gate[0],gate[1],[q,-q],-1.8,3,(-1.8-level[4])/3)
]
// Low retaining walls, with the level of the terrace they guard.
export const parapets:{y:number,p:P[]}[]=[
 ...both([[625,297],[625,351.5],[595,351.5],[595,395],[625,395]]).map(p=>({y:level[0],p})),
 ...both([[535,419.5],[570,419.5],[570,448.5]]).map(p=>({y:level[1],p})),
 ...both([[535,419.5],[535,483.5],[520,483.5]]).map(p=>({y:level[2],p})),
 {y:level[3],p:[[460,531.4],[485,531.4],[485,516.5]]},{y:level[3],p:[[516.9,640],[516.9,563.4],[531.9,563.4]]}
]
export const basin={u:611.7,v:436.7,half:13.3/8.8}
const inside=(p:P[],u:number,v:number)=>p.reduce((hit,[a,b],i)=>{
 const [c,d]=p[(i+1)%p.length]
 return (b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a?!hit:hit
},false)
// Walking height: flights read as slopes through the tread centres, so steps do not jolt the camera.
export function ground(x:number,z:number){
 const u=800+x*8.8,v=250+z*8.8
 for(const {a,b,d,top,n,r} of flights){
 const s=((u-a[0])*d[0]+(v-a[1])*d[1])/8.8+tread/2,k=((u-a[0])*(b[0]-a[0])+(v-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2)
 if(k>=0&&k<=1&&s>=0&&s<=n*tread)return top-r*s/tread
 }
 return terraces.find(t=>inside(t.p,u,v))?.y
}
