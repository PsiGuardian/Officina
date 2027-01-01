// Small physical acceptance cases, sharing a checkpoint after the real harvest.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {rivageFixture} from './signalis-city.mjs';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const {world,viator,w:initial,atlas,manifestHash}=await rivageFixture(dir,24);
const {marketSummary,validateMarket}=await import(pathToFileURL(resolve(dir,'src/mercatura.js')));
world.installMarket(initial);
const van=w=>w.vehicles.find(v=>v.id===w.mercatura.car);
const ticks=(w,walker=null)=>{
 world.step(w,.5);
 if(walker)w.agents.push(walker);
 let meters=0;
 for(let i=0;i<5;i++){
  const v=van(w),x=v?.x,z=v?.z;
  viator.driveStep(w,.1);
  if(!v)continue;
  const d=Math.hypot(v.x-x,v.z-z);
  assert.ok(d<=.700001);
  if(d){assert.ok(v.driver&&v.roadTrip);meters+=d;}
 }
 if(walker)w.agents.pop();
 assert.equal(marketSummary(w.mercatura).balance,0);
 return meters;
};
while(initial.elapsed<50&&!initial.mercatura.lots.some(l=>l.place==='boot'))ticks(initial);
assert.equal(marketSummary(initial.mercatura).totals.boot,8);
const saved=world.serialize(initial);
function run(alternate){
 let w=world.deserialize(saved);
 let start=null,blocked=false,resumed=false,meters=0,stopped=null,restored=false;
 const dock=atlas.ROAD_STOPS.find(s=>s.id==='town-east');
 while(w.elapsed<135&&!w.mercatura.store.deliveries){
  const v=van(w);
  if(v.roadTrip&&start===null){
   start=w.elapsed;
   // Fixed test obstacle. No change to a driver, a consignment or its pose.
   if(alternate){
    const parked=w.vehicles.find(o=>o.id==='v2');
    assert.ok(!parked.driver&&!parked.roadTrip);
    Object.assign(parked,dock.bay,{angle:0,speed:0});
   }
  }
  if(!alternate&&start!==null&&w.elapsed-start<16){
   const walker={id:'fixture',species:'human',health:100,x:-87.7,z:-61.5};
   // Keep the crossing occupied only during VIATOR substeps.
   const before=van(w);
   meters+=ticks(w,walker);
   assert.equal(marketSummary(w.mercatura).totals.boot,8);
   assert.ok(before.roadTrip&&!before.roadTrip.disembarking);
   if(w.elapsed-start>=13){
    stopped??=[before.x,before.z];
    assert.deepEqual([before.x,before.z],stopped);blocked=true;
    if(!restored){
     const prior=structuredClone(before.roadTrip);
     w=world.deserialize(world.serialize(w));restored=true;
     assert.deepEqual(van(w).roadTrip,prior);
    }
   }
  }else{
   const d=ticks(w);meters+=d;if(blocked&&d)resumed=true;
  }
 }
 const v=van(w),market=w.mercatura,o=market.economy.orders[0];
 validateMarket(w);
 const log=v.freightLog??[];
 console.error(alternate?'dock':'stop',w.elapsed,meters,log.map(e=>e.reason),marketSummary(market));
 assert.equal(market.store.deliveries,1);
 assert.equal(o.state,'received');assert.equal(o.paid,68);assert.equal(o.settlements.reduce((n,r)=>n+r.cents,0),34);
 assert.equal(marketSummary(market).totals.reserve,8);
 assert.equal(atlas.roadParkingAt(v)?.id,alternate?'town-east-relay':'town-east');
 assert.ok(alternate?log.some(e=>e.reason==='diverted'):blocked&&resumed&&restored&&log.some(e=>e.reason==='pedestrian-contact'));
 const cold=market.economy.boxes.find(b=>b.vehicle===v.id).cooler.cold;
 assert.ok(cold.spentJ>0);
 return {alternate,meters,restored,received:w.elapsed,dock:atlas.roadParkingAt(v).id,log,units:o.quantity,paid:o.paid,settlements:o.settlements,energyJ:cold.spentJ,balance:marketSummary(market).balance};
}
console.log(JSON.stringify({version:6,source:manifestHash,population:initial.agents.length,rows:[run(false),run(true)]},null,2));
