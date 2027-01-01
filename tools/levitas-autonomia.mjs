import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function compare(before,after){
 assert.ok(before.length&&before.length===after.length);
 return before.map((b,i)=>{
  const a=after[i];
  for(const key of ['population','humans','runs','elapsed','hash','position'])assert.deepEqual(a[key],b[key],key);
  assert.equal(a.elapsed,a.runs*.5);
  assert.match(a.hash,/^[a-f0-9]{64}$/);
  for(const r of [a,b]){
   assert.equal(r.rows.length,r.runs);
   for(const v of [r.duration,r.processMs,...r.rows.flatMap(x=>[x.block,x.thread,x.wall,x.send,x.apply,x.compute])])assert.ok(Number.isFinite(v)&&v>=0);
  }
  const metrics={};
  for(const [name,fn] of Object.entries({
   mainCpuMs:r=>r.rows.reduce((s,x)=>s+x.thread,0),
   peakCityBlockMs:r=>Math.max(...r.rows.map(x=>x.block)),
   processCpuMs:r=>r.processMs,elapsedMs:r=>r.duration
  })){
   const before=fn(b),after=fn(a);
   metrics[name]={before,after,reductionPct:before?+(100*(1-after/before)).toFixed(2):null};
  }
  return {population:a.population,humans:a.humans,runs:a.runs,elapsed:a.elapsed,hash:a.hash,position:a.position,metrics};
 });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [before,after,mode]=process.argv.slice(2);
 assert.ok(before&&after,'npm run levitas:autonomia -- avant après [--scale|--walk]');
 const fixture=readFileSync(resolve(after,'tests/levitas-habitatio.bench.mjs'),'utf8');
 const env={...process.env,AUTONOMIA_TRIAL:pathToFileURL(resolve(after,'tests/city-trial.mjs')).href};
 function run(root,parallel){
  const flags=['--distributio','--autonomia'];
  if(mode!=='--scale')flags.push('--statera');
  if(mode==='--walk')flags.push('--walk');
  if(parallel)flags.push('--parallel');
  return execFileSync(process.execPath,['--input-type=module','-',...flags],{cwd:resolve(root,'tests'),env,input:fixture,encoding:'utf8'}).trim().split('\n').map(l=>JSON.parse(l));
 }
 const result=compare(run(before,false),run(after,true));
 console.log(JSON.stringify(result,null,2));
}
