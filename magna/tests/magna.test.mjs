import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {start,step} from '../pugilatus/ground.mjs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Vector3} from 'three'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url))
const json=p=>JSON.parse(read(p+'.json'))
const data=json('pugilatus/Pugilatus-Registre')
test('intégrité du registre',()=>{
 for(const [list,size] of [[data.positions,46],[data.disciplines,20],[data.techniques,data.techniques.length],[json('humanum/Humanum-Anatomie').bones,206]]){
   assert.equal(new Set(list.map(x=>x.id)).size,size)
 }
 assert.equal(data.techniques.filter(x=>x.id.startsWith('EVA-')).length,25)
 for(const t of data.transitions)for(const id of [t.origin,t.target])assert.ok(data.positions.some(p=>p.id===id))
 for(const t of data.techniques)for(const d of t.disciplines)assert.ok(data.disciplines.some(p=>p.id===d))
})
for(const position of ['SOL-19','SOL-03'])for(const side of ['L','R']){
 test(position+' '+side,()=>{
  const move=(s,action,actor='A',hand=side)=>step(s,{action,actor,side:hand})
  const base=Object.freeze(start(position))
  const grip=move(base,'take'), other=side==='L'?'R':'L'
  assert.equal(move(base,'begin'),base)
  assert.equal(move(grip,'take','B',other),grip)
  assert.equal(move(grip,'release','B',other),grip)
  const pending=Object.freeze(move(grip,'begin'))
  assert.equal(pending.pending,side)
  for(const s of [move(pending,'take','B'),move(pending,'take','A',other),...['support','contact','release','cancel'].map(a=>move(pending,a))]){
    assert.equal(s.pending,null)
    assert.equal(move(s,'finish').position,position)
  }
  const end=move(pending,'finish')
  assert.equal(end.position,data.transitions.find(t=>t.origin===position&&t.level==='Prototype').target)
  assert.equal(move(end,'finish'),end)
 })
}
for(const sex of ['Masculin','Feminin'])test(sex,async()=>{
 const b=read('humanum/Humanum-'+sex+'.glb')
 const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'')
 const rig=json('humanum/Humanum-Squelette').rigs[sex]
 assert.equal(rig.length,163)
 for(const r of rig){
  const bone=scene.getObjectByName(r.id)
  assert.ok(bone?.isBone,r.id)
  if(r.parent)assert.equal(bone.parent.name,r.parent)
 }
 for(const c of json('humanum/Humanum-Collisions').profiles[sex]){
  for(const k of [c.fromBone,c.toBone])assert.ok(scene.getObjectByName(k)?.isBone,k)
  assert.ok(c.radius>0)
 }
 let verts=0
 scene.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {skinWeight:w,skinIndex:j}=m.geometry.attributes
  verts+=w.count
  for(let i=0;i<w.count;i++){
   let total=0
   for(let k=0;k<4;k++){
    const v=w.array[4*i+k]
    assert.ok(v>=0&&j.array[4*i+k]<m.skeleton.bones.length)
    total+=v
   }
   assert.ok(Math.abs(total-1)<1e-4)
  }
 })
 assert.ok(verts>0)
 const mixer=new AnimationMixer(scene)
 mixer.clipAction(animations[0]).play()
 const sample=()=>{
   scene.updateMatrixWorld(true)
   return rig.flatMap(r=>scene.getObjectByName(r.id).matrixWorld.toArray())
 }
 const rest=sample()
 let changes=0
 for(let i=1;i<=16;i++){
   mixer.setTime(animations[0].duration*i/16)
   const pose=sample()
   assert.ok(pose.every(Number.isFinite))
   changes+=Number(pose.some((v,i)=>Math.abs(v-rest[i])>.001))
 }
 assert.ok(changes>0)
 console.log(sex,verts,animations[0].name,changes)
})
