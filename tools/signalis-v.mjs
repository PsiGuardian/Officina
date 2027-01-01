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
const large=process.argv.includes("--large");
for(const count of large?[2500,5000]:[100,500,1000]){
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
  return {steps,...fixture.stats,cpuMs:(cpu.user+cpu.system)/1000,p50:percentile(durations,.5),
   p95:percentile(durations,.95),peakHeapMiB:peak/1048576,gpuMs:null};
 };
 const warm=makeLoad(api,count,true);
 for(let i=0;i<80;i++)warm.tick();
 const ref=run(false,large?60:600),indexed=run(true,large?60:600);
 for(const key of ['trace','arrivals','stopped','approaches','violations','minClearance','brakeEvents','restarts'])assert.equal(indexed[key],ref[key]);
 results.push({count,grid:!!api.trafficScope({vehicles:warm.vehicles}),ref,check:indexed,adaptive:large?run(true,600):indexed});
}
console.log(JSON.stringify({version:6,node:process.version,source:mounted.identity.sha256,results},null,2));
