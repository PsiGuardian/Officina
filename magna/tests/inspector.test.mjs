import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {Scene,PerspectiveCamera} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {inspector} from '../inspector.mjs'
const read=p=>fs.readFile(new URL('../'+p,import.meta.url))
const loadAsync=async p=>new GLTFLoader().parseAsync(Uint8Array.from(await read(p)).buffer,'')
test('atelier · changements rapides, recherche, isolement, superposition et restauration',async t=>{
 const nodes=new Map()
 const el=id=>{
  if(!nodes.has(id))nodes.set(id,{value:'',checked:false,replaceChildren(...children){this.children=children;this.value=children[0]?.value??''}})
  return nodes.get(id)
 }
 const prev=[globalThis.document,globalThis.Option,globalThis.fetch]
 t.after(()=>{[globalThis.document,globalThis.Option,globalThis.fetch]=prev})
 globalThis.document={getElementById:el,createElement:()=>({})}
 globalThis.Option=class {constructor(label,value){this.label=label;this.value=value}}
 globalThis.fetch=async p=>({ok:true,json:async()=>JSON.parse(await read(p))})
 const scene=new Scene()
 const actors=await Promise.all(['Masculin','Feminin'].map(async sex=>({sex,root:(await loadAsync('humanum/Humanum-'+sex+'.glb')).scene})))
 const meshes=[]
 actors[1].root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
 const saved=meshes.map(o=>o.material)
 let active=actors[0]
 const ui=inspector({scene,loader:{loadAsync},camera:new PerspectiveCamera(),canvas:{addEventListener(){}},current:()=>active,draw(){},reframe(){}})
 el('layer').value='ossa'
 const first=ui.load()
 ui.hide(active);active=actors[1]
 await Promise.all([first,ui.load()])
 assert.ok(!actors[0].ossa.group.visible&&actors[1].ossa.group.visible)
 assert.equal(el('catalog').children.length,206)
 el('find').value='femur';el('find').oninput()
 assert.equal(el('catalog').children.length,2)
 assert.ok(el('neighbors').children.length>0)
 el('shell').checked=true;el('shell').onchange()
 assert.ok(meshes.every(o=>o.visible&&o.material.transparent))
 el('isolate').checked=true;el('isolate').onchange()
 assert.ok(ui.view()[1]>0&&meshes.every(o=>!o.visible))
 el('neighbors').children[0].onclick()
 assert.equal(el('catalog').children.length,206)
 el('layer').value='body';await ui.load()
 assert.ok(meshes.every((o,i)=>o.visible&&o.material===saved[i]))
 assert.ok(!active.ossa.group.visible)
})
