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
for(const name of ['src/urbis-assist.js','src/mercatura.js','src/economia.js','src/mercatura-view.js','src/household-hygiene.js','src/household-thermal.js','src/world.js','src/metria.js',
 'src/mobilitas.js','src/libertas.js','src/life.js','assets/mercatura/manifest.json','assets/mercatura/Marche.glb','assets/mercatura/Abundantia.glb']){
 assert.ok(manifest.split('\n').includes(hash(await readFile(resolve(dir,name)))+'  '+name),name);
}
const {world,viator,w:initial,atlas,drive,manifestHash}=await rivageFixture(dir,24);
const moduleAt=name=>import(pathToFileURL(resolve(dir,'src/'+name+'.js')));
const {marketSummary,validateMarket,cargoPose}=await moduleAt('mercatura');
const {stepHome,command,GARAGE}=await moduleAt('habitare-model');
const {reconcileHabitare}=await moduleAt('habitare-world');
const {metria}=await moduleAt('metria');
let w=initial,m=world.installMarket(w);
assert.ok(m);assert.equal(world.installMarket(w),m);
assert.equal(m.economy.shops.length,2);const funds=w=>w.agents.reduce((n,a)=>n+(a.marketCents??500),0)+w.mercatura.economy.farm+
 w.mercatura.economy.shops.reduce((n,s)=>n+s.cash,0);
// Branche de solvabilité. Aucun changement de stock ni de pose.
const rival=process.argv.includes('--rival');
if(rival)m.economy.shops[0].cash=0;
const outlet=m.economy.shops[Number(rival)].id;
const initialCents=funds(w);
const shop=w.resources.find(r=>r.id===m.stall);
const clear=(x,z)=>drive.clearPosition(w,{x:shop.x+x,z:shop.z+z},.28);
assert.ok(clear(0,3.45)&&clear(0,-3.45)&&clear(0,1.55));
assert.ok(!clear(-3.45,0)&&!clear(2.4,-3.45)&&!clear(1.48,1.65));
assert.equal(m.fields.length,7);
const plot=()=>w.resources.find(r=>r.id===m.plot);
assert.equal(plot().stock,0);assert.equal(plot().crop.stage,'growing');
const car=()=>w.vehicles.find(v=>v.id===m.car);
let parkedAtHome=false,family,personal,list,hinge=0,transfers=0,breakdownSave,reload,customerReload,buyer,outbound=0,inbound=0,delivery=0,travel=0,steps=0,seenReady=false,loaded=0,driving=0;
const route=[],begin=process.cpuUsage();
metria.reset();metria.enable(true);
while(steps<850&&(m.refrigerated!==m.sold||!m.refrigerated||m.jobs.some(j=>j.step==='close'))){
 world.step(w,.5);steps++;
 if(plot().crop.stage==='ready'&&plot().stock===plot().max)seenReady=true;
 // Establish a parked-car fixture through the actual home manoeuvre.
 if(!parkedAtHome&&m.lots.some(l=>l.place==='shelf')){
  reconcileHabitare(w);
  const h=w.habitare.homes.find(o=>o.id==='foyer-a13-a19');
  const r=h.residents.find(p=>p.id===h.car.driver);
  assert.ok(command(h,r,'park',w.habitare));
  for(let n=0;n<200&&r.task;n++)stepHome(h,.1,w.habitare);
  assert.equal(h.car.z,GARAGE.z);parkedAtHome=true;
 }
 const order=m.jobs.find(j=>j.familyTrip&&j.street);
 if(order&&!buyer){
  buyer=order.actor;family=order.familyTrip;personal=order.vehicle;list=structuredClone(order.list);
  assert.equal(w.habitare.homes.find(h=>h.shelterId===family).car.id,personal);
  const own=w.vehicles.find(v=>v.id===personal);
  const garage=w.resources.find(r=>r.habitareId===own.habitareId&&r.kind==='habitare_garage');
  assert.ok(Math.hypot(own.x-garage.x,own.z-garage.z)<.01);
 }
 if(order){
  const a=w.agents.find(a=>a.id===buyer),pose=cargoPose(a.action);
  if(pose){hinge=Math.max(hinge,pose.angle);if(pose.progress>0&&pose.progress<1)transfers++;}
  assert.equal(m.jobs.filter(j=>j.familyTrip===family).length,1);
 }
 const trip=order&&['outbound','inbound'].includes(order.step)?order:null;
 const v=personal?w.vehicles.find(v=>v.id===personal):car();
 for(let i=0;i<5;i++){
  const start=v&&[v.x,v.z];
  viator.driveStep(w,.1);
  if(!v)continue;
  const cargo=m.lots.find(l=>l.place==='boot'&&l.owner===v.id);
  const d=Math.hypot(v.x-start[0],v.z-start[1]);
  if(d&&trip&&trip.actor===buyer){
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
 assert.equal(funds(w),initialCents);
 if(!breakdownSave&&v&&!v.driver&&m.lots.some(l=>l.place==="boot"))breakdownSave=world.serialize(w);
 if((!reload&&travel>30||!customerReload&&inbound>30)&&v.speed>0){
  const before=structuredClone(m);
  const checkpoint={vehicle:v.id,time:w.elapsed,x:v.x,z:v.z,speed:v.speed};
  if(!reload)reload=checkpoint;else customerReload=checkpoint;
  w=world.deserialize(world.serialize(w));m=w.mercatura;
  assert.deepEqual(m,before);
  const current=w.vehicles.find(o=>o.id===checkpoint.vehicle);
  assert.deepEqual([current.x,current.z,current.speed],[checkpoint.x,checkpoint.z,checkpoint.speed]);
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
assert.equal(stopped.mercatura.economy.orders[0].state,'loaded');
assert.equal(stopped.mercatura.economy.orders[0].paid,undefined);
assert.equal(funds(stopped),initialCents);
assert.ok(seenReady&&reload&&driving&&travel>130);
assert.ok(timing?.count===steps);
const batch=m.events.find(e=>e.event==='chilled')?.batch;
const flow=m.events.filter(e=>e.batch===batch);
const expected=['picked','loaded','unloaded','received','restocking','displayed','paid','packed','collected','chilled'];
let at=-1;
for(const event of expected){
 at=flow.findIndex((e,i)=>i>at&&e.event===event);assert.ok(at>=0,event);
}
assert.ok(m.sold>=1&&m.till>0&&m.refrigerated===m.sold&&m.sold>=2);
assert.equal(marketSummary(m).balance,0);
const actors=[...new Set(flow.map(e=>e.actor))].map(id=>({id,name:w.agents.find(a=>a.id===id)?.name}));
const cold=flow.find(e=>e.event==='chilled');
assert.ok(outbound>60&&inbound>60&&customerReload);
assert.equal(cold.actor,buyer);
for(const event of ['paid','packed','collected'])assert.ok(flow.some(e=>e.event===event&&e.actor===buyer&&e.lot===cold.lot));
const restored=world.deserialize(world.serialize(w));
const fridge=restored.resources.find(r=>r.id===cold.owner);
assert.equal(fridge.home,restored.agents.find(a=>a.id===buyer).family.home);
assert.equal(fridge.open,false);assert.ok(fridge.stock>=1);
const portion=fridge.cold.ages.find(o=>o.market?.id===cold.lot);
assert.equal(portion.market.batch,batch);assert.ok(portion.age>=cold.time-portion.market.at);
assert.ok(!m.lots.some(o=>o.id===cold.lot));
const portions=fridge.cold.ages.filter(o=>o.market?.source);
assert.equal(portions.length,m.sold);
assert.ok(new Set(portions.map(p=>p.compartment)).size>=2);
assert.ok(hinge>1.5&&transfers>=2);
assert.equal(family,fridge.home);
assert.equal(list.reduce((n,x)=>n+x.n,0),m.sold);
const garage=restored.resources.find(o=>o.id===restored.habitare.homes.find(h=>h.shelterId===family).garageId);
const returned=restored.vehicles.find(o=>o.id===personal);
assert.ok(Math.abs(returned.x-garage.x)<.01&&Math.abs(returned.z-garage.z)<7.1&&!returned.driver);
assert.equal(m.store.deliveries,1);
assert.ok(m.store.wages>0&&m.store.wages<=m.till);
assert.equal(m.store.ledger[0].customer,buyer);
assert.deepEqual(restored.mercatura.store,m.store);
assert.deepEqual(restored.mercatura.economy,m.economy);
assert.equal(funds(restored),initialCents);
const supply=m.economy.orders[0];
assert.equal(supply.state,'received');assert.equal(new Set(supply.crates).size,2);
assert.equal(supply.delivered,m.events.find(e=>e.event==='received').time);
assert.deepEqual(m.economy.payroll.map(p=>p.role),['farmer','driver','clerk','cashier']);
assert.equal(supply.shop,outlet);
assert.equal(m.store.ledger[0].shop,outlet);
const report={version:5,outlet,initialCents,finalCents:funds(restored),cashChange:m.economy.shops[Number(rival)].cash-2000,economy:m.economy,store:m.store,afterCommission:m.till-m.store.wages,personal,family,list,hinge,transfers,portions,delivery,buyer,outbound,inbound,customerReload,refrigerated:m.refrigerated,deferred:m.deferred,
 fridge:{id:fridge.id,stock:fridge.stock,open:fridge.open,portion},source:manifestHash,node:process.version,seed:427,agents:w.agents.length,vehicles:w.vehicles.length,
 steps,seconds:w.elapsed,loadedSubsteps:loaded,movingSubsteps:driving,travel,reload,
 processCpuMs:(cpu.user+cpu.system)/1000,marketElapsedMs:timing.totalMs,marketMeanMs:timing.meanMs,
 marketMaxMs:timing.maxMs,reviews:m.reviews,harvested:m.harvested,sold:m.sold,consumed:m.consumed,
 waste:m.waste,receiptsCents:m.till,...marketSummary(m),failure,actors,events:m.events,route};
console.log(JSON.stringify(report,null,2));
