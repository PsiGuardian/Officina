import {Vector3,Quaternion} from 'three'
import {sampleIdle} from '../face.mjs'
import {expression,indexRig,signature,articulation} from './style.mjs'
import {digits} from '../../humanum/corpus.mjs'
const v=()=>new Vector3()
const pos=b=>v().setFromMatrixPosition(b.matrixWorld)
const ray=(a,b)=>pos(b).sub(pos(a))
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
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
 driver.idle.sample=sampleIdle(time)
 Object.assign(driver.expression,expression(cue,a.emotion?.name??a.mood))
 driver.pose.jaw=driver.expression.Viseme_A||0
 for(const side of ['l','r']){
  const busy=side==='l'?hands.left:hands.right
  for(let i=0;i<5;i++)driver.pose[side][i]=(busy||vehicle) ? .6 : articulation(signature(a),i,0,time,1).bend
 }
 driver.apply()
 root.updateMatrixWorld(true)
 e.root.updateWorldMatrix(true,true)
 const offset=pos(s.pelvis).sub(pos(d.pelvis))
 if(!bed&&!seat&&!vehicle)offset.y=clamp(offset.y,-.115,.115)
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
 if(Number.isFinite(e.lookYaw)){
  d.head.rotateY(clamp(e.lookYaw,-.55,.55))
  d.head.updateWorldMatrix(false,true)
 }
 let handError=0,footError=0
 for(const side of ['l','r']){
  const key=name=>name+'_'+side
  const get=(map,name)=>map[key(name)]
  const from=name=>get(s,name),to=name=>get(d,name)
  const wrist=from('hand'),ankle=from('foot')
  const target=pos(ankle)
  if(!bed&&!seat&&!vehicle){
   const y=ground(target.x,target.z,a)
   const extra=scale*.042
   target.y+=extra
   if(Number.isFinite(y)&&Math.abs(y-target.y)<.26)target.y=Math.max(target.y,y+.112*scale)
  }
  footError=Math.max(footError,hinge(to('thigh'),to('calf'),to('foot'),target,pos(from('calf'))))
  if(from('ball'))aim(to('foot'),to('toe3-1'),ray(ankle,from('ball')))
  handError=Math.max(handError,hinge(to('upperarm'),to('lowerarm'),to('hand'),pos(wrist),pos(from('lowerarm'))))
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
    }
   }
  }
 }
 return {handError,footError}
}
