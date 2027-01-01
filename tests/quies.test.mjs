import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const data=JSON.parse(await readFile(new URL('../quies.json',import.meta.url)));
test('QUIES · attributions et lever indépendant',()=>{
 assert.equal(data.population,240);
 assert.equal(data.places,data.population);
 assert.equal(data.names,data.population);
 assert.deepEqual(data.phases,[[.25,.25],[.5,.5],[.75,.75],[1,1]]);
 assert.deepEqual(data.wake,[0,1]);
 assert.equal(data.branch.partner.length,1);
});
const family=JSON.parse(await readFile(new URL('../familia.json',import.meta.url)));
const current=JSON.parse(await readFile(new URL('../infantia.json',import.meta.url)));
const root=process.env.OFFICINA_ORIGINS;
test('QUIES · empreintes Origins',{skip:!root},async()=>{
 const hash=async path=>createHash('sha256').update(await readFile(resolve(root,path))).digest('hex');
 assert.equal(await hash('SHA256SUMS'),current.source);
 for(const [name,sha] of Object.entries({...data.modules,...family.modules,...current.modules}))assert.equal(await hash('src/'+name+'.js'),sha);
});
