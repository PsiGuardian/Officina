import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createPort} from '../lib/utilitas-port.mjs';
import {validate,contrast,rank,summary} from '../encounters.mjs';
const root=process.env.OFFICINA_ORIGINS;
const saved=()=>JSON.parse(gunzipSync(readFileSync(new URL('../encounters.gz',import.meta.url))));
test('UTILITAS · scène standard chronométrée, identité stable et refus de SHA erroné',{skip:!root},async()=>{
 const catalog=JSON.parse(readFileSync(resolve(root,'assets/catalog.json')));
 const port=createPort(resolve(root),catalog);
 const {id,sha256}=catalog.models.find(m=>m.id==='props-axe-bronze');
 try{
  await assert.rejects(port.send({id,sha256:'invalide'}));
  const open=await port.send({id,sha256});
  assert.equal(open.timing.id,id);assert.ok(open.timing.wallMs>=0);
  const result=await port.send({session:open.session,action:'catalog_take'});
  assert.equal(result.timing.sha256,sha256);assert.equal(result.timing.action,'catalog_take');
  assert.equal(result.timing.distance,result.before.distance);assert.ok(result.confirmed);
 }finally{port.close()}
});
test('REGISTRUM · contrats, couverture et intégrité des sources',{skip:!root},()=>{
 const r=validate(saved());
 const read=p=>readFileSync(resolve(root,p));
 const hash=p=>createHash('sha256').update(read(p)).digest('hex');
 assert.equal(hash('assets/catalog.json'),r.config.catalogHash);
 assert.equal(hash('src/utilitas.js'),r.config.utilitasHash);
 assert.deepEqual(r.models.map(m=>[m.path,m.sha256]),JSON.parse(read('assets/GLB_MANIFEST.json')).models.map(m=>[m.path,m.sha256]));
});
test('Rencontres · paires orientées complètes, témoins, distances et actions',()=>{
 const r=validate(saved());
 assert.equal(r.models.length,197);assert.equal(r.variants.length,87);
 assert.equal(r.pairs.flat(2).length,37845);
 assert.equal(summary(r).reduce((s,t)=>s+t[5],0),6150);
 assert.equal(r.variants.flatMap(v=>v.contacts.flatMap(c=>c.cells)).length,4785);
 assert.ok(r.variants.some(v=>v.actions?.some(t=>t.confirmed&&!t.unfinished)));
 assert.ok(r.pairs.flat(2).some(c=>c[2]&&!c[3]));
 assert.equal(contrast([7,10,1,1]),'Refus commun');
 assert.equal(contrast([7,10,1,0]),'Refus avec A');
 const top=rank(r,0,1);assert.equal(top[0].us,Math.max(...r.pairs[0].map(row=>row[1][0])));
 r.pairs[0].pop();assert.throws(()=>validate(r));
});
test('LOCALITAS · un témoin par contrat et position dans la scène immobile',()=>{
 const r=validate(saved());
 const seen=new Map();
 let cells=0;
 function check(key,value){
  cells++;
  if(seen.has(key))assert.deepEqual(value,seen.get(key));
  seen.set(key,value);
 }
 r.variants.forEach((v,i)=>{
  const loc=j=>[v.point.x+r.config.distances[j],v.point.z];
  v.world.forEach(([us,,code],j)=>check(JSON.stringify([i,...loc(j)]),[us,code]));
  r.pairs[i].forEach((xs,k)=>xs.forEach(([,,,code,us],j)=>check(JSON.stringify([k,...loc(j)]),[us,code])));
  v.contacts.forEach(c=>c.cells.forEach(([,,,ok,us],j)=>check(JSON.stringify([c.label,...loc(j)]),[us,ok])));
 });
 assert.equal(r.config.witness.measured,seen.size);
 assert.equal(r.config.witness.reused,cells-seen.size);
 assert.ok(r.config.witness.reused>r.config.witness.measured);
});
