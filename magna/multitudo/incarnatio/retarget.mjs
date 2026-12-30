import {Vector3,Quaternion,Matrix4} from 'three'
import {sampleIdle} from '../face.mjs'
import {expression,indexRig,signature} from './style.mjs'
import {express,dynamics,fingers,roll} from './naturalitas.mjs'
import {digits} from '../../humanum/corpus.mjs'
const v=()=>new Vector3()
const pos=b=>v().setFromMatrixPosition(b.matrixWorld)
const ray=(a,b)=>pos(b).sub(pos(a))
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
// UAL and HUMANUM disagree on local ankle axes. Read each skin's rest
// rotation once, even when first seen halfway through an animation.
const soleFrames=new WeakMap(),vertical=new Vector3(0,1,0)
function soleFrame(root,bone){
 if(!soleFrames.has(bone)){
  const rig=indexRig(root)
  root.traverse(node=>{
   if(!node.isSkinnedMesh||soleFrames.has(bone))return
   for(const side of ['l','r']){
    const foot=rig['foot_'+side]
    const i=node.skeleton.bones.indexOf(foot)
    if(i<0)continue
    const bind=new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(node.skeleton.boneInverses[i])).normalize().invert()
    // The target feet splay in bind pose. Calibrate their forward bearing
    // around the sole normal instead of inheriting this offset in swing.
    const ball=rig['ball_'+side],second=rig['toe2-1_'+side],third=rig['toe3-1_'+side]
    const axis=ball?.parent===foot?ball.position.clone():
     second?.parent===foot&&third?.parent===foot?second.position.clone().lerp(third.position,.5):null
    if(axis){
     axis.applyQuaternion(bind)
     bind.premultiply(new Quaternion().setFromAxisAngle(vertical,-Math.atan2(axis.x,axis.z)))
    }
    soleFrames.set(foot,{bind,inverse:bind.clone().invert()})
   }
  })
 }
 return soleFrames.get(bone)
}
// World-space sole orientation. The knee may already have turned during IK.
export function orientFoot(root,foot,rotation){
 const rest=soleFrame(root,foot)
 if(!rest)return
 const inverse=foot.parent.getWorldQuaternion(new Quaternion()).invert()
 foot.quaternion.copy(inverse).multiply(rotation).multiply(rest.bind).normalize()
 foot.updateWorldMatrix(false,true)
}
export function aim(joint,tip,wanted){
 if(!joint||!tip||wanted.lengthSq()<1e-10)return
 const d=ray(joint,tip)
 if(d.lengthSq()<1e-10)return
 const inv=joint.parent.getWorldQuaternion(new Quaternion()).invert()
 joint.quaternion.premultiply(new Quaternion().setFromUnitVectors(d.applyQuaternion(inv).normalize(),wanted.applyQuaternion(inv).normalize()))
 joint.updateWorldMatrix(false,true)
}
// Visual two-segment IK. Keep the elbow/knee on the side selected by UAL.
// Targets outside the reach sphere are projected to its boundary.
export function hinge(a,b,c,goal,pole){
 const start=pos(a),u=ray(a,b).length(),l=ray(b,c).length()
 const axis=goal.clone().sub(start)
 if(axis.lengthSq()<1e-9||Math.min(u,l)<1e-5)return Infinity
 const r=clamp(axis.length(),Math.abs(u-l)+.00001,u+l-.00001)
 axis.normalize()
 const side=pole.clone().sub(start).projectOnPlane(axis)
 if(side.lengthSq()<1e-9)side.copy(ray(a,b)).projectOnPlane(axis)
 if(side.lengthSq()<1e-9)side.set(0,0,1).projectOnPlane(axis)
 const along=(u*u+r*r-l*l)/(2*r)
 aim(a,b,axis.multiplyScalar(along).addScaledVector(side.normalize(),Math.sqrt(Math.max(0,u*u-along*along))))
 aim(b,c,goal.clone().sub(pos(b)))
 return goal.distanceTo(pos(c))
}
export function retarget(driver,e,a,ctx){
 const s=indexRig(e.root),d=indexRig(driver.root)
 const {time,seat,bed,vehicle,hands,cue,ground,scale}=ctx
 const root=driver.root
 root.position.copy(e.root.position);root.quaternion.copy(e.root.quaternion)
 root.scale.setScalar(scale)
 const k=dynamics(ctx.state??{},a,{...ctx,yaw:e.lookYaw})
 const constrained=!!(bed||seat||vehicle||hands.left||hands.right||a.traversal)
 driver.idle.sample=sampleIdle(time+k.phase)
 driver.pose.gaze=k.focus
 driver.eyes.pitch=.08*Math.sin(k.beat)
 driver.eyes.convergence=ctx.talking?.23:0
 Object.assign(driver.expression,expression(cue,a.emotion?.name??a.mood))
 driver.pose.jaw=driver.expression.Viseme_A||0
 for(const side of ['l','r']){
  const busy=side==='l'?hands.left:hands.right
  for(let i=0;i<5;i++)driver.pose[side][i]=(busy||vehicle) ? .6 : fingers(signature(a),k,i,side==='l'?1:-1)
 }
 driver.apply()
 root.updateMatrixWorld(true)
 e.root.updateWorldMatrix(true,true)
 const offset=pos(s.pelvis).sub(pos(d.pelvis))
 if(!bed&&!seat&&!vehicle)offset.y=clamp(offset.y,-.115,.115)
 if(!constrained)offset.addScaledVector(ray(s.thigh_r,s.thigh_l).normalize(),k.sway*.45)
 root.position.add(offset);root.updateMatrixWorld(true)
 const shoulder=ray(s.upperarm_r,s.upperarm_l)
 aim(d.pelvis,d.spine_04,ray(s.pelvis,s.spine_03))
 // Project shoulder twist around the trunk without changing its inclination.
 const up=ray(d.pelvis,d.spine_04).normalize()
 const current=ray(d.upperarm_r,d.upperarm_l).projectOnPlane(up).normalize()
 const goal=shoulder.projectOnPlane(up).normalize()
 const angle=clamp(Math.atan2(up.dot(current.clone().cross(goal)),current.dot(goal)),-.65,.65)
 const local=up.applyQuaternion(d.spine_03.parent.getWorldQuaternion(new Quaternion()).invert())
 d.spine_03.quaternion.premultiply(new Quaternion().setFromAxisAngle(local,angle))
 d.spine_03.updateWorldMatrix(false,true)
 if(s.Head&&s.neck_01)aim(d.neck_01,d.head,ray(s.neck_01,s.Head))
 if(!constrained){
  d.spine_02.rotateZ(-k.sway*.38)
  d.spine_02.updateWorldMatrix(false,true)
 }
 if(!bed){
  d.head.rotateY(k.gaze)
  d.head.rotateX(.014*k.idle+.046*k.accent)
  d.head.updateWorldMatrix(false,true)
 }
 // Lower the visual pelvis only if the current projected leg exceeds reach.
 // Never move the simulation root or the contact owner.
 const goals={}
 let drop=0
 for(const side of ['l','r']){
  const target=goals[side]=pos(s['foot_'+side])
  if(bed||seat||vehicle)continue
  const y=ground(target.x,target.z,a)
  target.y+=scale*.042
  if(Number.isFinite(y)&&Math.abs(y-target.y)<.26)target.y=Math.max(target.y,y+.112*scale)
  const hip=d['thigh_'+side],knee=d['calf_'+side],foot=d['foot_'+side]
  const length=ray(hip,knee).length()+ray(knee,foot).length()-.0001
  const diff=pos(hip).sub(target)
  const square=length*length-diff.x*diff.x-diff.z*diff.z
  if(square>0)drop=Math.max(drop,diff.y-Math.sqrt(square))
 }
 if(drop>0&&!constrained){root.position.y-=Math.min(drop,.032);root.updateMatrixWorld(true)}
 let handError=0,footError=0
 for(const side of ['l','r']){
  const key=name=>name+'_'+side
  const get=(map,name)=>map[key(name)]
  const from=name=>get(s,name),to=name=>get(d,name)
  const wrist=from('hand'),ankle=from('foot')
  const target=goals[side]
  footError=Math.max(footError,hinge(to('thigh'),to('calf'),to('foot'),target,pos(from('calf'))))
  const source=soleFrame(e.root,ankle)
  if(source){
   // Transport the complete animated frame, including banking on slopes.
   const rotation=ankle.getWorldQuaternion(new Quaternion()).multiply(source.inverse)
   if(from('ball')&&!seat&&!bed&&!vehicle&&!a.traversal&&!e.gaitSupport?.valid){
    const dir=ray(ankle,from('ball')),corrected=roll(dir.clone(),target,ground,a)
    if(corrected.y!==dir.y)rotation.premultiply(new Quaternion().setFromUnitVectors(dir.normalize(),corrected.normalize()))
   }
   orientFoot(root,to('foot'),rotation)
  }
  const handGoal=pos(wrist)
  const free=!vehicle&&!seat&&!bed&&!(side==='l'?hands.left:hands.right)
  if(free&&ctx.talking){
   const emphasis=k.accent*((side==='l'?1:-1)===k.sign?1:.32)
   handGoal.y+=emphasis*.062
   handGoal.addScaledVector(new Vector3(0,0,1).applyQuaternion(root.quaternion),emphasis*.04)
  }
  handError=Math.max(handError,hinge(to('upperarm'),to('lowerarm'),to('hand'),handGoal,pos(from('lowerarm'))))
  if(from('middle_01')){
   aim(to('hand'),to('middle_01'),ray(wrist,from('middle_01')))
   // Transport the palm plane as well as the longitudinal finger axis.
   if(from('pinky_01')&&from('index_01')){
    const axis=ray(to('hand'),to('middle_01')).normalize()
    const src=ray(from('pinky_01'),from('index_01')).projectOnPlane(axis).normalize()
    const dst=ray(to('pinky_01'),to('index_01')).projectOnPlane(axis).normalize()
    const roll=Math.atan2(axis.dot(dst.clone().cross(src)),dst.dot(src))
    to('hand').rotateOnAxis(axis.applyQuaternion(to('hand').getWorldQuaternion(new Quaternion()).invert()),clamp(roll,-1.35,1.35))
    to('hand').updateWorldMatrix(false,true)
   }
   if(vehicle||(side==='l'?hands.left:hands.right)){
    for(const finger of digits)for(let j=1;j<=2;j++){
     const one= finger+'_0'+j,two=finger+'_0'+(j+1)
     if(from(one)&&from(two))aim(to(one),to(two),ray(from(one),from(two)))
     if(j===2&&from(finger+'_04_leaf')){
      const end=from(finger+'_04_leaf')
      const rest=from(two)
      const upstream=ray(from(one),rest).normalize()
      const distal=ray(rest,end).normalize()
      const curl=Math.acos(clamp(upstream.dot(distal),-1,1))
      to(two).rotateX(clamp(curl-.32,-.09,.12))
     }
    }
   }
  }
 }
 if(!vehicle&&!seat&&!bed)express(driver,a,k,hands)
 return {handError,footError}
}
