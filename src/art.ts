import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {chart} from './light'
import {cells,edgeWalls,ceiling,elevation} from './layout'
// Invented placeholder compositions. They give the walls scale and do not depict collection works.
const palettes=[['#e8dfcc','#a8452c','#23282b','#c99a4b','#5c7470'],['#1f2a33','#d8cdb8','#b5623a','#6f8b8e','#e0b15e'],['#efe9dd','#2f3d36','#8c2f26','#b99d74','#44546a']]
let seed=41
const rand=()=>(seed=seed*16807%2147483647)/2147483647
function paint(i:number){
 const c=document.createElement('canvas');c.width=512;c.height=640
 const g=c.getContext('2d')!,p=palettes[i%3],pick=()=>p[1+Math.floor(rand()*4)]
 g.fillStyle=p[0];g.fillRect(0,0,512,640)
 if(i%4===0)for(let y=40;y<600;){const h=40+rand()*130;g.globalAlpha=.9;g.fillStyle=pick();g.fillRect(36,y,440,Math.min(h,600-y)-9);y+=h}
 else if(i%4===1)for(let r=0;r<9;r++)for(let k=0;k<12;k++){g.fillStyle=pick();g.globalAlpha=.82;g.save();g.translate(256,320);g.rotate(k*Math.PI/6+r*Math.PI/12);g.fillRect(24+r*25,-8-r,18,16+2*r);g.restore()}
 else if(i%4===2)for(let k=0;k<16;k++){g.globalAlpha=.6;g.fillStyle=pick();g.beginPath();g.arc(70+rand()*370,80+rand()*480,20+rand()*110,0,Math.PI*(1+rand()));g.fill()}
 else for(let k=0;k<34;k++){g.globalAlpha=.85;g.strokeStyle=pick();g.lineWidth=3+rand()*22;g.beginPath();g.moveTo(rand()*512,rand()*640);g.bezierCurveTo(rand()*512,rand()*640,rand()*512,rand()*640,rand()*512,rand()*640);g.stroke()}
 g.globalAlpha=1
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function hang(group:T.Group){
 const works:T.BufferGeometry[][]=Array.from({length:8},()=>[]),frames:T.BufferGeometry[]=[],pools:T.BufferGeometry[]=[]
 const place=(g:T.BufferGeometry,vertical:boolean,side:number,x:number,y:number,z:number)=>g.rotateY(vertical?side*Math.PI/2:side>0?0:Math.PI).translate(x,y,z)
 let n=0
 const hall={id:'1',x:-1,r:1,z:-1,b:1,y:0,dy:0,dx:0}
 const W=13.64,D=13.18,atrium=[[0,D,-10,-3],[0,D,3,9],[0,-D,-10,-3],[0,-D,3,10],[1,W,-9.6,-2.2],[1,W,2.2,9],[1,-W,-9.6,-2.2],[1,-W,3.4,9.6]].map(s=>[...s,0,-1])
 for(const [vert,f,a,b,,j] of [...edgeWalls,...atrium]){
 const c=cells[j]??hall;if(!/^(\d|bay)/.test(c.id)||b-a<2.6)continue
 const centre=vert?(c.x+c.r)/2:(c.z+c.b)/2,side=Math.sign(centre-f)
 // The numbered sign occupies one end wall of each room.
 if(c.id==='8'?vert&&f===c.r:!vert&&f===(c.id==='6'||c.id==='9'?c.b:c.z))continue
 const count=Math.floor((b-a)/3.1)
 for(let k=0;k<count;k++,n++){
 const t=a+(k+.5)*(b-a)/count,w=1+rand()*.75,h=Math.min(w*1.25,ceiling(c)-c.y>3?2:1.5),width=h/1.25
 const at=(d:number)=>vert?[f+side*d,t]:[t,f+side*d]
 const [px,pz]=at(.5),y=elevation(c,px,pz)+1.62
 const add=(list:T.BufferGeometry[],g:T.BufferGeometry,d:number)=>{const [x,z]=at(d);g=place(g.toNonIndexed(),!!vert,side,x,y,z);list.push(list===pools?g:chart(g))}
 add(frames,new T.BoxGeometry(width+.09,h+.09,.05),.2)
 // The long galleries hold eight works each; shift the order per eight so they do not repeat one another.
 add(works[(n*5+(n>>3))%8],new T.PlaneGeometry(width,h),.228)
 add(pools,new T.PlaneGeometry(width*2.3,h*1.9),.172)
 }
 }
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d')!,r=g.createRadialGradient(64,50,4,64,64,64)
 r.addColorStop(0,'#8d7753');r.addColorStop(.5,'#43382a');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,128)
 const add=(list:T.BufferGeometry[],m:T.Material)=>{if(list.length)group.add(new T.Mesh(mergeGeometries(list),m))}
 works.forEach((w,i)=>{const map=paint(i);add(w,new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.16,roughness:.8}))})
 add(frames,new T.MeshStandardMaterial({color:0x1d1a17,roughness:.5}))
 add(pools,new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.24}))
}
