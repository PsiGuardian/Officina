import {digits} from '../../humanum/corpus.mjs'
import {signature,indexRig} from './style.mjs'

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
export const heights=[0,1.82,1.69,1.78,1.65,1.81,1.72,1.79,1.71]
export const ids=heights.slice(1).map((_,i)=>'HUM-00'+(i+1))
// Stable casting independent of skin colour. Explicit casting always wins.
export function cast(a,lead){
 const choice=a.family?.humanum
 if(choice)return ids.includes(choice)?choice:null
 if(a.id===lead)return 'HUM-005'
 const n=seed(a.id)%4
 return ids[2*n+(a.sex==='F'?1:0)]
}
export function seed(id){
 let k=17
 for(const c of String(id))k=(Math.imul(k,31)+c.charCodeAt(0))>>>0
 return k
}
// Only decorative state is filtered. Support targets remain synchronous.
export function dynamics(state,a,ctx){
 const stamp=ctx.time,first=state.stamp==null||stamp<state.stamp||stamp-state.stamp>.5
 const dt=first?0:stamp-state.stamp
 state.stamp=stamp
 const blend=(key,value,rate)=>state[key]=first?value:state[key]+(value-state[key])*(-Math.expm1(-dt*rate))
 const id=state.seed??=seed(a.id),phase=(id%89)*.317
 const speed=clamp(ctx.speed||0,0,6)
 const walk=blend('walk',clamp(speed/1.5,0,1),9)
 const voice=blend('voice',ctx.talking?1:0,10)
 const beat=stamp*(1.34+(id%9)*.031)+phase
 const idle=(1-walk)*Math.sin(beat*.68)
 const s=signature(a),step=ctx.phase??beat
 const sway=blend('sway',s.sway*(idle*.44+walk*Math.sin(step)*.57),17)
 const gaze=blend('gaze',clamp((ctx.yaw||0)+.027*Math.sin(beat*.8),-.58,.58),10)
 const focus=blend('focus',clamp((ctx.yaw||0)*1.1+.19*Math.sin(beat*1.6),-.88,.88),25)
 return {walk,voice,beat,idle,sway,gaze,focus,phase,accent:(.5+.5*Math.sin(beat*2.35))*voice,sign:id%2?1:-1}
}
export function express(driver,a,k,hands){
 const bones=indexRig(driver.root),style=signature(a)
 for(const side of ['l','r']){
  if(side==='l'?hands.left:hands.right)continue
  const sign=side==='l'?1:-1
  const accent=k.accent*(sign===k.sign?1:.32)
  const wrist=bones['hand_'+side]
  wrist.rotateY(sign*style.wrist*(.52+.22*Math.sin(k.beat+sign)+accent))
  wrist.rotateZ(sign*style.wrist*(.29+accent*.5))
  for(let i=0;i<5;i++){
   const oblique=(i-2.25)*style.spread*sign
   const bone=bones[digits[i]+'_01_'+side]
   bone.rotateZ(oblique*(.76+accent*.68))
  }
  wrist.updateWorldMatrix(false,true)
 }
}
export function fingers(style,k,i,side){
 const rhythm=Math.sin(k.beat*1.16-.24*i+side)
 return clamp(style.curl[i]+.06*rhythm+.065*k.walk-k.accent*(i===1?.19:.09),.015,.64)
}
// Screen pose only. Never counter-rotate the animated foot into a step edge.
export function roll(direction,at,ground,actor){
 const length=Math.hypot(direction.x,direction.z)
 if(length<.025||direction.y>length*.44)return direction
 const front=ground(at.x+direction.x,at.z+direction.z,actor)
 const rear=ground(at.x,at.z,actor),rise=front-rear
 // Only fade in extra clearance on a continuous uphill grade. The clip
 // already owns toe-off on flat ground and the gait solver owns planted feet.
 const grade=rise/length
 if(grade>0&&grade<.45){
  const weight=clamp(grade/.12,0,1)*clamp((.45-grade)/.1,0,1)*clamp((.19-(at.y-rear))/.05,0,1)
  direction.y+=weight*Math.max(0,rise-.067-direction.y)
 }
 return direction
}

// Relax the supinated bind pose only for studio and distant palette actors.
// In the foreground, the palm frame comes from the source action.
export function restPalms(actor,accent=0){
 const bones=indexRig(actor.root)
 for(const side of ['l','r']){
  const hand=bones['hand_'+side],dir=bones['middle_01_'+side].position.clone().normalize()
  hand.rotateOnAxis(dir,(side==='l'?1:-1)*(-1.27+.54*accent))
 }
 actor.root.updateMatrixWorld(true)
}

// Keep numeric archive keys for the reference rig and stable LOD2 paths for IV.10 consumers.
export function assetKey(id,level){
 if(!ids.includes(id)||!Number.isInteger(level)||level<0||level>4)throw RangeError('HUMANUM '+id+' / '+level)
 return id==='HUM-005'?level:level===2?id:id+'-LOD'+level
}
