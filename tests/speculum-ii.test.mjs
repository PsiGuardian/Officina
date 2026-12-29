import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../three/build/three.module.js';
import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {boneReading,stepLandmarks,stepPhase,balanceReading,contactReading,forceReading,validateComparisonView} from '../lib/speculum-inspection.mjs';
import {syntheticComparison} from '../lib/speculum-fixture.mjs';
import {nativeContactWitness} from '../lib/contact-witness.mjs';
const base=process.env.OFFICINA_ORIGINS&&resolve(process.env.OFFICINA_ORIGINS);
const close=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
test('SPEC-II-01 actual current bone transform, orthonormal world axes, absent limits remain unknown',()=>{
 const {root}=syntheticComparison(),b=root.getObjectByName('foot_l');b.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);root.updateMatrixWorld(true);
 const d=boneReading(b,'synthétique');assert.equal(d.parent,'calf_l');assert.equal(d.limits,null);
 const axes=d.axes.map(v=>new T.Vector3(...v));axes.forEach(a=>close(a.length(),1));close(axes[0].dot(axes[1]),0);close(axes[0].z,-1);assert.equal(boneReading(null),null);
});
function landmarks(sex){
 const {root,clips}=syntheticComparison(sex),m=new T.AnimationMixer(root),a=m.clipAction(clips[0]);a.play();const samples=[];
 for(let i=0;i<60;i++){m.setTime(i/60*clips[0].duration);root.updateMatrixWorld(true);samples.push({phase:i/60,left:root.getObjectByName('foot_l').getWorldPosition(new T.Vector3()).toArray(),right:root.getObjectByName('foot_r').getWorldPosition(new T.Vector3()).toArray()});}
 return {landmark:stepLandmarks(samples),duration:clips[0].duration};
}
test('SPEC-II-02 two differently timed clips align measured visual foot landmarks; stationary data refused',()=>{
 const a=landmarks('female'),b=landmarks('male');assert.ok(a.landmark&&b.landmark);assert.notEqual(a.duration,b.duration);assert.notEqual(a.landmark.left,b.landmark.left);
 for(const l of [a.landmark,b.landmark]){close(stepPhase(0,l),l.left);close(stepPhase(.5,l),l.right);close(stepPhase(1,l),l.left);}
 assert.equal(stepLandmarks(Array.from({length:60},(_,i)=>({phase:i/60,left:[0,.1,0],right:[1,.1,0]}))),null);assert.equal(stepPhase(.3,null),.3);
 console.log('SPEC visual landmarks',a,b);
});
test('SPEC-II-03 real Origins balance proxy on declared synthetic rig, missing supports not invented',{skip:!base},async()=>{
 const {createBodyProxy,rigChains}=await import(pathToFileURL(join(base,'src/contact-presentation.js'))),{estimateBalance}=await import(pathToFileURL(join(base,'src/balance-presentation.js')));
 const {root}=syntheticComparison(),body=createBodyProxy(root),legs=rigChains(root,['thigh_','calf_','foot_']),feet=legs.map(c=>({bone:c[2],rest:c[2].getWorldPosition(new T.Vector3()).y}));
 assert.ok(body);const v=balanceReading(estimateBalance(body,{legs},feet,()=>0,1),root.position.toArray());assert.equal(v.contacts,2);assert.ok(v.hullM.length>=4);assert.ok(v.marginM>=0);assert.equal(v.projectionM[1],0);assert.match(v.source,/proxy/);
 root.position.y+=1;root.updateMatrixWorld(true);const air=balanceReading(estimateBalance(body,{legs},feet,()=>0,1),root.position.toArray());assert.equal(air.contacts,0);assert.equal(air.marginM,null);assert.equal(air.hullM.length,0);
});
test('SPEC-II-04 real HYDROS witness distinguishes force and impulse, event position/normal, unknown shoe/reaction', {skip:!base},async()=>{
 const t=await nativeContactWitness(base),ev=t.events[0],x=contactReading(t,ev.timeS);
 assert.equal(t.fixture,true);assert.ok(t.contactAccepted);assert.ok(x);assert.deepEqual(x.pointM,ev.pointM);assert.deepEqual(x.normal,ev.normal);assert.equal(x.actualShoeGapM,null);
 close(x.impulseNs[2],ev.ballVelocityMps[2]*t.calibration.ballMassKg);assert.equal(contactReading(t,0),null);assert.equal(contactReading(t,.2),null);
 const f=t.frames[2],g=forceReading(f,f.t);assert.deepEqual(g.gravityN,[0,-9.81*.43,0]);assert.equal(g.aeroN,null);assert.equal(forceReading(t.frames[0],0),null);assert.equal(forceReading(f,0),null);assert.ok(t.frames.at(-1).ball[2]>f.ball[2]);
 console.log('SPEC native witness',JSON.stringify({event:x,force:g}));
});
test('SPEC-II-05 comparison view validates finite shared light/camera parameters, no arbitrary geometry',()=>{
 const good={camera:[2,1,3],target:[0,1,0],fov:36,ambient:2.1,sun:2.4,exposure:1,tone:'linear',locked:true};
 assert.deepEqual(validateComparisonView(good),good);for(const edit of [v=>v.camera=[0,1,0],v=>v.exposure=100,v=>v.ambient=NaN,v=>v.tone='unknown',v=>v.locked='true']){const v=structuredClone(good);edit(v);assert.throws(()=>validateComparisonView(v),/incompatible/);}
});
