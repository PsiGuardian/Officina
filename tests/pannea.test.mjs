import test from 'node:test'
import assert from 'node:assert/strict'
import {grades,standard} from '../lib/pannea.mjs'
import {looks,recipe} from '../lib/vestiarium.mjs'

test('PANNEA · migration des recettes et bornes de chaque mesure',()=>{
 const legacy={...looks.Quotidien}
 for(const k of Object.keys(standard))delete legacy[k]
 assert.deepEqual(recipe(legacy),looks.Quotidien)
 for(const [k,[,lo,hi]] of Object.entries(grades)){
  for(const n of [lo,hi])assert.equal(recipe({...legacy,[k]:n})[k],n)
  for(const n of [null,NaN,Infinity,lo-1,hi+1])assert.throws(()=>recipe({...legacy,[k]:n}))
 }
})

import {studioUI} from '../lib/pannea-ui.mjs'
test('PANNEA · glisser, sauvegarder, réessayer et supprimer en vue joueur',t=>{
 const nodes=new Map(),storage=new Map()
 const group={}
 const $=key=>{
  if(!nodes.has(key))nodes.set(key,{
   value:'',parentElement:{querySelector:()=>({focus(){}})},
   querySelectorAll:()=>[group],setPointerCapture(){},
   replaceChildren(...opts){this.options=opts},
   get selectedOptions(){return [this.options[this.selectedIndex]]}
  })
  return nodes.get(key)
 }
 const globals={
  location:{search:'?joueur=1'},document:{body:{classList:{toggle:(k,on)=>assert.ok(on)}}},
  Option:class{constructor(text){this.text=text}},confirm:()=>true,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}
 }
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
 }
 const section={contour:800}
 const plan={panels:[{name:'front',title:'Devant',faces:[],outline:[]}],seams:[]}
 const actor={kit:{form:{sections:{chest:section,waist:section,hips:section}},panels:()=>({plan,mesh:{geometry:{attributes:{}}}})}}
 let look=looks.Fjord
 $('part').value='top';$('draft').open=true
 studioUI({$,read:()=>({look,actor}),change:r=>{look=recipe(r)}})()
 group.onpointerdown({button:0,pointerId:1,clientY:20})
 $('paper').onpointermove({pointerId:1,clientY:60})
 $('paper').onpointerup({pointerId:1})
 assert.equal(look.frontDrop,20)
 $('designName').value='Sortie'
 $('keep').onclick()
 look=looks.Ville
 $('wear').onclick()
 assert.equal(look.frontDrop,20)
 $('forget').onclick()
 assert.ok($('wear').disabled)
})
