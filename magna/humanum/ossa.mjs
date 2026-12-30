import * as T from 'three'

// The GLB preserves one editable object per bone. For WebGL, draw the same
// triangles as a single skin with one driver per vertex and the existing rig.
export function bindOssa(actor,geometry,ledger,atlas,graph){
 const records=new Map(atlas.bones.map(b=>[b.id,b]))
 let skeleton
 actor.traverse(o=>{if(o.isSkinnedMesh&&!skeleton)skeleton=o.skeleton})
 const drivers=new Map(skeleton.bones.map((b,i)=>[b.name,i]))
 const pieces=[],byId=new Map()
 geometry.updateMatrixWorld(true)
 let vertices=0,indices=0
 geometry.traverse(m=>{
  if(!m.isMesh)return
  const id=m.name,meta=ledger.bones[id]
  if(!meta||!records.has(id)||byId.has(id)||!drivers.has(meta.driver))throw Error('Ancrage OSSA '+id)
  const g=m.geometry,driver=drivers.get(meta.driver)
  const piece={id,meta,driver,record:records.get(id),start:indices,count:g.index.count,offset:vertices,
   size:g.attributes.position.count,bind:m.matrixWorld.clone(),links:[]}
  vertices+=piece.size;indices+=piece.count
  pieces.push(piece);byId.set(id,piece)
 })
 if(pieces.length!==206)throw Error('Inventaire OSSA incomplet')
 for(const e of graph.edges){
  byId.get(e.a).links.push({...e,to:e.b})
  byId.get(e.b).links.push({...e,to:e.a})
 }
 const position=new Float32Array(vertices*3),normal=new Float32Array(vertices*3)
 const joints=new Uint16Array(vertices*4),weights=new Float32Array(vertices*4)
 const index=new Uint32Array(indices),colors=new Uint8Array(vertices*3)
 for(const p of pieces){
  const g=geometry.getObjectByName(p.id).geometry
  const attr=g.attributes
  const v=new T.Vector3(),nmat=new T.Matrix3().getNormalMatrix(p.bind)
  for(let i=0;i<p.size;i++){
   const k=p.offset+i
   v.fromBufferAttribute(attr.position,i).applyMatrix4(p.bind).toArray(position,k*3)
   v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(nmat).toArray(normal,k*3)
   joints[k*4]=p.driver;weights[k*4]=1
  }
  for(let i=0;i<p.count;i++)index[p.start+i]=p.offset+g.index.getX(i)
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',position,3],['normal',normal,3],['skinIndex',joints,4],['skinWeight',weights,4],['color',colors,3]]){
  g.setAttribute(name,new T.BufferAttribute(data,size,name==='color'))
 }
 g.setIndex(new T.BufferAttribute(index,1))
 const mesh=new T.SkinnedMesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57}))
 mesh.name='OSSA';mesh.frustumCulled=false
 // A detached identity bind keeps all rest coordinates in actor world space.
 mesh.bindMode=T.DetachedBindMode;mesh.bind(skeleton,new T.Matrix4())
 const group=new T.Group();group.add(mesh)
 const marker=new T.Mesh(new T.SphereGeometry(1,14,9),new T.MeshBasicMaterial({color:0xff5d46,depthTest:false}))
 marker.renderOrder=5
 const axes=new T.AxesHelper(1);axes.material.depthTest=false;axes.renderOrder=4
 const box=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry()),new T.LineBasicMaterial({color:0x9fe5dd}))
 const frame=new T.Group();frame.matrixAutoUpdate=false;frame.add(marker,axes,box);group.add(frame)
 let active
 function transform(id,out=new T.Matrix4()){
  const {driver,bind}=byId.get(id)
  return out.multiplyMatrices(skeleton.bones[driver].matrixWorld,skeleton.boneInverses[driver]).multiply(bind)
 }
 function update(){
  if(!active)return
  transform(active.id,frame.matrix)
  frame.matrixWorldNeedsUpdate=true
  mesh.boundingSphere=null
 }
 function select(id,isolated=false,guides=false){
  active=byId.get(id)
  if(!active)throw RangeError(id)
  const adjacent=new Set(active.links.filter(e=>e.kind!=='indirecte').map(e=>e.to))
  for(const p of pieces){
   const c=p===active?[255,129,24]:adjacent.has(p.id)?[28,168,155]:[207,177,128]
   for(let i=p.offset;i<p.offset+p.size;i++)colors.set(c,3*i)
  }
  g.attributes.color.needsUpdate=true
  g.setDrawRange(isolated?active.start:0,isolated?active.count:indices)
  const size=Math.max(...active.meta.dimensionsM)
  frame.visible=guides
  box.position.fromArray(active.meta.boxOffsetM)
  box.scale.fromArray(active.meta.dimensionsM)
  marker.scale.setScalar(Math.min(.006,size*.036));axes.scale.setScalar(size*.54)
  update()
  return active
 }
 function inspect(){
  const center=new T.Vector3().fromArray(active.meta.boxOffsetM).applyMatrix4(frame.matrix)
  const diameter=Math.hypot(...active.meta.dimensionsM)
  return [center,diameter*2.15]
 }
 function pick(ray){
  const hit=ray.intersectObject(mesh,false)[0]
  if(!hit)return null
  return pieces.find(p=>p.offset<=hit.face.a&&hit.face.a<p.offset+p.size)?.id??null
 }
 return {group,mesh,pieces,byId,select,transform,update,inspect,pick}
}
