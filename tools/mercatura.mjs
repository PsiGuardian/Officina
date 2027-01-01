// Exercise the real world and driver. No direct writes to inventories or poses.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {rivageFixture} from './signalis-city.mjs';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifest=await readFile(resolve(dir,'SHA256SUMS'),'utf8');
for(const name of ['src/mercatura.js','src/mercatura-view.js','src/household-hygiene.js','src/household-thermal.js','src/world.js','src/metria.js',
 'src/mobilitas.js','src/libertas.js','src/life.js','assets/mercatura/manifest.json','assets/mercatura/Marche.glb']){
 assert.ok(manifest.split('\n').includes(hash(await readFile(resolve(dir,name)))+'  '+name),name);
}
const {world,viator,w:initial,atlas,manifestHash}=await rivageFixture(dir,24);
const moduleAt=name=>import(pathToFileURL(resolve(dir,'src/'+name+'.js')));
const {marketSummary,validateMarket}=await moduleAt('mercatura');
const {metria}=await moduleAt('metria');
let w=initial,m=world.installMarket(w);
assert.ok(m);assert.equal(world.installMarket(w),m);
const plot=()=>w.resources.find(r=>r.id===m.plot);
assert.equal(plot().stock,0);assert.equal(plot().crop.stage,'growing');
const car=()=>w.vehicles.find(v=>v.id===m.car);
let breakdownSave,reload,customerReload,buyer,outbound=0,inbound=0,delivery=0,travel=0,steps=0,seenReady=false,loaded=0,driving=0;
const route=[],begin=process.cpuUsage();
metria.reset();metria.enable(true);
while(steps<1550&&(!m.refrigerated||m.jobs.some(j=>j.step==='close'))){
 world.step(w,.5);steps++;
 if(plot().crop.stage==='ready'&&plot().stock===8)seenReady=true;
 const v=car();
 const trip=m.jobs.find(j=>j.vehicle===v?.id&&['outbound','inbound'].includes(j.step));
 if(trip&&!buyer)buyer=trip.actor;
 for(let i=0;i<5;i++){
  const start=v&&[v.x,v.z];
  viator.driveStep(w,.1);
  if(!v)continue;
  const cargo=m.lots.find(l=>l.place==='boot'&&l.owner===v.id);
  const d=Math.hypot(v.x-start[0],v.z-start[1]);
  if(d&&trip?.actor===buyer&&trip){
   assert.equal(v.driver,buyer);
   if(trip.step==='outbound')outbound+=d;
   else {assert.equal(cargo?.buyer,buyer);inbound+=d;}
  }
  if(!cargo)continue;
  loaded++;
  if(!cargo.buyer)delivery+=d;
  assert.ok(d<=.700001,'Saut de véhicule');
  if(d>0){
   assert.ok(v.driver&&v.roadTrip);
   driving++;travel+=d;
  }
  if(!i)route.push([w.elapsed,+v.x.toFixed(3),+v.z.toFixed(3)]);
 }
 assert.equal(marketSummary(m).balance,0);
 validateMarket(w);
 if(!breakdownSave&&v&&!v.driver&&m.lots.some(l=>l.place==="boot"))breakdownSave=world.serialize(w);
 if((!reload&&travel>30||!customerReload&&inbound>30)&&v.speed>0){
  const before=structuredClone(m);
  const checkpoint={time:w.elapsed,x:v.x,z:v.z,speed:v.speed};
  if(!reload)reload=checkpoint;else customerReload=checkpoint;
  w=world.deserialize(world.serialize(w));m=w.mercatura;
  assert.deepEqual(m,before);
  assert.deepEqual([car().x,car().z,car().speed],[checkpoint.x,checkpoint.z,checkpoint.speed]);
 }
 if(m.lots.some(l=>l.place==='reserve'))assert.equal(atlas.roadParkingAt(car())?.id,'town-east');
}
const cpu=process.cpuUsage(begin),timing=metria.snapshot().mercatura;
metria.enable(false);
// Fork at loading, immobilise the car and run beyond the normal arrival.
assert.ok(breakdownSave);
const stopped=world.deserialize(breakdownSave);
const broken=stopped.vehicles.find(v=>v.id===stopped.mercatura.car);
broken.flooded=true;
const origin=[broken.x,broken.z];
for(let k=0;k<110;k++){
 world.step(stopped,.5);
 for(let i=0;i<5;i++)viator.driveStep(stopped,.1);
}
const failure=marketSummary(stopped.mercatura);
assert.deepEqual([broken.x,broken.z],origin);
assert.equal(failure.totals.boot,8);
assert.equal(failure.totals.shelf??0,0);
assert.equal(failure.balance,0);
assert.equal(stopped.mercatura.sold,0);
assert.ok(seenReady&&reload&&driving&&travel>130);
assert.ok(timing?.count===steps);
const batch=m.events.find(e=>e.event==='chilled')?.batch;
const flow=m.events.filter(e=>e.batch===batch);
const expected=['picked','loaded','unloaded','received','restocking','displayed','paid','packed','collected','chilled'];
let at=-1;
for(const event of expected){
 at=flow.findIndex((e,i)=>i>at&&e.event===event);assert.ok(at>=0,event);
}
assert.ok(m.sold>=1&&m.till>0&&m.refrigerated===1);
assert.equal(marketSummary(m).balance,0);
const actors=[...new Set(flow.map(e=>e.actor))].map(id=>({id,name:w.agents.find(a=>a.id===id)?.name}));
const cold=flow.find(e=>e.event==='chilled');
assert.ok(outbound>130&&inbound>130&&customerReload);
assert.equal(cold.actor,buyer);
for(const event of ['paid','packed','collected'])assert.ok(flow.some(e=>e.event===event&&e.actor===buyer&&e.lot===cold.lot));
const restored=world.deserialize(world.serialize(w));
const fridge=restored.resources.find(r=>r.id===cold.owner);
assert.equal(fridge.home,restored.agents.find(a=>a.id===buyer).family.home);
assert.equal(fridge.open,false);assert.ok(fridge.stock>=1);
const portion=fridge.cold.ages.find(o=>o.market?.id===cold.lot);
assert.equal(portion.market.batch,batch);assert.ok(portion.age>=cold.time-portion.market.at);
assert.ok(!m.lots.some(o=>o.id===cold.lot));
const report={version:2,delivery,buyer,outbound,inbound,customerReload,refrigerated:m.refrigerated,deferred:m.deferred,
 fridge:{id:fridge.id,stock:fridge.stock,open:fridge.open,portion},source:manifestHash,node:process.version,seed:427,agents:w.agents.length,vehicles:w.vehicles.length,
 steps,seconds:w.elapsed,loadedSubsteps:loaded,movingSubsteps:driving,travel,reload,
 processCpuMs:(cpu.user+cpu.system)/1000,marketElapsedMs:timing.totalMs,marketMeanMs:timing.meanMs,
 marketMaxMs:timing.maxMs,reviews:m.reviews,harvested:m.harvested,sold:m.sold,consumed:m.consumed,
 waste:m.waste,receiptsCents:m.till,...marketSummary(m),failure,actors,events:m.events,route};
console.log(JSON.stringify(report,null,2));
