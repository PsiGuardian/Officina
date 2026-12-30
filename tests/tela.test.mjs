import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {chart,validate,stitches} from '../lib/coutura-cut.mjs'
import {example} from '../lib/coutura-editor.mjs'
import {pairOfLimbs} from '../lib/tela-limbs.mjs'
import {heat,snapshot} from '../lib/adhaesio.mjs'
import {surfacePair} from '../lib/sartoria-scan.mjs'
import {dress,looks} from '../lib/vestiarium.mjs'
import {garmentGLB} from '../lib/pannea-glb.mjs'
import {gameAssetDescriptor,verifiedAsset} from '../lib/asset-provenance.mjs'
import {rigId} from '../lib/autonomia.mjs'

test('TEL-01/02 · densité, contours cousus et provenance',()=>{
 for(const row of file(new URL('../vendor/TELA.sha256',import.meta.url),'utf8').trim().split('\n')){
  const [sha,path]=row.split('  ')
  assert.equal(createHash('sha256').update(file(new URL('../'+path,import.meta.url))).digest('hex'),sha)
 }
 let total=0,border=0
 for(const panel of example().pieces){
  const {vertices,triangles}=chart(panel)
  total+=vertices.length
  border+=panel.points.length*stitches
  for(let i=0;i<panel.points.length;i++)assert.deepEqual(vertices[i*stitches],panel.points[i].slice(0,2))
  assert.equal(triangles.length,3*(2*vertices.length-2-panel.points.length*stitches))
 }
 assert.equal(border,256)
 assert.ok(total<4414/3)
})
test('TEL-13 · coutures de la fourche et patrons libres des membres',()=>{
 for(const kind of ['arm','leg']){
  const d=pairOfLimbs(kind)
  assert.equal(d.seams.length,kind==='arm'?4:6)
  d.pieces[0].points[0][0]=25
  assert.deepEqual(validate(d),d)
  d.pieces[0].zone='unknown'
  assert.throws(()=>validate(d),/Zone/)
 }
})
const dir=process.env.OFFICINA_ORIGINS
for(const sex of ['F','M'])test('TEL-03 à 15 · marche, flexion, transfert et repos UAL '+sex,{skip:!dir},async t=>{
 const [G,H,rig,ual,{createTela},view]=await Promise.all(['garment-presentation','humanitas','organism-rig','ual-morphology-presentation','tela-presentation','coutura-presentation'].map(n=>import(pathToFileURL(resolve(dir,'src/'+n+'.js')))))
 const read=name=>JSON.parse(file(resolve(dir,'assets/'+name+'.json')))
 const catalog=read('catalog'),manifest=read('GLB_MANIFEST')
 const old=[globalThis.self,globalThis.createImageBitmap]
 t.after(()=>{[globalThis.self,globalThis.createImageBitmap]=old})
 globalThis.self=globalThis
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 async function get(id){
  const model=gameAssetDescriptor(catalog,manifest,id)
  const bytes=await verifiedAsset(dir,model)
  return [await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,''),model]
 }
 const [glb,m]=await get(rigId(sex)),[bank,b]=await get('animations-ual1-standard')
 const root=glb.scene,clips=rig.compatibleClips(root,ual.morphologyBank(glb,bank,m,b))
 const kit=dress(root,m,{...G,...H,createTela},looks.Quotidien)
 t.after(()=>kit.dispose())
 const mixer=new T.AnimationMixer(root)
 for(const design of [example(),pairOfLimbs('arm'),pairOfLimbs('leg')]){
  kit.apply({...looks.Quotidien,coutura:design})
  const state=kit.dynamics(),rows=kit.exportables().filter(x=>x.slot.startsWith('custom_'))
  const template=kit.tela()
  assert.equal(state.count,kit.coutura().vertices)
  assert.ok(state.support.mapped>.85*state.count&&state.support.faces>0)
  assert.equal(state.support.limited,false)
  assert.ok(kit.coutura().gap<.0001)
  const broken=structuredClone(template)
  broken.seams[0]=state.count
  assert.throws(()=>createTela(rows,broken),/incompatible/)
  const times=[]
  let peak=0,gap=0,strain=0,residual=0
  for(const name of ['Walk_Loop','Crouch_Idle_Loop','Roll']){
   const clip=clips.find(c=>c.name===name)
   mixer.stopAllAction()
   mixer.clipAction(clip).reset().play()
   kit.tick(.25)
   for(let i=0;i<36;i++){
    mixer.update(1/60)
    kit.tick(1/60)
    assert.equal(state.error,undefined)
    assert.equal(state.truncated,false)
    peak=Math.max(peak,state.peak)
    gap=Math.max(gap,state.maxGap)
    strain=Math.max(strain,state.maxStrain)
    residual=Math.max(residual,state.maxPenetration)
    if(i>=8)times.push(state.cpuMs)
   }
  }
  assert.equal(state.steps,108)
  assert.ok(peak>.0001&&peak<.0261)
  assert.ok(gap<1e-6)
  assert.ok(Number.isFinite(strain+residual))
  const g=rows[0].mesh.geometry
  const posed=g.attributes.position.array.slice()
  assert.notDeepEqual(posed,g.userData.telaRest.array)
  kit.tick(0)
  assert.deepEqual(g.attributes.position.array,posed)
  assert.ok(Number.isFinite(snapshot(state).maxStretch))
  const original=g.attributes.color.array.slice()
  const before=garmentGLB(kit,m.id,null,'all',true)
  for(const field of ['strain','compression','penetration','fold']){
   assert.match(heat(kit,field),/pièce/)
   assert.notDeepEqual(g.attributes.color.array,original)
  }
  const packet=garmentGLB(kit,m.id,null,'all',true)
  assert.deepEqual(packet,before)
  heat(kit,'')
  assert.deepEqual(g.attributes.color.array,original)
  const decoded=view.decodeCoutura(packet.buffer,m.id,rows[0].mesh.skeleton)
  assert.deepEqual(decoded.tela,template)
  assert.deepEqual(decoded.parts[0].points,g.userData.telaRest.array)
  kit.simulate(false)
  kit.tick(1/60)
  assert.deepEqual(g.attributes.position.array,g.userData.telaRest.array)
  assert.equal(state.steps,108)
  kit.simulate(true)
  kit.tick(1/60)
  assert.equal(state.steps,109)
  const zone=template.panels[0].zone
  if(zone!=='torso')assert.ok(surfacePair(root,m.id,zone==='arm_l'?'freeArms':'freeLegs'))
  times.sort((a,b)=>a-b)
  t.diagnostic(JSON.stringify({sex,zone:template.panels[0].zone,n:state.count,peak,gap,strain,residual,median:times[42],p95:times[79]}))
 }
 // A single ten-piece rig must retain animated contacts across the
 // whole bank, including pauses, without doing work at display frequency.
 const full=example()
 for(const kind of ['arm','leg']){
  const pair=pairOfLimbs(kind),base=full.pieces.length
  full.pieces.push(...pair.pieces)
  for(const [a,i,b,j,r] of pair.seams)full.seams.push([base+a,i,base+b,j,r])
 }
 full.pieces[0].layer=full.pieces[1].layer=1
 kit.apply({...looks.Quotidien,coutura:full})
 assert.ok(surfacePair(root,m.id,'freeLayers'))
 const state=kit.dynamics()
 let maxStretch=0,fold=0,bodies=0,within=0,between=0,swept=0,budget=0,maxResidual=0
 let maxGap=0,peak=0,pairs=0,saturated=0,maxStrain=0,maxPenetration=0
 for(const clip of clips){
  mixer.stopAllAction()
  const action=mixer.clipAction(clip).reset().play()
  action.time=clip.duration*.4
  kit.tick(.25)
  for(let n=0;n<12;n++){
   mixer.update(1/60)
   kit.tick(1/60)
   if(n%2===0)continue
   assert.equal(state.error,undefined)
   maxGap=Math.max(maxGap,state.maxGap)
   peak=Math.max(peak,state.peak)
   maxStrain=Math.max(maxStrain,state.maxStrain)
   maxPenetration=Math.max(maxPenetration,state.maxPenetration)
   const s=snapshot(state)
   maxStretch=Math.max(maxStretch,s.maxStretch)
   maxResidual=Math.max(maxResidual,s.residual)
   fold=Math.max(fold,s.maxFold)
   bodies+=s.body;within+=s.self;between+=s.layers;swept+=s.crossings
   budget+=Number(s.limited)
   pairs+=state.pairs
   if(state.truncated)saturated++
  }
 }
 assert.equal(state.steps,clips.length*6)
 assert.ok(pairs>0&&peak<.0261)
 assert.ok(fold>0&&bodies>0&&within>0&&between>0&&swept>0)
 // Regression guardrails on these UAL clips. The 22% projection target
 // is still exceeded when the skin envelope or the pins take priority.
 assert.ok(maxGap<1e-6&&maxStretch<1.7)
 assert.ok(maxResidual<.1&&fold<=.004001)
 assert.equal(saturated,0)
 assert.ok(budget<=state.steps*.05)
 t.diagnostic(JSON.stringify({sex,bodies,within,between,swept,fold,peak,maxStretch,maxResidual,budget}))
 assert.ok(Number.isFinite(maxGap+maxStrain+maxPenetration))
 t.diagnostic(JSON.stringify({sex,panels:full.pieces.length,n:state.count,clips:clips.length,steps:state.steps,pairs,saturated,peak,maxGap,maxStrain,maxPenetration}))
})
