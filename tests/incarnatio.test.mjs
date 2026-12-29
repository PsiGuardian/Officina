import test from 'node:test'
import assert from 'node:assert/strict'
import {gameURL,reportIssues} from '../incarnatio.mjs'
import * as T from '../three/build/three.module.js'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
test('adresse de la vue • origine locale uniquement',()=>{
 assert.equal(gameURL('127.0.0.1','8760','8780').href,'http://127.0.0.1:8760/?officina=8780')
 for(const port of ['65536','0','8780','x','08/path'])assert.throws(()=>gameURL('localhost',port,'8780'))
 assert.throws(()=>gameURL('example.org','8760','8780'))
})
test('un montage de main absent est signalé sans altérer la simulation',()=>{
 const state={actor:'a',mode:'3d',held:'axe',view:{body:true}}
 assert.equal(reportIssues(state).length,1)
 assert.deepEqual(reportIssues({...state,view:{body:true,hand:'axe'}}),[])
})
test('Three.js • emprise, montage main et libération',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const {makeWitness}=await import(pathToFileURL(join(process.env.OFFICINA_ORIGINS,'src/incarnatio-view.js')))
 const scene=new T.Scene(),hand=new T.Group(),dailyProp=new T.Group()
 hand.add(dailyProp);dailyProp.position.y=.125
 const a={id:'a'},r={id:'r',x:10,z:5,catalogPlacement:{hx:1,hz:2,height:.8}}
 const view=makeWitness(T,scene,new Map([['a',{hand,dailyProp,dailyKey:'axe'}]]),new Map(),new Map(),()=>2)
 const info=view.read(a,[r],true)
 assert.equal(info.handOffset,.125);assert.equal(info.hand,'axe')
 assert.deepEqual(scene.children[0].box.min.toArray(),[9,2,3])
 r.holder='a';view.read(a,[r],true);assert.equal(scene.children.length,0)
 r.holder=null;view.read(a,[r],true);view.clear();assert.equal(scene.children.length,0)
})
test('liaison de la scène • démarrage, action et fermeture',async()=>{
 const {addStage}=await import('../incarnatio.mjs')
 const {once}=await import('node:events')
 const {setTimeout:delay}=await import('node:timers/promises')
 const all=[]
 let peer,config,active
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.selectedOptions=[];all.push(this)}
  append(n){this.children.push(n)}
  add(n){if(this.value==null)this.value=n.value;this.append(n)}
  replaceChildren(){this.children=[]}
  showModal(){}
  close(){this.onclose()}
  remove(){}
  contentWindow={focus(){},postMessage:(data,target,[p])=>{assert.equal(target,'http://127.0.0.1:8760');config=data;peer=p}}
 }
 const m={id:'props-carrot',sha256:'abc',mode:'portable'}
 const click=label=>all.find(n=>n.textContent===label).onclick()
 try{
  globalThis.document={body:new Element('body'),createElement:n=>new Element(n)}
  globalThis.Option=class{constructor(label,value){this.value=value}}
  globalThis.location={hostname:'127.0.0.1',port:'8780'}
  addStage(document.body,m,new Map([[m.id,m]]),v=>active=v,sha=>sha==='abc'?[{kind:'grasp',position:[1,2,3],yaw:30}]:[])
  click('Lancer la scène jouable')
  all.find(n=>n.tag==='iframe').onload()
  assert.deepEqual(config.items[0].anchors,[{kind:'grasp',position:[1,2,3],yaw:30}])
  assert.equal(config.items[0].id,m.id);assert.equal(active,true)
  const key=JSON.stringify(['resource','catalog_take','catalog-1','Prendre'])
  peer.postMessage({type:'state',actor:'a',mode:'3d',actions:[key],controls:[],view:{body:true}})
  for(let i=0;i<30&&!all.some(n=>n.textContent==='Prendre');i++)await delay(5)
  const next=once(peer,'message',{signal:AbortSignal.timeout(2000)})
  click('Prendre')
  assert.deepEqual((await next)[0],{type:'action',key})
  click('Fermer');assert.equal(active,false)
 }finally{
  peer?.close()
  for(const name of ['document','Option','location'])delete globalThis[name]
 }
})
