// npm run semantica -- avant1.json apres1.json [avant2.json apres2.json ...]
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

export function summarize(run){
 assert.equal(run.population,240);
 assert.equal(run.humans,276);
 assert.equal(run.cycles.length,40);
 let cpuMs=0,collisions=0,collisionMs=0,peakHeap=0,peakMs=0;
 const hash=createHash('sha256');
 for(const [i,c] of run.cycles.entries()){
  assert.equal(c.elapsed,(i+1)/2);
  assert.match(c.state,/^[a-f0-9]{64}$/);
  for(const n of [c.cpuMs,c.collisions,c.collisionMs,c.heap,c.ms])assert.ok(Number.isFinite(n)&&n>=0);
  hash.update(c.state);
  cpuMs+=c.cpuMs;collisions+=c.collisions;collisionMs+=c.collisionMs;
  peakHeap=Math.max(peakHeap,c.heap);peakMs=Math.max(peakMs,c.ms);
 }
 assert.ok(cpuMs>0);
 // Nearest rank over the 39 cycles after the initial decision wave.
 const steady=run.cycles.slice(1).map(c=>c.cpuMs).sort((a,b)=>a-b);
 const followingP95CpuMs=steady[Math.ceil(steady.length*.95)-1];
 return {cpuMs,followingP95CpuMs,followingPeakCpuMs:steady.at(-1),firstCpuMs:run.cycles[0].cpuMs,followingCpuMs:cpuMs-run.cycles[0].cpuMs,
  collisions,collisionMs,peakHeap,peakMs,trace:hash.digest('hex')};
}
export function compare(runs){
 assert.ok(runs.length>=2&&runs.length%2===0,'Paires avant/après requises');
 const rows=runs.map(summarize);
 for(const [i,row] of rows.entries())if(row.trace!==rows[0].trace){
  const at=runs[i].cycles.findIndex((c,j)=>c.state!==runs[0].cycles[j].state);
  throw Error('Divergence série '+(i+1)+', cycle '+(at+1));
 }
 return {...pairedMetrics(rows),trace:rows[0].trace};
}
export function pairedMetrics(rows){
 const median=a=>{
  a.sort((a,b)=>a-b);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
 };
 const stats={};
 for(const k of Object.keys(rows[0]).filter(k=>k!=='trace')){
  const side=n=>median(rows.filter((_,i)=>i%2===n).map(r=>r[k]));
  const before=side(0),after=side(1);
  stats[k]={before,after,reductionPct:before?+(100*(1-after/before)).toFixed(2):null};
 }
 return {pairs:rows.length/2,stats,rows:rows.map(({trace,...r})=>r)};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 console.log(JSON.stringify(compare(process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')))),null,2));
}
