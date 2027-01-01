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
const continuity=process.argv.includes('--continuity');
const large=process.argv.includes("--large");
for(const count of continuity?[5000,10000]:large?[2500,5000]:[100,500,1000]){
 const run=(indexed,steps)=>{
  const fixture=makeLoad(api,count,indexed),durations=[];
  global.gc?.();
  const start=process.cpuUsage();
  let peak=0;
  for(let i=0;i<steps;i++){
   const t=performance.now();fixture.tick();durations.push(performance.now()-t);
   if(i%10===0)peak=Math.max(peak,process.memoryUsage().heapUsed);
  }
  const cpu=process.cpuUsage(start);
  assert.equal(fixture.stats.violations,0);
  assert.ok(fixture.stats.minClearance>=0);
  if(steps>=600)assert.ok(fixture.stats.arrivals>0&&fixture.stats.restarts>0);
  return {steps,...fixture.stats,counters:fixture.counters,cpuMs:(cpu.user+cpu.system)/1000,p50:percentile(durations,.5),
   p95:percentile(durations,.95),peakHeapMiB:peak/1048576,gpuMs:null};
 };
 const warm=makeLoad(api,count,true);
 for(let i=0;i<80;i++)warm.tick();
 const steps=continuity?600:large?60:600;
 const ref=run(continuity?'reference':false,steps),indexed=run(true,steps);
 for(const key of ['trace','arrivals','stopped','approaches','violations','minClearance','brakeEvents','restarts'])assert.equal(indexed[key],ref[key]);
 if(continuity){
  assert.ok(indexed.counters.hits>0);
  const c=indexed.counters;
  results.push({count,ref,adaptive:indexed,cpuGain:1-indexed.cpuMs/ref.cpuMs,
   reuse:c.hits/(c.builds+c.hits),prunedVsAll:1-c.candidates/((c.hits+c.builds)*(count-1)),p50Gain:1-indexed.p50/ref.p50});
 }else results.push({count,grid:!!api.trafficScope({vehicles:warm.vehicles}),ref,check:indexed,adaptive:large?run(true,600):indexed});
}
const city=continuity?await (await import('./signalis-city.mjs')).cityRun(dir):undefined;
console.log(JSON.stringify({city,version:continuity?7:6,node:process.version,source:mounted.identity.sha256,results},null,2));
