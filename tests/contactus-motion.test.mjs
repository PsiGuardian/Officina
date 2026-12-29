import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three/build/three.module.js'
import {approach,nearestSurface,landing,progressFlow} from '../lib/contactus-motion.mjs'
import {createAction} from '../lib/interactions.mjs'
import {createPlay} from '../play.mjs'
const V=T.Vector3
test('Orientation au plus court et approche interrompue par un mur',()=>{
 const s={feet:new V(),yaw:Math.PI-.01,obstacles:[{box:new T.Box3(new V(-2,0,-1),new V(2,2,-.6))}],radius:.28,height:1.75}
 const f={stall:0,target:new V(-.01,0,-1.3)}
 const step=()=>approach(s,f,.02,(p,y)=>{s.feet=p;s.yaw=y})
 step();assert.ok(s.yaw>Math.PI)
 assert.throws(()=>{for(let i=0;i<80;i++)step()},/bloquée/)
 assert.ok(s.feet.z>-.34)
})
test('Aucun transfert si la main ne rejoint pas la cible',()=>{
 const s={flow:{phase:'contact',a:{kind:'grab'},progress:1},contacts:{hands:[{accepted:false}]}}
 progressFlow(s)
 assert.equal(s.flow.phase,'retour');assert.ok(!s.carry)
 s.flow.progress=1;assert.ok(progressFlow(s).error)
})
test('Sonde sur triangles et refus du vide entre deux plateaux',()=>{
 const mesh=new T.Group()
 for(const x of [-.6,.6]){
  const tile=new T.Mesh(new T.BoxGeometry(.4,.1,1))
  tile.position.set(x,.75,.6);mesh.add(tile)
 }
 assert.ok(nearestSurface(mesh,new V(.6,.81,.6)))
 assert.equal(nearestSurface(mesh,new V(0,.81,.6)),undefined)
 const tool={id:1,center:[0,0,0],size:[.2,.3,.2],anchors:[]},table={id:2,center:[0,.75,.6],size:[1.6,.1,1],collider:'box'}
 const result=landing({feet:new V(),radius:.28,hidden:new Set(),yaw:0},tool,id=>id===2?{mesh,group:mesh}:{group:new T.Group()},[tool,table])
 assert.equal(result.support,undefined)
 assert.equal(result.position.y,.15)
})
for(const kind of ['hinge','slide'])test(kind+' • course continue, verrou et remise à zéro',()=>{
 globalThis.window=new EventTarget()
 const a=createAction(kind,'action');a.axis=kind==='slide'?'x':'y';a.amount=kind==='slide'?.35:-80
 const actor={id:1,size:[.5,1.7,.4],scale:1,center:[0,.85,0],anchors:[]}
 const leaf={id:2,name:kind,center:[0,.8,0],size:[1,1.6,.08],anchors:[{kind,position:[-.5,.8,0]},{kind:'grasp',position:[.28,.8,-.04]}],interactions:[a],massKg:5,collider:'box'}
 const g=new T.Group();g.position.z=1
 const motion={ease:t=>Math.min(1,t),effort:()=>0,bend(){},close(){},blend(){},reset(){}}
 const e={group:new T.Group(),mesh:new T.Group(),native:{runtime:{height:1.7,reset(){}},corpus:{motion,reach:()=>({accepted:true}),restore(){}}}}
 let count=0
 const play=createPlay({objects:()=>[actor,leaf],entry:id=>id===1?e:{group:g},camera:new T.PerspectiveCamera(),controls:{target:new V(),update(){}},onSuccess(){count++},onMode(){},onHUD(){},onLog(){},animate(){}})
 play.start(actor);play.trigger('action');play.trigger('action')
 let steps=0
 for(let i=0;i<180;i++){
  const p=g.position.clone()
  play.tick(.02);play.syncHand()
  const d=p.distanceTo(g.position)
  assert.ok(d<.05)
  if(d>.00001)steps++
  if(!play.state().flow)break
 }
 assert.equal(count,1);assert.ok(steps>15);assert.equal(play.state().flags.get(a.id),true)
 play.stop();assert.deepEqual(g.position.toArray(),[0,0,1])
})
