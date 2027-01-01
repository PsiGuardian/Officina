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
 view.clear();assert.equal(scene.children.length,0);
 w.mercatura={...m,store:{},jobs:[],lots:[{id:7,n:3,kind:'tomates',place:'shelf'}]};
 w.resources.push({kind:'market_tree',cultivar:'poires',stock:2,max:4,x:2,z:5});
 draw();await new Promise(resolve=>setImmediate(resolve));draw();
 const building=scene.getObjectByName('Boutique'),roof=scene.getObjectByName('Toiture');
 assert.ok(building&&roof.visible);
 assert.equal(scene.getObjectByName('Poirier').children.filter(o=>o.name==='Poire'&&o.visible).length,2);
 camera.position.y=8;draw();assert.equal(roof.visible,false);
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
 assert.equal(r.version,4);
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
 if(process.env.OFFICINA_ORIGINS)assert.equal(hash(await readFile(resolve(root,'SHA256SUMS'))),load.source);
 assert.equal(r.store.wages+r.netCents,r.receiptsCents);
 assert.equal(r.store.deliveries,1);assert.ok(r.store.wages>0);
 assert.deepEqual(load.rows.map(o=>o.population),[2400,5000,10000]);
 for(const row of load.rows){
  assert.equal(row.orders,row.households*load.rounds);
  assert.equal(row.units,4*row.orders);assert.equal(row.blocked,row.orders);
  assert.ok(row.cpuUsPerOrder>0);
 }
});
