// Cost of the public, warmed pedestrian admission path, including live gates.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
async function prepare(root){
 const load=name=>import(pathToFileURL(resolve(root,'src',name+'.js')));
 const {createWorld,path}=await load('world');
 const {beginPotential,endPotential}=await load('potentia');
 const {beginPlotQueries,endPlotQueries,pedestrianClear}=await load('libertas');
 const w=createWorld({population:128,civ:'medieval',seed:427,animals:0,regional:false,habitableHomes:false});
 const field=beginPotential(w,{x:1800,z:1000},new Set(),path);
 beginPlotQueries(w,field);
 const c=field.stats.contactus;
 const agents=w.agents.filter(a=>{
  const n=c.clear;
  return pedestrianClear(w,a,a)&&c.clear===n+1;
 });
 assert.ok(agents.length>0);
 return {
  ids:agents.map(a=>a.id),
  run(){
   const n=c.clear,h=c.hits,start=process.cpuUsage();
   for(let i=0;i<256;i++)for(const a of agents)for(let k=0;k<4;k++)pedestrianClear(w,a,a);
   const elapsed=process.cpuUsage(start),calls=agents.length*1024;
   assert.equal(c.clear-n,calls);
   assert.equal(c.hits-h,calls);
   return (elapsed.user+elapsed.system)/calls;
  },
  end(){endPlotQueries(w);endPotential(field)}
 };
}
const a=await prepare(process.argv[2]),b=await prepare(process.argv[3]);
assert.deepEqual(a.ids,b.ids);
const pairs=[];
for(let i=0;i<12;i++){
 const pair=i%2?[b.run(),a.run()].reverse():[a.run(),b.run()];
 if(i>=2)pairs.push(pair);
}
a.end();b.end();
const medians=[0,1].map(j=>{
 const sorted=pairs.map(p=>p[j]).sort((a,b)=>a-b);
 return (sorted[4]+sorted[5])/2;
});
console.log(JSON.stringify({callsPerBatch:a.ids.length*1024,pairs,medianMicroseconds:medians}));
