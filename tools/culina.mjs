import {rivageFixture} from './signalis-city.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const load=(dir,name)=>import(pathToFileURL(resolve(dir,'src/'+name+'.js')));
const {w,world,drive}=await rivageFixture(root,204);
const {bedApproach}=await load(root,'positura');
const beds=w.resources.filter(r=>r.kind==='bed'&&r.rivageFixture);
const byId=new Map(w.agents.map(a=>[a.id,a]));
const reachable=beds.filter(r=>drive.clearPosition(w,r.bedAccess,.32)&&bedApproach(w,byId.get(r.owner)??w.agents[0],r)).length;
assert.equal(reachable,beds.length);
const saved=world.deserialize(world.serialize(w));
assert.equal(saved.resources.filter(r=>r.kind==='bed'&&r.rivageFixture).length,reachable);
const current=await load(root,'household-tools');
const counters=w.resources.filter(r=>r.kind==='counter'&&r.utensils);
const pairs=[];
if(process.env.CUL_BASE){
 const base=await load(process.env.CUL_BASE,'household-tools');
 const measure=api=>{
  const t=process.cpuUsage();let count=0;
  for(let i=0;i<8;i++)for(const r of counters)if(api.supportedUtensil(w,r,'couteau'))count++;
  const {user,system}=process.cpuUsage(t);
  assert.equal(count,8*counters.length);return (user+system)/1000;
 };
 for(let i=-2;i<7;i++){
  const a=measure(i%2?base:current),b=measure(i%2?current:base);
  if(i>=0)pairs.push(i%2?{before:a,after:b}:{before:b,after:a});
 }
}
console.log(JSON.stringify({version:8,reachable,places:beds.length,counters:counters.length,pairs}));
