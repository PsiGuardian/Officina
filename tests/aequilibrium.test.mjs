import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../three/build/three.module.js';
import {measuredStepLandmarks,validateGaitParams,readGaitArtifact,AEQ_SPEEDS} from '../lib/aequilibrium.mjs';
import {boneReading,stepPhase} from '../lib/speculum-inspection.mjs';
const N=120,sample=(side,phase)=>{const a=2*Math.PI*(phase+side*.5);return {z:Math.cos(a)*.15,gap:Math.sin(a)>0?.01:.12};};
test('CALCEUS geometry identifies two stance onsets rather than normalized time, refuses unknown or immobile',()=>{
 const rows=Array.from({length:N},(_,i)=>({phase:i/N,feet:[sample(0,i/N),sample(1,i/N)]})),m=measuredStepLandmarks(rows,1.3);
 assert.ok(m&&m.span>.45&&m.span<.55);assert.ok(Math.abs(stepPhase(.5,m)-m.right)<1e-12);assert.equal(measuredStepLandmarks(rows.map(x=>({...x,feet:x.feet.map(f=>({...f,z:0}))})),1.3),null);
 assert.equal(measuredStepLandmarks(rows.slice(0,5),1.3),null);assert.equal(measuredStepLandmarks(rows,0),null);
});
test('Measured local axes orthogonal, limits are explicitly unknown rather than invented',()=>{
 const bone=new T.Bone(),parent=new T.Bone();parent.add(bone);parent.rotation.y=.7;bone.rotation.x=.4;const a=boneReading(bone);
 assert.equal(a.limits,null);assert.notDeepEqual(a.localAxes,a.axes);for(const v of a.localAxes)assert.ok(Math.abs(Math.hypot(...v)-1)<1e-10);
 const limits={min:-.4,max:.5};assert.deepEqual(boneReading(bone,'declared',limits).limits,limits);
});
test('Replay refuses invalid speeds, cadence, provenance and digest; never imports claimed trace',()=>{
 const identity={scene:'SPECULUM/aequilibrium',actors:[]},params={speeds:[...AEQ_SPEEDS],sprint:false,dt:1/30,ratePolicy:'rail'},artifact={schema:'officina-aequilibrium/2',identity,params,evidenceSha256:'a'.repeat(64),rows:['untrusted']};
 assert.deepEqual(readGaitArtifact(artifact,identity),{params,evidenceSha256:'a'.repeat(64)});
 assert.throws(()=>validateGaitParams({...params,speeds:[1,2,3]}));assert.throws(()=>validateGaitParams({...params,dt:.1}));assert.throws(()=>readGaitArtifact(artifact,{...identity,scene:'other'}));assert.throws(()=>readGaitArtifact({...artifact,evidenceSha256:'x'},identity));
});
