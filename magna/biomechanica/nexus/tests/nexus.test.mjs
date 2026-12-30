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
