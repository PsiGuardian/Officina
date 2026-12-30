import * as T from 'three'

// Presentation coefficients, not measured mechanical constants.
// The game owns the weave generator, joint angles and wind integrator.
export const fabrics={
 cotton:['Coton',.9,.84,1,.95],
 denim:['Denim',.81,1.04,.78,.56],
 wool:['Laine',.98,1.25,1.22,.72],
 leather:['Cuir',.41,.63,.54,.32]
}
export const textileChoices=Object.fromEntries(Object.entries(fabrics).map(([k,v])=>[k,v[0]]))
const smooth=T.MathUtils.smoothstep

// Derive lighting deltas from each existing shape once. Three combines
// them with the same weights as the positional morphs on the GPU.
function normals(g){
 const p=g.attributes.position
 const temp=new T.BufferGeometry()
 temp.setIndex(g.index)
 const q=p.clone()
 temp.setAttribute('position',q)
 temp.computeVertexNormals()
 const base=temp.attributes.normal.clone()
 g.morphAttributes.normal=g.morphAttributes.position.map(delta=>{
  for(let i=0;i<q.array.length;i++)q.array[i]=p.array[i]+delta.array[i]
  temp.computeVertexNormals()
  const n=temp.attributes.normal.clone()
  for(let i=0;i<n.array.length;i++)n.array[i]-=base.array[i]
  n.name=delta.name
  return n
 })
 temp.dispose()
}

function pleats(mesh,m){
 const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal
 const modes=g.morphAttributes.position
 if(!modes?.length)return
 const lower=g.userData.garment.slot==='lower'
 const edges=new Set()
 const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join('/')
 for(let i=g.userData.garment.outerCount;i<p.count;i++)edges.add(key(i))
 for(const delta of modes){
  if(!delta.name.startsWith('flex_'))continue
  const side=delta.name.endsWith('_l')?1:-1
  const welded=new Map()
  for(let i=0;i<g.userData.garment.outerCount;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const u=lower?y-m.knee:x*side-m.elbow
   const v=lower?x*side-.112:y-(m.neck-.066)
   if(side*x<0||Math.abs(u)>.145||Math.hypot(v,z+.045)>.158)continue
   const id=key(i)
   if(edges.has(id))continue
   if(!welded.has(id)){
    const compressed=lower?1-smooth(z,-.12,.025):smooth(z,-.105,.016)
    const band=(1-smooth(Math.abs(u),.015,.145))*(.2+.8*compressed)
    const wave=Math.cos((u+.32*v)*111)+.4*Math.cos((u-.29*v)*173)
    const amp=.0055*band*wave
    welded.set(id,[n.getX(i)*amp,n.getY(i)*amp,n.getZ(i)*amp])
   }
   const [dx,dy,dz]=welded.get(id)
   delta.setXYZ(i,delta.getX(i)+dx,delta.getY(i)+dy,delta.getZ(i)+dz)
  }
 }
 normals(g)
 mesh.updateMorphTargets()
}

export function textileStudio(origin,meshes,m,flex,flutter){
 const cache=new Map(),profiles=new Map()
 const previous=new Set()
 for(const mesh of meshes){
  if(mesh.material.normalMap)previous.add(mesh.material.normalMap)
  pleats(mesh,m)
 }
 const accents=new Set()
 function tile(key){
  if(!cache.has(key)){
   const map=origin.fabricNormalTexture(128,key,{maxAnisotropy:origin.maxAnisotropy??0})
   const {data,width,height}=map.image
   const gloss=new Uint8Array(data.length)
   for(let i=0;i<data.length;i+=4){
    const slope=Math.hypot(data[i]-128,data[i+1]-128)
    gloss.set([255,Math.round(255-Math.min(55,slope*.85)),255,255],i)
   }
   const rough=map.clone()
   rough.source=new T.Source({data:gloss,width,height})
   rough.name='TEXTILIS '+key;rough.needsUpdate=true
   cache.set(key,{map,rough})
  }
  return cache.get(key)
 }
 function bind(mesh,key,r){
  const [,roughness,depth,fold,motion]=fabrics[key],mat=mesh.material
  const {map,rough}=tile(key)
  if(!mat.roughnessMap)mat.needsUpdate=true
  mat.normalMap=map;mat.roughnessMap=rough
  mat.normalScale.setScalar(depth*r.grain/100)
  mat.roughness=roughness
  profiles.set(mesh,{fold:fold*r.folds/100,motion:motion*r.drape/100,fall:r.fall/100})
 }
 function apply(top,bottom,jacket,r){
  profiles.clear()
  bind(top,['coat','zip'].includes(r.jacket)?r.coatFabric:r.topFabric,r)
  bind(bottom,r.lowerFabric,r)
  if(jacket.visible)bind(jacket,r.coatFabric,r)
  for(const sock of accents.keys())sock.material.normalScale.setScalar(.68*r.grain/100)
  for(const mesh of meshes)if(!profiles.has(mesh)&&previous.has(mesh.material.normalMap))mesh.material.normalMap=null
  for(const t of previous)t.dispose()
  previous.clear()
  update()
 }
 function update(){
  for(const {mesh,index,j} of flex.bindings){
   const f=profiles.get(mesh)
   if(f)mesh.morphTargetInfluences[index]=j.weight*f.fold
  }
  for(const group of flutter.groups)for(const {mesh,indices} of group.bindings){
   const f=profiles.get(mesh)
   if(f)for(let i=0;i<3;i++)mesh.morphTargetInfluences[indices[i]]=T.MathUtils.clamp(group.state[i].q*f.motion*(i===1?f.fall:1),-1,1)
  }
 }
 function socks(items){
  for(const mesh of items){
   mesh.material.normalMap=tile('cotton').map
   accents.add(mesh)
  }
 }
 return {apply,update,socks,dispose(){
  for(const {map,rough} of cache.values()){map.dispose();rough.dispose()}
  cache.clear()
 }}
}
