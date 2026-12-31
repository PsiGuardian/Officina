// Alternate order at every tick from the same materialized checkpoint.
// No per-query timing inside this experiment. Run in a separate Node process.
import {createHash} from 'node:crypto';
export function crossCheck(world,{serialize,deserialize,advanceLogicalInterval,driveStep,metria},steps){
 const start=serialize(world),control=deserialize(start),candidate=deserialize(start);
 const digest=w=>createHash('sha256').update(serialize(w)).digest('hex');
 const ticks=[],observer={x:0,z:0};
 metria.enable(false);
 const cpu=()=>{const t=process.cpuUsage();return (t.user+t.system)/1000};
 function move(w,enabled){
  const begin=cpu();
  const visibility=enabled?new Set(w.agents.filter(a=>Math.hypot(a.x,a.z)<=160).map(a=>a.id)):null;
  advanceLogicalInterval(w,.5,enabled?{observer,visibility}:{});
  for(let i=0;i<30;i++)driveStep(w,1/60,{});
  return cpu()-begin;
 }
 for(let i=0;i<steps;i++){
  const order=i%2?[candidate,control]:[control,candidate];
  const tick={};
  for(const w of order)tick[w===control?'before':'after']=move(w,w===candidate);
  tick.elapsed=control.elapsed;tick.digest=digest(control);
  if(digest(candidate)!==tick.digest)throw Error('État divergent au pas '+i);
  ticks.push(tick);console.error(tick.elapsed,tick.before,tick.after);
 }
 return {schema:'potentia-cross/1',observer,visibleRadius:160,agents:control.agents.length,ticks};
}
