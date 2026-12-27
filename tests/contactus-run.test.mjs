import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {nativeContactus} from '../lib/contactus-run.mjs';
import {linearRadiusEntry} from '../vendor/frameworks/hydros/d8cdf8dbf3ebf515c4a0b7b5d5861eedf5b8d362/linear-distance.js';
const root=process.env.OFFICINA_ORIGINS&&resolve(process.env.OFFICINA_ORIGINS);
test('CONTACTUS réutilise le premier passage HYDROS entre deux échantillons',()=>{
 assert.ok(Math.abs(linearRadiusEntry([5,0,0],[-100,0,0],.136,0,.1)-.04864)<1e-10);
 assert.equal(linearRadiusEntry([5,1,0],[-100,0,0],.136,0,.1),null);
});
test('CONTACTUS marche et course sur les rigs réels, contacts et échecs libres',{skip:!root},async()=>{
 const n=await nativeContactus(root);
 for(const opts of [{sex:'male',run:false},{sex:'female',run:true}]){
  const r=await n.trial(opts);assert.ok(r.metrics.travelM>1);assert.ok(r.events.length>=1);
  assert.ok(r.events.every(e=>e.normalImpulseNs>0&&Math.abs(e.shoeGapM)<.025));
  assert.ok(r.frames.every(f=>f.rootP.every(Number.isFinite)&&f.ball.every(Number.isFinite)&&f.joints.every(j=>j.q.every(Number.isFinite))));
  assert.ok(r.attempts.some(a=>!a.hit));
 }
 const miss=await n.trial({ballOffset:3});assert.equal(miss.events.length,0);
 await assert.rejects(n.trial({commands:[{time:.2,side:'r'},{time:.21,side:'l'}]}),/invalides/);
});
