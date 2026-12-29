import * as T from '../three/build/three.module.js';
export const finiteVec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const wrap=p=>((p%1)+1)%1;
export function boneReading(bone,origin='GLB',limits=null){
 if(!bone?.isBone)return null;
 bone.updateWorldMatrix(true,false);const q=bone.getWorldQuaternion(new T.Quaternion());
 return {name:bone.name,parent:bone.parent?.isBone?bone.parent.name:null,positionM:bone.getWorldPosition(new T.Vector3()).toArray(),localQuaternion:bone.quaternion.toArray(),worldQuaternion:q.toArray(),localAxes:['x','y','z'].map((_,i)=>new T.Vector3().setComponent(i,1).applyQuaternion(bone.quaternion).toArray()),axes:['x','y','z'].map((_,i)=>new T.Vector3().setComponent(i,1).applyQuaternion(q).toArray()),limits:limits??null,source:origin,limitation:limits?'Limites du solveur déclaré, pas anatomiques':'Aucune limite articulaire déclarée'};
}
// The two visible foot markers are geometric clip landmarks, not contact
// events. Select the most forward low point of each foot in the clip.
export function stepLandmarks(samples){
 if(!Array.isArray(samples)||samples.length<12||samples.some(s=>!Number.isFinite(s.phase)||!finiteVec(s.left)||!finiteVec(s.right)))return null;
 const anchor=side=>{
  const pool=samples.map(s=>({phase:s.phase,p:s[side]})),ys=pool.map(s=>s.p[1]),zs=pool.map(s=>s.p[2]),lo=Math.min(...ys),range=Math.max(...ys)-lo;
  if(range<.008||Math.max(...zs)-Math.min(...zs)<.02)return null;
  const low=pool.filter((s,i)=>s.p[1]<=lo+Math.min(.025,range*.25)&&pool[(i+1)%pool.length].p[2]<s.p[2]-1e-5).sort((a,b)=>b.p[2]-a.p[2]||a.phase-b.phase);
  return low[0]?.phase??null;
 };
 const left=anchor('left'),right=anchor('right');if(left===null||right===null)return null;
 const span=wrap(right-left);if(span<.2||span>.8)return null;
 return {left,right,span,source:'repères osseux bas/avant, déplacement arrière du pied local, à phase normalisée, pas appuis physiques'};
}
export function stepPhase(phase,landmarks){
 if(!landmarks)return Math.max(0,Math.min(1,phase));
 const q=Math.max(0,Math.min(1,phase)),{left,span}=landmarks;
 return wrap(left+(q<=.5?2*q*span:span+2*(q-.5)*(1-span)));
}
export function balanceReading(value,rootPosition){
 if(!value||!value.center||!Number.isFinite(value.center.x)||!Number.isFinite(value.center.y)||!Number.isFinite(value.center.z)||!finiteVec(rootPosition))return null;
 const [x,y,z]=rootPosition;
 return {source:'Origins estimateBalance · coefficients de masse et appuis proxy, pas pesée ni force',centerM:[value.center.x+x,value.center.y+y,value.center.z+z],projectionM:[value.center.x+x,0,value.center.z+z],hullM:value.hull.map(p=>[p.x+x,0,p.z+z]),marginM:value.margin,contacts:value.contacts,shares:value.shares};
}
export function contactReading(trial,time){
 if(!trial||!Number.isFinite(time)||!Array.isArray(trial.events))return null;
 const half=(trial.calibration?.dt??1/120)+1e-8;
 const event=trial.events.find(e=>Number.isFinite(e.timeS)&&time>=e.timeS-1e-8&&time-e.timeS<=half);
 if(!event||!finiteVec(event.pointM)||!finiteVec(event.normal)||Math.abs(Math.hypot(...event.normal)-1)>1e-4||!finiteVec(event.impulseNs))return null;
 return {timeS:event.timeS,pointM:event.pointM,normal:event.normal,impulseNs:event.impulseNs,normalImpulseNs:event.normalImpulseNs,tangentialImpulseNs:event.tangentialImpulseNs,source:trial.fixture?'HYDROS · deux sphères synthétiques':'HYDROS rigidImpact · proxy sphérique chaussure/ballon admis',actualShoeGapM:event.actualShoeGapM??null};
}
export function forceReading(frame,time=undefined){
 const s=frame?.forceSample;
 if(!s||!Number.isFinite(s.timeS)||!Number.isFinite(s.durationS)||s.durationS<=0||!finiteVec(s.pointM)||!finiteVec(s.gravityN)||s.aeroN!==null&&!finiteVec(s.aeroN)||time!==undefined&&(!Number.isFinite(time)||time<s.timeS-1e-8||time>s.timeS+s.durationS+1e-8))return null;
 return {timeS:s.timeS,durationS:s.durationS,pointM:s.pointM,gravityN:s.gravityN,aeroN:s.aeroN,source:'Forces effectivement évaluées pour cet intervalle : m*g HYDROS et aérodynamique si active. Réaction sol/corps non fournie.'};
}
export function validateComparisonView(v){
 const n=(x,l,h)=>Number.isFinite(x)&&x>=l&&x<=h,point=p=>finiteVec(p)&&p.every(x=>Math.abs(x)<=100);
 if(!v||!point(v.camera)||!point(v.target)||!n(v.fov,15,80)||Math.hypot(...v.camera.map((x,i)=>x-v.target[i]))<.05||!n(v.ambient,0,4)||!n(v.sun,0,5)||!n(v.exposure,.5,2)||!['none','linear','aces'].includes(v.tone)||typeof v.locked!=='boolean')throw Error('Cadrage/éclairage incompatible');
 return {...v,camera:v.camera.slice(),target:v.target.slice()};
}
