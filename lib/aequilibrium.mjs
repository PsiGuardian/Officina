import * as T from '../three/build/three.module.js';
import {digest} from './actus.mjs';
import {phaseTime} from './speculum-measure.mjs';
import {balanceReading} from './speculum-inspection.mjs';
const schema='officina-aequilibrium/2',dt=1/30,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),wrap=x=>((x%1)+1)%1;
export const AEQ_SPEEDS=Object.freeze([1.1,2.2,3.3]),HISTORICAL_SPEEDS=Object.freeze([.99,1.98,3.3]);
const finite=Number.isFinite,vec=p=>p.toArray(),round=n=>Math.round(n*1e8)/1e8;
export function measuredStepLandmarks(samples,duration,scale=1){
 if(!Array.isArray(samples)||samples.length<32||!finite(duration)||duration<=0||!finite(scale)||scale<=0||samples.some(s=>!finite(s.phase)||!Array.isArray(s.feet)||s.feet.length!==2||s.feet.some(f=>!finite(f.gap)||!finite(f.z))))return null;
 const n=samples.length,marks=[],counts=[];
 for(let j=0;j<2;j++){const v=samples.map((s,i)=>s.feet[j].gap<=.045*scale&&(samples[(i+1)%n].feet[j].z-samples[(i+n-1)%n].feet[j].z)/(2*duration/n)<-.12*scale),starts=v.flatMap((on,i)=>on&&!v[(i+n-1)%n]?[i]:[]);
  const runs=starts.map(i=>{let length=0;while(length<n&&v[(i+length)%n])length++;return {i,length};}).sort((a,b)=>b.length-a.length||a.i-b.i);if(!runs.length||runs[0].length<3||runs[1]&&runs[1].length>=runs[0].length/2)return null;marks.push(samples[runs[0].i].phase);counts.push(runs[0].length);}
 const span=wrap(marks[1]-marks[0]);if(span<.2||span>.8)return null;
 return {left:marks[0],right:marks[1],span,source:'CALCEUS semelle réelle + recul osseux ; début d’appui visuel échantillonné, pas contact mécanique',samples:n,stanceFractions:counts.map(c=>c/n)};
}
export function attachMeasuredRig(a){
 const engine=a.adapters;if(!engine?.attachFootwearReading||!a.balanceRig)return null;const r=a.balanceRig;
 for(const f of r.feet)f.soleUpLocal=engine.calibratedSoleUp(f.bone);
 const profile=engine.attachFootwearReading(a.root,r.feet);if(!profile)return null;
 engine.setFootwearContact(r.feet,false);return profile;
}
export function measuredSoles(a,floor=()=>0){
 if(!a.measuredRig)return null;return a.balanceRig.feet.map(f=>{const s=a.adapters.soleReading(f,floor);return s?{gap:s.low.gap,z:f.bone.getWorldPosition(new T.Vector3()).z,heel:vec(s.heel.position),forefoot:vec(s.forefoot.position),heelIndex:s.heel.index,forefootIndex:s.forefoot.index,heelGap:s.heel.gap,forefootGap:s.forefoot.gap}:null;});
}
export function sampleMeasuredLandmarks(a,rawPose){
 const samples=[];for(let i=0;i<120;i++){rawPose(a,i/120);const feet=measuredSoles(a);if(!feet||feet.some(f=>!f))return null;samples.push({phase:i/120,feet});}return measuredStepLandmarks(samples,a.clip.duration,a.balanceRig.scale);
}
const key=c=>c.naturalitas?.source??c.name;
export function poseReference(a,rawPose,p){
 const ref=a.referenceClips?.find(c=>key(c)===key(a.clip));if(!ref)return null;
 const joints=()=>a.bones.map(b=>({name:b.name,parent:b.parent?.isBone?b.parent.name:null,position:vec(b.getWorldPosition(new T.Vector3())),q:vec(b.quaternion)}));
 rawPose(a,p);const native=joints();a.action.stop();const reference=a.mixer.clipAction(ref);reference.reset().setLoop(T.LoopOnce,1).play();reference.clampWhenFinished=true;a.mixer.setTime(phaseTime(p,ref.duration));a.root.updateMatrixWorld(true);const source=joints();reference.stop();rawPose(a,p);
 const byName=new Map(native.map(b=>[b.name,b]));return {clip:a.clip.name,reference:ref.name,phase:p,weight:a.action.getEffectiveWeight(),sourceWeight:1,source:source.map(b=>{const n=byName.get(b.name);return {...b,deltaM:n?Math.hypot(...b.position.map((x,i)=>x-n.position[i])):null};})};
}
export function validateGaitParams(p){
 const ratePolicy=p?.ratePolicy??'rail',speeds=ratePolicy==='historical'?HISTORICAL_SPEEDS:ratePolicy==='rail'?AEQ_SPEEDS:null;
 if(!speeds||!Array.isArray(p?.speeds)||p.speeds.length!==3||p.speeds.some((x,i)=>x!==speeds[i])||typeof p.sprint!=='boolean'||p.dt!==dt)throw Error('Paramètres AEQUILIBRIUM invalides');
 return {speeds:[...speeds],sprint:p.sprint,dt,ratePolicy};
}
const schedule=(t,v)=>t<.25?v*t/.25:t<1.6?v:t<1.85?v*(1.85-t)/.25:t<2.35?0:t<2.6?v*(t-2.35)/.25:v;
const stableJSON=value=>JSON.stringify(value,(_,v)=>typeof v==='number'?round(v):v);
const fingerprint=value=>digest(new TextEncoder().encode(stableJSON(value)));
export function gaitIdentity(actors){return {scene:'SPECULUM/aequilibrium',cadencePort:actors[1]?.source??null,actors:actors.map(a=>({id:a.id,source:a.source,asset:a.model.sha256,bank:a.bankSha256,geometry:a.penetration.geometrySha256,mode:a.mode,bankMode:a.bankMode,scale:a.scale,footwear:'shod · CALCEUS',profiles:a.measuredRig.shod}))};}
function select(a,speed,family,ratePolicy,ratePort){
 const engine=a.adapters,identity={species:'human',sex:a.model.role==='human_f'?'F':'M',sharedGaitBank:true};
 const clip=engine.humanLocomotionClip(a.clips,identity,family),idle=a.clips.find(c=>key(c)==='Idle_Loop');
 if(!clip||!idle||!engine.groundSupportClip(key(clip)))throw Error('Démarche/Idle absente : '+a.id);
 const profile=a.gaitProfile?.[key(clip)];if(!profile||!finite(profile.speed)||profile.speed<=0)throw Error('Calibration GRESSUS non admise : '+a.id);
 const calibrated=engine.calibratedGait(a.gaitProfile,clip,a.balanceRig.scale,{forward:speed,side:0});
 if(ratePolicy==='historical'&&!ratePort?.ordinaryHumanGaitRate)throw Error('Port historique CADENTIA absent du dépôt candidat.');
 const ordinary=ratePolicy==='historical'?ratePort.ordinaryHumanGaitRate(clip.name,speed,1,1,a.balanceRig.scale):null;
 if(ratePolicy==='historical'&&!calibrated&&ordinary===null)throw Error('Cadence historique non admise : '+clip.name);
 return {clip,idle,nominal:calibrated?.nominal??(ordinary!==null?ratePort.ordinaryHumanGaitNominal(clip.name,1,a.balanceRig.scale):profile.speed),selectedFamily:engine.humanGaitFamily(clip.name),rate:calibrated?.rate??ordinary??clamp(speed/(profile.speed*a.balanceRig.scale),.18,2.4),rateSource:calibrated?'Origins calibratedGait':ordinary!==null?'Origins ordinaryHumanGaitRate · adulte nominal (trajectoire prescrite)':'banc : vitesse / référence GRESSUS mesurée, bornée (pas gaitRate du jeu)'};
}
function run(a,requested,family,ratePolicy,ratePort){
 const engine=a.adapters,{body,rig,feet,scale}=a.balanceRig,state=engine.createGaitSupport(),floor=()=>0,plant=()=>true;
 const {clip,idle,nominal,rate,rateSource,selectedFamily}=select(a,requested,family,ratePolicy,ratePort),position=a.root.position.clone(),q=a.root.quaternion.clone(),oldPhase=a.phase,old=a.action,marks=[];
 let saved=new Map(),distance=0,walkTime=0,idleTime=0,last=null;const restore=()=>{for(const [bone,v] of saved)bone.quaternion.copy(v);saved=new Map();},preserve=bone=>{if(!saved.has(bone))saved.set(bone,bone.quaternion.clone());};
 try{
  a.mixer.stopAllAction();const w=a.mixer.clipAction(clip).reset().play(),rest=a.mixer.clipAction(idle).reset().play();w.setLoop(T.LoopRepeat,Infinity);rest.setLoop(T.LoopRepeat,Infinity);
  for(let i=0;i<=Math.floor(3.35/dt);i++){
   const t=i*dt,speed=Math.max(0,schedule(t,requested)),weight=clamp(speed/(requested*.65),0,1);restore();
   if(i)distance+=speed*dt;const instantaneous=ratePolicy==='historical'?(engine.calibratedGait(a.gaitProfile,clip,scale,{forward:speed,side:0})?.rate??ratePort.ordinaryHumanGaitRate(clip.name,speed,1,1,scale)):rate*speed/requested;walkTime=wrap((walkTime+(i?dt*instantaneous:0))/clip.duration)*clip.duration;idleTime=(idleTime+(i?dt:0))%idle.duration;
   w.time=walkTime;rest.time=idleTime;w.setEffectiveWeight(weight);rest.setEffectiveWeight(1-weight);a.mixer.update(0);a.root.position.copy(position);a.root.position.z+=distance;a.root.updateMatrixWorld(true);
   const rootBefore=a.root.position.clone(),pelvis=a.bones.find(b=>b.name==='pelvis'),pelvisRaw=pelvis?.getWorldPosition(new T.Vector3()).toArray()??null;const raw=measuredSoles(a,floor);if(!raw||raw.some(f=>!f))throw Error('Semelle non mesurable');
   if(weight>.999){engine.supportWalking(state,body,rig,feet,floor,scale,key(clip),dt,preserve,{plant,slope:true,measured:true});}
   else{engine.resetGaitSupport(state);engine.supportFeet(body,rig,feet,floor,scale,preserve,null,{plant});}
   a.root.updateMatrixWorld(true);const actual=measuredSoles(a,floor),mask=state.slots.map(s=>s.stance),b=balanceReading(engine.estimateBalance(body,rig,feet,floor,scale,weight>.999?mask:null),vec(a.root.position));
   if(!actual||actual.some(f=>!f))throw Error('Lecture après correction absente');
   const pelvisFinal=pelvis?.getWorldPosition(new T.Vector3()).toArray()??null;if(a.root.position.distanceTo(rootBefore)>1e-10)throw Error('La correction d’appui a déplacé le root du banc');
   const row={timeS:t,distanceM:distance,rootM:vec(rootBefore),pelvisRawM:pelvisRaw,pelvisFinalM:pelvisFinal,speedMps:speed,instantaneousRate:instantaneous,clip:clip.name,phase:walkTime/clip.duration,weights:[{clip:clip.name,weight:w.getEffectiveWeight()},{clip:idle.name,weight:rest.getEffectiveWeight()}],feet:actual.map((f,j)=>({heel:f.heel,heelIndex:f.heelIndex,rawHeel:raw[j].heel,gapM:f.heelGap,rawGapM:raw[j].heelGap,forefootGapM:f.forefootGap,stance:mask[j],locked:state.slots[j].locked,contact:state.slots[j].contact?{gapM:state.slots[j].contact.gap,residualM:state.slots[j].contact.residual,index:state.slots[j].contact.index}:null,flex:engine.legBendReading(rig.legs[j])?.flex??null})),balance:b?{centerM:b.centerM,projectionM:b.projectionM,hullM:b.hullM,marginM:b.marginM,contacts:b.contacts,shares:b.shares}:null};
   if(last)for(let j=0;j<2;j++){const f=row.feet[j],p=last.feet[j];f.slipM=f.stance&&p.stance&&f.heelIndex===p.heelIndex?Math.hypot(f.heel[0]-p.heel[0],f.heel[2]-p.heel[2]):null;f.rawSlipM=f.slipM===null?null:Math.hypot(f.rawHeel[0]-p.rawHeel[0],f.rawHeel[2]-p.rawHeel[2]);f.lockedSlipM=f.locked&&p.locked?f.slipM:null;f.rawLockedSlipM=f.lockedSlipM===null?null:f.rawSlipM;}marks.push(row);last=row;
  }
 }finally{restore();a.mixer.stopAllAction();a.root.position.copy(position);a.root.quaternion.copy(q);old.reset().setLoop(T.LoopOnce,1).setEffectiveWeight(1).setEffectiveTimeScale(1).play();old.clampWhenFinished=true;a.mixer.setTime(phaseTime(oldPhase,a.clip.duration));a.root.updateMatrixWorld(true);}
 const summed=k=>marks.flatMap(r=>r.feet).filter(f=>finite(f[k])).reduce((s,f)=>s+f[k],0),steady=marks.filter(r=>r.weights[0].weight>.999),counts=[0,0,0];for(const r of steady)counts[r.feet.filter(f=>f.stance).length]++;
 const cadenceSamples=[];for(let i=1;i<marks.length;i++)if(marks[i].speedMps===requested&&marks[i-1].speedMps===requested)cadenceSamples.push(wrap(marks[i].phase-marks[i-1].phase)/dt);
 const measuredCyclesPerS=cadenceSamples.length?cadenceSamples.reduce((s,v)=>s+v,0)/cadenceSamples.length:null;
 const maxPelvisCorrectionM=Math.max(0,...marks.filter(r=>r.pelvisRawM&&r.pelvisFinalM).map(r=>Math.hypot(...r.pelvisRawM.map((x,i)=>x-r.pelvisFinalM[i]))));
 return {requestedMps:requested,family,selectedFamily,clip:clip.name,clipSource:key(clip),rate,nominalMps:nominal,rateSource,cyclesPerS:rate/clip.duration,frames:marks,summary:{distanceM:distance,measuredCyclesPerS,cadenceSamples:cadenceSamples.length,maxPelvisCorrectionM,lockedHeelTravelM:summed('lockedSlipM'),rawLockedHeelTravelM:summed('rawLockedSlipM'),lockedHeelSamples:marks.flatMap(r=>r.feet).filter(f=>finite(f.lockedSlipM)).length,correctedHeelTravelM:summed('slipM'),rawHeelTravelM:summed('rawSlipM'),matchedHeelSteps:marks.flatMap(r=>r.feet).filter(f=>f.slipM!==null&&finite(f.slipM)).length,supportCounts:counts,contactWitnesses:marks.flatMap(r=>r.feet).filter(f=>f.contact?.residualM<=.015*scale).length}};
}
export async function gaitArtifact(actors,params){
 params=validateGaitParams(params);if(actors.length!==2||actors.some(a=>a.fixture||!a.measuredRig||!a.gaitProfile))throw Error('Charger deux rigs réels et semelles CALCEUS.');
 const start=performance.now(),identity=gaitIdentity(actors),rows=[],ratePort=actors[1].adapters;
 for(const a of actors){const trials=[];for(const speed of params.speeds){trials.push(run(a,speed,'walk',params.ratePolicy,ratePort));await new Promise(r=>setTimeout(r,0));}if(params.sprint){trials.push(run(a,6,'sprint',params.ratePolicy,ratePort));await new Promise(r=>setTimeout(r,0));}rows.push({id:a.id,trials});}
 return {schema,identity,params,rows,evidenceSha256:await fingerprint({identity,params,rows}),elapsedMs:performance.now()-start,scope:'Banc de présentation CALCEUS/GRESSUS : trajectoire prescrite sur plan, mélange explicite, cadence historique instantanée sans lissage renderer ou référence GRESSUS selon option, appuis et centre estimés. Pas moteur de locomotion physique, force ou biomécanique mesurée.'};
}
export function readGaitArtifact(value,identity){const a=value?.measurements?.aequilibrium??value;if(!a||a.schema!==schema||stableJSON(a.identity)!==stableJSON(identity)||!/^[a-f0-9]{64}$/.test(a.evidenceSha256))throw Error('Rapport AEQUILIBRIUM incompatible (version, sources ou modèles ; les rapports v1 requièrent Officina 0.15.0)');return {params:validateGaitParams(a.params),evidenceSha256:a.evidenceSha256};}
