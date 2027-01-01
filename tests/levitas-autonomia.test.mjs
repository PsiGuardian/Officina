import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../tools/levitas-autonomia.mjs';
function sample(){
 const row={thread:8,send:5,apply:1,wall:11,compute:3,block:5};
 return {population:240,humans:276,runs:1,rows:[row],elapsed:.5,position:[1,2],hash:'a'.repeat(64),duration:11,processMs:9};
}
test('Le budget principal et le coût complet sont distincts',()=>{
 const first=sample(),last=sample();
 last.rows[0].thread=4;last.processMs=18;
 const [{metrics}]=compare([first],[last]);
 assert.equal(metrics.mainCpuMs.reductionPct,50);
 assert.equal(metrics.processCpuMs.reductionPct,-100);
});
test('Refus des états, durées et positions incompatibles',()=>{
 for(const patch of [{hash:'b'.repeat(64)},{elapsed:.4},{position:[1,3]},{rows:[]},{duration:Infinity},{humans:277}]){
  assert.throws(()=>compare([sample()],[{...sample(),...patch}]));
 }
});
