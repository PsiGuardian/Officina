import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles} from './profils.mjs'
import {action,codes,plan,referenceMotion,markers,segmentAt,opposite} from './fluiditas.mjs'

const sides=['r','l']
test('22 gestes indépendants du combattant, garde et rôle codifiés',()=>{
 assert.equal(codes.length,22)
 for(const p of profiles)for(const lead of sides)for(const code of codes){
  const g=action(code,lead,lead)
  if(code==='F002')assert.equal(g.side,opposite(lead))
  if(['F001','F005','F006','F008'].includes(code))assert.equal(g.side,lead)
  const rows=plan(p.id,lead,{code,side:lead},false,'stay')
  assert.equal(rows[0].code,code)
  assert.equal(rows.length,1)
  const c={A:p,B:p,g:rows[0],leadB:opposite(lead),hit:0}
  assert.equal(markers(g.peak,c).progress,1)
  for(const i of [0,32])assert.equal(markers(i,c).progress,0)
 }
 assert.throws(()=>action('F999','r','l'))
 assert.throws(()=>plan('HUM-006','l'))
})
test('raccords du bassin, du tronc et des appuis reproductibles',()=>{
 for(const p of profiles)for(const lead of sides)for(const step of ['in','stay','out']){
  const rows=plan(p.id,lead,null,false,step)
  const at=(g,i)=>referenceMotion(i,false,{A:p,B:p,g,leadB:opposite(lead),hit:0})
  assert.equal(segmentAt(rows,rows.length*32).i,32)
  for(let j=1;j<rows.length;j++){
   const a=at(rows[j-1],32),b=at(rows[j],0)
   for(const k of ['shift','drive','drop','shoulder','yaw','body','pivot','strike','carry'])assert.ok(Math.abs(a[k]-b[k])<1e-8,k)
   for(const f of [-1,1])for(const k of ['x','z','lift'])assert.ok(Math.abs(a.foot(f)[k]-b.foot(f)[k])<1e-8)
   assert.ok(a.carry>0)
  }
  assert.deepEqual(rows,plan(p.id,lead,null,false,step))
 }
})
test('transfert entre les 18 profils dans les deux gardes, aucune frappe pendant le transfert',()=>{
 for(const A of profiles)for(const swap of profiles)for(const lead of sides){
  const g=plan(A.id,lead,{code:'F001',side:'lead'},false,'stay',.075)[0]
  const c={A,B:A,leadB:lead,swap,hit:0,g}
  for(let i=0;i<=32;i++){
   const m=referenceMotion(i,false,c)
   assert.equal(m.strike,0)
   assert.ok(markers(i,c).planted.length)
   if(i===32)for(const f of [-1,1]){
    assert.ok(Math.abs(m.foot(f).x-f*swap.width)<1e-10)
    assert.ok(Math.abs(m.foot(f).z-.075-(lead==='l'?1:-1)*f*swap.depth)<1e-10)
   }
  }
 }
})
test('amorce volontaire sans réaction du partenaire',()=>{
 for(const code of codes){
  const g=plan(profiles[0].id,'l',{code,side:'l'},true,'stay')[0]
  for(let i=0;i<=32;i++){
   const c={A:profiles[0],B:profiles[1],leadB:'l',g,hit:1,hitAt:10}
   assert.equal(referenceMotion(i,true,c).recoil,0)
   assert.ok(referenceMotion(i,false,c).strike<=.32)
  }
 }
})
