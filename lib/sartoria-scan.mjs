import * as T from 'three'

// Adapt two garment regions to the existing SPECULUM triangle-pair contract.
// The neutral names top/skin refer to the first and second surface in each call.
export function surfacePair(root,model,zone){
 const groups={sleeves:[],trousers:[],first:[],over:[],custom:[],shoes:[],foot:[],torso:[],thighs:[],body:[],top:[],outer:[],lower:[],legs:[],socks:[]}
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
  if(!o.isSkinnedMesh||o.userData.form)return
  if(o.name==='Vestis_sole'){groups.shoes.push(o);return}
  const meta=o.geometry.userData.garment
  const label=o.userData.sartoriaZone??(meta?.layer==='outer'?'outer':meta?.slot)
  if(label==='custom'){
   const {telaZone,telaLayer}=o.userData
   if(telaZone?.startsWith('arm_'))groups.sleeves.push(o)
   if(telaZone?.startsWith('leg_'))groups.trousers.push(o)
   groups[telaLayer?'over':'first'].push(o)
  }
  if(o.name.startsWith('Vestis_legs'))groups.legs.push(o)
  else if(/^Vestis_(high|ankle)/.test(o.name))groups.socks.push(o)
  else if(groups[label])groups[label].push(o)
  else if(/Vestis_arms|Vestis_neck/.test(o.name)||/^MI_Superhero/.test(o.material.name)&&!o.userData.barefootProxy)groups.body.push(o)
 })
 for(const key of ['torso','thighs','foot']){
  const ref=root.getObjectByName('Vestis_reference_'+key)
  if(ref)groups[key].push(ref)
 }
 const pair={freeArms:['sleeves','body'],freeLegs:['trousers','lower'],freeLayers:['over','first'],custom:['custom','top'],customOuter:['custom','outer'],shoes:['shoes','foot'],torso:['top','torso'],thighs:['lower','thighs'],upper:['top','body'],layers:['outer','top'],waist:['top','lower'],legs:['lower','legs'],socks:['socks','legs']}[zone]
 if(!pair)throw Error('Zone inconnue')
 const meshes=[]
 for(const [side,key] of pair.entries()){
  if(!groups[key].length)return null
  for(const o of groups[key]){
   const g=o.geometry,p=g.attributes.position
   const positions=new Float64Array(3*p.count),indices=Uint32Array.from(g.index.array)
   const v=new T.Vector3()
   for(const i of new Set(indices))o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).toArray(positions,3*i)
   meshes.push({panel:o.userData.adhPanel,id:key+'-'+meshes.length,slot:side?'skin':'top',positions,indices,bind:Float64Array.from((g.userData.telaRest??p).array),rimStart:null})
  }
 }
 return {model,meshes,region:'all',pairs:['top-skin'],detailLimit:500}
}

// Classify by bind coordinates, so a sleeve resting on a thigh is not
// mistaken for an intersection at the waistband. Detail can be truncated.
export function locateSegments(input,hits,measures){
 const counts=new Map()
 for(const hit of hits){
  if(hit.kind!=='segment')continue
  const mesh=input.meshes.find(m=>m.id===hit.a.mesh)
  const offset=hit.a.triangle*3
  let x=0,y=0
  for(let i=0;i<3;i++){
   const j=mesh.indices[offset+i]*3
   x+=mesh.bind[j]/3;y+=mesh.bind[j+1]/3
  }
  const side=x>0?' gauche':' droite'
  let region
  if(mesh.id.startsWith('shoes'))region='Pied'+(x>0?' gauche':' droit')
  else if(mesh.id.startsWith('lower')||mesh.id.startsWith('socks')){
   region=(y<measures.knee-.08?'Jambe':y<measures.knee+.08?'Genou':'Cuisse')+side
  }else if(y>measures.neck-.23&&Math.abs(x)>measures.shoulder+.04){
   region='Manche'+side
  }else region=y<measures.waist+.2?'Taille':y>measures.neck-.1?'Col':'Buste'
  counts.set(region,(counts.get(region)??0)+1)
 }
 return Object.fromEntries([...counts].sort((a,b)=>b[1]-a[1]))
}
