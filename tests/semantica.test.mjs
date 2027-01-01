import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../tools/semantica.mjs';
const run=cpuMs=>({population:240,humans:276,cycles:Array.from({length:40},(_,i)=>({
 elapsed:(i+1)/2,cpuMs,collisions:3,collisionMs:1,heap:500,ms:4,state:'a'.repeat(64)}))});
test('Médianes et surcoût mesuré',()=>{
 assert.equal(compare([run(4),run(6),run(4),run(4)]).stats.cpuMs.reductionPct,-25);
});
test('Rejet des traces tronquées ou divergentes',()=>{
 const b=run(1);b.cycles[7].state='b'.repeat(64);
 assert.throws(()=>compare([run(2),b]),/cycle 8/);
 b.cycles.pop();assert.throws(()=>compare([run(2),b]));
});
