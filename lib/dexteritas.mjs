import {prepareWork,sampleWork} from './operatio.mjs'
import * as T from '../three/build/three.module.js'
import {walkStep} from './play-space.mjs'
import {gripPatch} from './naturalitas.mjs'
const V=T.Vector3
export function chooseHand(port,target,dual=false){
 if(dual||!port.palm)return 1
 const shoulder=i=>port.rig?.arms?.[i]?.[0]?.getWorldPosition(new V())??port.palm(i)
 const l=shoulder(0),r=shoulder(1)
 if(!r)return 0
 return l&&l.distanceTo(target)+.045<r.distanceTo(target)?0:1
}
export function surface(port,e,anchor,profile){
 const patch=gripPatch(e,anchor)
 return port.handleSurface?.(profile,e.group,anchor,patch)??patch
}
export function startTool(s,entry,transfer=false,fill=false){
 if(!s?.carry||s.flow||!s.grounded||s.water||s.seat||!s.native?.corpus?.stroke)throw Error('Saisir un objet et retrouver un appui stable.')
 const o=s.carry,e=entry(o.id),profile=s.native.corpus.toolProfile(e.mesh)
 const points=o.anchors.filter(a=>a.kind==='grasp')
 if(points.length!==1)throw Error('Un seul repère de prise principale est requis.')
 if(!transfer&&!profile)throw Error('Aucun geste calibré pour ce modèle.')
 if(!transfer&&profile.kind==='shovel'&&(Math.hypot(points[0].position[0],points[0].position[2])>.03||points[0].position[1]<.65||points[0].position[1]>.99||o.scale<.85||o.scale>1.15))
  throw Error('Replacer la prise sur le haut du manche ou vérifier l’échelle de la pelle.')
 let receiving
 if(transfer&&s.site?.items.get(o.id)?.role==='shovel'&&s.site.domain.content(s.site.items.get(o.id).key).soilG)throw Error('Décharger la pelle avant le transfert.')
 if(transfer){
  const first=new V(...points[0].position)
  const along=profile?.kind==='bucket'?new V(s.hand?1:-1,0,0):new V(0,-1,0)
  const offset=first.clone().addScaledVector(along,.122/o.scale)
  const patch=gripPatch(e,{position:offset.toArray()})
  if(!patch)throw Error('Aucune seconde prise sur cette surface.')
  receiving=e.group.worldToLocal(patch.project(e.group.localToWorld(offset)).point)
  if(receiving.distanceTo(first)*o.scale<.09)throw Error('Prises trop proches pour un transfert.')
 }
 const work=transfer?{phase:'transfert'}:prepareWork(s,o,profile,fill)
 const {phase}=work
 const initial={position:e.group.position.clone(),quaternion:e.group.quaternion.clone()}
 s.blockedBy=null
 return {tool:true,receiving,profile,...work,o,initial,goal:initial,a:{kind:'grab',label:phase},target:e.group.localToWorld(new V(...points[0].position)),
  elapsed:0,duration:transfer?1.32:2.25+(phase==='creuser'?work.item.config.scoopG/8000*work.resistance+.36*(work.resistance-1):0),progress:0,hand:s.hand??1,contact:false}
}
export function finishTool(s,f){
 if(!f.error&&!f.contact)f.error='Contact de travail non confirmé'
 if(!f.error){
  if(f.phase==='transfert')s.hand=1-f.hand
  else f.receipt=f.tx.commit()
 }else f.tx?.cancel()
 s.flow=null
 return f
}
export function toolPose(s,port,actor,g,local,wanted,q,anchor){
 const f=s.flow
 if(!f?.tool){
  const item=s.carry&&s.site?.items.get(s.carry.id)
  if(!f&&item?.role==='shovel'&&s.site.domain.content(item.key).soilG){
   port.loadedBlade(actor,s.hand,wanted,q,1)
   return {secondary:new V(0,anchor.position[1]-.26,-.018),assist:1,primary:1}
  }
  return null
 }
 const u=f.progress,k=f.phase==='transfert'?'transfer':f.profile.kind
 const sample=k!=='shovel'?u:f.phase==='creuser'?Math.min(u,.75):Math.max(u,.25)
 const pose=port.stroke(k,sample,port.motion.ease)
 const side=1-f.hand
 const mid=port.carryPoint(true)
 const slide=(a,b)=>port.motion.ease((u-a)/(b-a))
 let secondary,assist=pose.engage,primary=1
 if(k==='transfer'){
  const dest=port.carryPoint(false,side)
  dest.y-=.1*port.motion.effort(f.o.massKg??1)
  mid.y=(wanted.y+dest.y)*.5
  mid.addScaledVector(new V(0,0,1).applyQuaternion(actor.quaternion),-.11)
  wanted.lerp(mid,slide(0,.39)).lerp(dest,slide(.61,1))
  assist=slide(.12,.48);primary=1-slide(.52,.88)
  secondary=f.receiving.clone().lerp(local,slide(.58,.82))
  if(Math.abs(f.receiving.y-local.y)*g.scale.x>.08)q.multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),(side?-1:1)*.65*pose.engage))
 }else{
  if(k==='shovel')wanted.lerp(mid,pose.engage).addScaledVector(new V(1,0,0).applyQuaternion(actor.quaternion),(side?1:-1)*.095*pose.engage)
  if(k==='shovel')q.multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),(side?-1:1)*(.4*pose.engage+.08*pose.lift)))
  if(f.phase==='remplir'){
   pose.tilt=0
   wanted.y-=.13*pose.engage
  }else{
   port.directTool(f.profile,pose,actor,local,wanted,q,s.feet,g.scale.x,f.hand)
   if(k==='shovel'){
    const tip=new V(...f.profile.tip).sub(local).multiplyScalar(g.scale.x).applyQuaternion(q).add(wanted)
    const h=s.site.domain.level(tip.x,tip.z)
    if(h!=null)wanted.y+=(h-s.feet.y)*pose.work
    if(f.phase==='décharger'){
     wanted.y+=.045*pose.work
     wanted.addScaledVector(new V(0,0,1).applyQuaternion(actor.quaternion),-.018*pose.lift)
    }
   }
  }
  if(k==='shovel'){
   const loaded=f.phase==='creuser'?slide(.765,.98):1-slide(.02,.235)
   port.loadedBlade(actor,f.hand,wanted,q,loaded)
   wanted.addScaledVector(new V(0,0,1).applyQuaternion(actor.quaternion),-.065*Math.sin(Math.PI*loaded))
   assist=f.phase==='creuser'?slide(0,.24):1-slide(.76,1)
   if(f.phase==='creuser')pose.engage=Math.min(1,pose.engage*(1+.12*(f.resistance-1)))
   pose.engage*=1-loaded
   secondary=new V(0,anchor.position[1]-T.MathUtils.lerp(.16+pose.slide+.035*(f.resistance-1)*pose.work,.26,loaded),-.018)
  }
 }
 return {...pose,assist,primary,secondary,side}
}
export function observeTool(s,g,pose,hands){
 const f=s.flow
 if(!pose||!f||f.reverse)return
 const active=hands.filter((h,i)=>(i?pose.assist:pose.primary)>.999)
 const ready=active.length&&active.every(h=>h?.accepted)
 if(f.phase==='transfert'){
  if(ready&&active.length===2)f.contact=true
  if((!f.contact&&f.progress>.52)||!hands.some(h=>h?.accepted)){f.reverse=true;f.error='Transfert hors de portée'}
 }else{
  const lip=new V(...f.profile.tip)
  if(f.hand===1&&!f.profile.custom)lip.x*=-1
  const tip=g.localToWorld(lip)
  f.clearance=s.native.corpus.shaftClearance?.(g,f.profile)
  if(f.clearance!=null&&f.clearance<.135){
   f.reverse=true;f.error='Manche trop proche de la tête';return
  }
  if(f.profile.kind==='shovel'&&f.progress>=.25&&f.progress<=.75&&!ready){
   f.reverse=true;f.error='Prise à deux mains interrompue';return
  }
  try{sampleWork(s,f,tip,pose,ready,active)}
  catch(e){f.reverse=true;f.error=e.message}
 }
}
export function score(sample){
 if(!sample?.gaps?.length)return 'non mesuré'
 if(sample.crossings||sample.depth>.003)return 'intersection'
 if(sample.near<2)return 'faible'
 return sample.opposed?'opposition':'proximité'
}

// Retain manual heading. Try a short diagonal only near a free side of the
// obstruction and require both capsule and load to admit the same movement.
export function skirt(s,entry,result,admit){
 if(admit(s,entry,result.next,result.heading))return true
 const id=s.blockedBy,box=s.obstacles.find(b=>b.id===id)?.box
 const v=result.next.clone().sub(s.feet),n=v.length()
 if(!box||n<1e-6)return false
 const center=entry(s.carry.id).group.localToWorld(new V(...s.carry.center))
 const side=new V(v.z,0,-v.x).normalize()
 const extent=box.getSize(new V())
 const half=(Math.abs(side.x)*extent.x+Math.abs(side.z)*extent.z)*.5
 const lateral=side.dot(center.sub(box.getCenter(new V())))
 if(half-Math.abs(lateral)>.35)return false
 const sign=Math.sign(lateral)||1
 for(const fraction of [.45,0]){
  const delta=v.clone().multiplyScalar(fraction).addScaledVector(side,sign*n*Math.sqrt(1-fraction*fraction))
  const next=walkStep(s.feet,delta,s.radius,s.height,s.obstacles,0)
  if(side.dot(next.clone().sub(s.feet))*sign<n*.35||!admit(s,entry,next,s.yaw))continue
  result.next=next;result.heading=s.yaw
  s.detour=id
  return true
 }
 s.blockedBy=id
 return false
}

// Workshop markers only. Derive their pose from the current or replayed row.
export function toolVisuals(scene){
 const group=new T.Group()
 const mesh=(geometry,color)=>{
  const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,opacity:.76,depthWrite:false}))
  group.add(m);return m
 }
 const stream=mesh(new T.CylinderGeometry(.012,.019,1,10),0x51d4ff)
 return row=>{
  if(!row?.spout||row.error||row.phase!=='verser'){group.removeFromParent();return}
  if(!group.parent)scene.add(group)
  const [x,y,z]=row.spout
  stream.position.set(x,(y+row.floor)/2,z)
  stream.scale.y=Math.max(.001,y-row.floor)
 }
}
