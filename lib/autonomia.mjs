import * as T from '../three/build/three.module.js'
import {colliderBox,capsuleHits} from './play-space.mjs'
import {digest,readGLB} from './actus.mjs'

const bankId='animations-ual1-standard'
export const rigId=sex=>'humans-superhero-'+(sex==='F'?'female':'male')+'-fullbody'
export async function dependencies(sex,parse,dispose){
 const response=await fetch('./speculum-manifest.json')
 if(!response.ok)throw Error('Démarrer OFFICINA avec OFFICINA_ORIGINS')
 const manifest=await response.json()
 const [port,rig,ual,contact,corpus]=await Promise.all(['autonomia','organism-rig','ual-morphology-presentation','contact-presentation','corpus-workshop'].map(name=>import('/speculum-adapters/'+name+'.js')))
 async function fetchGLB(id){
  const m=manifest.models.find(m=>m.id===id)
  if(!m)throw Error('Référence absente • '+id)
  const res=await fetch('./speculum-assets/'+id+'.glb')
  if(!res.ok)throw Error('GLB absent ou non conforme • '+id)
  const data=new Uint8Array(await res.arrayBuffer())
  if(data.length!==m.bytes||await digest(data)!==m.sha256)throw Error('Empreinte invalide • '+id)
  readGLB(data)
  return {m,data}
 }
 const [avatar,library]=await Promise.all([fetchGLB(rigId(sex)),fetchGLB(bankId)])
 const bank=await parse(library.data)
 try{
  const glb=await parse(avatar.data)
  try{
   const runtime=port.createLocalHuman(sex)
   const source=ual.morphologyBank(glb,bank,avatar.m,library.m)
   const clips=rig.compatibleClips(glb.scene,source)
   const rejected=source.filter(c=>!clips.includes(c)).map(c=>c.name)
   if(!runtime.clip(clips,'walk')||!runtime.clip(clips,'idle'))throw Error('Rig UAL incompatible avec la marche ou le repos')
   glb.animations=clips
   return {glb,runtime,avatar,rejected,contact,corpus,bank:library.m,identity:manifest.renderIdentity.sha256}
  }catch(e){dispose(glb.scene);throw e}
 }finally{dispose(bank.scene)}
}
export function attach(entry,loaded){
 const {runtime,glb,identity,bank}=loaded
 entry.clips=glb.animations
 const hand=entry.mesh.getObjectByName('hand_r')
 entry.native={runtime,toolGrip:loaded.contact.toolGrip,corpus:loaded.corpus.createCorpus(entry.group),pelvis:entry.mesh.getObjectByName("pelvis"),identity,bank:bank.sha256,hand,palm:loaded.contact.rightPalm(entry.mesh,hand)?.point,rejected:loaded.rejected}
}
// Search on the existing ACTUS floor, preserving every authored object.
export function spawnNear(target,objects,entry,height){
 const boxes=objects.filter(o=>o.collider!=='none').map(o=>colliderBox(o,entry(o.id).group))
 const b=target?colliderBox(target,entry(target.id).group):null
 const c=b?.getCenter(new T.Vector3())??new T.Vector3()
 const half=b?.getSize(new T.Vector3()).multiplyScalar(.5)??new T.Vector3()
 for(const gap of [.65,.95,1.3,2,3,5,8])for(let i=0;i<16;i++){
  const t=i*Math.PI/8,x=Math.sin(t),z=Math.cos(t)
  const radius=gap+Math.min(Math.abs(x)<1e-6?Infinity:half.x/Math.abs(x),Math.abs(z)<1e-6?Infinity:half.z/Math.abs(z))
  const p=new T.Vector3(c.x-x*radius,0,c.z-z*radius)
  if(!boxes.some(box=>capsuleHits(p,.28,height,box)))return {p,yaw:t}
 }
 throw Error('Aucun espace libre autour de cette cible.')
}
export function placeActor(o,spawn){
 o.rotation=[0,T.MathUtils.radToDeg(spawn.yaw),0]
 const foot=new T.Vector3(...o.center);foot.y-=o.size[1]/2
 o.position=spawn.p.clone().sub(foot.multiplyScalar(o.scale).applyAxisAngle(new T.Vector3(0,1,0),spawn.yaw)).toArray()
}
export function diagnostics(o,e){
 const buffers=new Set(),textures=new Set(),bones=new Set()
 let texels=0,triangles=0
 e.mesh.traverse(n=>{
  if(n.isBone)bones.add(n.name)
  if(!n.isMesh)return
  const g=n.geometry
  triangles+=Math.floor((g.index?.count??g.attributes.position?.count??0)/3)*(n.count??1)
  for(const a of [g.index,...Object.values(g.attributes)])if(a?.array)buffers.add(a.array.buffer)
  for(const m of [n.material].flat())for(const t of Object.values(m||{})){
   if(!t?.isTexture||textures.has(t.source))continue
   textures.add(t.source);texels+=(t.image?.width||0)*(t.image?.height||0)
  }
 })
 const clips=new Set(e.clips.map(c=>c.name))
 return {id:o.id,name:o.name,triangles,geometryBytes:[...buffers].reduce((s,b)=>s+b.byteLength,0),rgba8Estimate:texels*4,
  bones:bones.size,clips:clips.size,missingBindings:Object.values(o.locomotion??{}).filter(name=>name&&!clips.has(name)),
  missingAnchors:(o.interactions??[]).filter(a=>a.anchor&&!o.anchors.some(p=>p.kind===a.anchor)).map(a=>a.anchor),
  native:e.native?{sex:e.native.runtime.sex,hand:!!e.native.hand,palm:!!e.native.palm,rejected:e.native.rejected,origin:e.native.identity,bank:e.native.bank}:null}
}
