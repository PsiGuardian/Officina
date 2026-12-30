import {ShaderChunk} from 'three'

// IV.6 and IV.11. Bind-space tissue coordinates survive skinning and expressions.
// A normalized diffuse wrap redistributes part of the direct irradiance.
// Integral over the sphere of max(dot(N,L)+w,0)/(1+w)^2 equals that of Lambert.
export function patchSkin(shader,scale=1,sculpt=false){
 const direct='reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'
 const src=ShaderChunk.lights_physical_pars_fragment
 if(!src.includes(direct))throw Error('Three r170 attendu pour Derme')
 shader.uniforms.templateScale={value:scale}
 const common='varying vec3 restTissue;\n'
 shader.vertexShader='uniform float templateScale;\n'+common+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nrestTissue = position / templateScale;')
 shader.fragmentShader=common+shader.fragmentShader
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec3 mm = restTissue*1000.;
    ${scale===1||sculpt?'':`
    float face=smoothstep(1540.,1600.,mm.y)*smoothstep(81.,135.,mm.z);
    float lipBand=abs(mm.y-1622.-2.4*smoothstep(14.,25.,abs(mm.x)));
    float lip=(1.-smoothstep(3.,10.,lipBand))*(1.-smoothstep(17.,29.,abs(mm.x)))*face;
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.70,.78),lip);
    roughnessFactor=mix(roughnessFactor,.41,lip);`}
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
    float share=mix(.11,${scale===1?'.235':'.52'}+.14*thin,faceZone);
    vec3 flux=mix(irradiance,directLight.color*broad,share);
    reflectedLight.directDiffuse += flux * BRDF_Lambert(material.diffuseColor);`))
}
export function attachDermis(root){
 const materials=new Set()
 root.traverse(n=>{if(n.isMesh&&n.material)materials.add(n.material)})
 const skin=[...materials].find(m=>m.name==='Derme'&&m.userData.dermisVersion===6)
 if(!skin)return false
 const sculpt=skin.userData.sculptura===12||skin.userData.genesis===1
 const scale=skin.userData.templateScale||1
 if(scale!==1&&!skin.userData.genesis){
   skin.aoMapIntensity=sculpt?.32:.54
   skin.normalScale.set(.27,-.27)
 }
 skin.onBeforeCompile=shader=>patchSkin(shader,scale,sculpt)
 skin.customProgramCacheKey=()=> 'HUM-DERMIS-11-'+(scale!==1)+sculpt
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
