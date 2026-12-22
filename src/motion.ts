import {passage,cells,ends,room,beyond,elevation,X,Z} from './layout'
import {ground} from './court'
import {wallLines,obstacles} from './build'
import {gates} from './door'
import {Vector3} from 'three'
import {annexFloor} from './annex'
const W=X(920),D=Z(366),q=Math.SQRT1_2
export function floor(x:number,z:number,y:number){
 const under=annexFloor(x,z,y);if(under)return under
 if(y< -4.13)return null
 const {left,right,door,foot,top,run,steps}=passage
 if(x>left&&x<right){
  if(z<=foot&&z>=top)return {id:'cinemaLink',y:-4+4*Math.min(steps,1+Math.floor((foot-z)/run))/steps}
  if(y< -3.6&&z>foot&&z<=door+.03)return {id:'cinemaLink',y:-4}
 }

 const r=Math.hypot(x,z),a=(Math.atan2(-z,-x)+Math.PI*2)%(Math.PI*2)
 const t=(x+z)*q,s=Math.abs(x-z)*q
 if(Math.abs(x)<=W&&Math.abs(z)<=D){
 if(y< -3.6&&x< -6&&r>=6.35&&z>=door&&z<=2.9&&(z<=.33||r>=8.85))return {y:-4,id:'return'}
 if(r<6.35)return null
 if(r<8.85){
 if(x<0&&Math.abs(z)<.33)return null
 if(r>8.5&&a>.32&&!(a>5.95&&x<0))return null
 return {y:-4*a/(2*Math.PI),id:'ramp'}
 }
 if(r<9.31&&a>.31)return null
 return {y:0,id:'1'}
 }
 for(const c of cells){
 if(x<c.x-.012||x>c.r+.012||z<c.z-.012||z>c.b+.012||beyond(c,x,z))continue
 const h=elevation(c,x,z)
 if(Math.abs(h-y)<.65)return {y:h,id:room(c.id)}
 }
 for(const e of ends)if((x-e.x)*e.dx+(z-e.z)*e.dz>=0&&Math.hypot(x-e.x,z-e.z)<e.r&&Math.abs(e.y-y)<.65)return {y:e.y,id:room(e.id)}
 const g=ground(x,z)
 if(g!==undefined&&Math.abs(g-y)<.65)return {y:g,id:'court'}
 if(t>=15.8&&t<25.1&&s<=5.65)return {y:0,id:'entry'}
 if(x>=W&&x<40&&z>-15&&z<34||t>=25&&t<48.5&&s<13)return {y:0,id:t>=25&&s<(x>z?3.6:6.2)?'entry':'garden'}
 if(z>=Z(132)&&z< -D&&Math.abs(x)<2)return {y:0,id:'cinema'}
 return null
}
export function clear(x:number,z:number,y:number){
 for(const [a,b,r,l,h] of obstacles){
  if(y+1.6<=l||y>=h)continue
  if((x-a)**2+(z-b)**2<(r+.26)**2)return false
 }
 return clearLines(wallLines,x,z,y)&&clearLines(gates,x,z,y)
}
function clearLines(lines:number[][],x:number,z:number,y:number){
 for(const [a,b,c,d,lo,hi,r] of lines){
 if(y+.2>=hi||y+1.75<lo)continue
 const dx=c-a,dz=d-b,k=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
 if((x-a-k*dx)**2+(z-b-k*dz)**2<(r+.26)**2)return false
 }
 return true
}
export function move(p:Vector3,dx:number,dz:number){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07))
 for(let i=0;i<n;i++)for(const [x,z] of [[dx/n,0],[0,dz/n]]){
 const u=p.x+x,v=p.z+z,g=floor(u,v,p.y)
 if(g&&Math.abs(g.y-p.y)<.29&&clear(u,v,g.y))p.set(u,g.y,v)
 }
}
