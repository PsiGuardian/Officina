import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFile} from 'node:fs/promises';
import {identify,closest,modes} from '../solver.mjs';
import {loadPairReferences} from '../pair-captures.mjs';
const V=(...x)=>new T.Vector3(...x),read=async u=>JSON.parse(await readFile(u,'utf8'));
test('XV · distance segments, crossing, parallel, degenerate',()=>{
 assert.equal(closest(V(-1,0,0),V(1,0,0),V(0,-1,0),V(0,1,0)).distance,0);
 assert.equal(closest(V(0,0,0),V(1,0,0),V(0,2,0),V(1,2,0)).distance,2);
 assert.equal(closest(V(0,0,0),V(0,0,0),V(0,0,2),V(0,0,2)).distance,2);
});
const state=()=>({phase:'fight',fighters:[{x:0,z:0},{x:0,z:.6}],ground:null});
test('XV · no gameplay mutation; roles and range',()=>{let s=state();assert.equal(identify(s),null);
 for(const position of ['closed','open','half','side','mount','back'])for(const top of [0,1]){s.ground={position,top};const before=JSON.stringify(s);assert.equal(identify(s).top,top);assert.equal(identify(s).position,position);assert.equal(JSON.stringify(s),before)}
 s=state();s.fighters[1].move='throw';assert.equal(identify(s).top,1);s.fighters[1].z=2;assert.equal(identify(s),null);
 s.ground={position:'mount',top:1};s.phase='ended';assert.equal(identify(s),null);
 assert.equal(modes.length,16);
});
test('XV · paired source synchronization, hash, tracks, no sporting label',async()=>{const r=await loadPairReferences(read);assert.equal(r.pairs.length,2);assert.equal(r.clips.size,4);for(const p of r.pairs){assert.equal(p.sourceHz,120);assert.ok(Math.abs(1/p.dt-30)<.001);assert.ok(p.sharedTime);assert.equal(p.rootTracks[0].length,p.rootTracks[1].length);assert.ok(p.scope.startsWith('Interaction humaine'))}});
test('XV · mismatched pair hash rejected',async()=>{await assert.rejects(loadPairReferences(async u=>{const x=await read(u);if(u.pathname.endsWith('pairs.json'))x.pairs[0].sourceHashes[0]='wrong';return x}),/désynchronisée/)});
test('XVI · écart de pose signé et rejet des actions périmées',async()=>{
 const {witness}=await import('../solver.mjs');
 const actor=x=>({a:{length:.8,B:new Proxy({},{get:()=>({getWorldPosition:v=>v.set(x,0,0)})})},metrics:{id:'jab-l',mode:'action'}});
 const s=state();s.rules={gloveRadiusM:.08};Object.assign(s.fighters[0],{move:'jab',actionId:7});
 const e={i:0,actionId:7,move:'jab',result:'hit',zone:'head'};
 assert.ok(witness([actor(0),actor(1)],s,e).gapM>.8);
 assert.ok(witness([actor(0),actor(.15)],s,e).gapM<0);
 assert.equal(witness([actor(0),actor(.15)],s,{...e,actionId:1}),null);
});
test('XVI-A · quatre prises GrappleMap, deux rôles et deux distances sans modifier les os',async()=>{
 const {actor}=await import('../../cinematica/retarget.mjs');
 const {loadRig}=await import('../../certamen/runtime.mjs');
 const {NexusPair}=await import('../solver.mjs');
 const rig=await loadRig(u=>readFile(u,'utf8'));
 const players=[0,1].map(i=>{
  const scene=new T.Group(),frame=new T.Group(),bones=[];
  for(const [name,parent,t,q,scale] of rig){
   const b=new T.Bone();b.name=name;b.position.fromArray(t);b.quaternion.fromArray(q);b.scale.fromArray(scale??[1,1,1]);
   (parent<0?scene:bones[parent]).add(b);bones.push(b);
  }
  const a=actor({scene,bones,id:'fixture-'+i},rig);frame.add(scene);return {a,frame};
 });
 for(const top of [0,1])for(const mode of modes.filter(m=>m!=='rise'))for(const distance of [.68,.48]){
  const s=state();s.nexusPreview=mode;s.clinch={owner:top};
  players.forEach(({frame},i)=>{
   frame.position.z=(i?-1:1)*distance/2;frame.rotation.y=i?0:Math.PI;frame.updateMatrixWorld(true);
   Object.assign(s.fighters[i],{z:frame.position.z,stance:distance===.68?'left':'right',progress:.5});
  });
  const unchanged=JSON.stringify(s);
  const m=new NexusPair(players).step(s,1/60);
  assert.equal(JSON.stringify(s),unchanged);
  assert.ok(m.grappleMapLine>0);assert.equal(m.contacts.length,4);
  assert.ok(m.contactResidual<=.05,mode+' '+m.contactResidual);
  assert.ok(m.after.floor<1e-6);
  for(const {a} of players)for(const b of a.bones)assert.equal(b.position.distanceTo(a.rest[b.name].t),0);
 }
 // Sample the uninterrupted pose sequence with the arena's actual spacing.
 for(const top of [0,1]){
  const nx=new NexusPair(players);
  const s=state();s.clinch={owner:top};
  for(const mode of ['clinch','closed','open','half','pass','side','mount','escape','reverse','back','closed']){
   s.nexusPreview=mode;s.ground=mode==='clinch'?null:{top,position:mode};
   players.forEach(({frame},i)=>{frame.position.z=(i?-1:1)*(mode==='clinch'?.24:.18);frame.updateMatrixWorld(true);Object.assign(s.fighters[i],{z:frame.position.z,stance:'left',progress:.5});});
   const original=JSON.stringify(s);
   for(let frame=0;frame<6;frame++){
    const m=nx.step(s,.05);
    assert.equal(JSON.stringify(s),original);
    assert.ok(Number.isFinite(m.contactResidual));
    assert.ok(m.after.floor<1e-6);
    assert.ok(m.after.visualOffset<.45,mode+' pelvis '+m.after.visualOffset);
    assert.ok(m.contactResidual<=.05,mode+' contact '+m.contactResidual);
    assert.equal(m.contactsWithin50mm,m.transition?0:m.reachableContacts);
    assert.equal(m.reachableContacts,m.contacts.filter(c=>c.residual<=.05).length);
    if(frame===5){assert.equal(m.transition,false);assert.ok(m.contactResidual<=.05,mode+' settled '+m.contactResidual);const cached=nx.step(s,.05);assert.equal(cached.cacheHit,true);assert.ok(Math.abs(cached.after.visualOffset-m.after.visualOffset)<1e-8);assert.ok(Math.abs(cached.after.penetration-m.after.penetration)<1e-8);}
    for(const {a} of players)for(const b of a.bones)assert.equal(b.position.distanceTo(a.rest[b.name].t),0);
   }
  }
 }

});
