import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {compare} from './levitas-autonomia.mjs';
import assert from 'node:assert/strict';
const [before,after]=process.argv.slice(2);
if(!after)throw Error('Indiquer les dossiers Origins avant et après');
const input=readFileSync(resolve(after,'tests/renderis.bench.mjs'));
const groups=[[],[]];
for(const i of [0,1,1,0,0,1]){
 const cwd=resolve(i?after:before,'tests');
 const args=['--input-type=module','-',...(i?[]:['--before'])];
 const run=JSON.parse(execFileSync(process.execPath,args,{cwd,input,encoding:'utf8'}));
 assert.equal(run.stopM,0);
 groups[i].push(run);
 assert.equal(run.visible,groups[0][0].visible);
}
const [a,b]=groups.map(group=>Object.fromEntries(Object.keys(group[0]).map(k=>
 [k,group.map(row=>row[k]).sort((a,b)=>a-b)[1]])));
assert.ok(b.rmsCm<a.rmsCm&&b.peakCm<a.peakCm);
function walk(root,pressure){
 const args=['tests/levitas-habitatio.bench.mjs','--distributio','--autonomia','--parallel','--statera','--walk'];
 if(pressure)args.push('--render-pressure');
 const env={...process.env};
 delete env.AUTONOMIA_TRIAL;
 delete env.DISTRIBUTIO_REPLAY;
 return JSON.parse(execFileSync(process.execPath,args,{cwd:resolve(root),encoding:'utf8',env}));
}
const [city]=compare([walk(before,false)],[walk(after,true)]);
console.log(JSON.stringify({city,before:a,after:b,cpuGainPct:100*(1-b.cpuMs/a.cpuMs)},null,2));
