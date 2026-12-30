// Extends the tested TRANSITIO catalogue and score; no duplicate data or learned skill.
import {MotionMatcher,MotionController,feature,locomotion} from '../transitio/matcher.mjs';
import {point,postureFrom,postureTo,reachEnvelope,distanceIntent} from './geometry.mjs';
import {loadCorpus} from '../transitio/loader.mjs';
export async function loadContinuitas(options={}){
 if(options.clips)return {clips:options.clips};
 const [standing,supplement]=await Promise.all([
  loadCorpus(options.base??new URL('../transitio/',import.meta.url),options.read),
  loadCorpus(options.supplement??new URL('./corpus/',import.meta.url),options.read)]);
 return {clips:[...standing.clips,...supplement.clips],standing:standing.catalog,supplement:supplement.catalog};
}
const sq=(a,b)=>a.reduce((s,v,k)=>s+(v-b[k])**2,0)/a.length;
const angularDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const getYawRate=(c,t)=>{const a=Math.max(0,t-.05),b=Math.min(c.meta.duration,t+.05);return angularDelta(feature(c,Math.round(a/c.meta.dt)).yaw,feature(c,Math.round(b/c.meta.dt)).yaw)/Math.max(.001,b-a)};
export class ContinuityMatcher extends MotionMatcher{
 constructor(clips){super(clips);for(const e of this.index)e.yawRate=getYawRate(e.clip,e.t);}
 choose(current,action,profile,desired=null){
  const first=super.choose(current,action,profile,desired);
  if(!first||!current)return first;
  const cur=feature(current.clip,Math.round(current.t/current.clip.meta.dt)),rate=getYawRate(current.clip,current.t);
  const target=desired||({idle:[0,0,0],forward:[0,0,.78],back:[0,0,-.68],left:[.68,0,0],right:[-.68,0,0]}[action]||[0,0,0]);
  const eligible=this.index.filter(e=>e.clip.meta.action===action&&e.clip.meta.profiles.includes(profile));let best=null;
  for(const e of eligible){
   const f=e.f;
   // Position, local velocity, planted support and angular-rate continuity.
   const body=3*sq(cur.joints,f.joints)+3.5*sq(cur.joints.slice(0,6),f.joints.slice(0,6))+.18*sq(cur.velocities,f.velocities)+.3*sq(cur.velocity,f.velocity)+.48*cur.plant.reduce((s,v,k)=>s+Number(v!==f.plant[k]),0)+.025*Math.min(9,(rate-e.yawRate)**2);
   const trajectory=e.clip.meta.kind==='locomotion'?1.6*sq(f.future,[.2,.4,.6].flatMap(h=>target.map(v=>v*h)))+.35*sq(f.velocity,target):0;
   const cost=body+trajectory;
   if(!best||cost<best.cost)best={...e,cost,body,trajectory};
  }
  return {...best,baseline:first.baseline,eligible:eligible.length};
 }
}
// Explicit posture graph. Pending actions are never silently executed from an incompatible pose.
export class ContinuityController extends MotionController{
 constructor(matcher,profile){super(matcher,profile);this.posture='standing';this.rejected=null;this.distance=null;this.pendingRange=null;}
 switch(action){
  if(this.posture&&this.current&&this.current.t>=this.current.clip.meta.finish-1e-7)this.posture=postureTo(this.current.clip);
  if(this.posture&&this.posture!=='standing'&&locomotion.includes(action)){
   if(this.posture==='ground')action='mat-rest';
   else{this.locked=false;this.current.t=this.current.clip.meta.finish;return false;}
  }
  const eligible=this.matcher.index.find(e=>e.clip.meta.action===action&&e.clip.meta.profiles.includes(this.profile));
  if(this.posture&&eligible&&postureFrom(eligible.clip)!==this.posture){this.rejected='posture';return false;}
  return super.switch(action);
 }
 command(action){
  const e=this.matcher.index.find(e=>e.clip.meta.action===action&&e.clip.meta.profiles.includes(this.profile));
  if(!e&&!locomotion.includes(action)){this.rejected='discipline';return false;}
  const incoming=this.locked?postureTo(this.current.clip):this.posture;
  // Evaluate queued posture transitions in FIFO order.
  let p=incoming;for(const q of this.queue){const next=this.matcher.index.find(e=>e.clip.meta.action===q&&e.clip.meta.profiles.includes(this.profile));if(next)p=postureTo(next.clip);}
  if(e&&postureFrom(e.clip)!==p){this.rejected='posture';return false;}
  if(locomotion.includes(action)&&p!=='standing'){this.rejected='posture';return false;}
  this.rejected=null;const ok=super.command(action);if(ok)this.pendingRange=null;return ok;
 }
 tick(dt){
  const current=this.current;
  // A low posture can remain still at the captured terminal pose, waiting for a valid command.
  if(this.posture==='crouched'&&!this.locked&&current.t>=current.clip.meta.finish-1e-7){
   this.elapsed+=Math.min(.1,Math.max(0,dt));return current;
  }
  return super.tick(dt);
 }
 requestRange(action,distance,legLength){
  const e=this.matcher.index.find(e=>e.clip.meta.action===action&&e.clip.meta.profiles.includes(this.profile));
  if(!e||!Number.isFinite(legLength)||legLength<=0)return {accepted:false,reason:'invalid'};
  const r=reachEnvelope(e.clip);if(!r)return {accepted:false,reason:'no-envelope'};
  const interval={lower:r.lower*legLength,upper:r.upper*legLength};
  const move=distanceIntent(distance,interval);
  if(this.locked||this.posture!=='standing')return {accepted:false,reason:'protected',interval};
  if(move!=='idle'){const accepted=this.command(move);if(accepted)this.pendingRange={action,interval};return {accepted,move,interval};}
  this.pendingRange=null;this.intent='idle';return {accepted:this.command(action),move:'idle',interval};
 }
 followRange(distance,legLength){
  if(!this.pendingRange)return null;
  return this.requestRange(this.pendingRange.action,distance,legLength);
 }
}
