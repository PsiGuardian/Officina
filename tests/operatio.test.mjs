import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three/build/three.module.js'
import {validateActus} from '../lib/actus.mjs'
import {defaultsFor,siteRenderer} from '../lib/operatio.mjs'
import {supportTop} from '../lib/play-space.mjs'
test('Paramètres des zones et tranchant conservés dans ACTUS',()=>{
 const o={id:'a',asset:null,primitive:'box',name:'a',position:[0,0,0],rotation:[0,0,0],scale:1,size:[1,1,1],center:[0,.5,0],massKg:1,friction:.5,collider:'box',anchors:[{kind:'edge',position:[0,0,0]}],operation:defaultsFor('shovel')}
 const d={schema:'actus/1',scenarios:[],objects:[o],assets:[]}
 validateActus(d)
 o.operation.scoopG=3000;assert.throws(()=>validateActus(d))
 o.operation=defaultsFor('source');o.operation.waterL=13;assert.throws(()=>validateActus(d))
})
test('Support négatif sous les pieds et priorité au plateau solide',()=>{
 const rows=Object.assign([],{level:()=>-.0128})
 const p=new T.Vector3()
 assert.equal(supportTop(p,.1,rows,1),-.0128)
 rows.push({box:new T.Box3(new T.Vector3(-1,0,-1),new T.Vector3(1,.4,1))})
 assert.equal(supportTop(p,.1,rows,1),.4)
})
test('Relief continu, relecture et libération des ressources',()=>{
 const scene=new T.Scene(),render=siteRenderer(scene,()=>({group:new T.Group()}))
 const site={cell:.25,cells:[{x:0,z:0,height:-.01,wet:.2,excessL:.625}],vessels:[{id:1,role:'shovel',soilG:1200,massG:1200}]}
 render(site);render(site)
 assert.equal(scene.children.length,3)
 assert.ok(Math.abs(scene.children[0].geometry.attributes.position.getY(4)+.01)<1e-6)
 const m=new T.Matrix4();scene.children[1].getMatrixAt(0,m)
 assert.ok(Math.abs(m.elements[13]-.0002)<1e-6)
 render(null);assert.equal(scene.children.length,0)
})

import {tickSite} from '../lib/operatio.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=process.env.OFFICINA_ORIGINS
test('Course, arrêt, isolation du geste et bilans à 30, 60 et 120 Hz',{skip:!root},async()=>{
 const {createOperatio}=await import(pathToFileURL(resolve(root,'src/operatio.js')))
 function trial(hz){
  const domain=createOperatio([0,0,0],[{key:'a',position:[0,0,0],area:.05,role:'bucket',capacityL:4,waterG:4000}])
  const o={id:1}
  const bucket={o,role:'bucket',key:'a',point:new T.Vector3(0,1,0),group:new T.Group(),capacityL:4}
  const s={carry:o,walk:'run',feet:new T.Vector3(),obstacles:[],site:{items:new Map([[1,bucket]]),domain}}
  for(let i=0;i<hz/2;i++)tickSite(s,1/hz)
  assert.ok(domain.content('a').waterG<4000)
  const before=domain.save()
  s.flow={tx:{}}
  tickSite(s,.2)
  assert.deepEqual(domain.save(),before)
  s.flow=null;s.walk='idle'
  for(let i=0;i<hz;i++)tickSite(s,1/hz)
  assert.deepEqual(domain.report().deltaG,[0,0])
  assert.equal(domain.content('a').waterG,before.stocks[81][1])
  return domain.save()
 }
 assert.deepEqual(trial(30),trial(60))
 assert.deepEqual(trial(60),trial(120))
})

test('Sens du courant, turbidité et nettoyage après arrêt',()=>{
 const scene=new T.Scene(),render=siteRenderer(scene,()=>null)
 const cells=Array.from({length:9},(_,i)=>({x:Math.floor(i/3)*.25,z:i%3*.25,height:0,wet:0,excessL:0,vx:0,vz:0}))
 Object.assign(cells[4],{excessL:.2,vx:1,suspendedG:50})
 const site={cell:.25,cells,vessels:[]}
 render(site)
 const [,water,arrows]=scene.children
 assert.equal(arrows.count,1)
 const m=new T.Matrix4(),color=new T.Color()
 arrows.getMatrixAt(0,m);water.getColorAt(0,color)
 assert.ok(new T.Vector3(0,0,1).transformDirection(m).x>.99)
 assert.ok(color.r>color.b)
 render({...site,cells:cells.map(c=>({...c,excessL:0}))})
 assert.ok(!water.visible&&!arrows.visible)
 render(null);assert.equal(scene.children.length,0)
})
