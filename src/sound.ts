// Everything is synthesized: footsteps by floor material, a faint outdoor breeze and a room tail that follows the space.
// Nothing here is a recording of the museum.
type Floor='setts'|'grass'|'stone'|'carpet'|'rubber'
let ctx:AudioContext|null=null,master:GainNode,dry:GainNode,wet:GainNode,wind:GainNode,noise:AudioBuffer
let walked=0,left=false,on=true
const random=()=>Math.random()*2-1
const floorOf=(id:string):Floor=>id==='entry'?'setts':id==='garden'?'grass':['1','ramp'].includes(id)?'rubber':['2','3','4','6','7','library','cinema'].includes(id)?'carpet':'stone'
// Tone of the heel strike: centre frequency, sharpness, length, loudness.
const steps:Record<Floor,[number,number,number,number]>={setts:[1500,.8,.07,.34],stone:[1150,1.1,.06,.3],rubber:[420,.9,.07,.2],carpet:[230,.8,.08,.13],grass:[2600,.5,.12,.1]}
const outside=(id:string)=>['entry','garden','court','terrace','air'].includes(id)
function start(){
 // Older Safari has only the prefixed constructor; without either the visit stays silent instead of failing.
 const Audio=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
 if(!Audio)return
 ctx=new Audio();master=ctx.createGain();master.gain.value=.7;master.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
 const n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=random()
 const tail=ctx.createBuffer(2,ctx.sampleRate*1.9|0,ctx.sampleRate)
 for(let c=0;c<2;c++){const d=tail.getChannelData(c);let low=0;for(let i=0;i<d.length;i++){low+=(random()-low)*.35;d[i]=low*Math.exp(-i/ctx.sampleRate*4.2)}}
 const room=ctx.createConvolver();room.buffer=tail
 dry=ctx.createGain();wet=ctx.createGain();wet.gain.value=0;dry.connect(master);dry.connect(room);room.connect(wet);wet.connect(master)
 const breeze=ctx.createBufferSource(),soft=ctx.createBiquadFilter(),slow=ctx.createOscillator(),sway=ctx.createGain()
 breeze.buffer=noise;breeze.loop=true;soft.type='bandpass';soft.frequency.value=420;soft.Q.value=.35
 slow.frequency.value=.07;sway.gain.value=170;slow.connect(sway);sway.connect(soft.frequency);slow.start()
 wind=ctx.createGain();wind.gain.value=0;breeze.connect(soft);soft.connect(wind);wind.connect(master);breeze.start()
}
export function sound(enabled:boolean){
 on=enabled
 if(on&&!ctx)start()
 if(on)ctx?.resume();else ctx?.suspend()
}
export let stomp=0
function strike(id:string,pace:number){
 if(pace>1.55)stomp=performance.now()
 if(!ctx)return
 const [f,q,len,gain]=steps[floorOf(id)],t=ctx.currentTime,pan=ctx.createStereoPanner();left=!left;pan.pan.value=left?-.12:.12;pan.connect(dry)
 // Heel, then a lighter toe.
 for(const [delay,level] of [[0,1],[.085/pace,.45]]){
 const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f*(.88+Math.random()*.24);b.Q.value=q
 const peak=gain*level*(.8+Math.random()*.35);g.gain.setValueAtTime(0,t+delay);g.gain.linearRampToValueAtTime(peak,t+delay+.004);g.gain.exponentialRampToValueAtTime(.0004,t+delay+len*(.9+Math.random()*.3))
 s.connect(b);b.connect(g);g.connect(pan);s.start(t+delay,Math.random()*3,len*1.6)
 s.onended=()=>{s.disconnect();b.disconnect();g.disconnect();if(level<1)pan.disconnect()}
 }
}
// Called each frame with the distance walked since the last one.
export function listen(id:string,moved:number,dt:number){
 if(!ctx||!on||ctx.state!=='running')return
 const open=outside(id),t=ctx.currentTime
 wind.gain.setTargetAtTime(open?.035:id==='5'||id==='cafe'?.008:.0015,t,.9)
 wet.gain.setTargetAtTime(open?.03:['1','ramp','pool','return'].includes(id)?1.1:floorOf(id)==='carpet'?.3:.6,t,.5)
 // Jumps between destinations are not steps.
 if(id==='air'||moved>1||dt<=0)return
 const speed=moved/dt;walked+=moved
 if(speed<.15){walked=Math.min(walked,.3);return}
 const stride=.62+.1*speed
 if(walked>stride){walked=0;strike(id,Math.max(1,speed/1.4))}
}
export function birdCall(x:number,y:number,z:number,hz:number,open:boolean){
 if(!ctx||!on||ctx.state!=='running')return
 const pan=ctx.createPanner(),g=ctx.createGain(),t=ctx.currentTime
 pan.positionX.value=x;pan.positionY.value=y;pan.positionZ.value=z
 g.connect(pan).connect(dry)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(open?.055:.006,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.21)
 if(hz){
  const s=ctx.createOscillator();s.frequency.value=hz;s.frequency.exponentialRampToValueAtTime(hz*1.36,t+.12)
  s.connect(g);s.start();s.stop(t+.22)
 }else{
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=noise;f.frequency.value=630
  s.connect(f).connect(g);s.start(t,0,.22)
 }
}
