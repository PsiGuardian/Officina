import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3} from 'three'
import {bindCorpus,defaults,digits,massTable} from '../humanum/corpus.mjs'
const read=name=>fs.readFileSync(new URL('../humanum/Humanum-'+name,import.meta.url))
const {profiles}=JSON.parse(read('Morphologie.json'))
for(const [sex,p] of Object.entries(profiles)){
 const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(read(sex+'.glb')).buffer,'')
 const model=bindCorpus(scene,animations[0])
 const at=k=>scene.getObjectByName(k).getWorldPosition(new Vector3())
 const matrices=()=>{const a=[];scene.traverse(o=>{if(o.isBone)a.push(...o.matrixWorld.elements)});return a}
 test(sex+' · repères et conservation de la masse',()=>{
  model.apply(defaults())
  for(const [a,b,k] of [['eye_l','eye_r','eyes'],['upperarm_l','upperarm_r','upperarmSpan'],['thigh_l','thigh_r','thighSpan']]){
   assert.ok(Math.abs(at(a).distanceTo(at(b))-p.measuresM[k])<.0001)
  }
  for(const mass of [45,70,120]){
   const rows=massTable(p,mass)
   assert.equal(rows.length,14)
   for(const r of rows)assert.ok(scene.getObjectByName(r.anchor).isBone&&r.kg>0)
   assert.ok(Math.abs(rows.reduce((a,r)=>a+r.kg,0)-mass)<1e-8)
  }
  assert.throws(()=>massTable(p,NaN))
 })
 test(sex+' · repères distaux et sections',()=>{
  model.apply(defaults())
  const probes=model.extremities(p)
  assert.equal(probes.size,58)
  for(const [bone,tip] of probes){
   const row=JSON.parse(read('Squelette.json')).rigs[sex].find(r=>r.id===bone)
   assert.ok(tip().distanceTo(new Vector3(...row.tail))<.0001)
  }
  for(const section of Object.values(p.sectionsM))assert.ok(section.width>0&&section.depth>0)
  const gap=()=>probes.get('thumb_03_l')().distanceTo(probes.get('index_03_l')())
  const initial=gap()
  model.apply({...defaults(),l:[1,1,1,1,1]})
  console.log(sex,'pince (m)',initial,gap())
  assert.ok(gap()<initial)
 })
 test(sex+' · indépendance des dix doigts',()=>{
  for(const side of ['l','r'])for(const [i,digit] of digits.entries()){
   const pose=defaults()
   model.apply(pose)
   const tip=digit+'_03_'+side
   const other=digit+'_03_'+(side==='l'?'r':'l')
   const a=at(tip),b=at(other),c=at(digits[(i+1)%5]+'_03_'+side)
   pose[side][i]=1;model.apply(pose)
   assert.ok(at(tip).distanceTo(a)>.007,tip)
   assert.ok(at(other).distanceTo(b)<1e-7)
   assert.ok(at(digits[(i+1)%5]+'_03_'+side).distanceTo(c)<1e-7)
  }
 })
 test(sex+' · inspection, extrêmes et retour sans dérive',()=>{
  const pose=defaults()
  model.apply(pose)
  const rest=matrices()
  const actions={head:'neck_03',gaze:'eye_l',jaw:'jaw',back:'spine_03',breath:'spine_04',hips:'pelvis',shoulder:'clavicle_r',elbow:'lowerarm_l',knee:'calf_r',toes:'toe1-1_l'}
  for(const [key,name] of Object.entries(actions)){
   model.apply(defaults())
   const bone=scene.getObjectByName(name),initial=bone.matrix.clone()
   model.apply({...defaults(),[key]:1})
   assert.ok(!initial.equals(bone.matrix),key)
  }
  for(let i=0;i<60;i++){
   for(const k of Object.keys(pose))if(!Array.isArray(pose[k]))pose[k]=Math.cos(i)
   model.apply(pose)
   assert.ok(matrices().every(Number.isFinite))
  }
  for(const name of ['all','face','torso','feet','l','r']){
   const [center,r]=model.view(name)
   assert.ok(Number.isFinite(center.length())&&r>0)
  }
  model.apply(defaults())
  assert.deepEqual(rest,matrices())
 })
 test(sex+' · variations de surface et peau',()=>{
  model.apply({...defaults(),muscle:1,volume:1})
  const max=[0,0]
  scene.traverse(m=>{
   if(!m.isSkinnedMesh)return
   const {geometry:g}=m
   const tint=g.getAttribute('color')
   if(m.material.name==='Derme')assert.ok(tint)
   for(const [j,attr] of g.morphAttributes.position.entries()){
    assert.equal(m.morphTargetInfluences[j],.68)
    for(const a of attr.array)max[j]=Math.max(Math.abs(a),max[j])
   }
   for(let i=0;i<g.attributes.position.count;i++){
    const v=m.getVertexPosition(i,new Vector3())
    assert.ok(Number.isFinite(v.length()))
   }
  })
  assert.ok(max.every(n=>n>.005&&n<.06),max.join('/'))
  model.apply(defaults())
 })
}
