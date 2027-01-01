import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
import {GLTFLoader} from '../three/examples/jsm/loaders/GLTFLoader.js';
const root=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const hash=b=>createHash('sha256').update(b).digest('hex');
test('APR · géométrie du kit, patrons et visibilité du stock',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const files=JSON.parse(await readFile(resolve(root,'assets/mercatura/manifest.json')));
 const models=[];
 for(const file of files){
 const bytes=await readFile(resolve(root,'assets/mercatura',file.path));
 assert.equal(hash(bytes),file.sha256);
 for(const sheet of file.references)assert.equal(hash(await readFile(sheet.path)),sheet.sha256);
 // Geometry-only Node harness. Blender separately decodes the embedded JPEG maps.
 globalThis.self=globalThis;
 globalThis.createImageBitmap=async blob=>{assert.equal(blob.type,'image/jpeg');return {width:384,height:192};};
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 for(const [name,count] of Object.entries(file.triangles)){
  const obj=gltf.scene.getObjectByName(name);assert.ok(obj,name);
  let faces=0;
  obj.traverse(o=>{if(o.isMesh){faces+=o.geometry.index.count/3;assert.ok(o.material.isMeshStandardMaterial);}});
  assert.equal(faces,count);
 }
 models.push(gltf);
 }
 assert.equal(models.length,2);
 const [gltf,extension]=models;
 const {marketView}=await import(pathToFileURL(resolve(root,'src/mercatura-view.js')));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const view=marketView(T,scene,async asset=>asset.id==='mercatura-shop'?extension:gltf,new Map());
 const m={revision:0,stall:'s',lots:[]},w={mercatura:m,agents:[],resources:[{id:'s',x:0,z:0}]};
 const draw=()=>view.update(w,()=>0,camera);
 draw();await new Promise(resolve=>setImmediate(resolve));draw();
 const rootObject=scene.children[0];assert.equal(rootObject.children.length,1);
 const item={id:1,kind:'racines',n:8,place:'boot'};m.lots.push(item);m.revision++;draw();
 assert.equal(rootObject.children.length,1);
 item.place='shelf';m.revision++;draw();
 assert.equal(rootObject.children.length,2);
 const group=rootObject.children[1];assert.equal(group.children[1].count,8);
 draw();assert.equal(rootObject.children[1],group);
 m.lots=[];m.revision++;draw();assert.equal(rootObject.children.length,1);
 w.agents=[{id:'p',x:0,z:-3,angle:0,action:{market:'pack',stage:'work',remaining:1.5}}];
 w.vehicles=[{id:'car',x:0,z:0,speed:0,angle:0}];
 m.jobs=[{step:'pack',vehicle:'car',actor:'p',length:4.5}];
 draw();const hinge=rootObject.children[1],bag=rootObject.children[2];
 assert.equal(hinge.rotation.x,1.72);assert.ok(bag.visible&&bag.position.y>1);
 w.vehicles[0].speed=1;draw();assert.equal(hinge.visible,false);
 m.jobs=[];draw();assert.equal(rootObject.children.length,1);
 w.vehicles[0].speed=0;
 m.lots=[1,2].map(id=>({id,crate:id,shipment:1,supply:id,place:'boot',owner:'car',kind:'racines',n:4}));
 m.jobs=[{step:'unload',vehicle:'car',actor:'p',lot:1,length:4.5}];
 w.agents[0].action.market='unload';m.revision++;draw();
 const crateGroup=rootObject.children.at(-1);
 assert.equal(crateGroup.children.length,1);
 assert.ok(crateGroup.getObjectByName('Cagette'));
 assert.equal(crateGroup.children[0].children[1].count,4);
 m.jobs=[];m.lots=[];m.revision++;draw();assert.equal(rootObject.children.length,1);
 view.clear();assert.equal(scene.children.length,0);
 w.mercatura={...m,store:{},jobs:[],lots:[{id:7,n:3,kind:'tomates',place:'shelf'}]};
 w.resources.push({kind:'market_tree',cultivar:'poires',stock:2,max:4,x:2,z:5});
 draw();await new Promise(resolve=>setImmediate(resolve));draw();
 const building=scene.getObjectByName('Boutique'),roof=scene.getObjectByName('Toiture');
 assert.ok(building&&roof.visible);
 assert.equal(scene.getObjectByName('Poirier').children.filter(o=>o.name==='Poire'&&o.visible).length,2);
 camera.position.y=8;draw();assert.equal(roof.visible,false);
 view.clear();
 const shops=[{id:'s'},{id:'rival'}];
 w.resources.push({id:'rival',x:10,z:0});
 w.mercatura={...m,store:{},jobs:[],economy:{shops},lots:shops.map(({id},i)=>({id:i+1,n:1,kind:'tomates',place:'shelf',owner:id}))};
 draw();await new Promise(resolve=>setImmediate(resolve));draw();
 const stores=scene.children[0].children.filter(o=>o.userData.resourceId);
 assert.equal(stores.length,2);
 const buildings=stores.map(o=>o.getObjectByName('Boutique'));
 assert.ok(buildings[0]&&buildings[1]&&buildings[0]!==buildings[1]);
 const groups=scene.children[0].children.slice(-2);
 assert.equal(groups[1].position.x-groups[0].position.x,10);
 view.clear();assert.equal(scene.children.length,0);
});
test('APR · bilan du trajet publié',async()=>{
 const r=JSON.parse(await readFile(new URL('../mercatura.json',import.meta.url)));
 assert.equal(r.failure.totals.boot,8);assert.equal(r.failure.totals.shelf??0,0);assert.equal(r.failure.balance,0);
 assert.equal(r.balance,0);assert.ok(r.travel>130&&r.reload.speed>0);
 assert.ok(r.sold>=1&&r.refrigerated===r.sold&&r.receiptsCents>0);
 assert.equal(r.harvested,r.refrigerated+r.consumed+r.waste+Object.values(r.totals).reduce((a,b)=>a+b,0));
});

test('Courses · le même client roule, charge, décharge et range au froid',async()=>{
 const r=JSON.parse(await readFile(new URL('../mercatura.json',import.meta.url)));
 assert.equal(r.version,5);
 assert.ok(r.outbound>60&&r.inbound>60&&r.customerReload.speed>0);
 assert.ok(r.deferred>0&&r.deferred<=r.reviews);
 const food=r.fridge.portion,events=r.events.filter(e=>e.lot===food.market.id);
 assert.deepEqual(events.map(e=>e.event),['paid','packed','collected','chilled']);
 assert.ok(events.every(e=>e.actor===r.buyer));
 assert.equal(events.at(-1).owner,r.fridge.id);
 assert.equal(r.fridge.open,false);assert.ok(r.fridge.stock>0);
 assert.ok(food.age>=events.at(-1).time-food.market.at);
});

test('COMMERCIA · une voiture familiale, un passage en caisse et deux bacs',async()=>{
 const r=JSON.parse(await readFile(new URL('../mercatura.json',import.meta.url)));
 assert.equal(r.personal,r.customerReload.vehicle);
 assert.equal(r.list.length,2);
 assert.equal(r.portions.length,r.sold);
 assert.equal(r.receiptsCents,155);
 assert.equal(new Set(r.portions.map(o=>o.compartment)).size,2);
 const payments=r.events.filter(e=>e.event==='paid');
 assert.equal(new Set(payments.map(e=>e.order)).size,1);
 assert.equal(new Set(payments.map(e=>e.time)).size,1);
 for(const line of r.list){
  const events=r.events.filter(e=>e.kind===line.kind);
  assert.deepEqual(events.map(e=>e.event),['picked','loaded','unloaded','received','restocking','displayed','paid','packed','collected','chilled']);
  const rows=r.portions.filter(p=>p.kind===line.kind);
  assert.equal(rows.length,line.n);
  assert.ok(rows.every(o=>o.market.batch===events[0].batch&&o.age>=events.at(-1).time-events[0].time));
  assert.equal(events.at(-1).n,line.n);
 }
});

test('ABUNDANTIA · caisse, inventaire et campagnes de charge',async()=>{
 const get=async name=>JSON.parse(await readFile(new URL('../'+name+'.json',import.meta.url)));
 const r=await get('mercatura'),load=await get('abundantia');
 assert.equal(load.source,r.source);
 // Historical fixtures remain pinned to their measured build.
 assert.equal(hash(await readFile(new URL('../abundantia.json',import.meta.url))),'68df3640e936ef6b668414fca6a509001f9e463d603216f8fc1fa955f660f086');
 assert.equal(r.store.wages+r.afterCommission,r.receiptsCents);
 assert.equal(r.store.deliveries,1);assert.ok(r.store.wages>0);
 assert.deepEqual(load.rows.map(o=>o.population),[2400,5000,10000]);
 for(const row of load.rows){
  assert.equal(row.orders,row.households*load.rounds);
  assert.equal(row.units,4*row.orders);assert.equal(row.blocked,row.orders);
  assert.ok(row.cpuUsPerOrder>0);
 }
});

test('ECONOMIA · réception, rémunérations, bilan monétaire et froid',async()=>{
 const r=JSON.parse(await readFile(new URL('../mercatura.json',import.meta.url)));
 const e=r.economy,o=e.orders[0],s=e.shops[0];
 assert.equal(e.shops.length,2);
 assert.equal(r.initialCents,r.finalCents);
 assert.deepEqual(e.payroll.map(p=>p.role),['farmer','driver','clerk','cashier']);
 const retail=e.payroll.filter(p=>p.role!=='farmer').reduce((n,p)=>n+p.cents,0);
 assert.equal(r.cashChange,r.receiptsCents-o.paid-retail);
 assert.equal(s.cash,2000+r.cashChange);
 assert.ok(s.cooler.cold.spentJ>0);
 assert.equal(o.state,'received');assert.equal(o.quantity,8);
 for(const event of ['picked','loaded','unloaded','received']){
  const rows=r.events.filter(x=>x.event===event);
  assert.deepEqual(rows.map(x=>x.crate),o.crates);
  assert.ok(rows.every(x=>x.supply===o.id&&x.shop===s.id));
 }
 const load=JSON.parse(await readFile(new URL('../abundantia.json',import.meta.url)));
 for(const {budgets} of load.rows){
  assert.equal(budgets.sample,128);
  assert.equal(budgets.direct.length,4);assert.equal(budgets.shared.length,4);
 }
});

test('ECO-09 · WORLD et VIATOR, états observés sous charge',async()=>{
 const report=JSON.parse(await readFile(new URL('../economia.json',import.meta.url)));
 assert.equal(hash(await readFile(new URL('../economia.json',import.meta.url))),'4aecad3fd3c3f4accd0256d097c8d0de189c007c361f2cca06b50def39efae94');
 assert.deepEqual(report.rows.map(r=>r.population),[2400,5000,10000]);
 assert.ok(report.extensions.some(r=>r.population===2400&&r.routeComplete));
 for(const r of [...report.rows,...report.extensions]){
  assert.equal(r.balance,0);
  assert.ok(r.moved>0&&r.moved<=r.population);
  assert.equal(r.timing.count,r.steps);
  assert.equal(r.substeps,10*r.steps);
  assert.ok(r.peak<=.700001&&r.distance<=r.loadedSteps*.700001);
  assert.equal(r.crates,2);
  assert.equal(r.events.filter(e=>e.event==='loaded').length,2);
  assert.equal(r.routeComplete,r.deliveries===1);
  assert.equal(Object.values(r.totals).reduce((a,b)=>a+b,0),8);
  if(r.routeComplete)assert.ok(r.distance>130&&r.totals.reserve===8);
  else assert.ok(!r.events.some(e=>e.event==='received'));
  assert.deepEqual(r.sources,report.rows[0].sources);
 }
});

test('ECO-08 · défaillance du premier magasin et achat réel chez le concurrent',async()=>{
 const {rival}=JSON.parse(await readFile(new URL('../economia.json',import.meta.url)));
 const normal=JSON.parse(await readFile(new URL('../mercatura.json',import.meta.url)));
 assert.equal(normal.source,rival.source);assert.notEqual(normal.outlet,rival.outlet);
 assert.deepEqual(normal.list,rival.list);
 assert.equal(rival.economy.shops[0].cash,0);
 assert.equal(rival.economy.shops[0].received,0);
 assert.equal(rival.economy.shops[1].received,8);
 assert.equal(rival.store.ledger[0].shop,rival.outlet);
 assert.equal(rival.initialCents,rival.finalCents);
 assert.ok(rival.receiptsCents<normal.receiptsCents);
 assert.equal(rival.refrigerated,rival.sold);assert.equal(rival.balance,0);
});

test('LOGISTICA · arrêt prolongé, reprise et déroutement à Rivage',async()=>{
 const data=JSON.parse(await readFile(new URL('../logistica.json',import.meta.url)));
 assert.equal(data.version,6);
 // Frozen VI run. The current manifest is verified by consumptio.test.mjs.
 assert.equal(hash(await readFile(new URL('../logistica.json',import.meta.url))),'0ff4eab84ee091eef4d463120d4f13f106d40ed855544050dbad8f8088469b16');
 assert.equal(data.source,'e9e0afb6b642b60261eee8ea32321c9a7e9356af58f6313d5ba32e33a492f3dc');
 const [held,diverted]=data.rows;
 assert.equal(held.restored,true);
 assert.ok(held.log.some(e=>e.reason==='pedestrian-contact'));
 assert.ok(held.log.some(e=>e.reason==='resumed'&&e.wait>12));
 assert.equal(held.dock,'town-east');
 assert.equal(diverted.dock,'town-east-relay');
 assert.ok(diverted.log.some(e=>e.reason==='diverted'));
 for(const r of data.rows){
  assert.equal(r.log.at(-1).reason,'arrived');
  assert.ok(r.received>r.log.at(-1).at);
  assert.ok(r.energyJ>0&&r.meters>110);
  assert.equal(r.units,8);assert.equal(r.balance,0);
  assert.equal(r.settlements.reduce((n,p)=>n+(p.paid?p.cents:0),0),34);
 }
});
