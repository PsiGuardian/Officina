import {Vector3 as V} from '../multitudo/three/build/three.module.js'
import {sweep,closest,grip,obstacle,detect,spring} from './contactus.mjs'
import assert from 'node:assert/strict'
const seg=(x,z=0)=>[new V(x,0,z),new V(x,1,z),.05]
assert.ok(Math.abs(sweep(seg(-1),seg(1),seg(0),seg(0))-.45)<1e-6)
assert.equal(sweep(seg(-1),seg(-2),seg(0),seg(0)),null)
assert.equal(detect([seg(1)],[seg(0)],[[seg(-1)],[seg(0)]]).early,1)
assert.ok(Math.abs(closest(seg(.04),seg(0)).depth-.06)<1e-7)
assert.equal(grip('under',.05,false,false),'extérieur')
assert.equal(grip('under',.05,true,false),'établi')
assert.equal(grip('grip',.04,true,true),'contesté')
assert.equal(grip('grip',.25,true,false),'hors de portée')
assert.equal(obstacle([seg(0)],'open',0).bend,0)
assert.ok(obstacle([seg(0)],'rope',0).bend>0)
assert.ok(obstacle([seg(0)],'wall',0).bend>0)
assert.ok(Math.abs(spring(32)-1)<.05)
console.log('12 contrôles géométriques et fonctionnels réussis')
