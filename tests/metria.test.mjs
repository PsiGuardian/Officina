import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,percentile} from '../metria.mjs';
import {readFileSync} from 'node:fs';
test('METRIA · percentiles, pauses et chronomètres GPU',()=>{
 assert.equal(percentile(Array.from({length:100},(_,i)=>100-i),.95),95);
 assert.equal(percentile([null,NaN],.95),null);
 const r=analyze({schema:3,profile:{groups:{drawInterval:{p95UpperMs:33}}},samples:[
 {renderer:{gpuTimerStatus:'valid',gpuMs:8},fps:60},
 {renderer:{gpuTimerStatus:'unsupported',gpuMs:90},fps:60},
 {paused:true,renderer:{gpuTimerStatus:'valid',gpuMs:100},fps:5}]});
 assert.equal(r.gpu,8);assert.equal(r.fps,60);assert.equal(r.gap.p95UpperMs,33);
 assert.throws(()=>analyze({schema:2}));
});
test('Les campagnes de collision conservent le même état et les mêmes contrôles',()=>{
 const {reports}=JSON.parse(readFileSync(new URL('../metria-cpu.json',import.meta.url)));
 for(let i=0;i<8;i+=2){
  const a=reports[i],b=reports[i+1];
  assert.deepEqual(a.settings,b.settings);assert.equal(a.state,b.state);
  assert.equal(a.ticks.length,60);assert.equal(b.ticks.length,60);
  assert.equal(a.profile.groups.collisionQuery.count,b.profile.groups.collisionQuery.count);
  assert.ok(analyze(a).p95>0);
 }
});
test('ATLAS · capacité résidentielle de la campagne 2400',()=>{
 const r=JSON.parse(readFileSync(new URL('../metria-cpu.json',import.meta.url))).reports.find(r=>r.settings.population===2400);
 assert.equal(r.humans,2436);assert.equal(r.housed,r.humans);assert.equal(r.homes,1218);assert.ok(r.saveBytes>0);
});
test('FLU-10 · rendu urbain, dédoublonnage des requêtes GPU',()=>{
 const renderer={viventia:{city:true,signals:3,vehicleCount:54,braking:2,culled:17},gpuSampleId:7,gpuMs:8,gpuTimerStatus:'valid'};
 const s={mode:'3d',fps:58,renderer};
 const run=samples=>analyze({schema:3,profile:{groups:{}},samples}).urban;
 const u=run([s,s,{...s,paused:true},{...s,assetInspection:true},{...s,mode:'2d'},{...s,renderer:{}}]);
 assert.equal(u.samples,2);assert.equal(u.gpuSamples,1);assert.equal(u.gpu,8);assert.equal(u.vehicles,54);assert.equal(u.culled,17);
 assert.equal(run([{...s,renderer:{...renderer,gpuTimerStatus:'stale'}}]).gpu,null);
});
