import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=process.env.OFFICINA_ORIGINS;
const current=JSON.parse(await readFile(new URL('../culina.json',import.meta.url)));
const data=JSON.parse(await readFile(new URL('../consumptio.json',import.meta.url)));
test('CONSUMPTIO · comparaison à état constant',()=>{
 assert.equal(data.version,7);
 for(const r of [data.before,data.after]){
  assert.equal(r.population,240);assert.equal(r.moved,240);assert.equal(r.seed,427);
  assert.equal(r.seconds,3);assert.equal(r.cycles.length,6);assert.equal(r.market.failures,0);
 }
 assert.equal(data.after.pairs.length,9);
 for(const {before,after} of data.after.pairs){
  assert.ok(before.sum>0);assert.equal(before.sum,after.sum);
  assert.ok(before.cpuMs>0&&after.cpuMs>0);
 }
 assert.equal(data.checks.length,5);
});
test('CONSUMPTIO · intégrité et essai de menu sur les modules Origins',{skip:!root},async()=>{
 const hash=async path=>createHash('sha256').update(await readFile(resolve(root,path))).digest('hex');
 assert.equal(await hash('SHA256SUMS'),JSON.parse(await readFile(new URL('../infantia.json',import.meta.url))).source);
 assert.equal(createHash('sha256').update(await readFile(new URL('../consumptio.json',import.meta.url))).digest('hex'),'be73c314159896d018249530151b3c498b12b3610f6dfe60266301468b56087e');
 const manifest=await readFile(resolve(root,'SHA256SUMS'),'utf8');
 for(const name of [...Object.keys(current.after.files),'culina','lectus','household-tools']){
  const path='src/'+name+'.js';
  assert.ok(manifest.split('\n').includes(await hash(path)+'  '+path));
 }
 const {mealPlan}=await import(pathToFileURL(resolve(root,'src/consumptio.js')));
 const a={id:'client',life:{ingredients:{racines:1}},inventory:0};
 const rows=[{kind:'racines',age:400},{kind:'legumineuses',age:5},{kind:'legumineuses',age:20}];
 const plan=mealPlan(a,rows);
 assert.equal(plan.recipe,'ragout');assert.deepEqual(plan.take,[rows[2]]);
 assert.equal(rows.length,3);assert.equal(a.life.ingredients.racines,1);
});
