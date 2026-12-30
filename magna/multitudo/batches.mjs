import * as T from 'three'
import {sampleIdle} from './face.mjs'
import {coverage} from './policy.mjs'
export function animate(actor,phase,time){
 const t=time*.001+phase*1.41
 actor.idle.sample=sampleIdle(t)
 actor.pose.head=.38*Math.sin(.82*t)
 actor.pose.elbow=.18+.13*Math.cos(t)
 actor.apply()
}
const mask=`
float tile = mod(floor(gl_FragCoord.x),4.)+4.*mod(floor(gl_FragCoord.y),4.);
float gate = (mod(tile*7.,16.)+.5)/16.;
if(vCut<0. ? gate < -vCut : gate >= vCut) discard;
`
export function dissolve(m,uniform){
 const patch=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=function(s,r){
  patch.call(this,s,r)
  s.uniforms.cut=uniform
  s.fragmentShader='uniform float cut;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+mask.replaceAll('vCut','cut'))
 }
 m.customProgramCacheKey=()=>key+'-fade'
}
const params=`
attribute vec4 skinIndex;
attribute vec4 skinWeight;
attribute vec2 phaseCut;
uniform highp sampler2D poses;
uniform mat4 b0,b1;
varying float vCut;
mat4 bone(float i){
 ivec2 uv=ivec2(int(i)*4,int(phaseCut.x));
 return mat4(texelFetch(poses,uv,0),texelFetch(poses,uv+ivec2(1,0),0),
 texelFetch(poses,uv+ivec2(2,0),0),texelFetch(poses,uv+ivec2(3,0),0));
}
`
function material(node,tex){
 const original=node.material,m=original.clone()
 m.customProgramCacheKey=()=>original.customProgramCacheKey()+'-atlas'
 m.onBeforeCompile=(s,r)=>{
  original.onBeforeCompile(s,r)
  Object.assign(s.uniforms,{poses:{value:tex},b0:{value:node.bindMatrix},b1:{value:node.bindMatrixInverse}})
  s.vertexShader=params+s.vertexShader.replace('#include <skinbase_vertex>',`
   vCut=phaseCut.y;
   mat4 poseMatrix=b1*(bone(skinIndex.x)*skinWeight.x+bone(skinIndex.y)*skinWeight.y+
      bone(skinIndex.z)*skinWeight.z+bone(skinIndex.w)*skinWeight.w)*b0;`)
   .replace('#include <skinnormal_vertex>',`objectNormal=mat3(poseMatrix)*objectNormal;
   #ifdef USE_TANGENT
    objectTangent=mat3(poseMatrix)*objectTangent;
   #endif`)
   .replace('#include <skinning_vertex>','transformed=(poseMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader='varying float vCut;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+mask)
 }
 return m
}
// A single palette texture for all pieces. Each row is a complete animated rig.
export function batch(scene,driver,capacity,phases,solve=animate){
 const nodes=[]
 driver.root.updateMatrixWorld(true)
 driver.root.traverse(n=>{if(n.isSkinnedMesh)nodes.push(n)})
 const rig=nodes[0].skeleton,size=rig.bones.length*16
 if(nodes.some(n=>n.skeleton!==rig||!n.matrixWorld.equals(new T.Matrix4())))throw Error('Repère HUM-005 incompatible')
 const data=new Float32Array(phases*size)
 const tex=new T.DataTexture(data,size/4,phases,T.RGBAFormat,T.FloatType)
 const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage)
 const meshes=nodes.map(n=>{
  const g=new T.BufferGeometry()
  g.index=n.geometry.index
  for(const [k,v] of Object.entries(n.geometry.attributes))g.setAttribute(k,v)
  g.setAttribute('phaseCut',attr)
  const m=new T.InstancedMesh(g,material(n,tex),capacity)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false;m.count=0;m.visible=false;scene.add(m);return m
 })
 let tick=-1,count=0
 const used=new Uint8Array(phases),sampled=new Uint8Array(phases)
 const matrix=new T.Matrix4(),scale=new T.Vector3()
 return {
  reset(){count=0;used.fill(0)},
  put(p,alpha){
   if(count>=capacity)throw Error('Capacité dépassée')
   used[p.id%phases]=1
   attr.setXY(count,p.id%phases,coverage(alpha))
   matrix.makeRotationY(p.yaw).scale(scale.setScalar(p.scale??1)).setPosition(p.x,p.y??0,p.z)
   for(const m of meshes)m.setMatrixAt(count,matrix)
   count++
  },
  flush(time){
   let solves=0
   if(count){
    if(tick!==time){sampled.fill(0);tick=time}
    for(let i=0;i<phases;i++){
     if(!used[i]||sampled[i])continue
     sampled[i]=1
     solve(driver,i,tick)
     rig.update()
     data.set(rig.boneMatrices.subarray(0,size),i*size)
     solves++
    }
    if(solves)tex.needsUpdate=true
   }
   for(const m of meshes){
    m.visible=count>0;m.count=count
    if(count){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,count*16);m.instanceMatrix.needsUpdate=true}
   }
   if(count)attr.needsUpdate=true
   return solves
  },
  dispose(){
   for(const m of meshes){m.removeFromParent();m.dispose();m.geometry.dispose();m.material.dispose()}
   tex.dispose()
  }
 }
}
