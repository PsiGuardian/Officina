import test from 'node:test';
import assert from 'node:assert/strict';
import {summarize} from '../tools/memoria-communis.mjs';
function sample(n){
 const row={thread:n,send:n,apply:n,wall:n,compute:n,block:n};
 return [{population:240,humans:276,runs:1,rows:[row],elapsed:.5,position:[1,2],hash:'a'.repeat(64),duration:n,processMs:n}];
}
test('Comparaison des médianes de paires, synchronisation cumulée',()=>{
 const [{metrics}]=summarize([[sample(10),sample(5)],[sample(1),sample(6)],[sample(100),sample(4)]]);
 assert.equal(metrics.totalCpuMs.reductionPct,50);
 assert.equal(metrics.syncMs.before,20);
 assert.equal(metrics.syncMs.after,10);
});
test('Une divergence entre paires empêche la publication du bilan',()=>{
 const b=sample(1);b[0].hash='b'.repeat(64);
 assert.throws(()=>summarize([[sample(1),sample(1)],[b,b]]));
});
