import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validate,sample} from '../lib/coutura-cut.mjs'
import {subdivide,cut,example,patternSVG,editor} from '../lib/coutura-editor.mjs'

test('COU · subdivision exacte de Bézier et réindexation d’une couture inversée',()=>{
 const d=example()
 const points=structuredClone(d.pieces[0].points)
 subdivide(d,0,2)
 validate(d)
 assert.deepEqual(sample(d.pieces[0].points,2,.5),sample(points,2,.25))
 assert.deepEqual(sample(d.pieces[0].points,3,.5),sample(points,2,.75))
 const s=d.seams.find(row=>row[1]===4)
 s[4]=true
 subdivide(d,1,3)
 validate(d)
 assert.deepEqual(d.seams.slice(-2),[[1,3,0,5,true],[1,4,0,4,true]])
})

test('COU · découpe en deux panneaux sans perdre les attaches',()=>{
 const d=example()
 assert.throws(()=>cut(d,0,1,2))
 cut(d,0,0,5)
 validate(d)
 assert.equal(d.pieces.length,3)
 assert.deepEqual(d.seams.map(s=>s.slice(0,2)),[[0,1],[0,3],[2,0],[2,2]])
 const svg=patternSVG(d)
 assert.match(svg,/S4/)
 assert.doesNotMatch(svg,/undefined|NaN/)
})

test('COU · dessin, couture entre panneaux et annulation',t=>{
 const nodes=new Map()
 class Element{
  constructor(dataset={}){this.dataset=dataset;this.classList={remove(){}}}
  setPointerCapture(){}
  replaceChildren(){}
  setAttribute(){}
  getScreenCTM(){return {inverse:()=>({})}}
  querySelector(key){return nodes.get(key)}
  querySelectorAll(){return modes}
  set innerHTML(html){
   for(const [,key,value] of html.matchAll(/data-(box|act)="([^"]+)"/g))nodes.set('[data-'+key+'="'+value+'"]',new Element())
  }
 }
 const modes=['move','split','cut','sew'].map(mode=>new Element({mode}))
 const globals={Option:class{},DOMPoint:class{constructor(x,y){this.x=x;this.y=y}matrixTransform(){return this}}}
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
 }
 const container=new Element()
 let d=null
 const refresh=editor(container,{read:()=>d,apply:next=>{d=next&&validate(next);refresh()},say:msg=>assert.fail(msg)})
 const act=k=>container.querySelector('[data-act="'+k+'"]').onclick()
 const box=k=>container.querySelector('[data-box="'+k+'"]')
 const press=(clientX,clientY,dataset)=>box('stage').onpointerdown({button:0,target:{dataset},clientX,clientY})
 nodes.set('input',{checked:true})
 act('new')
 for(const [x,y] of [[30,70],[250,70],[250,430],[30,430]])press(x,y,{})
 act('finish')
 assert.equal(d.pieces.length,1)
 for(const [dataset,x,y] of [[{vertex:'0'},40,75],[{control:'0'},150,33]]){
  const stage=box('stage')
  stage.onpointerdown({button:0,target:{dataset},pointerId:1})
  stage.onpointermove({clientX:x,clientY:y,pointerId:1})
  stage.onpointerup({type:'pointerup',pointerId:1})
 }
 assert.deepEqual(d.pieces[0].points[0],[40,75,150,33])
 const stage=box('stage')
 stage.onpointerdown({button:0,target:{dataset:{panel:'1'}},pointerId:2,clientX:60,clientY:120})
 stage.onpointermove({clientX:110,clientY:150,pointerId:2})
 stage.onpointerup({type:'pointerup',pointerId:2})
 assert.deepEqual(d.pieces[0].points[0],[90,105,200,63])
 act('undo')
 act('mirror')
 assert.deepEqual(d.pieces[1].points[0],[460,75,350,33])
 modes[3].onclick()
 press(0,0,{edge:'1'})
 box('list').value='0'
 box('list').onchange()
 press(0,0,{edge:'1'})
 assert.equal(d.seams.length,1)
 press(0,0,{edge:'1'})
 assert.equal(d.seams.length,0)
 act('undo')
 assert.equal(d.seams.length,1)
 act('drop')
 assert.equal(d.seams.length,0)
 act('drop')
 assert.equal(d,null)
 act('undo')
 assert.equal(d.pieces.length,1)
 act('drop')
 act('sleeves')
 act('trousers')
 assert.deepEqual(d.pieces.map(p=>p.zone),['arm_l','arm_l','arm_r','arm_r','leg_l','leg_l','leg_r','leg_r'])
 assert.equal(d.seams.length,10)
 act('undo')
 assert.equal(d.pieces.length,4)
 act('example')
 act('sleeves')
 act('trousers')
 assert.equal(d.pieces.length,10)
 assert.equal(d.seams.length,14)
})
