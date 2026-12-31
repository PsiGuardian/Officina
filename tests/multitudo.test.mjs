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
