// Functions follow M. Salehi's key (page 6). Coordinates and distribution are a visitor study.
export const units=[
 [8,'مدیریت','Director'],[6,'معاونت','Deputy director'],[15,'دبیرخانه اداری','Administration'],
 [13,'روابط عمومی','Public relations'],[14,'امور بین‌الملل','International relations'],[16,'دبیرخانه هنری','Arts secretariat'],
 [17,'پژوهش','Research'],[19,'گرافیک','Graphic design'],[18,'سینماتک','Film department'],
 [24,'کارشناس هنری','Art specialist'],[23,'مطالعه','Reading room'],[22,'مخزن کتابخانه','Library storage'],
 [7,'فناوری اطلاعات','IT'],[9,'تلفن‌خانه','Telephone office'],[12,'حراست','Security'],
 [21,'خدمات','Services'],[10,'تأسیسات','Facilities'],[11,'استراحت کارکنان','Staff lounge']
] as const
export const core={x:-11.65,z:6.48,inner:.78,outer:2.08,start:-Math.PI/3,arc:5*Math.PI/3,steps:20}
export const landing=2.9545454545454546,edge=4.52,level=(i:number)=>-4-i*3.4
export const rooms=units.map(([key,fa,en],i)=>{
 const storey=1+Math.floor(i/6),side=i%6<3?-1:1
 return {id:'office'+key,fa,en,storey,x:-16.5-i%3*4.8,z:side<0?landing:edge,side,y:level(storey),key}
})
export function adminFloor(x:number,z:number,y:number){
 if(y> -3.72)return
 const i=Math.round((-y-4)/3.4),h=level(i)
 if(i>=0&&i<=3&&Math.abs(h-y)<.55){
  if(z>=(i?landing-.01:2.8)&&z<=edge&&x>=(i?-28.5:-14.1)&&x<=-9.25)return {id:'admin'+i,y:h}
  const room=rooms.find(r=>r.storey===i&&Math.abs(x-r.x)<=2.401&&(z-r.z)*r.side>=0&&(z-r.z)*r.side<=4.45)
  if(room)return {id:room.id,y:h}
 }
 const u=x-core.x,v=z-core.z,r=Math.hypot(u,v)
 if(r<core.inner+.18||r>2.32||z<=edge)return
 const a=(Math.atan2(v,u)-core.start+Math.PI*2)%(Math.PI*2)
 if(a>core.arc){
  if(i>=0&&i<=3&&Math.abs(h-y)<.55)return {id:'admin'+i,y:h}
  return
 }
 if(r>core.outer-.13)return
 const step=Math.min(core.steps,1+Math.floor(a/core.arc*core.steps))
 const flight=Math.round((-y-4)/3.4-step/core.steps)
 if(flight>=0&&flight<3)return {id:'helix',y:level(flight+step/core.steps)}
}
