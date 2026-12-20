import {site} from './astro'
// Single scattering with ozone, plus the isotropic multiple-scattering estimate of Hillaire (2020), integrated on the CPU into a small
// table whenever the sun or the haze changes. Everything that needs sky light reads the same table. Lengths in km.
export type C=[number,number,number]
const R=6360,TOP=6460,H0=site.altitude_m/1000,ray:C=[5.802e-3,13.558e-3,33.1e-3],ozone:C=[.65e-3,1.881e-3,.085e-3]
const HR=8,HM=1.2,{sqrt,exp,max,min,PI,cos,sin}=Math
export const SUN=3.15                       // irradiance of the sun above the air in scene units
export const W=32,H=48
const dens=(h:number)=>[exp(-h/HR),exp(-h/HM),max(0,1-Math.abs(h-25)/15)]
// Optical depth towards space for each species, over height and cosine; fixed geometry, so computed once.
const NH=24,NM=64,depth=new Float32Array(NH*NM*3)
const heightAt=(i:number)=>100*(i/(NH-1))**2.5,cosAt=(j:number)=>-.25+1.25*(j/(NM-1))**1.6
const edge=(r:number,mu:number,to:number)=>{const d=r*r*(mu*mu-1)+to*to;return d<0?-1:-r*mu+sqrt(d)}
const ground=(r:number,mu:number)=>{const d=r*r*(mu*mu-1)+R*R;return mu<0&&d>=0?-r*mu-sqrt(d):-1}
for(let i=0;i<NH;i++)for(let j=0;j<NM;j++){
 const r=R+heightAt(i)+.001,mu=cosAt(j),blocked=ground(r,mu)>0,L=edge(r,mu,TOP)
 let s=[0,0,0]
 if(blocked)s=[1e5,1e5,1e5];else for(let k=0;k<40;k++){const a=(k/40)**2*L,b=((k+1)/40)**2*L,t=(a+b)/2,h=sqrt(r*r+t*t+2*r*mu*t)-R,d=dens(h);for(let q=0;q<3;q++)s[q]+=d[q]*(b-a)}
 depth.set(s,(i*NM+j)*3)
}
const tmp=[0,0,0]
function toSpace(h:number,mu:number){
 const x=min(NH-1.001,(max(0,h)/100)**.4*(NH-1)),y=min(NM-1.001,(max(0,(mu+.25)/1.25))**(1/1.6)*(NM-1)),i=x|0,j=y|0,u=x-i,v=y-j
 for(let q=0;q<3;q++)tmp[q]=mu<-.25?1e5:(1-u)*((1-v)*depth[(i*NM+j)*3+q]+v*depth[(i*NM+j+1)*3+q])+u*((1-v)*depth[((i+1)*NM+j)*3+q]+v*depth[((i+1)*NM+j+1)*3+q])
 return tmp
}
let mie=0                                  // extinction at sea level for the current haze
export const through=(h:number,mu:number):C=>{const d=toSpace(h,mu);return [0,1,2].map(q=>exp(-ray[q]*d[0]-mie*d[1]-ozone[q]*d[2])) as C}
const hg=(c:number,g:number)=>(1-g*g)/(4*PI*(1+g*g-2*g*c)**1.5)
// Multiple scattering over height and sun height.
const MH=8,MS=20,multi=new Float32Array(MH*MS*3)
function scatterAgain(){
 for(let i=0;i<MH;i++)for(let j=0;j<MS;j++){
 const r=R+.02+40*(i/(MH-1))**2,ms=-.3+1.3*j/(MS-1),L=[0,0,0],F=[0,0,0]
 for(let a=0;a<24;a++){
 const mu=1-2*(a+.5)/24,ph=a*2.39996,sx=sqrt(1-mu*mu)*cos(ph)*sqrt(max(0,1-ms*ms))+mu*ms
 const g=ground(r,mu),len=g>0?g:edge(r,mu,TOP),T=[1,1,1]
 for(let k=0;k<12;k++){
 const t0=(k/12)**2*len,t1=((k+1)/12)**2*len,t=(t0+t1)/2,rr=sqrt(r*r+t*t+2*r*mu*t),h=rr-R,d=dens(h),m=(r*ms+t*sx)/rr,s=through(h,m)
 for(let q=0;q<3;q++){const sc=ray[q]*d[0]+mie*.92*d[1],ex=ray[q]*d[0]+mie*d[1]+ozone[q]*d[2],step=exp(-ex*(t1-t0)),w=T[q]*(1-step)/max(ex,1e-9)*sc/24;L[q]+=w*s[q]/(4*PI);F[q]+=w;T[q]*=step}
 }
 if(g>0){const rr=R+.001,m=(r*ms+g*sx)/rr,s=through(0,m);for(let q=0;q<3;q++)L[q]+=T[q]*s[q]*max(0,m)*.2/PI/24}
 }
 for(let q=0;q<3;q++)multi[(i*MS+j)*3+q]=L[q]/(1-min(.95,F[q]))
 }
}
function again(h:number,ms:number,q:number){
 const x=min(MH-1.001,sqrt(max(0,h)/40)*(MH-1)),y=min(MS-1.001,max(0,(ms+.3)/1.3)*(MS-1)),i=x|0,j=y|0,u=x-i,v=y-j
 return (1-u)*((1-v)*multi[(i*MS+j)*3+q]+v*multi[(i*MS+j+1)*3+q])+u*((1-v)*multi[((i+1)*MS+j)*3+q]+v*multi[((i+1)*MS+j+1)*3+q])
}
// Table axes: angle from the sun's bearing, 0 to 180 degrees, and height above the horizon, denser near it.
export const table=new Float32Array(W*H*4)
export const heightOf=(j:number)=>{const v=j/(H-1)*2-1;return Math.sign(v)*v*v*PI/2}
let haze=-1
export function integrate(el:number,aod:number){
 const m=aod/HM/exp(-H0/HM)*.75
 if(Math.abs(m-haze)>1e-4){haze=mie=m;scatterAgain()}
 const r=R+H0,ms=sin(el),cs=cos(el),sum=[0,0,0],glow=[0,0,0]
 let wsum=0
 for(let j=0;j<H;j++){
 const e=heightOf(j),mu=sin(max(e,-.01)),ce=sqrt(1-mu*mu),dim=e<0?1+.5*max(-1,e*1.2):1
 const g=ground(r,mu),len=g>0?g:edge(r,mu,TOP)
 for(let i=0;i<W;i++){
 const cosSun=mu*ms+ce*cs*cos(i/(W-1)*PI),pr=3/(16*PI)*(1+cosSun*cosSun),pm=.8*hg(cosSun,.76)+.2*hg(cosSun,-.2),out=[0,0,0],T=[1,1,1]
 for(let k=0;k<18;k++){
 const t0=(k/18)**2*len,t1=((k+1)/18)**2*len,t=(t0+t1)/2,rr=sqrt(r*r+t*t+2*r*mu*t),h=rr-R,d=dens(h),m=(r*ms+t*cosSun)/rr,s=through(h,m)
 for(let q=0;q<3;q++){
 const a=ray[q]*d[0],b=mie*d[1],ex=a+b+ozone[q]*d[2],step=exp(-ex*(t1-t0)),w=T[q]*(1-step)/max(ex,1e-9)
 out[q]+=w*(s[q]*(a*pr+b*.92*pm)+again(h,m,q)*(a+b*.92));T[q]*=step
 }
 }
 for(let q=0;q<3;q++){const v=out[q]*SUN*dim;table[(j*W+i)*4+q]=v
 if(e>0){const a=e*2/(H-1)*PI/2*2/Math.max(.02,sqrt(e*2/PI))*.5,w=mu*ce*a/W;sum[q]+=v*w;if(!q)wsum+=w}}
 table[(j*W+i)*4+3]=1
 if(j>=H/2&&j<H/2+3)for(let q=0;q<3;q++)glow[q]+=out[q]*SUN/(3*W)
 }
 }
 // Mean radiance of the dome weighted by its lift, and the mean along the horizon.
 return {sky:sum.map(v=>v/wsum) as C,horizon:glow as C,sun:through(H0,sin(el)).map(v=>v*SUN) as C,high:through(H0+3,sin(el)+.03).map(v=>v*SUN) as C}
}
