import * as T from 'three'
import {aim,addAccent} from './fixtures'
import {cells,edgeWalls,ceiling,elevation,room} from './layout'
import type {ArtworkSlot} from './artworks/types'
// Display places on the gallery walls. Their content lives in public/artworks and src/artworks; nothing here is a collection work.
// Invented placeholder compositions give the walls scale until real images are assigned.
const palettes=[['#e8dfcc','#a8452c','#23282b','#c99a4b','#5c7470'],['#1f2a33','#d8cdb8','#b5623a','#6f8b8e','#e0b15e'],['#efe9dd','#2f3d36','#8c2f26','#b99d74','#44546a']]
export const PLACEHOLDERS=8
export function paint(i:number){
 let seed=97+i*7919
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const c=document.createElement('canvas');c.width=1024;c.height=1280
 const g=c.getContext('2d')!,p=palettes[i%3],pick=()=>p[1+Math.floor(rand()*4)];g.scale(2,2)
 g.fillStyle=p[0];g.fillRect(0,0,512,640)
 if(i%4===0)for(let y=40;y<600;){const h=40+rand()*130;g.globalAlpha=.9;g.fillStyle=pick();g.fillRect(36,y,440,Math.min(h,600-y)-9);y+=h}
 else if(i%4===1)for(let r=0;r<9;r++)for(let k=0;k<12;k++){g.fillStyle=pick();g.globalAlpha=.82;g.save();g.translate(256,320);g.rotate(k*Math.PI/6+r*Math.PI/12);g.fillRect(24+r*25,-8-r,18,16+2*r);g.restore()}
 else if(i%4===2)for(let k=0;k<16;k++){g.globalAlpha=.6;g.fillStyle=pick();g.beginPath();g.arc(70+rand()*370,80+rand()*480,20+rand()*110,0,Math.PI*(1+rand()));g.fill()}
 else for(let k=0;k<34;k++){g.globalAlpha=.85;g.strokeStyle=pick();g.lineWidth=3+rand()*22;g.beginPath();g.moveTo(rand()*512,rand()*640);g.bezierCurveTo(rand()*512,rand()*640,rand()*512,rand()*640,rand()*512,rand()*640);g.stroke()}
 // A little tooth of canvas so that the surface reads as paint, not as a screen.
 g.globalAlpha=.05;for(let k=0;k<9000;k++){g.fillStyle=rand()>.5?'#000':'#fff';g.fillRect(rand()*512,rand()*640,1,1)}
 g.globalAlpha=1
 return c
}
export const slots:ArtworkSlot[]=[]
// Same walls, spacing and heights as the earlier fixed hanging, so lamps aimed at works keep their places.
// A beam reaches the work when nothing of the built museum lies between the head and the point in front of the wall.
function sight(root:T.Object3D|undefined){
 if(!root)return ()=>()=>true
 root.updateMatrixWorld(true)
 const solid:T.Mesh[]=[];root.traverse(o=>{const m=o as T.Mesh;if(m.isMesh&&m.visible&&!(Array.isArray(m.material)?m.material:[m.material]).some(q=>q.transparent))solid.push(m)})
 const ray=new T.Raycaster(),from=new T.Vector3(),to=new T.Vector3()
 return (x:number,y:number,z:number)=>(hx:number,hy:number,hz:number)=>{
  to.set(x,y,z);from.set(hx,hy,hz);const length=from.distanceTo(to);ray.set(from,to.sub(from).normalize());ray.near=.12;ray.far=length-.12
  return ray.intersectObjects(solid,false).length===0
 }
}
export function hang(root?:T.Object3D){
 const see=sight(root)
 let seed=41
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const hall={id:'1',x:-1,r:1,z:-1,b:1,y:0,dy:0,dx:0}
 const W=13.64,D=13.18,atrium=[[0,D,-10,-3],[0,D,3,9],[0,-D,-10,-3],[0,-D,3,10],[1,W,-9.6,-2.2],[1,W,2.2,9],[1,-W,-9.6,-2.2],[1,-W,3.4,9.6]].map(s=>[...s,0,-1])
 const perRoom=new Map<string,number>(),walls=new Map<string,number>()
 let n=0
 for(const [vert,f,a,b,,j] of [...edgeWalls,...atrium]){
  const c=cells[j]??hall;if(!/^(\d|bay)/.test(c.id)||b-a<2.6)continue
  const centre=vert?(c.x+c.r)/2:(c.z+c.b)/2,side=Math.sign(centre-f)
  // The numbered sign occupies one end wall of each room.
  if(c.id==='8'?vert&&f===c.r:!vert&&f===(c.id==='6'||c.id==='9'?c.b:c.z))continue
  const count=Math.floor((b-a)/3.1),gallery=room(c.id),wall=(walls.get(gallery)??0)+1;walls.set(gallery,wall)
  for(let k=0;k<count;k++,n++){
   const t=a+(k+.5)*(b-a)/count,w=1+rand()*.75,h=Math.min(w*1.25,ceiling(c)-c.y>3?2:1.5),width=h/1.25
   const at=(d:number)=>vert?[f+side*d,t]:[t,f+side*d]
   // The staff door to the interpretive levels takes this place on Gallery 9's north wall.
   if(c.id==='9'&&!vert&&f===c.z&&Math.abs(t+15.3)<1)continue
   const [px,pz]=at(.5),y=elevation(c,px,pz)+1.62,[wx,wz]=at(.2)
   const nx=vert?side:0,nz=vert?0:side
   const clear=see(wx,y,wz)
   let lampAt=aim(wx,y,wz,nx,nz,false,clear);if(lampAt<0)lampAt=aim(wx,y,wz,nx,nz,true,clear);if(lampAt<0)lampAt=addAccent(wx,y,wz,nx,nz,ceiling(c),clear)
   const index=(perRoom.get(gallery)??0)+1;perRoom.set(gallery,index)
   const id=`G${gallery}-${String(index).padStart(2,'0')}`,q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),vert?side*Math.PI/2:side>0?0:Math.PI)
   // The wall surface is found again at display time; this point lies on the old frame line.
   slots.push({id,galleryId:gallery,levelId:'L'+c.y.toFixed(2),wallId:`G${gallery}-W${wall}`,position:[wx,y,wz],rotation:[q.x,q.y,q.z,q.w],
    widthMeters:Math.min(2.4,Math.max(width+.09,(b-a)/count-1)),heightMeters:h+.09,frameStyle:'black-wood',fit:'frame',
    artworkId:'placeholder-'+((n*5+(n>>3))%PLACEHOLDERS+1),plaqueId:id+'-P',lightIds:lampAt<0?[]:[lampAt],isEnabled:true,layer:'VERIFIED_ARCHITECTURE'})
  }
 }
}
