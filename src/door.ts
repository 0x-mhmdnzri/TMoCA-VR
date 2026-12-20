import * as T from 'three'
import {flat} from './light'
// Public entrance, photos 0060 and 0057: two frameless glass leaves with patch fittings, bow handles and a red safety strip.
export const SCREEN=24.2,LEAF=.95
const q=Math.SQRT1_2,HIGH=2.34,REACH=2.3
// Checked by clear() beside the static walls: the closed leaves stop the visitor, the open ones do not.
export const gates:number[][]=[]
const at=(t:number,s:number)=>[(t+s)*q,(t-s)*q] as const
const shut=[...at(SCREEN,-LEAF),...at(SCREEN,LEAF),0,HIGH,.03]
const leaves:T.Group[]=[]
let open=0,swing=1
export function entrance(scene:T.Scene,glass:T.Material,steel:T.Material,red:T.Material){
 gates.push(shut)
 for(const side of [-1,1]){
 const leaf=new T.Group(),[x,z]=at(SCREEN,side*LEAF)
 const part=(g:T.BufferGeometry,m:T.Material,u:number,y:number,w=0)=>{
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(1),3))
 const mesh=new T.Mesh(flat(g),m);mesh.position.set(-side*u,y,w);leaf.add(mesh)
 }
 part(new T.BoxGeometry(LEAF-.012,HIGH-.03,.012),glass,LEAF/2,HIGH/2+.005)
 for(const y of [.05,HIGH-.06])part(new T.BoxGeometry(.17,.06,.035),steel,.1,y)
 part(new T.BoxGeometry(.13,.07,.035),steel,LEAF-.08,.05)
 part(new T.BoxGeometry(LEAF-.02,.035,.016),red,LEAF/2,1.42)
 for(const w of [-.05,.05]){
 part(new T.TorusGeometry(.15,.013,8,14,Math.PI).rotateZ(Math.PI/2).scale(.5,1,1),steel,LEAF-.1,1.05,w)
 for(const y of [.9,1.2])part(new T.CylinderGeometry(.011,.011,.05,8).rotateX(Math.PI/2),steel,LEAF-.1,y,w/2)
 }
 leaf.position.set(x,0,z);leaf.rotation.y=Math.PI/4;leaves.push(leaf);scene.add(leaf)
 }
}
// Leaves swing away from whoever approaches and close behind them. Returns true while they move.
export function doors(p:T.Vector3,dt:number){
 const t=(p.x+p.z)*q-SCREEN,s=(p.x-p.z)*q,near=Math.abs(t)<REACH&&Math.abs(s)<1.9&&Math.abs(p.y)<.8
 const target=near?1:0
 if(open===target)return false
 if(!open)swing=t>0?1:-1
 open=target>open?Math.min(1,open+dt/.85):Math.max(0,open-dt/1.5)
 const angle=swing*1.5*open*open*(3-2*open)
 leaves.forEach((l,i)=>{l.rotation.y=Math.PI/4+(i?-angle:angle)})
 gates.length=0;if(open<.7)gates.push(shut)
 return true
}
