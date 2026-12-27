import {test} from 'node:test';
import assert from 'node:assert/strict';
import {heelWindows,inspect} from '../tools/incessus.mjs';
test('Talon immobile après compensation, intervalle à cheval sur la boucle',()=>{
 const points=[[0,0,-.2],[0,0,-.3],[0,.1,0],[0,.1,0],[0,0,0],[0,0,-.1]];
 const [w]=heelWindows(points,.6,1).windows;
 assert.equal(w.samples,4);assert.equal(w.first,4);assert.equal(w.last,1);assert.ok(w.peakM<1e-10);
 points[0][0]=.035;
 assert.ok(Math.abs(heelWindows(points,.6,1).windows[0].peakM-.035)<1e-10);
});
test('Phase indéterminée ou isolée et entrée non finie',()=>{
 const p=Array.from({length:6},()=>[0,0,0]);
 assert.deepEqual(heelWindows(p,1,1).windows,[]);
 p[0][1]=-.05;assert.deepEqual(heelWindows(p,1,1).windows,[]);
 p[2][1]=NaN;assert.throws(()=>heelWindows(p,1,1));
});
const root=process.env.ANATOMIA_ORIGINS;
let baseReport;
const baseline=()=>baseReport??=inspect(root);
test('INCESSUS · mesures des deux chaussures de chaque GLB sur les quatre cycles GRESSUS',{skip:!root},async()=>{
 const report=await baseline();
 assert.equal(report.assets.length,3);assert.equal(report.rows.length,8);
 for(const r of report.rows){
  assert.ok(Math.abs(r.duration*r.cyclesPerMinute-60)<1e-8);
  assert.notEqual(r.heels[0].index,r.heels[1].index);
  for(const h of r.heels){
   assert.equal(h.trace.length,240);assert.ok(h.windows.length>0);
   assert.ok(h.windows.every(w=>Number.isFinite(w.peakM)&&w.samples>=3));
  }
 }
});
import {readFileSync} from 'node:fs';
const reference=JSON.parse(readFileSync(new URL('../docs/INCESSUS.json',import.meta.url)));
for(const mode of ['base','full','legs'])test('INCESSUS · comparaison au relevé '+mode,{skip:!root},async()=>{
 const report=await (mode==='base'?baseline():inspect(root,mode));
 assert.deepEqual(report.assets,reference.assets);
 assert.equal(report.samples,reference.samples);
 assert.equal(report.bandM,reference.bandM);
 assert.equal(report.rows.length,reference.variants[mode].length);
 for(const [i,row] of report.rows.entries()){
  const expected=reference.variants[mode][i];
  assert.equal(row.name,expected.name);assert.equal(row.sex,expected.sex);
  for(const [j,h] of row.heels.entries()){
   const before=expected.heels[j];assert.equal(h.index,before.index);
   assert.equal(h.windows.length,before.windows.length);
   for(const [k,w] of h.windows.entries()){
    const b=before.windows[k];assert.equal(w.first,b.first);assert.equal(w.last,b.last);
    assert.ok(Math.abs(w.peakM-b.peakM)<1e-5);
   }
  }
 }
});
