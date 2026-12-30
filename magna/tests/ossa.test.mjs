import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3,Raycaster,Box3} from 'three'
import {bindOssa} from '../humanum/ossa.mjs'
import {bindCorpus,defaults} from '../humanum/corpus.mjs'
const read=p=>fs.readFileSync(new URL('../humanum/'+p,import.meta.url))
const json=p=>JSON.parse(read(p+'.json'))
const glb=p=>new GLTFLoader().parseAsync(Uint8Array.from(read(p+'.glb')).buffer,'')
const atlas=json('Humanum-Anatomie'),graph=json('ossa/Relations')
test('206 repères identifiés, 348 relations sans répétition',()=>{
 const ids=new Map(atlas.bones.map(b=>[b.id,b]))
 assert.equal(ids.size,206)
 const links=new Set()
 for(const {a,b} of graph.edges){
  assert.notEqual(a,b);assert.ok(ids.get(a).related.includes(b)&&ids.get(b).related.includes(a))
  links.add([a,b].sort().join('/'))
 }
 assert.equal(links.size,graph.edges.length)
 assert.equal(links.size,348)
 for(const b of ids.values())assert.ok(b.latin&&b.name&&b.related.length)
})
for(const sex of ['Masculin','Feminin']){
 const [body,parts]=await Promise.all([glb('Humanum-'+sex),glb('ossa/Ossa-'+sex)])
 const ledger=json('ossa/Ossa-'+sex)
 const rig=bindCorpus(body.scene,body.animations[0])
 const view=bindOssa(body.scene,parts.scene,ledger,atlas,graph)
 test(sex+' · toutes les surfaces ferment, centres et masses recalculés',()=>{
  let max=0,triangles=0
  for(const p of view.pieces){
   const o=parts.scene.getObjectByName(p.id),g=o.geometry
   const positions=g.attributes.position
   const a=new Vector3(),b=new Vector3(),c=new Vector3(),normal=new Vector3()
   const moment=new Vector3()
   const meshEdges=new Set(),len=positions.count
   let volume=0
   function edge(i,j){
    const value=i*len+j
    assert.ok(!meshEdges.has(value),p.id)
    meshEdges.add(value)
   }
   for(let i=0;i<g.index.count;i+=3){
    const x=g.index.getX(i),y=g.index.getX(i+1),z=g.index.getX(i+2)
    edge(x,y);edge(y,z);edge(z,x)
    a.fromBufferAttribute(positions,x);b.fromBufferAttribute(positions,y);c.fromBufferAttribute(positions,z)
    const w=a.dot(normal.crossVectors(b,c))/6
    volume+=w
    moment.addScaledVector(a.add(b).add(c),w/4)
    triangles++
   }
   for(const k of meshEdges)assert.ok(meshEdges.has((k%len)*len+Math.floor(k/len)),p.id)
   const {meta:m}=p
   assert.ok(volume>0&&Math.abs(volume/m.volumeM3-1)<.0001,p.id)
   assert.ok(Math.abs(volume*ledger.densityKgM3/m.massKg-1)<.0001)
   const error=moment.divideScalar(volume).length()
   assert.ok(error<.000001,p.id)
   max=Math.max(max,error)
   const size=new Box3().setFromBufferAttribute(positions).getSize(new Vector3())
   assert.ok(size.distanceTo(new Vector3(...m.dimensionsM))<1e-7)
   assert.ok(o.position.distanceTo(new Vector3(...m.centerM))<1e-8)
   assert.ok(Math.abs(o.quaternion.length()-1)<1e-7)
   assert.deepEqual(o.quaternion.toArray(),m.orientationXYZW)
   assert.equal(g.index.count,m.triangles*3)
  }
  console.log(sex,{triangles,maxErrorM:max})
 })
 test(sex+' · sélection, attaches et repère de masse au repos puis en mouvement',()=>{
  rig.apply(defaults())
  assert.equal(view.mesh.geometry.groups.length,0)
  const p0=view.select('OS-085',true,true)
  view.group.updateMatrixWorld(true)
  assert.equal(view.mesh.geometry.drawRange.count,p0.count)
  const center=new Vector3(...p0.meta.centerM)
  const point=view.mesh.getVertexPosition(p0.offset+5,new Vector3())
  const dir=point.clone().sub(center).normalize()
  const ray=new Raycaster(point.clone().addScaledVector(dir,.4),dir.clone().negate())
  assert.equal(view.pick(ray),'OS-085')
  const dynamic={...defaults(),head:.8,jaw:1,hips:.3,shoulder:.7,elbow:.8,knee:.85,toes:1,breath:.6,l:[1,.8,.6,.4,.2]}
  for(const pose of [dynamic,defaults()]){
   rig.apply(pose)
   view.update()
   view.group.updateMatrixWorld(true)
   for(const p of view.pieces){
    const m=view.transform(p.id)
    const o=parts.scene.getObjectByName(p.id)
    const skin=view.mesh.getVertexPosition(p.offset,new Vector3())
    const expected=new Vector3().fromBufferAttribute(o.geometry.attributes.position,0).applyMatrix4(m)
    assert.ok(skin.distanceTo(expected)<.000001,p.id)
    if(pose!==dynamic)assert.ok(new Vector3().setFromMatrixPosition(m).distanceTo(o.position)<1e-6)
   }
  }
  view.select('OS-025',false,true)
  assert.equal(view.mesh.geometry.drawRange.count,view.mesh.geometry.index.count)
  assert.throws(()=>view.select('OS-999'),RangeError)
 })
}
