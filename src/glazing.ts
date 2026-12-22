import * as T from 'three'
export function glazing(dust:T.Texture){
 return new T.MeshPhysicalMaterial({color:0xffffff,transmission:1,ior:1.52,thickness:.009,
  attenuationColor:0x9bd9b3,attenuationDistance:.24,roughness:.044,roughnessMap:dust,
  side:T.FrontSide,metalness:0})
}

// Capture one local sky and surroundings probe at a time. Three filters the
// half-float cube for physical materials when CubeCamera marks it dirty.
let probe:T.CubeCamera|undefined
let previousSky:T.Texture|null=null
let previousZone=''
export function reflectGlass(renderer:T.WebGLRenderer,scene:T.Scene,glass:T.MeshPhysicalMaterial|null,zone:string,prepare:()=>void){
 if(!glass)return
 if(!zone){
  if(probe){
   glass.envMap=null;glass.needsUpdate=true
   probe.renderTarget.dispose();probe=undefined
  }
  return
 }
 if(probe&&previousSky===scene.environment&&previousZone===zone)return
 if(!probe)probe=new T.CubeCamera(.25,180000,new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}))
 prepare()
 const hidden:T.Object3D[]=[]
 scene.traverseVisible(o=>{
  if((o as T.Mesh).material===glass||o.name==='oil'||o.name==='water'||o.name==='caustics')hidden.push(o)
 })
 const shadows=renderer.shadowMap.needsUpdate
 try{
  for(const o of hidden)o.visible=false
  renderer.shadowMap.needsUpdate=false
  if(zone==='entry')probe.position.set(19,2,19)
  else probe.position.set(-1,2,-1)
  probe.update(renderer,scene)
  if(!glass.envMap)glass.needsUpdate=true
  glass.envMap=probe.renderTarget.texture
  previousSky=scene.environment;previousZone=zone
 }finally{
  renderer.shadowMap.needsUpdate=shadows
  for(const o of hidden)o.visible=true
 }
}
