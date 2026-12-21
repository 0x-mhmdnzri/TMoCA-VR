import * as T from 'three'
export function glazing(dust:T.Texture){
 return new T.MeshPhysicalMaterial({color:0xffffff,transmission:1,ior:1.52,thickness:.009,
  attenuationColor:0x9bd9b3,attenuationDistance:.24,roughness:.044,roughnessMap:dust,
  side:T.FrontSide,metalness:0})
}
