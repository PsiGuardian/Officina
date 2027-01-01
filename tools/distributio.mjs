import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {summarize,pairedMetrics} from './semantica.mjs';

// Compare distinct calendars only after a strict replay in the old engine.
// The normal SEMANTICA comparator still rejects all changes in state.
export function trace(run){
 const hash=createHash('sha256');
 for(const c of run.cycles){
  for(const key of ['state','society']){
   assert.match(c[key],/^[a-f0-9]{64}$/);
   hash.update(c[key]);
  }
  for(const k of ['active','pending','decisions']){
   assert.ok(Number.isInteger(c[k])&&c[k]>=0&&c[k]<=run.humans);
   hash.update(':'+c[k]);
  }
 }
 return hash.digest('hex');
}
export function distribution(runs,replay){
 assert.ok(runs.length>=2&&runs.length%2===0);
 const [base,next]=runs;
 assert.match(base.initial,/^[a-f0-9]{64}$/);
 assert.deepEqual(base.schedule,[]);
 assert.equal(next.schedule.length,276);
 assert.equal(new Set(next.schedule.map(([id])=>id)).size,276);
 const deadlines=next.schedule.map(([,t])=>t);
 assert.ok(deadlines.every(t=>t>=.5&&t<=4&&Number.isInteger(2*t)));
 const last=Math.max(...deadlines);
 const references=[trace(base),trace(next)];
 assert.notEqual(...references);
 const rows=runs.map((r,i)=>{
  const row=summarize(r);
  assert.equal(r.initial,base.initial,'État initial divergent');
  assert.deepEqual(r.schedule,runs[i%2].schedule);
  assert.equal(trace(r),references[i%2],'Reproduction divergente');
  assert.ok(r.cycles.every(c=>c.elapsed<last||c.pending===0),'Attente hors échéance');
  const cpu=r.cycles.map(c=>c.cpuMs);
  const settled=cpu.slice(2*last);
  return {...row,settledPeakCpuMs:Math.max(...settled),settledCpuMs:settled.reduce((a,b)=>a+b,0),maxCpuMs:Math.max(...cpu),launchCpuMs:cpu.slice(0,2*last).reduce((a,b)=>a+b,0),
   firstDecisions:r.cycles[0].decisions,maxDecisions:Math.max(...r.cycles.map(c=>c.decisions)),
   activeAtEnd:r.cycles.at(-1).active};
 });
 summarize(replay);
 assert.equal(replay.initial,base.initial);
 assert.deepEqual(replay.schedule,next.schedule);
 assert.equal(trace(replay),references[1],'Rejeu causal divergent');
 return {...pairedMetrics(rows),initial:base.initial,traces:references,replayedCycles:replay.cycles.length,
  launchSeconds:last,decisions:next.cycles.slice(0,2*last).map(c=>c.decisions)};
}
