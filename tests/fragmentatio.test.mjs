import test from 'node:test';
import assert from 'node:assert/strict';
import {fragmentation} from '../tools/fragmentatio.mjs';
test('Refus des divergences sociales, mesures incomplètes et files non vidées',()=>{
 const base={initial:'1'.repeat(64),schedule:[],population:240,humans:276,
  cycles:Array.from({length:40},(_,i)=>({elapsed:(i+1)/2,cpuMs:3,ms:2,heap:1,collisions:0,
   collisionMs:0,decisions:1,pending:0,active:1,review:0,state:'a'.repeat(64),society:'b'.repeat(64)}))};
 const next={...base,fragmentation:{requested:1,waiting:0,completed:1,cancelled:0,service:[2],maxMs:2,slices:1,overruns:0}};
 const whole=structuredClone(next);
 const run=()=>fragmentation([base,next],whole);
 assert.equal(run().pairs,1);
 whole.cycles[12].society='d'.repeat(64);
 assert.throws(run);
 whole.cycles[12].society='b'.repeat(64);
 next.fragmentation.waiting=1;assert.throws(run);
 next.fragmentation.waiting=0;next.fragmentation.service=[];assert.throws(run);
});

test('CONTINUATIO · compare les reprises à faible cadence et contrôle le bilan de la file',()=>{
 const base={initial:'1'.repeat(64),schedule:[],population:240,humans:276,
  cycles:Array.from({length:40},(_,i)=>({elapsed:(i+1)/2,cpuMs:3,ms:2,heap:1,collisions:0,
   collisionMs:0,decisions:1,pending:0,active:1,review:0,state:'a'.repeat(64),society:'b'.repeat(64)})),
  fragmentation:{requested:2,completed:1,waiting:1,cancelled:0,fallbacks:1,hits:0,overruns:0,totalMs:2,maxMs:2,slices:1,service:[2]}};
 const next=structuredClone(base);
 Object.assign(next.fragmentation,{fallbacks:0,waiting:0,cancelled:1,hits:1});
 const compare=()=>fragmentation([base,next],next,true);
 assert.equal(compare().stats.fallbacks.reductionPct,100);
 base.fragmentation.completed=2;
 assert.throws(compare);
});
