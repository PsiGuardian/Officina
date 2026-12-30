import {Vector3,Quaternion} from 'three'

export const digits=['thumb','index','middle','ring','pinky']
export const defaults=()=>({
 muscle:0,volume:0,head:0,gaze:0,jaw:0,back:0,breath:0,hips:0,
 shoulder:0,elbow:0,knee:0,toes:0,l:[0,0,0,0,0],r:[0,0,0,0,0]
})
const bound=(n,min=0,max=1)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):0
export function massTable(profile,kg=profile.restMassKg){
 if(!(Number.isFinite(kg)&&kg>0))throw RangeError('Masse invalide')
 const total=profile.segments.reduce((s,p)=>s+p.percent,0)
 if(!(total>0&&Number.isFinite(total)))throw RangeError('Segments invalides')
 return profile.segments.map(p=>({...p,kg:kg*p.percent/total}))
}

// Bind-space presentation only. The caller owns pose updates and rendering.
export function bindCorpus(root,clip){
 const bones=new Map(),parts=[],grips=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  if(o.isSkinnedMesh&&o.morphTargetDictionary)parts.push(o)
  if(o.isBone)bones.set(o.name,{o,rest:o.quaternion.clone(),inverse:o.getWorldQuaternion(new Quaternion()).invert(),scale:o.scale.clone()})
 })
 for(const track of clip.tracks){
  const match=track.name.match(/^(thumb|index|middle|ring|pinky)_0[123]_([lr])\.quaternion$/)
  if(!match)continue
  const peak=track.createInterpolant(new Float32Array(4)).evaluate(clip.duration*.5)
  grips.push({bone:bones.get(track.name.split('.')[0]),side:match[2],i:digits.indexOf(match[1]),target:new Quaternion().fromArray(peak)})
 }
 if(grips.length!==30||!parts.length)throw Error('Profil CORPUS incompatible')
 function turn(name,x,y,z){
  const {o,inverse}=bones.get(name)
  const axis=new Vector3(x,y,z),angle=axis.length()
  if(angle>0)o.quaternion.multiply(new Quaternion().setFromAxisAngle(axis.normalize().applyQuaternion(inverse),angle))
 }
 function apply(p){
  for(const {o,rest,scale} of bones.values()){
   o.quaternion.copy(rest)
   o.scale.copy(scale)
  }
  for(const {bone,side,i,target} of grips)bone.o.quaternion.slerp(target,bound(p[side]?.[i]))
  for(const o of parts){
   for(const [key,value] of [['Muscle',p.muscle],['Volume',p.volume]]){
    const i=o.morphTargetDictionary[key]
    if(i!==undefined)o.morphTargetInfluences[i]=bound(value)*.68
   }
  }
  for(let i=1;i<=3;i++)turn('neck_0'+i,0,bound(p.head,-1)*.21,0)
  turn('jaw',bound(p.jaw)*.115,0,0)
  for(let i=1;i<=5;i++)turn('spine_0'+i,bound(p.back,-1)*.063,0,0)
  turn('pelvis',0,bound(p.hips,-1)*.17,0)
  const thorax=bones.get('spine_04').o
  thorax.scale.x*=1+.018*bound(p.breath)
  thorax.scale.z*=1+.026*bound(p.breath)
  for(const side of ['l','r']){
   const sign=side==='l'?1:-1
   turn('eye_'+side,0,bound(p.gaze,-1)*.19,0)
   turn('clavicle_'+side,0,0,sign*bound(p.shoulder)*.13)
   turn('shoulder01_'+side,0,0,sign*bound(p.shoulder)*.07)
   turn('lowerarm_'+side,-bound(p.elbow)*.55,0,0)
   turn('thigh_'+side,-bound(p.knee)*.35,0,0)
   turn('calf_'+side,bound(p.knee)*.63,0,0)
   for(let j=1;j<=5;j++)turn('toe'+j+'-1_'+side,-bound(p.toes)*.27,0,0)
  }
  root.updateMatrixWorld(true)
 }
 function view(name){
  const at=k=>bones.get(k).o.getWorldPosition(new Vector3())
  const mid=(a,b)=>at(a).lerp(at(b),.5)
  if(name==='face')return [mid('eye_l','eye_r').add(new Vector3(0,-.015,0)),.52,0,.03]
  if(name==='l'||name==='r')return [at('middle_01_'+name),.445,name==='l'?1.35:-1.35,.67]
  if(name==='feet')return [mid('foot_l','foot_r'),1.23,0,.52]
  if(name==='torso')return [mid('neck_01','pelvis'),1.62,0,.05]
  return [new Vector3(0,.91,0),3.35,.18,.015]
 }
 function extremities(profile){
  const anchors=profile.probes.map(({bone,offsetM})=>{
   const {o,inverse}=bones.get(bone)
   const local=new Vector3(...offsetM).applyQuaternion(inverse)
   return [bone,()=>local.clone().applyMatrix4(o.matrixWorld)]
  })
  return new Map(anchors)
 }
 return {apply,view,extremities}
}
