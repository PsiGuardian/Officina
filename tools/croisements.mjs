// Coût isolé du placement sur les mêmes arrivées, en complément de DELIBERATIO.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const load=name=>import(pathToFileURL(resolve(process.argv[2],'src',name+'.js')));
const {createWorld}=await load('world');
const {settlePeople}=await load('personal-space');
const {beginPlotQueries,endPlotQueries,pedestrianRadius,pedestrianClear}=await load('libertas');
const w=createWorld({population:240,animals:0,seed:427});
const rows=w.agents.filter(a=>a.species==='human'&&a.health>0);
assert.equal(rows.length,240);
const starts=rows.map(({x,z})=>({x,z}));
let groups=0;
for(let i=1;i<rows.length;i+=8){
 const start=starts[i-1];
 if(!pedestrianClear(w,rows[i],start)||!pedestrianClear(w,rows[i-1],start))continue;
 starts[i]=start;groups++;
}
function run(){
 for(let i=0;i<rows.length;i++)Object.assign(rows[i],starts[i]);
 const field={stats:{}};
 beginPlotQueries(w,field);
 try{settlePeople(w);}finally{endPlotQueries(w);}
 return field.stats.transitus;
}
for(let i=0;i<40;i++)run();
const samples=[];
let stats;
for(let i=0;i<7;i++){
 const before=process.cpuUsage();
 for(let n=0;n<80;n++)stats=run();
 const cpu=process.cpuUsage(before);
 samples.push((cpu.user+cpu.system)/80000);
}
let overlaps=0,invalid=0;
for(const [i,a] of rows.entries()){
 for(let j=0;j<i;j++){
  const b=rows[j];
  if(Math.hypot(a.x-b.x,a.z-b.z)<pedestrianRadius(a)+pedestrianRadius(b)-1e-6)overlaps++;
 }
 if((a.x!==starts[i].x||a.z!==starts[i].z)&&!pedestrianClear(w,a,a))invalid++;
}
const hash=createHash('sha256').update(JSON.stringify(rows.map(a=>[a.x,a.z]))).digest('hex');
console.log(JSON.stringify({groups,medianCpuMs:samples.sort((a,b)=>a-b)[3],samples,overlaps,invalid,hash,stats}));
