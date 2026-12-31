import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {frequencyRows} from '../metria.mjs';
const [base,next]=JSON.parse(readFileSync(new URL('../multitudo.json',import.meta.url))).reports;
test('SCALA · même population, décisions, actions, positions et état final',()=>{
 assert.deepEqual(base.settings,next.settings);
 assert.equal(next.settings.population,2400);
 assert.equal(next.trace.length,3);
 for(const r of [base,next]){
  assert.equal(r.profile.groups.actorDecision.count,2436);
  assert.equal(r.profile.groups.collisionQuery.count,150229);
  assert.equal(r.profile.measuredMs,r.trace.reduce((s,t)=>s+t.cpuMs,0));
 }
 const trace=r=>r.trace.map(({elapsed,actions,digest})=>[elapsed,actions,digest]);
 assert.deepEqual(trace(base),trace(next));
 assert.equal(next.state,base.state);
 assert.ok(next.profile.measuredMs<base.profile.measuredMs);
});
test('Fréquences par seconde de simulation et passages distincts des décisions',()=>{
 const {calls,visits}=frequencyRows(next);
 assert.equal(calls.find(row=>row[0]==='actorDecision')[2],1624);
 assert.equal(visits.reduce((s,row)=>s+row[1],0),next.agents*next.steps);
 assert.throws(()=>frequencyRows({...next,simSeconds:0}));
 assert.equal(frequencyRows(base).visits.length,0);
});

import {comparison} from '../metria.mjs';
test('LOCALITAS · traces de démarrage et période continue, mêmes agents et mêmes décisions',()=>{
 const [a,b]=JSON.parse(readFileSync(new URL('../localitas.json',import.meta.url))).reports;
 assert.equal(a.warmup,3);
 assert.equal(a.steps,24);
 assert.equal(a.simSeconds,12);
 assert.equal(a.agents,2476);
 assert.deepEqual(a.settings,b.settings);
 for(const r of [a,b]){
  assert.equal(r.trace.length,r.steps);
  assert.equal(r.startup.length,r.warmup);
  assert.equal(r.visits.reduce((n,v)=>n+v.count,0),r.steps*r.agents);
  for(const name of ['collisionQuery','routePlanning','actorDecision'])
   assert.equal(r.trace.reduce((n,t)=>n+t.counts[name],0),r.profile.groups[name].count);
 }
 const decisions=r=>[...r.startup,...r.trace].map(t=>[t.counts.actorDecision,t.actions]);
 assert.deepEqual(decisions(a),decisions(b));
 const c=comparison(a,b);
 assert.ok(c.same&&c.collision>0&&c.route>0&&c.cpu>0);
 assert.equal(comparison(a,{...b,steps:1}),null);
 assert.equal(comparison(a,{...b,state:'différent'}).same,false);
});
