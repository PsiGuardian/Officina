import {motion,styles,combos,duration} from './motus.mjs'
import assert from 'node:assert/strict'
let n=0
for(const style in styles)for(const step of ['stay','in','out'])for(const defense of ['back','slip','brace'])
for(const side of [-1,1])for(const arm of [false,true])for(const partner of [false,true]){
 const at=i=>motion(i,arm,side,partner,{step,defense,style,hit:1})
 for(let i=0;i<=32;i++){
  const m=at(i)
  for(const v of Object.values(m))if(typeof v==='number')assert.ok(Number.isFinite(v))
  for(const s of [-1,1])assert.ok(m.foot(s).lift>=0)
  assert.ok(m.strike>=0&&m.strike<=1)
  n++
 }
 for(const k of ['body','yaw','shoulder','shift','drive','drop','pivot','strike','slip','recoil'])assert.ok(Math.abs(at(0)[k]-at(32)[k])<1e-10,k)
 assert.equal(at(16).strike,partner?0:1)
}
assert.equal(combos.mixed.length,3)
assert.ok(duration(false,1)>duration(true,1))
console.log(n,'états cinématiques contrôlés')
