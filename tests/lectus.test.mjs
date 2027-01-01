import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=process.env.OFFICINA_ORIGINS;
const report=JSON.parse(await readFile(new URL('../culina.json',import.meta.url)));
test('CULINA · besoins, postes et sauvegarde',async()=>{
 assert.equal(report.version,8);
 assert.equal(report.kitchen.reachable,240);
 assert.equal(report.kitchen.places,240);
 assert.equal(report.after.moved,240);
 assert.equal(report.after.market.failures,0);
 if(root)assert.equal(hash(await readFile(resolve(root,'SHA256SUMS'))),JSON.parse(await readFile(new URL('../infantia.json',import.meta.url))).source);
});
for(const cm of [90,140])test('LECTUS · matelas, tissu, sol, LOD '+cm,async()=>{
 let triangles=Infinity;
 for(const lod of [0,1]){
  const name='Lit-'+cm+'-LOD'+lod+'.glb',row=report.assets[name];
  assert.ok(row.triangles<triangles);triangles=row.triangles;
  if(!root)continue;
  const bytes=await readFile(resolve(root,'assets/culina',name));
  assert.equal(bytes.length,row.bytes);assert.equal(hash(bytes),row.sha256);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const g=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const part=n=>g.meshes.find(m=>m.name===n).primitives[0];
  const bounds=n=>g.accessors[part(n).attributes.POSITION];
  const mattress=bounds('Matelas');
  assert.ok(Math.abs(mattress.max[0]*2-cm/100)<1e-6);
  assert.equal(mattress.max[2]-mattress.min[2],2);
  assert.equal(bounds('Pieds').min[1],0);
  assert.equal(g.materials[part('Couette').material].name,'Housse');
  assert.ok(g.materials[part('Couette').material].normalTexture);
  assert.equal(g.meshes.reduce((n,m)=>n+g.accessors[m.primitives[0].indices].count/3,0),triangles);
 }
});
