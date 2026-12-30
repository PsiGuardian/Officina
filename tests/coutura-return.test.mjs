import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {existsSync,readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gameAssetDescriptor,verifiedAsset} from '../lib/asset-provenance.mjs'
import {looks,dress} from '../lib/vestiarium.mjs'
import {example} from '../lib/coutura-editor.mjs'
import {linkPlayer} from '../lib/coutura-link.mjs'
import {garmentGLB} from '../lib/pannea-glb.mjs'
import {rigId} from '../lib/autonomia.mjs'

const dir=process.env.OFFICINA_ORIGINS
const available=dir&&existsSync(resolve(dir,'src/coutura-ui.js'))
for(const sex of ['F','M'])test('COU-14 · deux fenêtres simulées et transfert UAL '+sex,{skip:!available},async t=>{
 const [G,H,ui,view]=await Promise.all(['garment-presentation','humanitas','coutura-ui','coutura-presentation'].map(n=>import(pathToFileURL(resolve(dir,'src/'+n+'.js')))))
 const read=name=>JSON.parse(readFileSync(resolve(dir,'assets/'+name+'.json')))
 const model=gameAssetDescriptor(read('catalog'),read('GLB_MANIFEST'),rigId(sex))
 const bytes=await verifiedAsset(dir,model)
 const globals=['self','createImageBitmap','window','location']
 const prior=globals.map(k=>Object.getOwnPropertyDescriptor(globalThis,k))
 t.after(()=>globals.forEach((k,i)=>{if(prior[i])Object.defineProperty(globalThis,k,prior[i]);else delete globalThis[k]}))
 globalThis.self=globalThis
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 async function source(){return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene}
 const root=await source()
 G.fitGarmentShells(root,model,{footwear:true})
 G.prepareGarmentLayer(root,model)
 const entry={root,model,outfitMaterials:[]}
 const wearer={id:'a',age:30,sex,species:'human'}
 const world={agents:[wearer]}
 const {createTela}=await import(pathToFileURL(resolve(dir,'src/tela-presentation.js')))
 const actor={kit:dress(await source(),model,{...G,...H,createTela},looks.Quotidien),id:model.id,sex}
 t.after(()=>actor.kit.dispose())
 for(const look of Object.values(looks)){
  actor.kit.apply(look)
  const packet=garmentGLB(actor.kit,actor.id,null,'all',true)
  view.equipCoutura(entry,packet.buffer)
  assert.ok(entry.coutura.meshes.length)
 }
 view.clearCoutura(entry)
 const design=example()
 const badge={...design.pieces[0],layer:1,trim:'none',points:[[98,152],[166,152],[166,214],[98,214]]}
 design.pieces.push(badge)
 design.pieces[0].trim='pocket'
 design.pieces[0].logo=Array(1024).fill(255)
 actor.kit.apply({...looks['Canopée'],coutura:design})
 const origin='http://127.0.0.1:8760'
 let url,receive,ack
 const game={
  open:href=>{url=new URL(href);return popup},
  addEventListener:(name,f)=>{receive=f},
  postMessage:(data,target,transfer)=>{
   assert.equal(target,origin)
   receive({source:popup,origin:url.origin,data:structuredClone(data,{transfer})})
  }
 }
 const popup={opener:game,addEventListener:(name,f)=>{ack=f},
  postMessage:(data,target)=>{
   assert.equal(target,url.origin)
   ack({source:game,origin,data})
  }}
 globalThis.window=game
 globalThis.location=new URL(origin)
 const controls=ui.wardrobeStudio({world:()=>world,current:()=>wearer,renderer:()=>({coutura:(id,bytes)=>view.equipCoutura(entry,bytes)}),notify(){},refresh(){}})
 const items=[]
 controls(items,wearer,model,(_,fn)=>fn,()=>null)
 items[1]()
 globalThis.window=popup
 globalThis.location=url
 const nodes={sex:{},mode:{},sendGame:{},gameInfo:{},toGame:{}}
 linkPlayer({$:k=>nodes[k],read:()=>({actor}),say(){}})
 assert.equal(nodes.sex.value,sex)
 nodes.sendGame.onclick()
 assert.match(nodes.gameInfo.textContent,/Tenue reçue/)
 assert.ok(entry.coutura.motion)
 root.updateMatrixWorld(true)
 entry.coutura.motion.tick(1/60)
 assert.equal(entry.coutura.motion.state.steps,1)
 assert.ok(entry.coutura.motion.state.support.mapped>0)
 assert.ok(entry.coutura.motion.state.surface.tested>0)
 for(const slot of ['custom_0','custom_1','custom_2','arms','legs','lower','top'])assert.ok(root.getObjectByName('COUTURA_'+slot),slot)
 view.clearCoutura(entry)
 assert.equal(root.getObjectByName('COUTURA_custom_0'),undefined)
})
