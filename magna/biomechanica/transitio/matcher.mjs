// TRANSITIO: deterministic, source-driven motion matching. No ML or strike IK.
// Features are in body-local coordinates and normalized by leg length.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const J=['LeftFoot','RightFoot','LeftLeg','RightLeg','LeftHand','RightHand','Head'];
const H=[.2,.4,.6];
const p=(c,i,name)=>{const a=c.points[clamp(i,0,c.meta.n-1)],k=c.posnames.indexOf(name)*3;return a.slice(k,k+3)};
const sub=(a,b)=>a.map((v,k)=>v-b[k]), mul=(a,s)=>a.map(v=>v*s);
const yaw=(c,i)=>{const q=c.poses[clamp(i,0,c.meta.n-1)],k=c.bones.indexOf('Hips')*4,[x,y,z,w]=q.slice(k,k+4);return Math.atan2(2*(x*z+w*y),1-2*(x*x+y*y))};
const local=(v,a)=>[Math.cos(a)*v[0]-Math.sin(a)*v[2],v[1],Math.sin(a)*v[0]+Math.cos(a)*v[2]];
const mag=v=>Math.hypot(...v);
export function feature(c,i){
 const dt=c.meta.dt,root=p(c,i,'Hips'),a=yaw(c,i),lo=Math.max(0,i-1),hi=Math.min(c.meta.n-1,i+1),d=Math.max(dt,(hi-lo)*dt);
 const before=p(c,lo,'Hips'),after=p(c,hi,'Hips');
 const relative=(j,k)=>sub(p(c,k,j),p(c,k,'Hips'));
 const joints=J.flatMap(j=>local(relative(j,i),a));
 const velocities=J.flatMap(j=>local(mul(sub(relative(j,hi),relative(j,lo)),1/d),a));
 const velocity=local(mul(sub(after,before),1/d),a);
 const plant=['Left','Right'].map(s=>{
 const t=s+'ToeBase',y=Math.min(p(c,i,t)[1],p(c,i,t+'_end')[1]);
 const v=mul(sub(p(c,hi,t),p(c,lo,t)),1/d);
 return y-c.meta.floor<.075&&mag(v)<.17;
 });
 const future=H.flatMap(h=>local(sub(p(c,clamp(i+Math.round(h/dt),0,c.meta.n-1),'Hips'),root),a));
 return {joints,velocities,velocity,plant,future,yaw:a};
}
const sq=(a,b)=>a.reduce((s,v,k)=>s+(v-b[k])**2,0)/a.length;
const directions={idle:[0,0,0],forward:[0,0,.78],back:[0,0,-.68],left:[.68,0,0],right:[-.68,0,0]};
export const locomotion=Object.keys(directions);
export class MotionMatcher{
 constructor(clips){
  this.clips=clips;this.byId=new Map(clips.map(c=>[c.meta.id,c]));this.index=[];
  for(const c of clips){
   const m=c.meta,lo=Math.max(0,Math.ceil(m.entry/m.dt-1e-5)),hi=Math.min(m.n-1,Math.floor(m.entryEnd/m.dt+1e-5));
   for(let i=lo;i<=hi;i+=m.kind==='locomotion'?2:1)this.index.push({clip:c,i,t:i*m.dt,f:feature(c,i)});
   if(hi<lo){const i=clamp(Math.round(m.entry/m.dt),0,m.n-1);this.index.push({clip:c,i,t:i*m.dt,f:feature(c,i)});}
  }
 }
 choose(current,action,profile,desired=null){
  const cur=current?feature(current.clip,Math.round(current.t/current.clip.meta.dt)):null;
  const goal=desired||directions[action]||[0,0,0];
  const eligible=this.index.filter(e=>e.clip.meta.action===action&&e.clip.meta.profiles.includes(profile));
  if(!eligible.length)return null;
  let best=null,first=null;
  for(const e of eligible){
   const f=e.f;
   const body=cur?3*sq(cur.joints,f.joints)+2.5*sq(cur.joints.slice(0,6),f.joints.slice(0,6))+.10*sq(cur.velocities,f.velocities)+.18*sq(cur.velocity,f.velocity)+.38*cur.plant.reduce((s,v,k)=>s+Number(v!==f.plant[k]),0):0;
   const trajectory=e.clip.meta.kind==='locomotion'?1.6*sq(f.future,H.flatMap(h=>mul(goal,h)))+.35*sq(f.velocity,goal):0;
   const cost=body+trajectory;
   if(first===null)first=cost;
   if(!best||cost<best.cost-1e-12)best={...e,cost,body,trajectory};
  }
  return {...best,baseline:first,eligible:eligible.length};
 }
}
export class MotionController{
 constructor(matcher,profile='kickboxing'){this.matcher=matcher;this.profile=profile;this.current=null;this.intent='idle';this.queue=[];this.elapsed=0;this.hold=0;this.events=[];this.generation=0;this.switch('idle');}
 switch(action){
  const pick=this.matcher.choose(this.current,action,this.profile);
  if(!pick)return false;
  this.current={clip:pick.clip,t:pick.t};this.locked=pick.clip.meta.kind!=='locomotion';this.hold=0;this.generation++;
  this.last={id:pick.clip.meta.id,frame:pick.i,cost:pick.cost,baseline:pick.baseline,eligible:pick.eligible,action,at:this.elapsed};
  this.events.push(this.last);if(this.events.length>500)this.events.shift();return true;
 }
 command(action){
  if(locomotion.includes(action)){this.intent=action;if(!this.locked&&this.current.clip.meta.action!==action)this.switch(action);return true;}
  if(!this.matcher.index.some(e=>e.clip.meta.action===action&&e.clip.meta.profiles.includes(this.profile)))return false;
  if(this.locked){if(this.queue.length<8)this.queue.push(action);else return false;}else this.switch(action);return true;
 }
 tick(dt){
  dt=clamp(dt,0,.1);this.elapsed+=dt;this.hold+=dt;
  const c=this.current,m=c.clip.meta;c.t=Math.min(c.t+dt,m.finish);
  if(c.t>=m.finish-1e-7){const next=this.queue.shift()||this.intent;this.switch(next);}
  // Periodic re-query only if it can improve intent and is not a discontinuous frame jump.
  else if(!this.locked&&this.hold>=.7&&c.t+.6<m.finish){
   this.hold=0;
   const pick=this.matcher.choose(c,this.intent,this.profile);
   if(pick&&pick.clip!==c.clip){
    const same=feature(c.clip,Math.round(c.t/m.dt)),goal=directions[this.intent];
    const keep=1.6*sq(same.future,H.flatMap(h=>mul(goal,h)))+.35*sq(same.velocity,goal);
    if(pick.cost+.035<keep)this.switch(this.intent);
   }
  }
  return this.current;
 }
}
