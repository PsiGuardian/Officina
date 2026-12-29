import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three/build/three.module.js'
import {sweptLoad,gripPatch,suggest,carryAdmission} from '../lib/naturalitas.mjs'
import {pose,reverseFlow,progressFlow,advanceFlow} from '../lib/contactus-motion.mjs'
const V=T.Vector3,o={id:1,size:[.6,.2,.3],center:[0,0,0],scale:1}
test('Deux prises sur faces, distance métrique après déplacement et rotation',()=>{
 const group=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(...o.size))
 group.add(mesh)
 const e={mesh,group},a=suggest(o,e)
 assert.equal(a.length,2)
 const patch=gripPatch(e,a[0])
 group.position.set(1,2,-3);group.rotation.y=.7;patch.update()
 assert.ok(patch.distance(group.localToWorld(new V(...a[0].position)))<1e-6)
 assert.equal(gripPatch(e,{position:[5,5,5]}),null)
})
test('Balayage contre une cloison de 2 mm, rotation et absence de blocage en retrait',()=>{
 const g=new T.Group(),to=pose(g),boxes=[{id:2,box:new T.Box3(new V(-1,-1,.4),new V(1,1,.402))}]
 to.position.z=2
 assert.equal(sweptLoad(o,g,g,to,boxes),2)
 const s={carry:o,obstacles:boxes,feet:new V(),yaw:0}
 assert.equal(carryAdmission(s,()=>({group:g}),to.position,0),false)
 assert.equal(carryAdmission(s,()=>({group:g}),new V(0,0,-1),0),true)
 boxes[0].box.min.z=.24
 assert.equal(carryAdmission(s,()=>({group:g}),new V(),Math.PI/2),false)
 assert.equal(g.position.length(),0)
})
test('Réversion d’une articulation avant validation',()=>{
 const s={flow:{phase:'articulation',progress:.5,elapsed:.5,duration:1},native:{corpus:{motion:{ease:x=>x}}}}
 assert.ok(reverseFlow(s))
 let angle
 advanceFlow(s,.5,null,f=>{angle=f.progress})
 progressFlow(s)
 assert.equal(angle,0)
 assert.equal(s.flow.phase,'contact')
 advanceFlow(s,.55)
 assert.ok(progressFlow(s).error)
 assert.equal(s.flow,null)
})
