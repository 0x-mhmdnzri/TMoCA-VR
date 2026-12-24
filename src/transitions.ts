// Motion for discrete changes only: panels, hints, the loading cover and lamp switching.
// Walking, mouse look, the XR head pose and the astronomical state stay in the render loop and are never tweened here.
// Each element owns at most one tween; a new request kills the old one, so rapid toggling cannot stack animations.
// Reduced motion (the OS setting) makes every duration zero: the end state is applied at once.
import {gsap} from 'gsap'
// Fades follow wall-clock time. GSAP's default lag smoothing counts any frame over 500 ms as 33 ms,
// which on the software path (frames of several seconds) stretched a 0.35 s fade to minutes.
gsap.ticker.lagSmoothing(0)

export const MOTION={panelIn:.18,panelOut:.14,cover:.35,lamps:.35,ease:'power2.out',easeIn:'power2.in'}
const reduce=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
const time=(s:number)=>reduce?.matches?0:s
const owned=new WeakMap<object,gsap.core.Tween>()
function claim(target:object,tween:gsap.core.Tween){owned.get(target)?.kill();owned.set(target,tween);return tween}

/** True when the element is shown or fading in, false when hidden or fading out. */
export const isOpen=(el:HTMLElement)=>!el.hidden&&el.dataset.closing!=='1'

/** Fade to the element's own CSS opacity. Inline opacity is cleared afterwards so stylesheets keep control. */
export function show(el:HTMLElement,duration=MOTION.panelIn){
 if(isOpen(el))return
 const from=el.hidden?0:+getComputedStyle(el).opacity
 delete el.dataset.closing;el.hidden=false
 gsap.set(el,{clearProps:'opacity'});const to=+getComputedStyle(el).opacity
 claim(el,gsap.fromTo(el,{opacity:from},{opacity:to,duration:time(duration),ease:MOTION.ease,onComplete:()=>{gsap.set(el,{clearProps:'opacity'})}}))
}

export function hide(el:HTMLElement,duration=MOTION.panelOut){
 if(!isOpen(el))return
 el.dataset.closing='1'
 // A closing panel gives up focus at once, as an instantly hidden one would, so keys reach the walk controls during the fade.
 if(el.contains(document.activeElement))(document.activeElement as HTMLElement).blur()
 claim(el,gsap.to(el,{opacity:0,duration:time(duration),ease:MOTION.easeIn,onComplete:()=>{el.hidden=true;delete el.dataset.closing;gsap.set(el,{clearProps:'opacity'})}}))
}

export const toggle=(el:HTMLElement,on=!isOpen(el))=>on?show(el):hide(el)

/** Ease a numeric field towards a goal; returns true while it is still moving. */
export function approach<T extends object>(target:T,key:keyof T&string,goal:number,duration:number,onUpdate?:()=>void){
 const t=owned.get(target)
 if((target as Record<string,number>)[key]===goal&&!t?.isActive())return false
 if(t?.isActive()&&(t.vars as Record<string,unknown>)[key]===goal)return true
 claim(target,gsap.to(target,{[key]:goal,duration:time(duration),ease:'power1.out',overwrite:true,onUpdate}))
 return true
}
export const moving=(target:object)=>!!owned.get(target)?.isActive()
/** Stop and forget whatever tween an element or object owns, for components that are being removed. */
export function release(target:object){owned.get(target)?.kill();owned.delete(target)}
