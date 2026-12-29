import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three/build/three.module.js'
import {gripPatch,carryAdmission} from '../lib/naturalitas.mjs'
import {chooseHand,score,skirt,finishTool,startTool,toolVisuals} from '../lib/dexteritas.mjs'
const V=T.Vector3
test('Main la plus proche et préférence droite en cas d’égalité',()=>{
 const p={palm:i=>new V(i?-1:1,0,0)}
 assert.equal(chooseHand(p,new V(.4,0,0)),0)
 assert.equal(chooseHand(p,new V()),1)
 assert.equal(chooseHand(p,new V(.4,0,0),true),1)
})
test('Intersection d’une phalange avec un triangle et qualification prudente',()=>{
 const group=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(.2,.2,.2))
 group.add(mesh)
 const patch=gripPatch({mesh,group},{position:[.1,0,0]})
 assert.ok(patch.crosses(new V(.2,0,0),new V()))
 assert.ok(!patch.crosses(new V(.2,0,0),new V(.11,0,0)))
 assert.equal(score({gaps:[[]],crossings:1,near:5}),'intersection')
 assert.equal(score({gaps:[[]],near:3,opposed:true}),'opposition')
 assert.equal(score(null),'non mesuré')
})
test('Le transfert de contenu est validé une seule fois après le geste',()=>{
 const carry={id:1,anchors:[{kind:'grasp',position:[0,0,0]}]},group=new T.Group()
 const s={carry,grounded:true,native:{corpus:{stroke(){},toolProfile:()=>({kind:'bucket'})}}}
 const start=()=>startTool(s,()=>({group}))
 const f=start()
 finishTool(s,{...f,contact:true,error:'Annulé'})
 finishTool(s,{...f,contact:false})
 assert.equal(f.state.remaining,4)
 for(let i=0;i<4;i++)finishTool(s,{...start(),contact:true})
 assert.equal(f.state.poured,4);assert.throws(start,/vide/)
})
test('Évitement latéral près du bord, arrêt devant une cloison large',()=>{
 const group=new T.Group()
 group.position.set(.16,.85,.58)
 const box=new T.Box3(new V(-.3,0,.7),new V(.2,1.3,1))
 const s={carry:{id:'load',size:[.2,.2,.2],center:[0,0,0]},radius:.25,height:1.75,obstacles:[{box,id:'edge'}],feet:new V(),yaw:0}
 const result={next:new V(0,0,.06),heading:0}
 assert.equal(skirt(s,()=>({group}),result,carryAdmission),true)
 assert.ok(result.next.x>0)
 box.min.x=-2;box.max.x=2
 result.next.set(0,0,.06)
 assert.equal(skirt(s,()=>({group}),result,carryAdmission),false)
})
test('Effet de versement retiré à la fin de la session',()=>{
 const scene=new T.Scene(),draw=toolVisuals(scene)
 draw({phase:'verser',impact:[0,1,0],floor:0,poured:1})
 assert.equal(scene.children.length,1)
 draw(null);assert.equal(scene.children.length,0)
})
