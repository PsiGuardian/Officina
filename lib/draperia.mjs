import * as T from 'three'

// Bind-space millimetres and percentage gains. Old recipes inherit these defaults.
export const patternControls={
 sockFit:['Chaussette (mm)',0,6,0],compression:['Compression (%)',0,100,100],
 chest:['Buste (mm)',-8,20,0],sleeve:['Manche (mm)',-9,14,0],
 belt:['Taille (mm)',-12,22,0],seat:['Pli du bassin (%)',40,140,100],
 leg:['Jambe (mm)',-7,18,0],shoeFit:['Chaussant (mm)',-4,10,0],
 edge:['Revers (mm)',0,8,0],fall:['Tombé (%)',0,140,100]
}
export const neutral=Object.fromEntries(Object.entries(patternControls).map(([k,a])=>[k,a[3]]))

// The stock model has no separate undressed mesh. Build a fixed, opaque
// fitting mannequin from its three weighted partitions, before any cuts.
export function mannequin(root,parts,piece,cut){
 const mat=new T.MeshStandardMaterial({color:0x387878,roughness:.82,side:T.DoubleSide})
 const refs={}
 for(const [key,source] of Object.entries(parts)){
  const g=cut(source.geometry,()=>1)
  g.computeBoundingBox()
  const ref=piece(source,g,mat,'reference_'+key)
  ref.userData.form=key
  ref.visible=false
  refs[key]=ref
 }
 const point=k=>root.getObjectByName(k).getWorldPosition(new T.Vector3())
 const span=(a,b)=>Math.round(point(a).distanceTo(point(b))*1000)
 const dims={shoulders:span('upperarm_l','upperarm_r'),hips:span('thigh_l','thigh_r'),
  arm:span('upperarm_l','lowerarm_l')+span('lowerarm_l','hand_l'),
  leg:span('thigh_l','calf_l')+span('calf_l','foot_l'),
  foot:Math.round(refs.foot.geometry.boundingBox.getSize(new T.Vector3()).z*1000)}
 return {refs,dims}
}

// Camera layers are used only in Vestiarium. The measurement pass always
// receives the same surfaces, even while the user is isolating one layer.
export function inspection(root,mode){
 const preview=['body','solid','overlay'].includes(mode)
 root.traverse(o=>{
  if(!o.isMesh)return
  if(o.userData.form){
   o.visible=preview
   o.layers.set(0)
   o.material.wireframe=mode==='overlay'
   o.material.depthTest=mode!=='overlay'
   o.material.depthWrite=mode!=='overlay'
   o.material.transparent=mode==='overlay'
   o.material.opacity=mode==='overlay'?.42:1
   o.renderOrder=mode==='overlay'?9:0
   return
  }
  const stock=/^MI_Superhero|^MI_Hair|^MI_Eyes/.test(o.material.name)
  const proxy=o.userData.barefootProxy||/^Vestis_(arms|legs)/.test(o.name)
  const hidden=mode==='body'?!stock||proxy:mode==='cloth'?stock||proxy:mode==='solid'&&proxy
  o.layers.set(hidden?1:0)
 })
}

// A small, bounded set of alternative cuts for the selected pair. No
// vertices of the mannequin are displaced and no faces are removed.
export function proposals(zone,recipe){
 const sets={
  upper:[{chest:-6},{chest:10},{sleeve:-7},{sleeve:9},{belt:-10}],
  torso:[{chest:8},{chest:16,sleeve:6},{chest:20,sleeve:12},{sleeve:10},{belt:12}],
  waist:[{compression:0},{belt:15},{belt:-10},{seat:70},{seat:125},{seat:120,belt:18,sleeve:-6},{sleeve:-8}],
  custom:[{gap:4},{gap:9},{gap:14},{gap:22},{chest:-5},{belt:-6}],
  freeArms:[{sleeve:4},{sleeve:9},{sleeve:14},{sleeve:10,ease:12}],
  freeLegs:[{leg:4},{leg:10},{leg:16},{leg:12,kneeRoom:14},{leg:12,ankleWidth:14}],
  freeLayers:[{ease:6},{ease:12},{ease:18}],
  customOuter:[{gap:4},{gap:10},{gap:22},{chest:-4},{belt:-7}],
  layers:[{gap:6},{gap:16},{gap:22},{chest:-6,sleeve:-5},{gap:10,seat:70}],
  legs:[{leg:-5},{leg:6},{leg:12},{leg:18}],
  thighs:[{leg:5},{leg:12},{leg:18}],
  socks:[{sockFit:2},{sockFit:4},{sockFit:6}],
  shoes:[{shoeFit:3},{shoeFit:6},{shoeFit:10}]
 }
 const ids=new Set()
 const rows=[recipe]
 for(const patch of sets[zone]??[])rows.push({...recipe,...patch})
 return rows.filter(r=>{
  const id=JSON.stringify(r)
  if(ids.has(id))return false
  ids.add(id);return true
 })
}
export function preserves(row,base){
 return row.available&&row.facesA===base.facesA&&row.facesB===base.facesB&&row.coplanar<=base.coplanar&&row.areaM2<=base.areaM2&&
  row.segment<=base.segment&&row.lengthM<=base.lengthM+1e-7
}
export function improves(row,base){
 return preserves(row,base)&&row.lengthM+1e-7<base.lengthM
}

// Optional pattern return. Keep both ends of each rim attached to the
// existing weighted edge. Zero retains the stock binding.
export function returns(g,mm){
 if(!mm)return
 const p=g.attributes.position
 const a=new T.Vector3(),v=new T.Vector3()
 for(let i=g.userData.garment.outerCount;i+3<p.count;i+=4){
  for(const [outer,inner] of [[i,i+3],[i+1,i+2]]){
   a.fromBufferAttribute(p,outer)
   v.fromBufferAttribute(p,inner).sub(a)
   if(v.lengthSq()<1e-12)continue
   v.setLength(Math.min(v.length(),mm/1000)).add(a)
   p.setXYZ(inner,v.x,v.y,v.z)
  }
 }
}

// Lift the front panels as each thigh approaches the rib cage. The angle
// is measured relative to the spine, including when the actor rolls.
export function compression(root,tops,jacket,m){
 const pelvis=root.getObjectByName('pelvis'),spine=root.getObjectByName('spine_03')
 const legs=['l','r'].map(s=>[root.getObjectByName('thigh_'+s),root.getObjectByName('calf_'+s)])
 const bindings=[]
 for(const mesh of [...Object.values(tops),jacket]){
  const g=mesh.geometry,p=g.attributes.position
  const indices=[]
  for(const sign of [1,-1]){
   const delta=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
   delta.name='draperia_'+(sign>0?'l':'r')
   const smooth=T.MathUtils.smoothstep
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const medial=smooth(x*sign,-.078,.078)*(1-smooth(Math.abs(x),.16,.27))
    const panel=1-smooth(y,m.waist+.19,m.neck-.072)
    const front=smooth(z,-.038,.073)
    const weight=panel*medial*front
    delta.setXYZ(i,0,.022*weight,.005*weight)
   }
   indices.push(g.morphAttributes.position.push(delta)-1)
  }
  mesh.updateMorphTargets()
  bindings.push({mesh,indices})
 }
 const up=new T.Vector3(),v=new T.Vector3(),origin=new T.Vector3()
 const direction=(a,b,out)=>out.setFromMatrixPosition(b.matrixWorld).sub(origin.setFromMatrixPosition(a.matrixWorld)).normalize()
 return gain=>{
  spine.updateWorldMatrix(true,false)
  direction(pelvis,spine,up)
  for(let i=0;i<2;i++){
   const [hip,knee]=legs[i]
   knee.updateWorldMatrix(true,false)
   const strength=T.MathUtils.smoothstep(direction(hip,knee,v).dot(up),-.10,.80)*gain
   for(const {mesh,indices} of bindings)if(mesh.visible)mesh.morphTargetInfluences[indices[i]]=strength
  }
 }
}
