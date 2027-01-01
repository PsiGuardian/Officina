// Exécuter uniquement sur deux copies de confiance du jeu.
import {execFileSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {compare} from './semantica.mjs';

const [before,after,count='2']=process.argv.slice(2);
assert.ok(before&&after,'npm run semantica:pair -- chemin-avant chemin-après [paires]');
assert.notEqual(realpathSync(before),realpathSync(after));
const n=Number(count);
assert.ok(Number.isSafeInteger(n)&&n>0);
const bench='tests/levitas-habitatio.bench.mjs';
assert.deepEqual(readFileSync(resolve(before,bench)),readFileSync(resolve(after,bench)),'Bancs différents');
const run=cwd=>JSON.parse(execFileSync(process.execPath,['--single-threaded',bench,'--statera'],{cwd,encoding:'utf8'}));
const runs=[];
for(let i=0;i<n;i++){
 const pair=i%2?[run(after),run(before)].reverse():[run(before),run(after)];
 runs.push(...pair);
 compare(runs);
}
console.log(JSON.stringify({node:process.version,...compare(runs)},null,2));
