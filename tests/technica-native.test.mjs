import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {nativeTechnica,GESTURES} from '../lib/technica-native.mjs';
const root=process.env.OFFICINA_ORIGINS&&resolve(process.env.OFFICINA_ORIGINS);
test('TECHNICA : gestes articulés, contact HYDROS, feinte sans frappe, deux rigs et deux pieds',{skip:!root},async()=>{
 const engine=await nativeTechnica(root),cases={};
 for(const sex of ['male','female'])for(const side of ['r','l'])for(const gesture of Object.keys(GESTURES)){
  const r=await engine.trial({gesture,sex,side});cases[sex+side+gesture]=r;
  assert.equal(r.contactAccepted,gesture!=='stepover',sex+' '+side+' '+gesture);
  assert.ok(r.rig.supportDriftM<1e-5);assert.ok(r.rig.maxIKResidualM<.025);
  assert.ok(r.frames.every(f=>f.ball.every(Number.isFinite)&&f.q.every(q=>q.every(Number.isFinite))));
  if(r.contactAccepted){const e=r.events[0];assert.ok(e.normalImpulseNs>0&&e.kineticLossJ>=-1e-9);assert.ok(Math.abs(e.actualShoeGapM)<=r.calibration.maxActualGapM);assert.ok(e.proxyInterpolationResidualM<.005);}
  else assert.deepEqual(r.frames[0].ball,r.frames.at(-1).ball);
 }
 const v=g=>cases['maler'+g].events[0];
 assert.ok(Math.hypot(...v('shot').ballVelocityMps)>Math.hypot(...v('pass').ballVelocityMps));
 assert.ok(v('lob').ballVelocityMps[1]>.5);
 assert.ok(Math.abs(v('curve').ballAngularRadps[1])>1);
 assert.ok(v('inside').ballVelocityMps[0]*v('outside').ballVelocityMps[0]<0);
 assert.ok(v('inside').ballVelocityMps[0]*cases.malelinside.events[0].ballVelocityMps[0]<0);
 await assert.rejects(engine.trial({gesture:'wrong'}),/invalides/);
 await assert.rejects(engine.trial({power:2}),/invalides/);
});
test('DYNAMICA : bassin, appui verrouillé et vent sur les rigs réels',{skip:!root},async()=>{
 const engine=await nativeTechnica(root);
 for(const sex of ['male','female'])for(const side of ['r','l']){
  const r=await engine.trial({gesture:'curve',sex,side,dynamic:true,wind:8});
  assert.equal(r.contactAccepted,true,sex+' '+side);
  assert.ok(r.rig.maxPelvisShiftM>.04&&r.rig.maxPelvisYawRad>.15);
  assert.ok(r.rig.maxSupportErrorM<.002,JSON.stringify(r.rig));
  assert.ok(r.frames.every(f=>f.joints?.length===7));
  assert.ok(r.frames.every(f=>f.joints.every(j=>j.p.every(Number.isFinite)&&j.q.every(Number.isFinite))));
 }
 const calm=await engine.trial({gesture:'curve',dynamic:true,wind:0});
 const wind=await engine.trial({gesture:'curve',dynamic:true,wind:8});
 assert.notDeepEqual(calm.finalBallM,wind.finalBallM);
 await assert.rejects(engine.trial({dynamic:true,wind:Infinity}),/invalides/);
});
