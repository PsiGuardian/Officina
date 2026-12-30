import test from 'node:test'
import assert from 'node:assert/strict'
import {improves,proposals,patternControls,neutral,returns} from '../lib/draperia.mjs'
import {looks,recipe} from '../lib/vestiarium.mjs'
import * as T from 'three'

test('DRAPERIA · migration des recettes et variantes bornées',()=>{
 for(const r of Object.values(looks)){
  const old=Object.fromEntries(Object.entries(r).filter(([k])=>!Object.hasOwn(neutral,k)))
  assert.deepEqual(recipe(old),r)
  for(const zone of ['upper','waist','layers','shoes','socks','thighs','torso','legs']){
   const cuts=proposals(zone,r)
   assert.equal(cuts[0],r)
   assert.ok(cuts.length>1)
   for(const candidate of cuts){
    assert.deepEqual(recipe(candidate),candidate)
    for(const key of ['top','lower','shoes','jacket','socks'])assert.equal(candidate[key],r[key])
   }
  }
 }
 for(const [key,[,min,max]] of Object.entries(patternControls)){
  for(const value of [min-1,max+1,null,NaN])assert.throws(()=>recipe({...looks.Ville,[key]:value}))
 }
})
test('DRAPERIA · refus des gains par perte de surface ou contacts supplémentaires',()=>{
 const base={lengthM:1,segment:5,facesA:55,facesB:50,coplanar:1,areaM2:.1,available:true}
 const gain={...base,lengthM:.9,segment:4}
 assert.ok(improves(gain,base))
 for(const change of [{available:false},{facesA:54},{facesB:49},{lengthM:1},{segment:6},{coplanar:2},{areaM2:.12}])
  assert.equal(improves({...gain,...change},base),false)
})
test('DRAPERIA · le revers ne dépasse jamais le bord existant',()=>{
 const p=new T.Float32BufferAttribute([0,0,0,1,0,0,1,.002,0,0,.015,0],3)
 const g={attributes:{position:p},userData:{garment:{outerCount:0}}}
 returns(g,4)
 assert.ok(Math.abs(p.getY(3)-.004)<1e-8)
 assert.ok(Math.abs(p.getY(2)-.002)<1e-8)
})
