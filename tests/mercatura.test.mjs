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
 const [file]=JSON.parse(await readFile(resolve(root,'assets/mercatura/manifest.json')));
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
 const {marketView}=await import(pathToFileURL(resolve(root,'src/mercatura-view.js')));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const view=marketView(T,scene,async()=>gltf,new Map());
 const m={revision:0,stall:'s',lots:[]},w={mercatura:m,agents:[],resources:[{id:'s',x:0,z:0}]};
 const draw=()=>view.update(w,()=>0,camera);
 draw();await Promise.resolve();draw();
 const rootObject=scene.children[0];assert.equal(rootObject.children.length,1);
 const item={id:1,kind:'racines',n:8,place:'boot'};m.lots.push(item);m.revision++;draw();
 assert.equal(rootObject.children.length,1);
 item.place='shelf';m.revision++;draw();
 assert.equal(rootObject.children.length,2);
 const group=rootObject.children[1];assert.equal(group.children[1].count,8);
 draw();assert.equal(rootObject.children[1],group);
 m.lots=[];m.revision++;draw();assert.equal(rootObject.children.length,1);
 view.clear();assert.equal(scene.children.length,0);
});
test('APR · bilan du trajet publié',async()=>{
 const r=JSON.parse(await readFile(new URL('../mercatura.json',import.meta.url)));
 assert.equal(r.failure.totals.boot,8);assert.equal(r.failure.totals.shelf??0,0);assert.equal(r.failure.balance,0);
 assert.equal(r.balance,0);assert.ok(r.travel>130&&r.reload.speed>0);
 assert.ok(r.sold>=1&&r.refrigerated===1&&r.receiptsCents>0);
 assert.equal(r.harvested,r.refrigerated+r.consumed+r.waste+Object.values(r.totals).reduce((a,b)=>a+b,0));
});

test('Courses · le même client roule, charge, décharge et range au froid',async()=>{
 const r=JSON.parse(await readFile(new URL('../mercatura.json',import.meta.url)));
 assert.equal(r.version,2);
 assert.ok(r.outbound>130&&r.inbound>130&&r.customerReload.speed>0);
 assert.ok(r.deferred>0&&r.deferred<=r.reviews);
 const food=r.fridge.portion,events=r.events.filter(e=>e.lot===food.market.id);
 assert.deepEqual(events.map(e=>e.event),['paid','packed','collected','chilled']);
 assert.ok(events.every(e=>e.actor===r.buyer));
 assert.equal(events.at(-1).owner,r.fridge.id);
 assert.equal(r.fridge.open,false);assert.ok(r.fridge.stock>0);
 assert.ok(food.age>=events.at(-1).time-food.market.at);
});
