// Walking velocity, one call per frame. Exponential smoothing with 1 - exp(-dt k) gives the same curve at any frame rate:
// speeding up has a time constant of 1/9 s, stopping 1/14 s (about 0.1 m of glide at walking pace). No overshoot, no tween.
export const START=9,STOP=14
export function stride(v:{x:number,z:number},goalX:number,goalZ:number,dt:number){
 const k=1-Math.exp(-dt*(goalX*goalX+goalZ*goalZ<1e-12?STOP:START));v.x+=(goalX-v.x)*k;v.z+=(goalZ-v.z)*k;return v
}
