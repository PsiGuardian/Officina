import * as T from 'three'
import {readGLB} from './actus.mjs'

const align=n=>(n+3)&~3
// A deliberately narrow GLB port. Only the garment kit's selected meshes
// and their joint tree are admitted, never the character or the viewport.
import {fullPatterns} from './pannea.mjs'
export function garmentGLB(kit,model,clip,slot='all',transfer=false){
 const recipe=kit.read()
 const entries=kit.exportables(transfer).filter(e=>slot==='all'||e.slot===slot)
 if(!entries.length)throw Error('Aucune pièce active dans cette catégorie.')
 const skeleton=kit.form.refs.torso.skeleton
 const {bones,boneInverses}=skeleton
 const rootNodes=[],chunks=[]
 let size=0
 const doc={asset:{version:'2.0',generator:'OFFICINA ADHAESIO 0.36.0',copyright:'Base Quaternius · CC0-1.0'},
  scene:0,scenes:[{nodes:rootNodes}],nodes:[],skins:[],accessors:[],bufferViews:[],materials:[],meshes:[],
  extras:{schema:'officina/pannea/1',model,recipe,slot,custom:!!recipe.coutura,tela:slot==='all'?kit.tela?.():undefined}}
 function accessor(data,type,bounds=false){
  const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type]
  const componentType=data instanceof Uint32Array?5125:data instanceof Uint16Array?5123:5126
  if(!data.length||data.length%n||!data.every(Number.isFinite))throw Error('Attribut de vêtement invalide.')
  const view={buffer:0,byteLength:data.byteLength,byteOffset:size}
  chunks.push(new Uint8Array(data.buffer,data.byteOffset,data.byteLength))
  size+=align(data.byteLength)
  const a={bufferView:doc.bufferViews.push(view)-1,componentType,count:data.length/n,type}
  if(bounds){
   a.min=Array(n).fill(Infinity);a.max=Array(n).fill(-Infinity)
   data.forEach((v,i)=>{const j=i%n;a.min[j]=Math.min(a.min[j],v);a.max[j]=Math.max(a.max[j],v)})
  }
  return doc.accessors.push(a)-1
 }
 const joints=bones.map((_,i)=>i)
 const jointId=new Map(bones.map((b,i)=>[b.name,i]))
 for(const [i,b] of bones.entries()){
  const parent=bones.indexOf(b.parent)
  const rest=boneInverses[i].clone().invert()
  if(parent>=0)rest.premultiply(boneInverses[parent])
  else rootNodes.push(i)
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
  rest.decompose(p,q,s)
  const children=b.children.map(c=>bones.indexOf(c)).filter(j=>j>=0)
  doc.nodes.push({name:b.name,translation:p.toArray(),rotation:q.normalize().toArray(),scale:s.toArray(),...(children.length?{children}:{})})
 }
 doc.skins.push({joints,inverseBindMatrices:accessor(new Float32Array(boneInverses.flatMap(m=>m.toArray())),'MAT4')})
 for(const {mesh,slot:name} of entries){
  if(mesh.skeleton!==skeleton||!mesh.bindMatrix.equals(new T.Matrix4()))throw Error('Squelette hors profil UAL.')
  const g=mesh.geometry,mat=mesh.material,a=g.attributes,p=g.userData.telaRest??a.position
  const idx=Array.from((slot==='all'?g.index:fullPatterns.get(g)??g.index).array),faces=[],outer=g.userData.garment?.outerCount
  const thick=outer?recipe.thickness*.001:0
  for(let i=0;i<idx.length;i+=3)if(!thick||Math.max(idx[i],idx[i+1],idx[i+2])<outer)faces.push(idx[i],idx[i+1],idx[i+2])
  const count=thick?outer:p.count
  const xyz=[],uv=[],rgb=[],skin=[],weights=[]
  const color=new T.Color(),normal=new T.Vector3(),point=new T.Vector3()
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join('/')
  const normals=new Map()
  if(thick){
   const edges=new Map()
   for(let i=0;i<count;i++){
    const k=key(i)
    if(!normals.has(k))normals.set(k,new T.Vector3())
    normals.get(k).add(normal.fromBufferAttribute(a.normal,i))
   }
   for(const v of normals.values())v.normalize()
   const end=faces.length
   for(let i=0;i<end;i+=3){
    faces.push(faces[i]+count,faces[i+2]+count,faces[i+1]+count)
    for(let j=0;j<3;j++){
     const x=faces[i+j],y=faces[i+(j+1)%3],id=[key(x),key(y)].sort().join('|')
     if(!edges.has(id))edges.set(id,{x,y,n:0})
     edges.get(id).n++
    }
   }
   for(const {x,y,n} of edges.values())if(n===1)faces.push(y,x,count+x,y,count+x,count+y)
  }
  for(let layer=0;layer<=(thick?1:0);layer++)for(let i=0;i<count;i++){
   point.fromBufferAttribute(p,i)
   if(layer)point.addScaledVector(normals.get(key(i)),-thick)
   xyz.push(point.x,point.y,point.z)
   if(a.uv)uv.push(a.uv.getX(i),a.uv.getY(i))
   color.copy(mat.color)
   if(mat.vertexColors&&a.color)color.multiply(new T.Color().fromBufferAttribute(g.userData.adhColor??a.color,i))
   if(mat.map?.isDataTexture&&a.uv1){
    const {width,height,data}=mat.map.image
    const ix=(x,w)=>T.MathUtils.clamp(Math.floor(x*w),0,w-1)
    const k=4*(ix(a.uv1.getX(i),width)+width*ix(a.uv1.getY(i),height))
    color.multiply(new T.Color().setRGB(data[k]/255,data[k+1]/255,data[k+2]/255,T.SRGBColorSpace))
   }
   if(layer)color.multiplyScalar(.72)
   rgb.push(color.r,color.g,color.b)
   for(let j=0;j<4;j++){
    skin.push(a.skinIndex.getComponent(i,j))
    weights.push(a.skinWeight.getComponent(i,j))
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(faces);geo.computeVertexNormals()
  const attributes={POSITION:accessor(geo.attributes.position.array,'VEC3',true),
   NORMAL:accessor(geo.attributes.normal.array,'VEC3'),COLOR_0:accessor(new Float32Array(rgb),'VEC3'),
   JOINTS_0:accessor(new Uint16Array(skin),'VEC4'),WEIGHTS_0:accessor(new Float32Array(weights),'VEC4')}
  if(uv.length)attributes.TEXCOORD_0=accessor(new Float32Array(uv),'VEC2')
  const material=doc.materials.push({name,doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:mat.roughness}})-1
  const primitive={attributes,material,indices:accessor(geo.index.array,'SCALAR')}
  const id=doc.meshes.push({name,primitives:[primitive]})-1
  rootNodes.push(doc.nodes.push({name:'PANNEA_'+name,mesh:id,skin:0})-1)
  geo.dispose()
 }
 if(clip){
  const channels=[],samplers=[]
  for(const t of clip.tracks){
   const [joint,prop]=t.name.split('.'),node=jointId.get(joint)
   const path={position:'translation',scale:'scale',quaternion:'rotation'}[prop]
   if(node===undefined||!path)continue
   const input=accessor(new Float32Array(t.times),'SCALAR',true)
   const output=accessor(new Float32Array(t.values),prop==='quaternion'?'VEC4':'VEC3')
   channels.push({target:{node,path},sampler:samplers.push({input,output,interpolation:t.getInterpolation()===T.InterpolateDiscrete?'STEP':'LINEAR'})-1})
  }
  if(channels.length)doc.animations=[{name:clip.name,channels,samplers}]
 }
 doc.buffers=[{byteLength:size}]
 const json=new TextEncoder().encode(JSON.stringify(doc)),offset=20+align(json.length)
 const bytes=new Uint8Array(offset+8+size),view=new DataView(bytes.buffer)
 function word(k,v){view.setUint32(k,v,true)}
 word(0,0x46546c67);word(4,2);word(8,bytes.length);word(12,offset-20);word(16,0x4e4f534a)
 bytes.fill(32,20,offset);bytes.set(json,20)
 word(offset,size);word(offset+4,0x004e4942)
 chunks.forEach((chunk,i)=>bytes.set(chunk,offset+8+doc.bufferViews[i].byteOffset))
 readGLB(bytes)
 return bytes
}
