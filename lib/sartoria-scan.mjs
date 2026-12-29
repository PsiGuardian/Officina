import * as T from 'three'

// Adapt two garment regions to the existing SPECULUM triangle-pair contract.
// The neutral names top/skin refer to the first and second surface in each call.
export function surfacePair(root,model,zone){
 const groups={body:[],top:[],outer:[],lower:[],legs:[],socks:[]}
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
  if(!o.isSkinnedMesh)return
  const meta=o.geometry.userData.garment
  const label=o.userData.sartoriaZone??(meta?.layer==='outer'?'outer':meta?.slot)
  if(o.name.startsWith('Vestis_legs'))groups.legs.push(o)
  else if(/^Vestis_(high|ankle)/.test(o.name))groups.socks.push(o)
  else if(groups[label])groups[label].push(o)
  else if(/Vestis_arms|Vestis_neck/.test(o.name)||/^MI_Superhero/.test(o.material.name)&&!o.userData.barefootProxy)groups.body.push(o)
 })
 const pair={upper:['top','body'],layers:['outer','top'],waist:['top','lower'],legs:['lower','legs'],socks:['socks','legs']}[zone]
 if(!pair)throw Error('Zone inconnue')
 const meshes=[]
 for(const [side,key] of pair.entries()){
  if(!groups[key].length)return null
  for(const o of groups[key]){
   const g=o.geometry,p=g.attributes.position
   const positions=new Float64Array(3*p.count),indices=Uint32Array.from(g.index.array)
   const v=new T.Vector3()
   for(const i of new Set(indices))o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).toArray(positions,3*i)
   meshes.push({id:key+'-'+meshes.length,slot:side?'skin':'top',positions,indices,bind:Float64Array.from(p.array),rimStart:null})
  }
 }
 return {model,meshes,region:'all',pairs:['top-skin'],detailLimit:500}
}
