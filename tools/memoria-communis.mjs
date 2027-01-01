import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {compare} from './levitas-autonomia.mjs';

const median=values=>{
 const sorted=values.slice().sort((a,b)=>a-b),mid=sorted.length>>1;
 return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
};
export function summarize(pairs){
 assert.ok(pairs.length);
 const reference=pairs[0][0];
 for(const [a,b] of pairs){compare(reference,a);compare(reference,b)}
 return reference.map(({population,humans,runs,hash,elapsed,position},i)=>{
  const raw=pairs.map(([a,b])=>[a[i],b[i]].map(r=>({
   totalCpuMs:r.processMs,mainCpuMs:r.rows.reduce((s,x)=>s+x.thread,0),
   syncMs:r.rows.reduce((s,x)=>s+x.send+x.apply,0),
   peakMs:Math.max(...r.rows.map(x=>x.block)),wallMs:r.duration
  })));
  const metrics={};
  for(const key of Object.keys(raw[0][0])){
   const before=median(raw.map(x=>x[0][key])),after=median(raw.map(x=>x[1][key]));
   metrics[key]={before,after,reductionPct:before?+(100*(1-after/before)).toFixed(2):null};
  }
  return {population,humans,runs,hash,elapsed,position,metrics,raw};
 });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [before,after,mode='--walk',n=mode==='--walk'?'3':'1']=process.argv.slice(2);
 assert.ok(before&&after&&resolve(before)!==resolve(after)&&['--walk','--scale'].includes(mode));
 assert.ok(Number.isInteger(+n)&&+n>=1);
 function run(root){
  // Load each revision's own CityLink and worker. Both versions use parallel mode.
  const flags=['tests/levitas-habitatio.bench.mjs','--distributio','--autonomia','--parallel'];
  if(mode==='--walk')flags.push('--statera','--walk');
  const env={...process.env};delete env.AUTONOMIA_TRIAL;delete env.DISTRIBUTIO_REPLAY;
  return execFileSync(process.execPath,flags,{cwd:resolve(root),env,encoding:'utf8'}).trim().split('\n').map(l=>JSON.parse(l));
 }
 const pairs=[];
 for(let i=0;i<+n;i++){
  const pair=i%2?[run(after),run(before)].reverse():[run(before),run(after)];
  compare(...pair);pairs.push(pair);
 }
 console.log(JSON.stringify(summarize(pairs),null,2));
}
