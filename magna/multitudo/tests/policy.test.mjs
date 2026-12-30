import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rank,hidden,transition,coverage,fit,profile} from '../policy.mjs'
test('Franchissement des seuils avec hystérésis',()=>{
 assert.equal(rank(66,4,false),4)
 assert.equal(rank(80,4,false),3)
 assert.equal(rank(2,4,true),-1)
})
test('Seul un corps entièrement derrière le mur peut être masqué',()=>{
 const w={x:0,z:0,width:4,height:3},eye={x:0,y:1,z:4}
 assert(hidden({x:0,z:-2},eye,w))
 for(const p of [{x:2,z:-2},{x:0,z:-.5},{x:0,z:2}])assert(!hidden(p,eye,w))
 assert(!hidden({x:0,z:-2},{...eye,y:12},w))
})
test('Fondu complémentaire y compris les inversions et sauts de temps',()=>{
 const s={level:4}
 for(let i=0;i<280;i++){
  const pair=transition(s,i<80?3:4,i)
  for(let j=0;j<16;j++){
   const gate=(j+.5)/16
   assert.equal(pair.filter(([,a])=>Object.is(a,-0)|| (a<0?gate>=-a:gate<a)).length,1)
  }
 }
 assert.equal(coverage(-0),1)
 assert.deepEqual(transition(s,3,300),[[3,1]])
})
test('Budget mobile et réserve du maître',()=>{
 const mobile=profile({mobile:true})
 const r=fit([-1,1,2,3],mobile.budget)
 assert.equal(r.resolve(-1),-1)
 assert.equal(r.resolve(1),4)
 assert(profile().budget>mobile.budget)
 assert(fit([0,1,2,3],mobile.budget).used<=132)
})
