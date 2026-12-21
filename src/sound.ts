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
 ctx=new AudioContext();master=ctx.createGain();master.gain.value=.7;master.connect(ctx.destination)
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
function strike(id:string,pace:number){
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
// A bird call: a few rapid frequency sweeps, panned towards the bird and fading with distance. Synthesized, not a recording.
export function chirp(pitch:number,level:number,side:number){
 if(!ctx||!on||ctx.state!=='running'||level<.03)return
 const t=ctx.currentTime,pan=ctx.createStereoPanner(),g=ctx.createGain(),o=ctx.createOscillator()
 pan.pan.value=Math.max(-1,Math.min(1,side*.6));g.gain.value=0;o.type='sine';o.connect(g);g.connect(pan);pan.connect(dry)
 const notes=2+Math.floor(Math.random()*4)
 for(let i=0;i<notes;i++){const s=t+i*.085,f=pitch*(1+(Math.random()-.5)*.25);o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(f*1.45,s+.05);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.05*level,s+.008);g.gain.exponentialRampToValueAtTime(.0005,s+.06)}
 o.start(t);o.stop(t+notes*.085+.05)
}
