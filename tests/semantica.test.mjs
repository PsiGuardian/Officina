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
test('Les pics CPU après démarrage sont distincts du premier cycle',()=>{
 const a=run(4),b=run(4);
 a.cycles[0].cpuMs=3000;
 a.cycles[1].cpuMs=160;
 a.cycles[2].cpuMs=120;
 const {stats}=compare([a,b]);
 assert.equal(stats.followingPeakCpuMs.before,160);
 assert.equal(stats.followingP95CpuMs.before,120);
 assert.equal(stats.followingPeakCpuMs.after,4);
});
