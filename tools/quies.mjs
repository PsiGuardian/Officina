import {rivageFixture} from './signalis-city.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(dir,'src/'+id+'.js')));
const {w,manifestHash}=await rivageFixture(dir,204);
const {bedroom,support,chooseSide}=await load('somnus');
const {beginFurnitureWork,advanceFurniture,interruptFurniture}=await load('positura');
const {familyBranch}=await load('parentage');
const {surnames,F,M,X}=await load('noms-fr');
const people=w.agents.filter(a=>a.species==='human');
assert.equal(people.length,240);
for(const a of people){
 assert.ok(surnames.includes(a.surname),a.name);
 assert.ok([...(a.sex==='F'?F:M),...X].some(n=>a.name===n+' '+a.surname),a.name);
}
const rows=people.map(a=>[a,support(w,a,a.family.bed)]).filter(([,r])=>r?.rivageFixture);
const [a,r]=rows[0],pair=bedroom(w,r.home),b=people.find(p=>p.id===a.family.partner);
assert.ok(chooseSide(w,a,1-r.slot));
for(const p of [a,b]){
 const bed=pair.find(x=>x.owner===p.id);
 Object.assign(p,bed.bedAccess);
 p.action={id:'lit',target:bed.id,stage:'work',remaining:50,way:[]};
 beginFurnitureWork(w,p,p.action);
 assert.ok(p.furniturePosture,p.name);
}
const phases=[];
for(let n=0;n<4;n++){
 for(const p of [a,b])advanceFurniture(w,p,.4);
 phases.push([a,b].map(p=>p.furniturePosture?.progress));
}
assert.deepEqual(phases.at(-1),[1,1]);
assert.ok(!chooseSide(w,a,0));
interruptFurniture(a);
for(let n=0;n<4;n++)advanceFurniture(w,a,.4);
assert.ok(!a.furniturePosture);assert.equal(b.furniturePosture.progress,1);
for(const row of rows){row[1]=w.resources.find(x=>x.id===row[0].family.bed);assert.equal(row[1].owner,row[0].id);}
const time=fast=>{
 const start=performance.now();
 for(let i=0;i<5;i++)for(const [actor,bed] of rows){
  const found=fast?support(w,actor,actor.family.bed):w.resources.find(x=>x.id===actor.family.bed);
  if(found!==bed)throw Error('Incorrect support');
 }
 return performance.now()-start;
};
const before=[],after=[];
time(false);time(true);
for(let i=0;i<7;i++){
 if(i%2){after.push(time(true));before.push(time(false));}
 else{before.push(time(false));after.push(time(true));}
}
const median=x=>x.sort((a,b)=>a-b)[3];
const digest=f=>createHash('sha256').update(readFileSync(resolve(dir,'src/'+f+'.js'))).digest('hex');
console.log(JSON.stringify({version:1,source:manifestHash,modules:Object.fromEntries(['somnus','lectus','parentage','family-panel','noms-fr','positura'].map(f=>[f,digest(f)])),
 population:people.length,names:new Set(people.map(a=>a.name)).size,places:rows.length,branch:familyBranch(w,a.id),phases,
 wake:[0,b.furniturePosture.progress],lookup:{count:5*rows.length,linearMs:median(before),indexedMs:median(after)}},null,2));
