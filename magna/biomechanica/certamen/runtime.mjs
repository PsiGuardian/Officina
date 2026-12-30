// CERTAMEN XIV — player driven by authoritative arena time; never scores or moves a fighter.
import * as T from 'three';
import {loadContinuitas,ContinuityMatcher} from '../continuitas/matcher.mjs';
import {loadCorpus} from '../transitio/loader.mjs';
import {compile,pose} from '../cinematica/retarget.mjs';
import {feature} from '../transitio/matcher.mjs';
import {solveFoot,floorSamples} from '../continuitas/player.mjs';
import {studio,ids} from '../incarnatio.mjs';
import {actor} from '../cinematica/retarget.mjs';
export {ids};
const V=(...x)=>new T.Vector3(...x),Q=()=>new T.Quaternion(),clamp=T.MathUtils.clamp;
const pos=b=>b.getWorldPosition(V()),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const sides=['_l','_r'],extra=['high-l','high-r','front-l','front-r','side-l','side-r','guard'];
export function selectHuman(person,index=0){
 if(ids.includes(person?.humanId))return person.humanId;
 const n=String(person?.id??index).split('').reduce((s,c)=>(s*31+c.charCodeAt(0))>>>0,0)%4;
 return ids[2*n+(person?.sex==='F'?1:0)];
}
export async function loadRig(read=async u=>{const r=await fetch(u);if(!r.ok)throw Error('Rig HUMANUM '+r.status);return r.text()}){
 const s=await read(new URL('../data.js',import.meta.url));
 if(!s.startsWith('window.bioData='))throw Error('Registre HUMANUM invalide');
 const [rig]=JSON.parse(s.slice('window.bioData='.length).trim().replace(/;$/,''));
 if(!Array.isArray(rig)||rig.length<100)throw Error('Rig incomplet');
 return rig;
}
export async function loadCertamen(options={}){
 const read=options.read??(async u=>{const r=await fetch(u);if(!r.ok)throw Error('Capture '+r.status);return r.json()});
 const [base,supp,xi]=await Promise.all([loadContinuitas(options),loadCorpus(new URL('./corpus/',import.meta.url),read),
  Promise.all(extra.map(async id=>{const c=await read(new URL('../cinematica/'+id+'.json',import.meta.url));
   c.meta={...c.meta,entry:0,finish:c.meta.duration,entryEnd:0,kind:id==='guard'?'defense':'strike',sourceGroup:'cmu',license:'CMU terms',action:id};return c}))]);
 const clips=[...base.clips,...supp.clips,...xi],byId=new Map(clips.map(c=>[c.meta.id,c]));
 // CMU recovery tracks begin with a standing calibration sample below the recorded floor.
 for(const c of supp.clips){
  const foot=c.posnames.indexOf('LeftFoot')*3+1;
  if(c.meta.ground && foot>0 && c.points[0][foot]<c.meta.floor-.3){
   const first=c.points.findIndex(row=>row[foot]>=c.meta.floor-.15);
   if(first<0)throw Error('Capture sans appui exploitable '+c.meta.id);
   c.meta.entry=Math.max(c.meta.entry??0,first*c.meta.dt);
  }
 }
 return {clips,byId,matcher:new ContinuityMatcher(base.clips)};
}
export async function createHumanRuntime(renderer){
 const [rig,bank]=await Promise.all([loadRig(),loadCertamen()]);
 const load=studio(renderer,rig);
 return {bank,dispose(){load.dispose?.()},async actor(id,lod,signal){const asset=await load(id,lod,signal);return Object.assign(actor(asset,rig),{integrity:asset.integrity})}};
}
export function phaseTime(m,progress,hitPhase=.55){
 const p=clamp(progress,0,1),entry=m.entry??0,finish=m.finish??m.duration,apex=m.apex;
 if(!Number.isFinite(apex)||apex<=entry||apex>=finish)return T.MathUtils.lerp(entry,finish,p);
 // Piecewise linear phase retiming: measured apex aligns with PUGNA's resolution boundary.
 return p<=hitPhase?T.MathUtils.lerp(entry,apex,p/hitPhase):T.MathUtils.lerp(apex,finish,(p-hitPhase)/(1-hitPhase));
}
const moveSource={jab:'jab',cross:'cross',hook:'hook',uppercut:'uppercut',body:'bodycross',kick:'roundhousebody',
 highkick:'high',frontkick:'front',sidekick:'side',lowkick:'roundhouseleading',slip:'dodge',parry:'block-high',
 check:'block-low',feint:'jab',knee:'pushkick',elbow:'hook',catch:'block-low'};
const rear=new Set(['cross','body','kick','highkick','frontkick','sidekick','lowkick','knee','elbow']);
const estimated=new Set(['lowkick','knee','elbow','check','catch','feint','clinch','throw','sweep','sprawl','pass','reverse','escape','submit']);
export function intent(s,i,previous=''){
 const f=s.fighters[i],m=f.move,lead=f.stance==='right'?'r':'l',side=rear.has(m)?(lead==='l'?'r':'l'):lead;
 const down=s.ground?.top!==i&&!!s.ground||f.landing&&f.fall>.35||
  (s.phase==='reset'&&(s.fallen===i||s.fallen===-1)&&s.pause>.25)||
  (s.phase==='count'&&(s.counted===i||s.counted===-1)&&s.pause>2)||
  (s.phase==='ended'&&(s.winner===1-i||s.winner===-1)&&/KO|arrêt arbitral/i.test(s.reason));
 if(i===0&&['cmu-140-01','cmu-140-03','cmu-140-08','cmu-90-34'].includes(s.preview))return {id:s.preview,mode:'preview'};
 if(down){const back=s.ground?.position==='back';return {id:m==='escape'||m==='reverse'?'cmu-90-34':back?'mat-rest':'cmu-140-08',mode:'ground',role:'bottom',hold:back?.9:0,estimated:true}}
 if(s.ground){const p=s.ground.position;return {id:m==='pass'||m==='submit'||p==='side'||p==='half'?'mat-crawl-forward':'low-squat',mode:'ground',role:'top',hold:p==='mount'?.8:p==='back'?.72:.65,estimated:true}}
 if(s.phase==='count'&&Math.hypot(f.vx??0,f.vz??0)<.12&&previous!=='bottom'&&previous!=='rise')return {id:'guard',mode:'idle'};
 if(previous==='bottom')return {id:'cmu-140-08',mode:'rise',role:'rise',estimated:true};
 if(previous==='rise')return {id:'cmu-140-08',mode:'rise',role:'rise',estimated:true};
 if(['throw','sweep','sprawl','clinch'].includes(m)||s.clinch)return {id:'crouch',mode:m?'action':'hold',estimated:true};
 if(m==='switch')return {id:'switch',mode:'action'};
 if(moveSource[m])return {id:moveSource[m]+'-'+side,mode:'action',estimated:estimated.has(m)};
 const vx=f.vx??0,vz=f.vz??0,forward=Math.sin(f.yaw)*vx+Math.cos(f.yaw)*vz,lateral=Math.cos(f.yaw)*vx-Math.sin(f.yaw)*vz;
 if(Math.hypot(vx,vz)<.12)return {id:f.guard?'guard':'bounce',mode:'idle'};
 if(Math.abs(lateral)>Math.abs(forward)*1.12)return {id:lateral>0?'sidestep-l':'sidestep-r',mode:'locomotion',action:lateral>0?'left':'right'};
 return {id:forward>0?'advance':'retreat',mode:'locomotion',action:forward>0?'forward':'back'};
}
function supports(c,t){
 const i=clamp(Math.round(t/c.meta.dt),0,c.meta.n-1);
 if(c.posnames.includes('LeftToeBase_end'))return feature(c,i).plant;
 // XI captures lack toe-tip endpoint metadata; estimate from toe height and derivative.
 const at=(k,name)=>V().fromArray(c.points[clamp(k,0,c.meta.n-1)],c.posnames.indexOf(name)*3);
 const floor=Math.min(...c.points.map(p=>Math.min(p[c.posnames.indexOf('LeftToeBase')*3+1],p[c.posnames.indexOf('RightToeBase')*3+1])));
 return ['Left','Right'].map(s=>at(i,s+'ToeBase').y-floor<.075&&at(i+1,s+'ToeBase').distanceTo(at(i-1,s+'ToeBase'))/(2*c.meta.dt)<.25);
}
// The available leading roundhouse is a head-height source. Redirect the elevated
// arc around the hip, preserving its horizontal heading, knee bend and bone lengths.
function lowArc(A,side){
 const suffix=side==='Left'?'_l':'_r',hip=A.B['thigh'+suffix];
 const delta=pos(A.B['foot'+suffix]).sub(pos(hip));
 const radius=delta.length(),horizontal=Math.hypot(delta.x,delta.z);
 if(horizontal<1e-6||radius<1e-6)return;
 const ceiling=-.30*A.length,band=.12*A.length;
 if(delta.y<=ceiling-band)return;
 const height=ceiling-band*Math.exp(-(delta.y-ceiling+band)/band);
 const r=Math.sqrt(Math.max(0,radius*radius-height*height));
 const target=V(delta.x*r/horizontal,height,delta.z*r/horizontal);
 const rotation=Q().setFromUnitVectors(delta.normalize(),target.normalize());
 hip.quaternion.copy(hip.parent.getWorldQuaternion(Q()).invert().multiply(rotation).multiply(hip.getWorldQuaternion(Q()))).normalize();
 hip.updateWorldMatrix(false,true);
}
function groundSample(A,c,t){
 const f=clamp(t/c.meta.dt,0,c.meta.n-1),k=c.posnames.indexOf('Hips')*3;
 const y=T.MathUtils.lerp(c.points[Math.floor(f)][k+1],c.points[Math.ceil(f)][k+1],f-Math.floor(f));
 A.scene.position.y+=(y-(c.meta.floor??0))*A.length-pos(A.B.pelvis).y;A.scene.updateMatrixWorld(true);
 const min=Math.min(...floorSamples(A,true).map(p=>p.y));if(min<0)A.scene.position.y-=min;
}
export class ArenaAnimator{
 constructor(A,bank,side=0,{lock=true}={}){
  this.a=A;this.bank=bank;this.side=side;this.lock=lock;this.frame=new T.Group();this.frame.name=A.id;this.frame.add(A.scene);
  this.bindings=new Map();this.current=null;this.elapsed=0;this.role='';this.anchor=[null,null];this.last=null;this.blend=null;this.metrics={};this.lastAction='';
  this.nodes=[this.frame,A.scene,...A.bones];
 }
 sample(c,t){
  const A=this.a;
  if(!this.bindings.has(c.meta.id))this.bindings.set(c.meta.id,compile(A,c));
  this.frame.remove(A.scene);A.scene.updateMatrixWorld(true);
  pose(A,c,t,this.bindings.get(c.meta.id),!c.meta.ground);
  if(c.meta.ground)groundSample(A,c,t);
  // Center the captured pelvis horizontally on the gameplay origin, not the capture trajectory.
  const h=pos(A.B.pelvis);A.scene.position.x-=h.x;A.scene.position.z-=h.z;
  this.frame.add(A.scene);
 }
 pose(s,dt){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const A=this.a,f=s.fighters[this.side];
  if(this.role==='rise'&&this.elapsed>=.85)this.role='';
  let choice=intent(s,this.side,this.role);
  if(choice.mode==='rise'&&this.role==='rise'&&f.move)choice=intent(s,this.side,'');
  let c=this.bank.byId.get(choice.id);if(!c)throw Error('Capture absente · '+choice.id);
  const requested=choice.id;const old=this.current, repeated=choice.mode==='action'&&f.move===this.lastAction&&f.progress+1e-6<(this.lastProgress??0), changed=!old||old.intent!==choice.id||old.mode!==choice.mode||repeated;
  if(changed){
   this.elapsed=0;
   if(old&&choice.mode==='locomotion'&&this.bank.matcher.byId.has(old.clip.meta.id)){
    const profile=s.discipline==='boxe'?'boxe':s.discipline==='mma'?'mma':'kickboxing';
    const pick=this.bank.matcher.choose(old,choice.action,profile);if(pick){c=pick.clip;choice={...choice,id:c.meta.id};this.elapsed=pick.t;}
   }
   if(this.last)this.blend={q:A.bones.map(b=>b.quaternion.clone()),root:A.scene.position.clone(),time:0,duration:choice.mode==='action'?.065:choice.mode==='ground'||choice.mode==='rise'?.24:.16};
   this.current={clip:c,t:0,mode:choice.mode,intent:requested};
  }else c=old.clip;
  this.role=choice.role??'';this.lastAction=f.move;this.lastProgress=f.progress;
  const m=c.meta,mode=choice.mode;
  const rate=mode==='locomotion'?clamp(Math.hypot(f.vx,f.vz)/1.15,.45,1.8):1;
  this.elapsed+=dt*rate;
  let t=mode==='action'||mode==='preview'?phaseTime(m,f.progress):mode==='rise'?phaseTime(m,this.elapsed/.85):
   mode==='ground'?(choice.role==='bottom'?(choice.id==='cmu-90-34'?phaseTime(m,f.progress):m.duration*(choice.hold??0)):f.move?phaseTime(m,f.progress):m.duration*(choice.hold??.65)):
   mode==='hold'?m.duration*.82:mode==='idle'&&choice.id==='guard'?Math.min(m.duration,.4+this.elapsed*.25):this.elapsed%(m.duration||1);
  t=Math.max(t,m.ground?(m.entry??0):0);
  this.current.t=t;this.sample(c,t);
  if(mode==='action'&&f.move==='lowkick')lowArc(A,m.side);
  if(this.blend){const b=this.blend;b.time+=dt;const u=smooth(b.time/b.duration);
   A.bones.forEach((v,j)=>v.quaternion.copy(b.q[j].clone().slerp(v.quaternion,u)));
   A.scene.position.lerpVectors(b.root,A.scene.position,u);if(u>=1)this.blend=null;
  }
  this.frame.position.set(f.x,f.matY??0,f.z);this.frame.rotation.set(0,f.yaw,0);
  this.frame.updateWorldMatrix(true,true);
  const y=pos(this.frame).y,ground=!!(mode==='ground'||mode==='rise'||m.ground);
  const plant=ground?[false,false]:supports(c,t);let drift=0,residual=0;
  for(let i=0;i<2;i++){
   const foot=pos(A.B['toe2-1'+sides[i]]),eligible=plant[i]&&foot.y-y<.14;
   let a=this.anchor[i];
   if(eligible&&!a)a=this.anchor[i]={target:foot.clone(),weight:0};
   if(!a)continue;
   if(!eligible||foot.distanceTo(a.target)>.24){this.anchor[i]=null;continue;}
   drift=Math.max(drift,Math.hypot(foot.x-a.target.x,foot.z-a.target.z));
   a.weight=clamp(a.weight+dt/.035,0,1);
   if(this.lock&&dt>0){const target=foot.clone().lerp(a.target,smooth(a.weight));residual=Math.max(residual,solveFoot(A,sides[i],target,1).residual);}
  }
  this.frame.updateWorldMatrix(true,true);
  const min=Math.min(...floorSamples(A,ground).map(p=>p.y));if(min<y||(!ground&&plant.some(Boolean))){A.scene.position.y+=y-min;this.frame.updateWorldMatrix(true,true);}
  const feet=sides.map(v=>pos(A.B['toe2-1'+v]));let after=0;for(let i=0;i<2;i++)if(this.anchor[i])after=Math.max(after,Math.hypot(feet[i].x-this.anchor[i].target.x,feet[i].z-this.anchor[i].target.z));
  const q=A.bones.map(b=>b.quaternion.clone());
  const angular=dt&&this.last?Math.max(...q.map((v,j)=>v.angleTo(this.last.q[j])/dt)):0;
  this.metrics={id:c.meta.id,source:c.meta.source,estimated:!!choice.estimated,mode,phase:t,plant,driftBefore:drift,driftAfter:after,residual,angular,ground,penetration:Math.max(0,y-Math.min(...floorSamples(A,ground).map(p=>p.y)))};
  this.last={q};return this.metrics;
 }
 capture(){const out=new Float32Array(this.nodes.length*10);this.nodes.forEach((o,j)=>{o.position.toArray(out,j*10);o.quaternion.toArray(out,j*10+3);o.scale.toArray(out,j*10+7)});return out;}
 display(data){if(!data||data.length!==this.nodes.length*10)return;this.nodes.forEach((o,j)=>{o.position.fromArray(data,j*10);o.quaternion.fromArray(data,j*10+3);o.scale.fromArray(data,j*10+7)});this.frame.updateWorldMatrix(true,true);}
 dispose(){this.anchor=[null,null];this.bindings.clear();}
}
