import {carriedKg} from './operatio.mjs'
import {chooseHand,finishTool,toolPose,observeTool,surface,score} from './dexteritas.mjs'
import {sweptLoad} from './naturalitas.mjs'
import * as T from '../three/build/three.module.js'
import {colliderBox,walkStep} from './play-space.mjs'
const V=T.Vector3,up=new V(0,1,0)
export const pose=g=>({position:g.position.clone(),quaternion:g.quaternion.clone()})
const point=(g,v)=>g.localToWorld(new V(...v))
export function nearestSurface(mesh,p,maxGap=.15){
 mesh.updateWorldMatrix(true,true)
 const ray=new T.Raycaster(p.clone().addScaledVector(up,maxGap),new V(0,-1,0),0,2*maxGap)
 const hit=ray.intersectObject(mesh,true).find(h=>h.face&&h.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(h.object.matrixWorld)).y>.82)
 return hit?.point
}
// Five vertical probes prevent balancing a box on a single corner.
export function landing(s,o,entry,objects){
 const g=entry(o.id).group,box=colliderBox(o,g),size=box.getSize(new V())
 const center=box.getCenter(new V()),offset=g.position.clone().sub(center)
 const axis=new V(0,0,1).applyAxisAngle(up,s.yaw)
 const side=new V(o.anchors.filter(a=>a.kind==='grasp').length>1?0:s.hand===0?.14:-.14,0,0).applyAxisAngle(up,s.yaw)
 const candidates=objects.filter(x=>x!==o&&x!==s.actor&&!s.hidden.has(x.id)&&x.collider==='box').map(x=>{
  const e=entry(x.id),bounds=colliderBox(x,e.group)
  return {x,e,bounds}
 }).filter(c=>c.bounds.max.y>s.feet.y+.01&&c.bounds.max.y<s.feet.y+1.23).sort((a,b)=>b.bounds.max.y-a.bounds.max.y)
 for(const d of [.44,.49,.54,.59,.64,.69]){
  const p=s.feet.clone().add(side).addScaledVector(axis,d)
  for(const {x,e,bounds} of candidates){
   p.y=bounds.max.y
   const samples=[[0,0],[-1,-1],[-1,1],[1,-1],[1,1]].map(([i,j])=>p.clone().add(new V(i*size.x*.46,0,j*size.z*.46)))
   if(!samples.every(q=>bounds.containsPoint(q)))continue
   const hits=samples.map(q=>nearestSurface(e.mesh,q))
   if(hits.some(h=>!h||Math.abs(h.y-hits[0].y)>.015))continue
   p.y=hits[0].y+size.y*.5+.002
   return {position:p.add(offset),quaternion:g.quaternion.clone(),support:x.id}
  }
 }
 const d=Math.max(.44,s.radius+Math.max(size.x,size.z)*.5+.025)
 return {position:s.feet.clone().add(side).addScaledVector(axis,d).add(offset).addScaledVector(up,size.y*.5+(s.site?.domain.level(s.feet.x+side.x+axis.x*d,s.feet.z+side.z+axis.z*d)??s.feet.y)-s.feet.y),quaternion:g.quaternion.clone()}
}
export function beginFlow(s,o,a,entry,objects){
 const g=entry(o.id).group,drop=s.carry===o&&a.kind==='grab'
 const item=s.site?.items.get(o.id)
 if(drop&&item?.role==='shovel'&&s.site.domain.content(item.key).soilG)throw Error('U pour décharger la pelle avant la dépose.')
 if(s.seat||s.water||s.carry&&!drop)throw Error('Libérer le poste ou les mains.')
 if(!drop&&s.velocityY!==0)throw Error('Retrouver un appui stable.')
 const points=o.anchors.filter(x=>x.kind==='grasp')
 const handle=a.kind==='grab'?points[0]:points[0]??o.anchors.find(x=>x.kind==='hand')
 const target=point(g,handle?.position??o.center)
 if(a.kind==='grab'&&points[1])target.lerp(point(g,points[1].position),.5)
 if(!drop)s.hand=chooseHand(s.native.corpus,target,points.length>1)
 const goal=drop?landing(s,o,entry,objects):pose(g)
 return {o,a,drop,goal,initial:pose(g),target,handle,phase:drop?'dépose':'approche',elapsed:0,stall:0,
  duration:.72+.32*s.native.corpus.motion.effort(o.massKg??1),progress:0}
}
export function approach(s,f,dt,move){
 const delta=f.target.clone().sub(s.feet);delta.y=0
 const distance=delta.length(),angle=Math.atan2(delta.x,delta.z)-s.yaw
 const turn=distance<.01?0:Math.atan2(Math.sin(angle),Math.cos(angle))
 const yaw=s.yaw+T.MathUtils.clamp(turn,-dt*3.4,dt*3.4)
 const thin=f.a?.kind==="grab"&&f.o.size[2]*f.o.scale<.16
 const remaining=Math.max(0,distance-(thin?.365:.415))
 const step=Math.abs(turn)<.45?Math.min(remaining,1.35*dt):0
 const next=walkStep(s.feet,delta.normalize().multiplyScalar(step),s.radius,s.height,s.obstacles,0)
 const travel=next.distanceTo(s.feet)
 move(next,yaw)
 f.stall=step&&travel<.0001?f.stall+dt:0
 if(Math.abs(turn)<.035&&(remaining<.002||f.stall>.1)){
  if(distance>.72)throw Error('Approche bloquée.')
  f.phase=f.a?.kind==='grab'?'appuis':'contact';f.elapsed=0
 }
 return travel/Math.max(.0001,dt)
}
// Run the current segment backwards, then unwind its predecessors.
export function reverseFlow(s){
 const f=s?.flow
 if(!f||f.error||['relâchement','retour'].includes(f.phase))return false
 f.tx?.cancel();f.error='Geste annulé';f.reverse=true;f.frozen=false
 if(f.phase==='approche')s.flow=null
 return true
}
export function advanceFlow(s,dt,move,articulate){
 const f=s.flow
 if(f.phase==='approche')return approach(s,f,dt,move)
 const effort=f.phase==='creuser'&&f.tx?Math.min(.25,f.tx.read().workJ/60):0
 f.elapsed=Math.max(0,f.elapsed+(f.reverse?-dt:dt/(1+effort)))
 const times={appuis:.55,contact:.54,prise:.14,relâchement:.36,retour:.38}
 f.progress=s.native.corpus.motion.ease(f.elapsed/(times[f.phase]??f.duration))
 if(f.phase==='articulation')articulate(f)
 return 0
}
export function progressFlow(s){
 const f=s.flow
 if(!f||f.phase==='approche'||(f.reverse?f.progress>0:f.progress<1))return
 if(f.tool)return finishTool(s,f)
 const go=phase=>{f.phase=phase;f.elapsed=f.progress=0}
 if(f.reverse){
  if(f.phase==='levage'){s.carry=null;s.loadPose=null}
  const prior={levage:['prise',.14],prise:['contact',.54],articulation:['contact',.54]}
  if(prior[f.phase]){
   const [phase,elapsed]=prior[f.phase]
   Object.assign(f,{phase,elapsed,progress:1});return
  }
  s.flow=null;return f
 }
 switch(f.phase){
 case 'appuis':go('contact');break
 case 'contact':
  if((f.a.kind==='grab'||f.handle&&s.native?.corpus?.stance)&&s.contacts.hands.some(h=>!h?.accepted)){
   f.error='Prise hors de portée • rapprocher ou déplacer le repère';go('retour')
  }else go(f.a.kind==='grab'?'prise':'articulation')
  break
 case 'prise':s.carry=f.o;go('levage');break
 case 'dépose':s.carry=null;s.loadPose=null;go('relâchement');break
 case 'articulation':s.flags.set(f.a.id,!s.flags.get(f.a.id));go('relâchement');break
 default:s.flow=null;return f
 }
}
export function hold(s,entry,hands){
 const f=s.flow,o=f?.o??s.carry,g=entry(o.id).group,actor=entry(s.actor.id).group
 const port=s.native.corpus,m=port.motion
 const grips=o.anchors.filter(a=>a.kind==='grasp'),right=grips[0]??{position:o.center}
 const dual=!!grips[1],weight=carriedKg(s,o)
 const phase=f?.phase,u=f?.progress??1
 const attached=f?.tool?1:phase==='levage'?u:phase==='dépose'?1-u:f?0:1
 const reach=phase==='contact'?u:['relâchement','retour'].includes(phase)?1-u:1
 const closure=phase==='contact'||phase==='retour'?0:phase==='prise'?u:phase==='relâchement'?1-u:1
 const q=actor.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(up,-T.MathUtils.degToRad(right.yaw||0)))
 const local=new V(...right.position)
 if(dual)local.lerp(new V(...grips[1].position),.5)
 const hand=dual?1:s.hand??1
 let wanted=port.carryPoint(dual,hand)
 if(!wanted)throw Error('Chaîne du bras incomplète.')
 wanted.y-=.1*m.effort(weight)
 // Filter gait noise in the actor frame. Heading and forward travel remain immediate.
 if(s.dt>0){
  const localGoal=actor.worldToLocal(wanted.clone())
  if(s.loadPose?.id!==o.id)s.loadPose={id:o.id,point:localGoal}
  else s.loadPose.point.lerp(localGoal,1-Math.exp(-s.dt/.105))
  wanted=actor.localToWorld(s.loadPose.point.clone())
  const bottom=(right.position[1]-o.center[1]+o.size[1]/2)*g.scale.y
  let rise=0
  for(const {box,id} of s.obstacles){
   if(id===o.id||box.max.y>s.feet.y+1.05)continue
   const gap=Math.hypot(wanted.x-T.MathUtils.clamp(wanted.x,box.min.x,box.max.x),wanted.z-T.MathUtils.clamp(wanted.z,box.min.z,box.max.z))
   const extension=Math.max(o.size[0],o.size[2])*g.scale.y
   rise=Math.max(rise,(box.max.y+.055+bottom-wanted.y)*m.ease((extension+.48-gap)/.48))
  }
  wanted.y+=Math.min(.25,rise)
 }
 const gesture=toolPose(s,port,actor,g,local,wanted,q,right)
 if(s.carry){
  const before=pose(g)
  const to=wanted.sub(local.multiplyScalar(g.scale.x).applyQuaternion(q))
  if(f&&!f.tool){
   g.position.copy(f.goal.position).lerp(to,attached)
   g.quaternion.copy(f.goal.quaternion).slerp(q,attached)
  }else{g.position.copy(to);g.quaternion.copy(q)}
  const hit=sweptLoad(o,g,before,g,s.obstacles??[])
  if(hit!=null){
   g.position.copy(before.position);g.quaternion.copy(before.quaternion)
   s.blockedBy=hit
   if(f&&!f.reverse){reverseFlow(s);f.error='Trajet bloqué par '+hit;f.elapsed=Math.max(0,f.elapsed-s.dt)}
  }
  g.updateMatrixWorld(true)
 }
 const target=point(g,right.position)
 m.bend(target.y-(s.feet?.y??0)-(f?.profile?.kind==='shovel'&&phase!=='transfert'?.26*gesture.engage:0),reach,weight*attached)
 function grasp(i,p,weight,a){
  // A guard may reject an early pose. Resume gradually from the animation.
  const blend=phase==='contact'?Math.min(reach,(f.arms?.[i]??0)+4*s.dt):reach*weight
  const boxes=(s.obstacles??[]).filter(b=>b.id!==o.id).map(b=>b.box)
  const result=port.reach(i,p,blend,boxes,a)
  if(phase==='contact')(f.arms??=[])[i]=result?.guarded?0:blend
  hands.push(result)
 }
 const primary=gesture?.primary??1
 grasp(hand,target,primary,right)
 const assist=gesture?.assist??1
 if(dual)grasp(0,point(g,grips[1].position),1,grips[1])
 if(gesture?.secondary)grasp(1-hand,g.localToWorld(gesture.secondary.clone()),assist,right)
 observeTool(s,g,gesture,hands)
 if(s.grip?.object!==o||s.grip.anchor!==grips[0]){
  const e=entry(o.id),profile=port.toolProfile?.(e.mesh)
  s.grip={object:o,anchor:grips[0],patches:grips.slice(0,2).map(a=>surface(port,e,a,profile)),last:-Infinity}
 }
 const patches=s.grip.patches.slice()
 if(gesture?.secondary){
  const holder=f??s.grip
  if(!('second' in holder)||assist>.97&&!holder.fitted){
   holder.fitted=assist>.97
   holder.second=surface(port,entry(o.id),{position:gesture.secondary.toArray()},f?.profile??port.toolProfile(entry(o.id).mesh))
  }
  patches.push(holder.second)
 }
 const fingers=[m.close(hand,closure*primary,patches[0],right.curl)]
 if(dual||gesture?.secondary)fingers.push(m.close(1-hand,closure*(gesture?m.ease((assist-.7)/.3):1),patches[1],grips[1]?.curl))
 if(closure>0&&s.time-s.grip.last>=.095){
  s.grip.last=s.time
  s.grip.samples=patches.map((patch,i)=>{
   const side=i?1-hand:hand
   const info=m.inspection?.(side,patch)
   const sample=info?{...info,side,source:'mesh',near:info.gaps.filter(d=>Math.min(...d)<=.012).length,anchorGap:patch.anchorGap}:{side,source:'capsule'}
   return {...sample,grade:score(sample)}
  })
 }
 return fingers
}

// Scène de qualification en mètres. Même montage pour les essais automatisés.
export function arrangeBucket(bucket,table){
 bucket.massKg=4
 bucket.scale=.32/bucket.size[1]
 for(const [o,z] of [[bucket,.9],[table,2.4]]){
  o.position=[0,(o.size[1]/2-o.center[1])*o.scale,z]
 }
}
