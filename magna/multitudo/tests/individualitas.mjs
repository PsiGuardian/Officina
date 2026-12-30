import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {assetKey,ids} from '../incarnatio/naturalitas.mjs'
const base=new URL('../',import.meta.url)
const manifest=JSON.parse(read(new URL('assets.json',base)))
const unique=new Set()
assert.throws(()=>assetKey('HUM-009',1))
assert.throws(()=>assetKey(ids[1],5))
for(const id of ids){
 let previous=Infinity
 for(let level=0;level<=4;level++){
  const row=manifest[assetKey(id,level)]
  const data=Buffer.concat(row.parts.map(p=>read(new URL(p,base))))
  assert.equal(data.length,row.bytes)
  assert.equal(createHash('sha256').update(data).digest('hex'),row.sha256)
  unique.add(row.sha256)
  assert.equal(data.toString('ascii',0,4),'glTF')
  assert.equal(data.readUInt32LE(8),data.length)
  const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  if(id!=='HUM-005'){
   assert.equal(gltf.asset.extras.identity,id)
   assert.equal(gltf.asset.extras.revision,'V.1')
   assert(gltf.materials.some(m=>m.name==='Derme'&&m.extras.genesis===1))
   assert.match(row.baseSha256,/^[a-f0-9]{64}$/)
   assert.equal(gltf.asset.extras.lod,level)
   assert(gltf.materials.some(m=>m.name==='Derme'&&m.extras.templateScale>0))
   if(Number(id.at(-1))%2===0)assert(!gltf.meshes.some(m=>/^(Barbe|Moustache)/.test(m.name)))
  }
  const bones=gltf.skins[0].joints.map(j=>gltf.nodes[j].name)
  assert.equal(bones.filter(n=>/^(thumb|index|middle|ring|pinky)_0[123]_[lr]$/.test(n)).length,30)
  const triangles=gltf.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+gltf.accessors[p.indices].count/3,0)
  assert(triangles>0&&triangles<previous)
  previous=triangles
  console.log(id,level,triangles,bones.length)
 }
}
assert.equal(unique.size,40)
