import {FrontSide} from 'three'

/** In glTF BLEND, opacity attenuates the dielectric highlight too. Recover a
 * bounded alpha from the existing PBR specular lobe, so only a reflected
 * light can brighten a transparent corneal shell. No screen-space decal. */
export function cornealReflection(root){
 const materials=new Set()
 root.traverse(node=>{
  const m=node.material
  if(m?.name==='Cornée'&&m.transparent&&m.isMeshStandardMaterial)materials.add(m)
 })
 for(const m of materials){
   m.side=FrontSide
   m.depthWrite=false
   m.color.setRGB(0,0,0)
   // Broaden the ideal point reflection to approximate a small studio source.
   m.roughness=.185
   if(m.isMeshPhysicalMaterial)m.clearcoatRoughness=.152
   m.onBeforeCompile=shader=>{
     const mark='#include <opaque_fragment>'
     if(!shader.fragmentShader.includes(mark))throw Error('Version de shader incompatible')
     shader.fragmentShader=shader.fragmentShader.replace(mark,`
       float specY = dot(outgoingLight, vec3(0.2126,0.7152,0.0722));
       diffuseColor.a = mix(opacity,0.88,1.0-exp(-1.5*specY));
       ${mark}`)
   }
   m.needsUpdate=true
 }
 return materials.size
}
