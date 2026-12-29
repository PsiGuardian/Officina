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
test('Relief instancié, relecture et libération des ressources',()=>{
 const scene=new T.Scene(),render=siteRenderer(scene,()=>({group:new T.Group()}))
 const site={cell:.25,cells:[{x:0,z:0,height:-.01,wet:.2}],vessels:[{id:1,role:'shovel',soilG:1200,massG:1200}]}
 render(site);render(site)
 assert.equal(scene.children.length,2)
 const m=new T.Matrix4();scene.children[0].getMatrixAt(0,m)
 assert.ok(Math.abs(m.elements[13]+m.elements[5]/2+.01)<1e-6)
 render(null);assert.equal(scene.children.length,0)
})
