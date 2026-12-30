import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fitDepth,trace10,effector,surfaceGap} from './geometria10.mjs'
import {study,refine} from './perfectio.mjs'
import {referenceMotion,codes} from './fluiditas.mjs'
import {profile} from './profils.mjs'
import {Vector3} from '../multitudo/three/build/three.module.js'
const V=(...a)=>new Vector3(...a)
test('Distance calculée sur la surface, pas à l’origine du squelette',()=>{
 const e={center:V(0,1,.6),radius:.05},seg=[V(0,.8,1),V(0,1.2,1),.1]
 const fit=fitDepth(e,seg,1)
 assert.equal(fit.reachable,true)
 assert.ok(Math.abs(fit.distance-.75)<1e-5)
 assert.ok(Math.abs(fit.gap)<1e-5)
 const off=fitDepth({...e,center:V(.5,1,.6)},seg,1)
 assert.equal(off.reachable,false)
 assert.ok(off.gap>.3)
 assert.ok(surfaceGap(e,seg)>.24)
})
test('Trajets symétriques et longueurs bornées pour les dix variantes de jambes',()=>{
 for(const code of codes.filter(c=>!study(c,'l').arm)){
  for(let i=0;i<=32;i+=.25){
   const results=[]
   for(const side of ['l','r']){
    const sign=side==='l'?1:-1,g=study(code,side),c={g,A:profile('S02-01'),B:profile('S02-01'),leadB:'r',defense:'brace',hit:0}
    const m=refine(referenceMotion(i,false,c),i,c)
    const o=V(sign*.10,.89,0),t=V(sign*.13,.09,-.08),dest=V(0,.98,.69)
    trace10(t,o,dest,m,sign,1,.42,.42,V)
    assert.ok(t.lengthSq()>=0&&t.distanceTo(o)<=.8400001,code)
    results.push(t)
   }
   assert.ok(results[0].distanceTo(results[1].setX(-results[1].x))<1e-10,code+' '+i)
  }
 }
})
test('Le circulaire expose le tibia et non la cheville',()=>{
 const g=study('F032','r'),pose={scale:1,pts:[V(0,1,0),V(.4,1,.3)]}
 const e=effector(g,pose,{calf_r:0,foot_r:1})
 assert.ok(e.center.distanceTo(V(.252,1,.189))<1e-12)
})
