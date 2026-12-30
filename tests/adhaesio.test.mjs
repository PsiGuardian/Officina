import test from 'node:test'
import assert from 'node:assert/strict'
import {localCuts,allowance,heat,snapshot} from '../lib/adhaesio.mjs'
import {validate} from '../lib/coutura-cut.mjs'
import {example,patternSVG} from '../lib/coutura-editor.mjs'
import {improves} from '../lib/draperia.mjs'
import {recipe,looks} from '../lib/vestiarium.mjs'

test('ADH-14 · retouches dans la zone textile du contact, réversibles et exportables',()=>{
 const look={...looks.Quotidien,coutura:example()},original=structuredClone(look)
 const hit={kind:'segment',a:{mesh:'x',triangle:0},vertices:[[0,0,0],[1,1,1]]}
 const spec={panels:[{uv:[100,240,130,240,130,270],count:3,attach:[1]}]}
 const mesh={id:'x',panel:0,slot:'top',indices:[0,3,2]}
 const candidates=localCuts(look,spec,{meshes:[mesh]},[hit,hit,{kind:'point'}])
 assert.equal(candidates.length,3)
 for(const [i,cut] of candidates.entries()){
  const design=cut.coutura,p=design.pieces[0]
  assert.deepEqual(recipe(cut),cut)
  assert.ok(patternSVG(design).includes('+'+[4,9,16][i]))
  assert.deepEqual(p.relief[0].slice(0,2),[120,250])
  assert.equal(allowance(p,120,250),[.004,.009,.016][i])
  assert.equal(allowance(p,350,230),0)
 }
 const baseline={available:true,facesA:16,facesB:25,coplanar:0,areaM2:0,segment:5,lengthM:.22}
 assert.ok(improves({...baseline,lengthM:.1},baseline))
 for(const row of [{segment:6},{areaM2:.01},{facesA:13},{available:false}])
  assert.ok(!improves({...baseline,lengthM:.1,...row},baseline))
 assert.deepEqual(look,original)
})
test('ADH-13/14 · saisies hors limites et cas inactifs',()=>{
 for(const data of [[[23,45,300]],[[3,4,-1]],[[500,NaN,1]],[[600,251,7]],[[1,2,'3']],Array(9).fill([0,0,1])]){
  const d=example()
  d.pieces[0].relief=data
  assert.throws(()=>validate(d),/Retouche/)
 }
 assert.equal(allowance({relief:[[0,0,18],[0,0,16]]},0,0),.024)
 assert.equal(heat(null,'fold'),'')
 assert.equal(snapshot({enabled:false}),null)
 assert.deepEqual(localCuts({},null,null,[]),[])
})
