import test from 'node:test';
import assert from 'node:assert/strict';
import {distribution} from '../tools/distributio.mjs';
function sample(staged){
 const schedule=staged?Array.from({length:276},(_,i)=>['a'+i,.5*(1+i%8)]):[];
 return {population:240,humans:276,schedule,initial:'1'.repeat(64),cycles:Array.from({length:40},(_,i)=>({
  elapsed:(i+1)/2,cpuMs:!i&&!staged?50:5,ms:7,heap:500,collisions:2,collisionMs:1,
  decisions:staged?35:!i?276:0,pending:0,active:100,state:(staged?'a':'b').repeat(64),society:'c'.repeat(64)
 }))};
}
test('Comparaison des pics avec contrôle de la chronologie',()=>{
 const {stats,replayedCycles}=distribution([sample(false),sample(true)],sample(true));
 assert.equal(stats.maxCpuMs.reductionPct,90);
 assert.equal(stats.settledPeakCpuMs.reductionPct,0);
 assert.equal(replayedCycles,40);
});
test('Refus du rejeu divergent, des attentes prolongées et des populations différentes',()=>{
 const base=sample(false),next=sample(true),copy=sample(true);
 copy.cycles[10].society='e'.repeat(64);
 assert.throws(()=>distribution([base,next],copy),/Rejeu/);
 next.cycles[9].pending=1;
 assert.throws(()=>distribution([base,next],sample(true)),/échéance/);
 assert.throws(()=>distribution([base,{...sample(true),initial:'2'.repeat(64)}],sample(true)),/initial/);
});
