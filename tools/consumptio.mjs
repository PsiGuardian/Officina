import {rivageFixture} from './signalis-city.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(dir,'src/'+id+'.js')));
const used=t=>{const c=process.cpuUsage(t);return (c.user+c.system)/1000};
const begin=performance.now(),usage=process.cpuUsage();
const {w,world,viator}=await rivageFixture(dir,204,process.env.SOMNUS_FAMILIA==='1');
const m=world.installMarket(w);
const {marketSummary,householdDemand}=await load('mercatura');
const {metria}=await load('metria');
const pop=w.agents.filter(a=>a.species==='human');
assert.equal(pop.length,240);assert.ok(m);
const loadMs=performance.now()-begin,positions=pop.map(a=>[a.x,a.z]),cycles=[];
metria.reset();metria.enable(true);
for(let i=0;i<6;i++){
 const start=performance.now(),t=process.cpuUsage();
 world.step(w,.5);
 for(let j=0;j<5;j++)viator.driveStep(w,.1);
 cycles.push({cpuMs:used(t),ms:performance.now()-start});
 assert.equal(marketSummary(m).balance,0);
}
const moved=pop.filter((a,i)=>a.x!==positions[i][0]||a.z!==positions[i][1]).length;
assert.ok(moved>0&&w.elapsed>=3);
const demand=[];
for(let i=-1;i<5;i++){
 const t=process.cpuUsage();let portions=0;
 for(let j=0;j<32;j++){
  const wants=householdDemand(w,new Map());
  for(const a of pop)portions+=wants(a);
 }
 if(i>=0)demand.push({cpuMs:used(t),portions});
}
const files={};
for(const name of ['world','mercatura','habitare-model','nutrition-condition','household','household-thermal','consumptio']){
 try{const b=readFileSync(resolve(dir,'src/'+name+'.js'));files[name]={size:b.length,hash:createHash('sha256').update(b).digest('hex')};}
 catch(error){if(name!=='consumptio'||error.code!=='ENOENT')throw error;}
}
const snapshot={version:7,files,node:process.version,population:pop.length,moved,seed:427,seconds:w.elapsed,loadMs,cycles,demand,market:metria.snapshot().mercatura,totalCpuMs:used(usage),memory:process.memoryUsage(),maxRSS:process.resourceUsage().maxRSS};
if(process.env.CNS_BASE)snapshot.pairs=await compareDemand(process.env.CNS_BASE);
console.log(JSON.stringify(snapshot,null,2));
// Alternate the two implementations on the same live snapshot, outside WORLD.
async function compareDemand(base){
 const old=await import(pathToFileURL(resolve(base,'src/mercatura.js')));
 const batch=fn=>{
  const heap=process.memoryUsage().heapUsed,t=process.cpuUsage();
  let sum=0;
  for(let i=0;i<32;i++){
   const funds=new Map(),request=fn(w,funds);
   for(const a of pop)sum+=request(a);
  }
  return {cpuMs:used(t),sum,heapDelta:process.memoryUsage().heapUsed-heap};
 };
 const pairs=[];
 for(let i=-3;i<9;i++){
  const first=i%2?householdDemand:old.householdDemand;
  const second=first===householdDemand?old.householdDemand:householdDemand;
  const x=batch(first),y=batch(second);
  assert.equal(x.sum,y.sum);
  if(i>=0)pairs.push(i%2?{before:y,after:x}:{before:x,after:y});
 }
 return pairs;
}
