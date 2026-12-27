import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compare} from '../tools/articulatio.mjs';
import {probes} from '../tools/articulatio-probes.mjs';
const {assets,variants}=JSON.parse(readFileSync(new URL('../docs/ANATOMIA.json',import.meta.url)));
const sample=name=>({assets,quick:true,rows:structuredClone(variants[name].rows.filter(r=>probes.some(([clip,phase])=>clip===r.clip&&phase===r.phase)))});
test('ARTICULATIO reproduit le classement des deux candidats, y compris le pire écart',()=>{
 for(const [name,n] of [['base',0],['retarget',51],['legs',35]]){
  const full=compare({assets,...variants[name]}),short=compare(sample(name));
  assert.equal(full.issues.length,n);assert.equal(short.samples,8);
  assert.deepEqual(short.issues[0],full.issues[0]);
  assert.equal(full.medialAfter,name==='base'?1958:0);
 }
});
test('ARTICULATIO refuse une mesure incomplète, dupliquée ou non comparable',()=>{
 for(const edit of [v=>v.rows.pop(),v=>v.rows[0]=v.rows[1],v=>v.rows[0].phase=.91,v=>v.assets=[],v=>v.rows[0].slots.top.segments=-1,v=>v.rows[0].timeS+=.01]){
  const v=sample('base');edit(v);assert.throws(()=>compare(v));
 }
});
test('ARTICULATIO repère une hausse locale même si une autre pose compense',()=>{
 const v=sample('base');v.rows[0].slots.lower.affectedFaces++;v.rows[1].slots.lower.affectedFaces--;
 assert.equal(compare(v).issues.length,1);
});
