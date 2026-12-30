import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {assetKey} from '../incarnatio/naturalitas.mjs'
const dir=new URL('../',import.meta.url),assets=JSON.parse(read(new URL('assets.json',dir)))
function load(row){
 const b=Buffer.concat(row.parts.map(p=>read(new URL(p,dir))))
 assert.equal(createHash('sha256').update(b).digest('hex'),row.sha256)
 return JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
}
const master=load(assets[-1])
const joints=d=>d.skins[0].joints.map(j=>d.nodes[j].name)
const face=d=>d.meshes.find(m=>m.name.endsWith('• Visage'))
const vertexCount=(d,m)=>d.accessors[m.primitives[0].attributes.POSITION].count
assert.equal(assets[-1].sha256,'c45f15ece8978cb670b87731ad04e6cb19c67f0bbb496d64f22dc9e10404ae87')
for(let l=0;l<=4;l++){
 const row=assets[assetKey('HUM-002',l)],d=load(row)
 assert.equal(row.masterSha256,assets[-1].sha256)
 assert.equal(d.asset.extras.revision,'IV.12')
 assert.deepEqual(joints(d),joints(master))
 assert(d.materials.find(m=>m.name==='Derme').extras.sculptura===12)
 assert(d.materials.some(m=>m.name.startsWith('Auburn')))
 if(l===0){
  assert.equal(vertexCount(d,face(d)),vertexCount(master,face(master)))
  assert.deepEqual(face(d).extras.targetNames,face(master).extras.targetNames)
 }
 if(l<3)for(const key of ['Smile','Smile_Open','Blink_L','Blink_R'])assert(face(d).extras.targetNames.includes(key))
 console.log(l,row.triangles,row.bytes,face(d)?.extras.targetNames.length??0)
}
