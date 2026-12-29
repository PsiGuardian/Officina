import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeSensorium,normalizeSensorCommand,SENSORIUM_SCHEMA} from '../lib/sensorium-native.mjs';
import {spawn} from 'node:child_process';
import {fingerprint,stateFingerprint} from '../lib/session-replay.mjs';
const origin=process.env.OFFICINA_ORIGINS;
const engine=origin?await nativeSensorium(origin):null;
const run=(s,steps,control='none')=>engine.step(s,{steps,control,expectedSequence:s.history.length});
const tidy=s=>engine.snapshot(s);
test('SENSORIUM-01 initial need bounds, native decision and actual stock passage', {skip:!engine},()=>{
 const s=engine.create({species:'horse',needs:{faim:85},food:3,fallback:2});
 assert.equal(tidy(s).subject.action,null);assert.equal(s.w.agents.length,2);assert.equal(tidy(s).subject.needs.faim,85);
 assert.throws(()=>engine.create({needs:{faim:101}}),/Besoins/);
 assert.throws(()=>engine.create({species:'inventé'}),/Paramètres/);
 assert.throws(()=>engine.create({scene:'open',thermal:'cold'}),/Paramètres/);
 let r=run(s,2);assert.equal(r.subject.action.id,'manger');assert.equal(r.subject.action.target,'sensor-food-near');
 const start=r.resources.find(r=>r.id==='sensor-food-near').stock;
 r=run(s,20);r=run(s,20);
 assert.ok(r.subject.needs.faim<70);assert.ok(r.resources.find(r=>r.id==='sensor-food-near').stock<start-.8);
 assert.ok(r.trail.length>1);assert.equal(r.seconds,r.ticks*.5);
});
test('SENSORIUM-02 obstacle native and external source exhaustion change real admitted target; no force from bench', {skip:!engine},()=>{
 const s=engine.create({species:'horse',scene:'home',location:'outside',door:'closed',needs:{faim:85},food:3,fallback:2});
 let r=run(s,2);assert.equal(r.home.progress,0);assert.equal(r.subject.action.id,'manger');assert.equal(r.subject.action.target,'sensor-food-fallback');
 const o=engine.create({species:'horse',needs:{faim:85},food:3,fallback:2});
 r=run(o,2);assert.equal(r.subject.action.target,'sensor-food-near');
 r=run(o,2,'deplete-food');assert.equal(r.resources.find(x=>x.id==='sensor-food-near').stock,0);
 r=run(o,3);assert.equal(r.subject.action.target,'sensor-food-fallback');assert.ok(r.subject.avoid.some(x=>x.id==='sensor-food-near'));
});
test('SENSORIUM-03 source actual clock, nose anonymous, protected room, native door obstruction, rain and interruption', {skip:!engine},t=>{
 const open=engine.create({species:'sheep',source:'urine',needs:{sommeil:85}});
 let r=run(open,10);assert.equal(r.odor.budget.count,0);assert.equal(r.producer.action,'uriner');
 r=run(open,10);assert.equal(r.odor.budget.count,1);assert.ok(r.odor.nose[2]>0);assert.equal(r.subject.observed.at,10);assert.equal(r.subject.observed.total,r.odor.nose[2]);assert.equal(r.subject.action.id,'dormir');assert.ok(r.odor.samples.length>0);assert.match(r.odor.wind,/Inconnu/);
 const nativeHash=fingerprint(open.w),nativeNose=r.odor.nose,nativeObserved=r.subject.observed;
 const east=run(open,0,'wind-east'),west=run(open,0,'wind-west');
 assert.deepEqual(east.odor.nose,nativeNose);assert.deepEqual(west.odor.nose,nativeNose);assert.deepEqual(west.subject.observed,nativeObserved);assert.equal(fingerprint(open.w),nativeHash);
 assert.ok(east.odor.windLab.probes[1].concentrations.urine>east.odor.windLab.probes[0].concentrations.urine);
 assert.ok(west.odor.windLab.probes[0].concentrations.urine>west.odor.windLab.probes[1].concentrations.urine);
 t.diagnostic(JSON.stringify({east:east.odor.windLab,west:west.odor.windLab,nativeNose}));
 const protectedScene=engine.create({species:'sheep',scene:'home',location:'inside',source:'urine',thermal:'cold',needs:{sommeil:85}});
 r=run(protectedScene,20);assert.equal(r.odor.budget.count,1);assert.equal(r.odor.nose[2],0);assert.equal(r.home.massKg[2],0);assert.ok(r.subject.temperature.temperatureK>278);
 r=run(protectedScene,4,'door-open');assert.ok(r.home.progress>0);assert.ok(r.home.progress<1);assert.ok(r.home.blocked);assert.ok(r.home.massKg[2]>0);
 r=run(protectedScene,20,'weather-rain');assert.ok(r.odor.budget.washedKg>0);const emitted=r.odor.budget.emittedKg;
 r=run(protectedScene,2,'source-feces');assert.equal(r.producer.action,'defequer');r=run(protectedScene,0,'source-stop');assert.equal(r.producer.action,null);r=run(protectedScene,20);assert.equal(r.odor.budget.emittedKg,emitted);assert.ok(Math.abs(r.odor.budget.residualKg)<1e-14);
 t.diagnostic(JSON.stringify({nose:tidy(open).odor.nose,protectedAfterOpening:r.home.massKg[2],washed:r.odor.budget.washedKg}));
});
test('SENSORIUM-04 ITERATIO exact complete state replay, sequence/identity/hash failures atomic, resumed tick identical', {skip:!engine},async()=>{
 const s=engine.create({species:'sheep',scene:'home',location:'inside',source:'urine',needs:{sommeil:85}});
 for(const [steps,control] of [[10,'none'],[10,'none'],[4,'door-open'],[20,'weather-rain'],[2,'source-feces'],[0,'source-stop'],[0,'wind-east']])run(s,steps,control);
 const before=stateFingerprint(s);assert.throws(()=>engine.step(s,{steps:1,expectedSequence:0}),/Séquence/);assert.equal(stateFingerprint(s),before);
 const artifact=await engine.exportRun(s);assert.equal(artifact.schema,SENSORIUM_SCHEMA);assert.deepEqual(artifact.identity.assets,[]);assert.equal(artifact.identity.representation,'native-map-no-glb');assert.equal(artifact.final.sha256,before);
 const replay=await engine.importRun(artifact);assert.equal(stateFingerprint(replay),before);assert.deepEqual(tidy(replay),tidy(s));
 const changed=structuredClone(artifact);changed.identity.config.needs.faim=99;await assert.rejects(engine.importRun(changed),/incompatible/);
 const bad=structuredClone(artifact);bad.inputs[1].tick++;await assert.rejects(engine.importRun(bad),/Ordre causal/);
 const wrong=structuredClone(artifact);wrong.final.sha256='0'.repeat(64);await assert.rejects(engine.importRun(wrong),/État final différent/);
 assert.equal(stateFingerprint(s),before);
 run(s,1);run(replay,1);assert.equal(stateFingerprint(replay),stateFingerprint(s));
});
test('SENSORIUM-05 matrix actual selector on every admitted terrestrial species, shortages and measured relief', {skip:!engine},t=>{
 const m=engine.matrix();assert.equal(m.rows.length,engine.available().species.length*4);
 const land=m.rows.filter(r=>r.species!=='human');assert.equal(land.length,64);
 assert.ok(land.filter(r=>r.trigger==='pénurie').every(r=>r.result==='pénurie observée'&&r.first.action!=='manger'));
 assert.ok(land.filter(r=>r.trigger==='faim').every(r=>r.first.action==='manger'&&r.result==='besoin réduit'));
 assert.ok(land.filter(r=>r.trigger==='soif').every(r=>r.first.action==='boire'&&r.result==='besoin réduit'));
 assert.ok(land.filter(r=>r.trigger==='sommeil').every(r=>['dormir','repos'].includes(r.first.action)&&r.result==='besoin réduit'));
 const h=m.rows.find(r=>r.species==='human'&&r.trigger==='sommeil');assert.equal(h.first.action,'dormir');assert.equal(h.result,'non terminé dans la fenêtre');
 const example=m.rows.find(r=>r.species==='elephant'&&r.trigger==='sommeil');const replay=engine.create(example.config);assert.equal(run(replay,2).subject.action.id,example.first.action);
 t.diagnostic(JSON.stringify({rows:m.rows.length,land:land.length,outcomes:m.rows.reduce((a,r)=>(a[r.result]=(a[r.result]??0)+1,a),{}),matrixSha256:fingerprint(m.rows)}));
});
test('SENSORIUM-06 normalization rejects excess step or unknown action before any native work',()=>{
 assert.throws(()=>normalizeSensorCommand({steps:21}),/invalide/);assert.throws(()=>normalizeSensorCommand({steps:0}),/invalide/);assert.throws(()=>normalizeSensorCommand({steps:1,control:'teleport'}),/invalide/);
 assert.deepEqual(normalizeSensorCommand({steps:0,control:'door-open'}),{steps:0,control:'door-open'});
});
test('SENSORIUM-07 HTTP local actual session and strict origin, no-Origin refusal', {skip:!engine},async()=>{
 const port=42000+Math.floor(Math.random()*8000),base='http://127.0.0.1:'+port,child=spawn(process.execPath,['serve.mjs',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,OFFICINA_ORIGINS:origin},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((ok,no)=>{const timeout=setTimeout(()=>no(Error('server timeout')),5000);child.stdout.once('data',()=>{clearTimeout(timeout);ok();});child.once('exit',()=>{clearTimeout(timeout);no(Error('server exited'));});});
  const manifest=await(await fetch(base+'/sensorium-manifest.json')).json();assert.equal(manifest.species.length,17);
  const post=(body,requestOrigin=base)=>fetch(base+'/sensorium-session',{method:'POST',headers:{'Content-Type':'application/json',Origin:requestOrigin},body:JSON.stringify(body)});
  assert.equal((await post({op:'create'},'https://example.com')).status,403);
  const created=await(await post({op:'create',config:{species:'horse',needs:{faim:85}}})).json();assert.ok(created.id);
  const next=await(await post({op:'step',id:created.id,expectedSequence:0,steps:2})).json();assert.equal(next.state.subject.action.id,'manger');
  assert.equal((await post({op:'step',id:created.id,expectedSequence:0,steps:2})).status,400);
  const saved=await(await post({op:'export',id:created.id})).json();assert.ok(saved.artifact.final.sha256);
  const imported=await(await post({op:'import',artifact:saved.artifact})).json();assert.deepEqual(imported.state,next.state);
  assert.equal((await fetch(base+'/sensorium.html')).status,200);
 }finally{child.kill();}
});
