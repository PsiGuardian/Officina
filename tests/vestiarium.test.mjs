import {example} from '../lib/coutura-editor.mjs'
import {garmentGLB} from '../lib/pannea-glb.mjs'
import {panelSVG} from '../lib/pannea.mjs'
import {inspection} from '../lib/draperia.mjs'
import {locateSegments,surfacePair} from '../lib/sartoria-scan.mjs'
import {scanPenetrations} from '../lib/penetratio.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {looks,recipe,dress} from '../lib/vestiarium.mjs'
import {gameAssetDescriptor,verifiedAsset} from '../lib/asset-provenance.mjs'
import {rigId} from '../lib/autonomia.mjs'
const base=process.env.OFFICINA_ORIGINS
test('Recettes portables, validation stricte et filtrage des propriétés',()=>{
 for(const r of Object.values(looks))assert.deepEqual(recipe({...r,unknown:1}),r)
 const {grain,folds,drape,gap,coatFabric,topFabric,lowerFabric,length,ease,...old}=looks.Ville
 assert.deepEqual(recipe(old),looks.Ville)
 for(const x of [{grain:161},{folds:-1},{drape:101},{gap:23},{topFabric:'prototype'},{coatFabric:null},{ease:19},{length:1.2},{ease:null},{lower:'constructor'},{socksColor:'#fff'},{hat:null},{pack:'true'}])assert.throws(()=>recipe({...looks.Ville,...x}))
})
for(const sex of ['F','M'])test('VESTIARIUM · '+sex+' · coupes, poids et poses UAL',{skip:!base},async t=>{
 const dir=resolve(base)
 const read=name=>JSON.parse(readFileSync(resolve(dir,'assets/'+name+'.json')))
 const catalog=read('catalog'),manifest=read('GLB_MANIFEST')
 const [rig,ual,garments,human,corpus]=await Promise.all(['organism-rig','ual-morphology-presentation','garment-presentation','humanitas','corpus-workshop'].map(n=>import(pathToFileURL(resolve(dir,'src/'+n+'.js')))))
 const old=[globalThis.self,globalThis.createImageBitmap]
 globalThis.self=globalThis
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 t.after(()=>{[globalThis.self,globalThis.createImageBitmap]=old})
 async function asset(id){
  const m=gameAssetDescriptor(catalog,manifest,id)
  const bytes=await verifiedAsset(dir,m)
  return [await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,''),m]
 }
 const [glb,m]=await asset(rigId(sex)),[bank,b]=await asset('animations-ual1-standard')
 const root=glb.scene,clips=rig.compatibleClips(root,ual.morphologyBank(glb,bank,m,b))
 const {createTela}=await import(pathToFileURL(resolve(dir,'src/tela-presentation.js')))
 const kit=dress(root,m,{...garments,...human,createTela},looks.Quotidien)
 const mixer=new T.AnimationMixer(root)
 assert.ok(clips.length>=43)
 const sections=kit.form.sections
 kit.apply({...looks.Fjord,bustSize:106,midSize:106,hipSize:106})
 for(const k of ['chest','waist','hips'])assert.ok(kit.form.sections[k].contour>sections[k].contour,k)
 const walk=clips.find(c=>c.name==='Walk_Loop')
 for(const thickness of [0,3]){
  kit.apply({...looks.Fjord,thickness})
  const {mesh,plan}=kit.panels('top')
  assert.equal(plan.panels.length,4)
  assert.ok(plan.seams.length>0)
  assert.match(panelSVG(plan,mesh.geometry),/<svg/)
  const bytes=garmentGLB(kit,m.id,walk,'top')
  const result=await new GLTFLoader().parseAsync(bytes.buffer,'')
  assert.equal(result.animations.length,1)
  const copy=result.scene.getObjectByName('PANNEA_top')
  assert.equal(copy.geometry.attributes.position.count,thickness?mesh.geometry.userData.garment.outerCount*2:mesh.geometry.attributes.position.count)
  const playback=new T.AnimationMixer(result.scene)
  playback.clipAction(result.animations[0]).play()
  mixer.clipAction(walk).reset().play()
  playback.update(.48*walk.duration)
  mixer.update(.48*walk.duration)
  root.updateMatrixWorld(true)
  result.scene.updateMatrixWorld(true)
  for(let i=0;i<mesh.geometry.userData.garment.outerCount;i+=17){
   const point=o=>o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld)
   const gap=point(copy).distanceTo(point(mesh))
   assert.ok(gap<.0001,'écart GLB en m '+gap)
  }
  mixer.stopAllAction()
  root.updateMatrixWorld(true)
 }
 kit.apply(looks.Quotidien)
 const arm=root.getObjectByName('Vestis_tee')
 assert.ok(arm.skeleton===root.getObjectByName('Vestis_crop').skeleton)
 const start=arm.geometry.attributes.position.array.slice()
 const shoe=root.getObjectByName('Vestis_sole')
 const street=shoe.geometry.attributes.position.array.slice()
 kit.apply({...looks.Quotidien,length:9,ease:18})
 assert.notDeepEqual(arm.geometry.attributes.position.array,start)
 kit.apply(looks.Ville)
 assert.ok(surfacePair(root,m.id,'layers'))
 kit.apply(looks.Quotidien)
 assert.equal(surfacePair(root,m.id,'layers'),null)
 assert.deepEqual(arm.geometry.attributes.position.array,start)
 assert.deepEqual(shoe.geometry.attributes.position.array,street)
 const source=surfacePair(root,m.id,'torso')
 assert.equal(source.meshes.length,2)
 assert.equal(root.getObjectByName('Vestis_reference_torso').visible,false)
 const sample={kind:'segment',a:{mesh:source.meshes[0].id,triangle:0}}
 assert.deepEqual(Object.values(locateSegments(source,[sample],kit.measures)),[1])
 const tiles=new Set()
 for(const topFabric of ['cotton','wool','denim','leather']){
  kit.apply({...looks.Quotidien,topFabric})
  const mat=arm.material
  assert.ok(mat.normalMap.name.includes(topFabric))
  assert.equal(mat.roughnessMap.image.width,128)
  assert.notEqual(mat.normalMap.image.data,mat.roughnessMap.image.data)
  tiles.add(mat.normalMap)
 }
 assert.equal(tiles.size,4)
 kit.apply({...looks.Campus,grain:0,folds:0,drape:0})
 const pants=root.getObjectByName('Vestis_crop').parent.children.find(n=>n.visible&&n.geometry?.userData.garment?.slot==='lower')
 assert.equal(pants.material.normalScale.x,0)
 const fold=pants.morphTargetDictionary.flex_calf_l
 assert.ok(Number.isInteger(fold))
 const joint=root.getObjectByName('calf_l'),rest=joint.quaternion.clone()
 joint.rotateX(1.3)
 kit.tick(.25,3,4)
 assert.equal(pants.morphTargetInfluences[fold],0)
 assert.equal(pants.morphTargetInfluences[pants.morphTargetDictionary.cloth_mode_0],0)
 kit.apply(looks.Campus)
 kit.tick(.25,3,4)
 assert.ok(pants.morphTargetInfluences[fold]>.2)
 assert.ok(pants.morphTargetInfluences[pants.morphTargetDictionary.cloth_mode_0]>0)
 joint.quaternion.copy(rest)
 kit.apply(looks.Quotidien)
 const {refs,dims}=kit.form
 const original=refs.torso.geometry.attributes.position.array.slice()
 assert.ok(dims.shoulders>250&&dims.leg>700&&dims.foot>180)
 assert.equal(arm.skeleton,refs.torso.skeleton)
 assert.notEqual(arm.geometry.attributes.position.array.buffer,refs.torso.geometry.attributes.position.array.buffer)
 for(const mode of ['body','solid','overlay','cloth','dressed']){
  inspection(root,mode)
  assert.equal(arm.layers.isEnabled(0),mode!=='body')
  assert.equal(refs.torso.visible,['body','solid','overlay'].includes(mode))
  assert.equal(surfacePair(root,m.id,'torso').meshes.length,2)
 }
 const feetPair=surfacePair(root,m.id,'shoes')
 kit.apply({...looks.Quotidien,edge:4,chest:12,belt:18,sleeve:6,leg:7,shoeFit:8})
 assert.notDeepEqual(arm.geometry.attributes.position.array,start)
 assert.notDeepEqual(surfacePair(root,m.id,'shoes').meshes[0].positions,feetPair.meshes[0].positions)
 assert.deepEqual(refs.torso.geometry.attributes.position.array,original)
 kit.apply(looks.Quotidien)
 assert.deepEqual(arm.geometry.attributes.position.array,start)
 const nodes=[]
 root.traverse(o=>{
  if(o.isMesh)nodes.push(o)
  if(!o.isSkinnedMesh)return
  const g=o.geometry,{skinIndex,skinWeight,position}=g.attributes
  if(g.morphAttributes.normal){
   assert.equal(g.morphAttributes.normal.length,g.morphAttributes.position.length)
   for(const a of g.morphAttributes.normal)assert.ok(a.array.every(Number.isFinite))
  }
  assert.ok([...position.array].every(Number.isFinite))
  for(const i of new Set(g.index.array)){
   let sum=0
   for(let j=0;j<4;j++){
    assert.ok(o.skeleton.bones[skinIndex.getComponent(i,j)])
    sum+=skinWeight.getComponent(i,j)
   }
   assert.ok(Math.abs(sum-1)<.001)
  }
 })
 const skeleton=root.getObjectByName('Head')
 assert.equal(root.getObjectByName('Vestis_cap').parent,skeleton)
 const body=corpus.createCorpus(root)
 let frames=0,witnesses=0
 const v=new T.Vector3()
 const samples={...looks,Gilet:{...looks.Quotidien,coutura:example()}}
 for(const [name,r] of Object.entries(samples)){
  kit.apply(r)
  assert.deepEqual(kit.read(),r)
  if(name==='Gilet'){
   const report=kit.coutura()
   assert.equal(report.stitches,68)
   assert.ok(report.gap<.0001)
   const exported=garmentGLB(kit,m.id,walk,'all',true)
   const loaded=await new GLTFLoader().parseAsync(exported.buffer,'')
   for(const name of ['custom_0','custom_1','top','lower','arms'])assert.ok(loaded.scene.getObjectByName('PANNEA_'+name)?.isSkinnedMesh)
   t.diagnostic(JSON.stringify({sex,report,bytes:exported.length}))
  }
  assert.equal(arm.visible,r.top==='tee'&&!['zip','coat'].includes(r.jacket))
  if(r.shoes!=='none'){
   assert.ok(shoe.geometry.index.count>500)
   const {skinWeight:w,skinIndex:j}=shoe.geometry.attributes
   for(let i=0;i<w.count;i++){
    assert.ok(Math.abs(w.getX(i)+w.getY(i)-1)<1e-5)
    assert.match(shoe.skeleton.bones[j.getY(i)].name,/^ball_/)
   }
  }
  assert.equal(root.getObjectByName('Vestis_sole').visible,r.shoes!=='none')
  assert.equal(root.getObjectByName('Vestis_pack').visible,r.pack)
  for(const clip of clips){
   mixer.stopAllAction()
   const action=mixer.clipAction(clip).reset().play()
   for(const phase of [.05,.48,.9]){
    action.time=phase*clip.duration
    mixer.update(0);kit.tick(1/30,2,1);root.updateMatrixWorld(true)
    root.traverseVisible(o=>{
     if(!o.isMesh)return
     if(!o.isSkinnedMesh){assert.ok(o.matrixWorld.elements.every(Number.isFinite));return}
     const index=o.geometry.index
     for(let j=0;j<index.count;j+=Math.ceil(index.count/13)){
      o.localToWorld(o.getVertexPosition(index.getX(j),v))
      assert.ok(v.length()<12,name+' · '+clip.name+' · '+o.name)
      witnesses++
     }
    })
    if(process.env.SARTORIA_SCAN==='1'&&phase===.48&&(
     name==='Athlétisme'&&clip.name==='Walk_Loop'||name==='Ville'&&clip.name==='Sitting_Idle_Loop'||name==='Bord de mer'&&clip.name==='Crouch_Idle_Loop')){
     for(const zone of ['upper','waist','layers','legs','socks',...(name==='Athlétisme'?['torso','thighs']:[])]){
      const pair=surfacePair(root,m.id,zone)
      if(!pair)continue
      const {segment,point,sharedEdge,coplanar,lengthM}=scanPenetrations(pair).summary[0]
      t.diagnostic(JSON.stringify({sex,name,clip:clip.name,phase,zone,segment,point,sharedEdge,coplanar,lengthM}))
     }
    }
    if(name==='Gilet'&&clip.name==='Walk_Loop'&&phase===.48){
     const result=scanPenetrations(surfacePair(root,m.id,'custom')).summary[0]
     assert.ok(result.available&&Number.isFinite(result.lengthM))
     t.diagnostic(JSON.stringify({sex,name,segment:result.segment,lengthM:result.lengthM}))
    }
    if(name==='Athlétisme'&&clip.name==='Walk_Loop'&&phase===.48){
     for(const zone of ['waist','legs','socks']){
      const result=scanPenetrations(surfacePair(root,m.id,zone)).summary[0]
      assert.ok(result.available)
      assert.ok(result.segment<30,zone+' · '+result.segment)
     }
    }
    frames++
   }
  }
 }
 mixer.stopAllAction()
 const roll=clips.find(c=>c.name==='Roll')
 mixer.clipAction(roll).reset().play()
 mixer.update(roll.duration*.48)
 const lengths=[]
 for(const compression of [0,100]){
  kit.apply({...looks['Athlétisme'],compression})
  kit.tick(.9,0,0)
  const {segment,lengthM}=scanPenetrations(surfacePair(root,m.id,'waist')).summary[0]
  lengths.push(lengthM)
  t.diagnostic(JSON.stringify({sex,clip:'Roll',compression,segment,lengthM}))
 }
 assert.ok(lengths[1]<lengths[0])
 assert.deepEqual(refs.torso.geometry.attributes.position.array,original)
 assert.ok(body.hand!==null&&body.palm(1).toArray().every(Number.isFinite))
 const after=[]
 root.traverse(o=>{if(o.isMesh)after.push(o)})
 assert.equal(after.length,nodes.length)
 t.diagnostic(JSON.stringify({sex,clips:clips.length,looks:Object.keys(samples).length,frames,witnesses}))
 if(process.env.DRAPERIA_BENCH==='1'){
  kit.apply(looks.Ville)
  mixer.stopAllAction()
  mixer.clipAction(clips.find(c=>c.name==='Walk_Loop')).reset().play()
  const times=[],buffers=new Set()
  for(let i=0;i<720;i++){
   mixer.update(1/60)
   const start=performance.now()
   kit.tick(1/60,1.5,1.8)
   if(i>=120)times.push(performance.now()-start)
  }
  root.traverse(o=>{
   if(o.userData.form)for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])buffers.add(a.array.buffer)
   for(const a of Object.values(o.geometry?.morphAttributes??{}).flat())if(a.name.startsWith('draperia_'))buffers.add(a.array.buffer)
  })
  times.sort((a,b)=>a-b)
  t.diagnostic(JSON.stringify({sex,tickP95ms:times[569],referenceAndFoldBytes:[...buffers].reduce((n,b)=>n+b.byteLength,0)}))
 }
 kit.dispose()
})
