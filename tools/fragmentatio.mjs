import assert from 'node:assert/strict';
import {summarize,pairedMetrics} from './semantica.mjs';
import {trace} from './distributio.mjs';

// Le témoin exécute le même calendrier avec une enveloppe non limitante.
export function fragmentation(runs,whole,sparse=false){
 assert.ok(runs.length>=2&&runs.length%2===0);
 const base=runs[0],expected=trace(whole),original=trace(base);
 summarize(whole);
 assert.equal(whole.initial,base.initial);
 assert.deepEqual(whole.schedule,base.schedule);
 const services=[];
 const rows=runs.map((r,i)=>{
  const row=summarize(r);
  assert.equal(r.initial,base.initial);
  assert.deepEqual(r.schedule,base.schedule);
  assert.equal(trace(r),i%2?expected:original,'Divergence causale');
  if(sparse){
   const f=r.fragmentation;
   assert.equal(f.requested,f.waiting+f.completed+f.cancelled);
   assert.ok(Number.isInteger(f.fallbacks)&&f.fallbacks>=0&&f.fallbacks<=f.completed);
   Object.assign(row,{fallbacks:f.fallbacks,queueAtEnd:f.backlog??f.waiting,readyHits:f.hits,overruns:f.overruns,
    peakServiceMs:f.maxMs,serviceMs:f.totalMs});
  }
  if(i%2){
   const {service,...f}=r.fragmentation;
   assert.ok(f.requested>0&&f.waiting===0&&f.completed+f.cancelled===f.requested);
   assert.ok(service.length===f.slices&&service.every(x=>Number.isFinite(x)&&x>=0));
   assert.equal(Math.max(...service),f.maxMs);
   assert.equal(service.filter(x=>x>3).length,f.overruns);
   assert.deepEqual(r.cycles.map(c=>c.review),whole.cycles.map(c=>c.review));
   services.push({...f,p95Ms:[...service].sort((a,b)=>a-b)[Math.ceil(.95*f.slices)-1]});
  }
  return {...row,maxCpuMs:Math.max(...r.cycles.map(c=>c.cpuMs)),
   blockingMs:Math.max(row.peakMs,r.fragmentation?.maxMs??0),activeAtEnd:r.cycles.at(-1).active};
 });
 return {...pairedMetrics(rows),original,expected,budgetMs:3,framesPerCycle:sparse?2:30,services};
}
