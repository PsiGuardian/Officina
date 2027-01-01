import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const report=JSON.parse(await readFile(new URL('../infantia.json',import.meta.url)));
test('INFANTIA · profils, cours accompagné et retour physique',()=>{
 assert.equal(report.version,3);assert.equal(report.population,60);
 assert.deepEqual(report.profiles.map(p=>p.age),[9,14,9,14]);
 assert.ok(report.distance>0&&report.escorted>0&&report.homeDistance>0&&report.returning>1);
 assert.ok(report.school);
});
test('INFANTIA · berceau, passager attaché et adresse indépendante',()=>{
 assert.equal(report.crib,true);
 assert.deepEqual(report.passenger,{seat:1,belt:true,raise:.095});
 assert.ok(report.newHome.length>0);
});
