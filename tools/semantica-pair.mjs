// Exécuter uniquement sur deux copies de confiance du jeu.
import {execFileSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {compare} from './semantica.mjs';

import {distribution} from './distributio.mjs';
import {fragmentation} from './fragmentatio.mjs';
const sparse=process.argv[2]==='--continuatio';
const fragmented=sparse||process.argv[2]==='--fragmentatio';
const staged=fragmented||process.argv[2]==='--distributio';
const [before,after,count='2']=process.argv.slice(staged?3:2);
assert.ok(before&&after,'npm run semantica:pair -- chemin-avant chemin-après [paires]');
assert.notEqual(realpathSync(before),realpathSync(after));
const n=Number(count);
assert.ok(Number.isSafeInteger(n)&&n>0);
const bench='tests/levitas-habitatio.bench.mjs';
const harness=readFileSync(resolve(after,bench));
if(!staged)assert.deepEqual(readFileSync(resolve(before,bench)),harness,'Bancs différents');
function run(cwd,schedule,whole=false){
 const env={...process.env};
 delete env.DISTRIBUTIO_REPLAY;
 if(schedule)env.DISTRIBUTIO_REPLAY=JSON.stringify(schedule);
 // The exact same harness reads each checkout, with no writes to either.
 const args=staged?['--input-type=module','-','--statera','--distributio']:[bench,'--statera'];
 if(sparse&&!whole)args.push('--fragmentatio','--sparse');
 else if(fragmented&&cwd===after)args.push('--fragmentatio',...(whole?['--whole']:[]));
 return JSON.parse(execFileSync(process.execPath,['--single-threaded',...args],{
  cwd:staged?resolve(cwd,'tests'):cwd,input:staged?harness:undefined,env,encoding:'utf8'}));
}
const runs=[];
for(let i=0;i<n;i++){
 const pair=i%2?[run(after),run(before)].reverse():[run(before),run(after)];
 runs.push(...pair);
 if(!staged)compare(runs);
}
const report=fragmented?fragmentation(runs,run(after,null,true),sparse):staged?distribution(runs,run(before,runs[1].schedule)):compare(runs);
console.log(JSON.stringify({node:process.version,...report},null,2));
