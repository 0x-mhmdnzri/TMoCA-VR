import * as T from 'three'
import {rooms,level} from './offices'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// Door plates of the office study and the level signs at the office stair (from the former collection.ts).
// The works on the walls have their own plaques (src/artworks).
export function signs(scene:T.Scene){
 const items:[T.Vector3,T.Vector3,number,number,string,string][]=[]
 for(const r of rooms)items.push([new T.Vector3(r.x+1.04,r.y+1.52,r.z-r.side*.087),new T.Vector3(0,0,-r.side),.65,.325,r.fa,r.en])
 for(let j=0;j<=3;j++)items.push([new T.Vector3(-9.34,level(j)+1.55,3.72),new T.Vector3(-1,0,0),.82,.41,j?'اداری  −'+j:'ورودی ادارات',j?'OFFICES   B'+j:'OFFICES   ↓'])
 const W=4096,H=128*Math.ceil(items.length/16),board=document.createElement('canvas');board.width=W;board.height=H
 const g=board.getContext('2d')!,plates:T.BufferGeometry[]=[]
 items.forEach(([pos,normal,w,h,first,second],i)=>{
  const x=i%16*256,y=Math.floor(i/16)*128
  g.fillStyle='#443b31';g.fillRect(x,y,256,128)
  g.fillStyle='#f0e2c6';g.textAlign='center'
  g.font='bold 31px Tahoma';g.fillText(first,x+128,y+54,229)
  g.font='22px Arial';g.fillText(second,x+128,y+98,230)
  const geo=new T.PlaneGeometry(w,h).rotateY(Math.atan2(normal.x,normal.z)).translate(...pos.toArray())
  const uv=geo.attributes.uv
  for(let k=0;k<4;k++)uv.setXY(k,(x+3+250*uv.getX(k))/W,1-(y+125-122*uv.getY(k))/H)
  plates.push(geo)
 })
 const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.anisotropy=16
 const plate=new T.Mesh(mergeGeometries(plates),new T.MeshBasicMaterial({map,color:0xbcb8af}));plate.name='Office signs'
 scene.add(plate)
}
