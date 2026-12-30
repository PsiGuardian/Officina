import {Vector3,Quaternion} from 'three'
import {digits} from '../../humanum/corpus.mjs'

// Art direction, independent from physiology. Any agent can select a profile.
export const styles={
 elegante:{sway:.041,counter:.058,arm:.092,wrist:.19,spread:.068,curl:[.18,.13,.21,.31,.39]},
 directe:{sway:.018,counter:.035,arm:.045,wrist:.055,spread:.025,curl:[.21,.23,.26,.29,.31]},
 sobre:{sway:.012,counter:.023,arm:.025,wrist:.03,spread:.014,curl:[.12,.14,.17,.19,.21]}
}
export function signature(a){
 const key=a.family?.motionStyle
 return Object.hasOwn(styles,key)?styles[key]:a.sex==='F'?styles.elegante:styles.directe
}
export function articulation(style,i,j,phase,side=1){
 const flow=Math.sin(phase-i*.17-j*.13)*.028
 return {bend:style.curl[i]*[.55,.8,.42][j]+flow,fan:j===0?side*(i-2.35)*style.spread:0}
}
const bones=new WeakMap()
export function indexRig(root){
 let map=bones.get(root)
 if(!map){
  map={}
  root.traverse(n=>{if(n.isBone)map[n.name]=n})
  bones.set(root,map)
 }
 return map
}
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1)
function turn(b,axis,value,save){
 if(!b)return
 save(b);b.quaternion.multiply(new Quaternion().setFromAxisAngle(axis,value))
}
// UAL animation already owns stride length, foot plants and shoulder swing.
export function styleUAL(root,a,phase,speed,hands,save){
 const rig=indexRig(root),s=signature(a),moving=Math.min(1,speed/1.5)
 const strength=moving*(1-.5*Math.min(1,Math.max(0,speed-2)/3))
 if(!hands.left&&!hands.right){
  turn(rig.spine_01,Z,Math.sin(phase)*s.sway*strength,save)
  turn(rig.spine_02,Y,Math.cos(phase)*s.counter*strength,save)
 }
 for(const side of ['l','r']){
  if(side==='l'?hands.left:hands.right)continue
  const sign=side==='l'?1:-1,t=phase+(sign<0?Math.PI:0)
  turn(rig['lowerarm_'+side],X,sign*s.arm*strength*(1+.35*Math.cos(t)),save)
  turn(rig['hand_'+side],Y,sign*s.wrist*(.65+.25*Math.sin(t)),save)
  turn(rig['hand_'+side],Z,s.wrist*.38,save)
  for(const [i,d] of digits.entries())for(let j=0;j<3;j++){
   const {bend,fan}=articulation(s,i,j,t,sign)
   const b=rig[d+'_0'+(j+1)+'_'+side]
   turn(b,X,bend,save)
   if(fan)turn(b,Z,fan,save)
  }
 }
}
export function expression(cue={},mood=''){
 const e=String(cue.emotion||mood||'').toLowerCase()
 const happy=/happy|joy|heureu|joie|amour|content/.test(e)
 const sad=/triste|sad|grief|peur|fear|deuil/.test(e)
 const angry=/anger|angry|col[eè]re|furie/.test(e)
 const aversion=Math.max(0,Math.min(1,cue.aversion||0))
 return {Smile:happy?.52:0,Frown:Math.max(aversion*.58,sad?.54:angry?.74:0),
  Brow_L:sad?.47:happy?.16:0,Brow_R:sad?.41:happy?.12:0,
  Viseme_A:cue.active?Math.max(0,Math.min(.85,cue.level||0)):0}
}
