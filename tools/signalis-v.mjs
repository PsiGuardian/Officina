import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {prepareSignals} from '../lib/urbis-source.mjs';
import {makeLoad,percentile} from '../signal-load.mjs';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const mounted=await prepareSignals(dir);
assert.ok(mounted.identity,mounted.error);
const api=Object.assign({},...await Promise.all(['urbis-traffic','spatium'].map(n=>import(pathToFileURL(resolve(dir,'src/'+n+'.js'))))));
const results=[];
const parsimony=process.argv.includes('--parsimony');
let baseline;
if(parsimony){
 const base=resolve(process.env.OFFICINA_SIGNALIS_BASE??'../origins-vii');
 const source=await prepareSignals(base);
 assert.equal(source.identity?.sha256,'ab98ef3bba4934557ed93e69c3bd4aea596c8f556804b6ed11ac934655d3f487','Montage SIGNALIS VII requis');
 baseline=await import(pathToFileURL(resolve(base,'src/urbis-traffic.js')));
}
const continuity=process.argv.includes('--continuity');
const large=process.argv.includes('--large');
assert.ok([large,continuity,parsimony].filter(Boolean).length<=1,'Sélectionner une seule campagne');
for(const count of parsimony?[5000,10000,20000]:continuity?[5000,10000]:large?[2500,5000]:[100,500,1000]){
 // Compare each binary64 longitudinal position and speed outside timed sections.
 const positions=parsimony?new Float64Array(600*count*2):null;
 let grid=false;
 const run=(indexed,steps,engine=api)=>{
  let verified=0,cpuUs=0;
  const fixture=makeLoad(engine,count,indexed),durations=[];
  global.gc?.();
  const start=process.cpuUsage();
  let peak=0;
  for(let i=0;i<steps;i++){
   const begin=process.cpuUsage();
   const t=performance.now();fixture.tick();durations.push(performance.now()-t);
   const usage=process.cpuUsage(begin);cpuUs+=usage.user+usage.system;
   if(positions){
    let k=i*count*2;
    for(const v of fixture.vehicles){
     if(engine===baseline){positions[k++]=v.z;positions[k++]=v.speed;}
     else{
      if(!Object.is(positions[k++],v.z)||!Object.is(positions[k++],v.speed))
       throw Error('Divergence '+i+' / '+v.driver);
      verified++;
     }
    }
   }
   if(i%10===0)peak=Math.max(peak,process.memoryUsage().heapUsed);
  }
  const cpu=process.cpuUsage(start);
  assert.equal(fixture.stats.violations,0);
  assert.ok(fixture.stats.minClearance>=0);
  if(steps>=600)assert.ok(fixture.stats.arrivals>0&&fixture.stats.restarts>0);
  return {steps,verified,...fixture.stats,counters:fixture.counters,cpuMs:(parsimony?cpuUs:cpu.user+cpu.system)/1000,p50:percentile(durations,.5),
   p95:percentile(durations,.95),peakHeapMiB:peak/1048576,gpuMs:null};
 };
 for(const engine of parsimony?[baseline,api]:[api]){
  const warm=makeLoad(engine,count,true);
  for(let i=0;i<80;i++)warm.tick();
  if(!parsimony)grid=!!api.trafficScope({vehicles:warm.vehicles});
 }
 const steps=continuity?600:large?60:600;
 const ref=run(parsimony?true:continuity?'reference':false,steps,baseline??api),indexed=run(true,steps);
 for(const key of ['trace','arrivals','stopped','approaches','violations','minClearance','brakeEvents','restarts'])assert.equal(indexed[key],ref[key]);
 if(parsimony){
  assert.equal(indexed.verified,steps*count);
  assert.ok(indexed.counters.files>0&&indexed.counters.held>0);
  results.push({count,ref,adaptive:indexed,cpuGain:1-indexed.cpuMs/ref.cpuMs,p50Gain:1-indexed.p50/ref.p50});
 }else if(continuity){
  assert.ok(indexed.counters.hits>0);
  const c=indexed.counters;
  results.push({count,ref,adaptive:indexed,cpuGain:1-indexed.cpuMs/ref.cpuMs,
   reuse:c.hits/(c.builds+c.hits),prunedVsAll:1-c.candidates/((c.hits+c.builds)*(count-1)),p50Gain:1-indexed.p50/ref.p50});
 }else results.push({count,grid,ref,check:indexed,adaptive:large?run(true,600):indexed});
}
const city=continuity||parsimony?await (await import('./signalis-city.mjs')).cityRun(dir):undefined;
console.log(JSON.stringify({city,version:parsimony?8:continuity?7:6,node:process.version,source:mounted.identity.sha256,results},null,2));
