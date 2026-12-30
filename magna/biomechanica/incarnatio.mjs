import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {Quaternion} from 'three'

const root=new URL('../multitudo/',import.meta.url)
export const ids=Array.from({length:8},(_,i)=>'HUM-00'+(i+1))
export function key(id,lod){
 if(!ids.includes(id)||!Number.isInteger(lod)||lod<0||lod>4)throw Error('Sélection invalide')
 return id==='HUM-005'?String(lod):lod===2?id:id+'-LOD'+lod
}
async function request(path,signal){
 const res=await fetch(new URL(path,root),{signal})
 if(!res.ok)throw Error(path+' · HTTP '+res.status)
 return res
}
export function dispose(model){
 const resources=new Set()
 model.removeFromParent()
 model.traverse(o=>{
  if(!o.isMesh)return
  resources.add(o.geometry)
  if(o.skeleton)resources.add(o.skeleton)
  for(const mat of [o.material].flat()){
   resources.add(mat)
   for(const v of Object.values(mat))if(v?.isTexture)resources.add(v)
  }
 })
 for(const r of resources){r.source?.data?.close?.();r.dispose()}
}
function bind(model,rig){
 const bones=new Map()
 model.updateMatrixWorld(true)
 model.traverse(o=>{
  if(!o.isBone)return
  if(bones.has(o.name))throw Error('Joint dupliqué '+o.name)
  bones.set(o.name,o)
 })
 const order=rig.map(([name,parent])=>{
  const b=bones.get(name)
  if(!b||(parent>=0?b.parent.name!==rig[parent][0]:b.parent.isBone)||
    !b.matrixWorld.elements.every(Number.isFinite)||Math.abs(b.matrixWorld.determinant())<1e-8)
   throw Error('Squelette incompatible · '+name)
  if(parent<0&&!b.parent.matrixWorld.equals(model.matrixWorld))throw Error('Repère racine incompatible')
  return b
 })
 if(!model.getObjectByProperty('isSkinnedMesh',true))throw Error('Maillage non articulé')
 return order
}
export function studio(renderer,rig){
 const decoder=new KTX2Loader().setTranscoderPath(new URL('three/examples/jsm/libs/basis/',root).href).detectSupport(renderer)
 const loader=new GLTFLoader().setKTX2Loader(decoder)
 let catalog
 async function load(id,lod,signal,file){
  catalog??=await (await request('assets.json',signal)).json()
  const asset=catalog[key(id,lod)]
  if(!asset)throw Error('LOD non référencé')
  if(!crypto.subtle)throw Error('Utiliser HTTPS ou localhost pour vérifier les GLB')
  const chunks=[]
  if(file)chunks.push(file)
  else for(const part of asset.parts)chunks.push(await (await request(part,signal)).arrayBuffer())
  const blob=new Blob(chunks)
  if(blob.size!==asset.bytes)throw Error('Taille incorrecte · '+id)
  const buf=await blob.arrayBuffer()
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),v=>v.toString(16).padStart(2,'0')).join('')
  if(hash!==asset.sha256)throw Error('Empreinte incorrecte · '+id)
  signal.throwIfAborted()
  const {scene}=await loader.parseAsync(buf,'')
  try{
   signal.throwIfAborted()
   return {id,lod,scene,bones:bind(scene,rig),integrity:{path:asset.parts.join(" + "),expected:asset.sha256,sha256:hash}}
  }catch(e){dispose(scene);throw e}
 }
 load.dispose=()=>decoder.dispose();
 return load;
}

// Recalculer les repères au repos, jamais depuis une pose animée.
export function install(actor,next){
 const {root,bones,rest,q}=actor
 const turn=root.quaternion.clone()
 root.position.set(0,0,0);root.quaternion.identity()
 bones.forEach((b,j)=>{
  const src=next.bones[j]
  b.position.copy(src.position);b.scale.copy(src.scale)
  b.quaternion.copy(src.quaternion);q[j].copy(src.quaternion)
 })
 root.updateMatrixWorld(true)
 bones.forEach((b,j)=>rest[j].setFromMatrixPosition(b.matrixWorld))
 for(const side of ['_l','_r']){
  const parent=actor.D['foot'+side].parent
  parent.userData.bind=parent.getWorldQuaternion(new Quaternion())
 }
 const length=(x,y)=>actor.R(x).distanceTo(actor.R(y))
 const width=length('upperarm_l','upperarm_r')
 const arm=length('upperarm_r','lowerarm_r')+length('lowerarm_r','hand_r')
 const leg=length('thigh_r','calf_r')+length('calf_r','foot_r')
 actor.shape={arm,leg,torso:width/actor.base.width,limb:arm/actor.base.arm,lower:leg/actor.base.leg}
 root.quaternion.copy(turn)
 if(actor.skin)dispose(actor.skin.scene)
 actor.skin=next
 root.add(next.scene)
}
export function sync(actor,visible,showBones){
 actor.root.visible=visible
 actor.lines.visible=visible&&(showBones||!actor.skin)
 actor.dot.visible=visible
 if(actor.skin&&visible)actor.skin.bones.forEach((b,j)=>b.quaternion.copy(actor.bones[j].quaternion))
}
