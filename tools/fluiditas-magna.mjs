// Exécuter le même protocole sur deux copies d’Origins avec assets et dépendances.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const [before,after]=process.argv.slice(2);
assert.ok(before&&after,'fluiditas:magna -- avant après');
const paths=readFileSync(new URL('../tests/fixtures/fluiditas-paths.json',import.meta.url),'utf8');
function run(root,name,...flags){
 const input=readFileSync(resolve(after,'tests',name+'.bench.mjs'),'utf8');
 return JSON.parse(execFileSync(process.execPath,['--input-type=module','-',...flags],{
  input,cwd:resolve(root,'tests'),env:{...process.env,FLUIDITAS_PATHS:paths},encoding:'utf8'
 }));
}
function measure(root){
 return {arms:run(root,'fluiditas-magna'),paths:run(root,'levitas-habitatio','--statera','--distributio','--fluiditas-paths')};
}
const a=measure(before),b=measure(after);
console.log(JSON.stringify({before:a,after:b},null,2));
assert.equal(b.arms.models,8);
assert.equal(b.arms.samples,1280);
assert.equal(b.arms.crossed+b.arms.elbowsReversed,0);
assert.equal(b.arms.opposed,32);
assert.equal(b.paths.indoor.ok,70);
assert.equal(b.paths.terrain.ok,74);
