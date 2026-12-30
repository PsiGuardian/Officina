import {ShaderChunk} from 'three'

// IV.6 only. Bind-space tissue coordinates survive skinning and expressions.
// A normalized diffuse wrap redistributes part of the direct irradiance.
// Integral over the sphere of max(dot(N,L)+w,0)/(1+w)^2 equals that of Lambert.
export function patchSkin(shader){
 const direct='reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'
 const src=ShaderChunk.lights_physical_pars_fragment
 if(!src.includes(direct))throw Error('Three r170 attendu pour Derme')
 const common='varying vec3 restTissue;\n'
 shader.vertexShader=common+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nrestTissue = position;')
 shader.fragmentShader=common+shader.fragmentShader
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec3 mm = restTissue*1000.;
    float dx = abs(mm.x)-33.8;
    float lidY=1690.91+.010*dx*dx-.033*dx;
    float wet=exp(-pow(abs(mm.y-lidY)/.43,2.0))*(1.-smoothstep(8.,12.5,abs(dx)))*smoothstep(126.,139.,mm.z);
    roughnessFactor=mix(roughnessFactor,.196,wet*.84);`)
  .replace('#include <lights_physical_pars_fragment>',src.replace(direct,`
    vec3 widths=vec3(.32,.155,.095);
    float incidence=dot(geometryNormal,directLight.direction);
    vec3 broad=max(vec3(incidence)+widths,vec3(0.0))/((1.+widths)*(1.+widths));
    float faceZone=smoothstep(1.51,1.58,restTissue.y);
    float thin=smoothstep(.061,.079,abs(restTissue.x))*(1.-smoothstep(.067,.10,restTissue.z));
    float share=mix(.11,.235+.14*thin,faceZone);
    vec3 flux=mix(irradiance,directLight.color*broad,share);
    reflectedLight.directDiffuse += flux * BRDF_Lambert(material.diffuseColor);`))
}
export function attachDermis(root){
 const materials=new Set()
 root.traverse(n=>{if(n.isMesh&&n.material)materials.add(n.material)})
 const skin=[...materials].find(m=>m.name==='Derme'&&m.userData.dermisVersion===6)
 if(!skin)return false
 skin.onBeforeCompile=patchSkin
 skin.customProgramCacheKey=()=> 'HUM005-DERMIS-6'
 skin.needsUpdate=true
 for(const m of materials){
   if(m.name==='Cornée'){
     m.roughness=.161
     if(m.isMeshPhysicalMaterial)m.clearcoatRoughness=.137
   }
   if(m.name==='Sclère chaude')m.roughness=.285
 }
 return true
}
