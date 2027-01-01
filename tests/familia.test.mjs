import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const report=JSON.parse(await readFile(new URL('../familia.json',import.meta.url)));
test('FAMILIA · chambres et aller-retour par le seul escalier',()=>{
 assert.equal(report.population,240);
 assert.equal(report.children,16);
 assert.equal(report.rooms,report.children);
 assert.deepEqual(report.visits,['sol','escalier','étage','escalier','sol']);
});
test('FAMILIA · trois générations et répartition exacte',()=>{
 const people=new Map(report.relatives.map(p=>[p.id,p]));
 const parent=people.get(report.focus);
 assert.equal(people.size,6);
 assert.ok(parent.family.parents.every(id=>people.get(id).age>=parent.age+18));
 assert.equal(report.estate.shares.reduce((n,p)=>n+p.cents,0),1001);
 assert.equal(report.estate.homes.length,1);
 for(const {id} of report.estate.shares)assert.ok(parent.family.partner===id||people.get(id).family.parents.includes(parent.id));
});
