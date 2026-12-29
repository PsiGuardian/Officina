import * as T from 'three'

// Presentation recipes only. Dimensions refer to the two verified Origins bind poses.
export const choices={
 top:['Haut',{tee:'T-shirt',elbow:'Manches ¾',long:'Manches longues'}],
 lower:['Bas',{pants:'Pantalon',crop:'Pantacourt',short:'Short'}],
 socks:['Chaussettes',{none:'Sans',ankle:'Courtes',high:'Montantes',sport:'Sport à bandes'}],
 shoes:['Chaussures',{street:'Baskets',leather:'Ville',boots:'Bottines',none:'Sans chaussures'}],
 jacket:['Veste',{off:'Sans',on:'Veste ouverte'}],
 hat:['Tête',{none:'Sans',cap:'Casquette',beanie:'Bonnet'}],
 pattern:['Motif du haut',{plain:'Uni',stripe:'Marinière',block:'Bicolore'}]
}
export const colors={topColor:'Haut',lowerColor:'Bas',socksColor:'Chaussettes',shoeColor:'Chaussures',jacketColor:'Veste',accent:'Accessoires'}
export const extras={glasses:'Lunettes',watch:'Montre',pack:'Sac à dos'}
const base={top:'tee',lower:'pants',socks:'ankle',shoes:'street',jacket:'off',hat:'none',pattern:'plain',glasses:false,watch:false,pack:false,
 topColor:'#ece5d7',lowerColor:'#365274',socksColor:'#ece4d4',shoeColor:'#b74e36',jacketColor:'#32465c',accent:'#bf5938'}
export const looks={
 'Quotidien':{...base,watch:true},
 'Athlétisme':{...base,lower:'short',socks:'sport',topColor:'#126764',lowerColor:'#202c45',shoeColor:'#227778',hat:'cap',accent:'#ec762f'},
 'Bord de mer':{...base,lower:'crop',pattern:'stripe',accent:'#1e476a',lowerColor:'#ba9467',glasses:true},
 'Randonnée':{...base,top:'elbow',lower:'crop',socks:'high',shoes:'boots',pack:true,watch:true,hat:'beanie',accent:'#bd5b30',topColor:'#617344',lowerColor:'#403d31',shoeColor:'#724028',socksColor:'#a3a47a'},
 'Atelier':{...base,top:'long',jacket:'on',shoes:'boots',jacketColor:'#b46933',topColor:'#354759',lowerColor:'#293643',shoeColor:'#47352b',hat:'cap',accent:'#354759'},
 'Ville':{...base,top:'long',jacket:'on',jacketColor:'#623046',lowerColor:'#242933',shoes:'leather',shoeColor:'#392f2a',glasses:true,watch:true,accent:'#233036'},
 'Détente':{...base,top:'elbow',pattern:'block',topColor:'#8f5a78',lower:'short',socks:'high',shoes:'none',accent:'#eca786'}
}
export function recipe(input){
 const out={}
 for(const [k,[,items]] of Object.entries(choices)){
  if(typeof input?.[k]!=='string'||!Object.hasOwn(items,input[k]))throw Error('Coupe invalide · '+k)
  out[k]=input[k]
 }
 for(const k of Object.keys(colors)){
  if(typeof input[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(input[k]))throw Error('Teinte invalide · '+k)
  out[k]=input[k]
 }
 for(const k of Object.keys(extras)){
  if(typeof input[k]!=='boolean')throw Error('Accessoire invalide · '+k)
  out[k]=input[k]
 }
 return out
}
export const keyFor=sex=>'officina.vestiarium.1.'+sex

// Clip in bind space. New seam vertices share interpolated skin weights across faces.
// All cuts are parallel half spaces on the upper limbs or the lower legs.
function cut(source,distance){
 const arrays={position:[],normal:[],uv:[],skinIndex:[],skinWeight:[]},idx=[],seen=new Map()
 const a=source.attributes,tri=source.index.array
 function add(i,j=i,t=0){
  if(t<=1e-7){j=i;t=0}
  if(t>=1-1e-7){i=j;t=0}
  const key=i<j?i+':'+j:j+':'+i
  if(seen.has(key))return seen.get(key)
  const id=seen.size
  seen.set(key,id)
  for(const name of ['position','normal','uv']){
   const attr=a[name]
   for(let k=0;k<attr.itemSize;k++)arrays[name].push(T.MathUtils.lerp(attr.getComponent(i,k),attr.getComponent(j,k),t))
  }
  const weights=new Map()
  for(const [v,s] of [[i,1-t],[j,t]])for(let k=0;k<4;k++){
   const bone=a.skinIndex.getComponent(v,k)
   weights.set(bone,(weights.get(bone)||0)+a.skinWeight.getComponent(v,k)*s)
  }
  const best=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const sum=best.reduce((n,x)=>n+x[1],0)
  for(let k=0;k<4;k++){
   arrays.skinIndex.push(best[k]?.[0]??0)
   arrays.skinWeight.push((best[k]?.[1]??0)/sum)
  }
  return id
 }
 for(let n=0;n<tri.length;n+=3){
  const poly=[]
  for(let k=0;k<3;k++){
   const i=tri[n+k],j=tri[n+(k+1)%3]
   const x=distance(a.position,i),y=distance(a.position,j)
   if(x>=0)poly.push(add(i))
   if((x>=0)!==(y>=0))poly.push(add(i,j,x/(x-y)))
  }
  for(let k=2;k<poly.length;k++){
   const t=[poly[0],poly[k-1],poly[k]]
   if(new Set(t).size===3)idx.push(...t)
  }
 }
 if(!idx.length)throw Error('Coupe hors du maillage')
 const g=new T.BufferGeometry()
 for(const [name,array] of Object.entries(arrays)){
  const C=name==='skinIndex'?T.Uint16BufferAttribute:T.Float32BufferAttribute
  g.setAttribute(name,new C(array,a[name].itemSize))
 }
 g.setIndex(idx);g.normalizeNormals()
 return g
}
function piece(source,geometry,material,name){
 const m=new T.SkinnedMesh(geometry,material)
 m.name='Vestis_'+name
 m.position.copy(source.position);m.quaternion.copy(source.quaternion);m.scale.copy(source.scale)
 m.bindMode=source.bindMode;m.bind(source.skeleton,source.bindMatrix)
 m.frustumCulled=false;source.parent.add(m)
 return m
}
function tint(mesh,fn){
 const g=mesh.geometry,p=g.attributes.position
 if(!g.attributes.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p.count*3),3))
 const attr=g.attributes.color
 const color=new T.Color()
 for(let i=0;i<p.count;i++){
  color.set(fn(p.getX(i),p.getY(i),p.getZ(i)))
  attr.setXYZ(i,color.r,color.g,color.b)
 }
 mesh.material.color.set(0xffffff)
 mesh.material.vertexColors=true;attr.needsUpdate=true
}
// A dedicated longitudinal UV avoids stretching bands across sparse triangles.
function bands(mesh,fn){
 const g=mesh.geometry,p=g.attributes.position
 if(!mesh.material.map?.isDataTexture){
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++)uv.setXY(i,.5,p.getY(i)/2)
  g.setAttribute('uv1',uv)
  const map=new T.DataTexture(new Uint8Array(1024*4),1,1024)
  map.channel=1;map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter
  mesh.material.map=map;mesh.material.color.set(0xffffff);mesh.material.needsUpdate=true
 }
 const map=mesh.material.map,data=map.image.data
 for(let i=0;i<1024;i++){
  const rgb=parseInt(fn((i+.5)/512).slice(1),16)
  data.set([rgb>>16,(rgb>>8)&255,rgb&255,255],4*i)
 }
 map.needsUpdate=true
}
// Rigid details authored in the stock rest frame. Bone.attach preserves the world fit.
function accessories(root,male){
 const items={},cloth=new T.MeshStandardMaterial({roughness:.83}),dark=new T.MeshStandardMaterial({color:0x202c38}),
 metal=new T.MeshStandardMaterial({color:0xd9c8a9,metalness:.45,roughness:.35})
 function mount(name,joint,draw){
  const group=new T.Group();group.name='Vestis_'+name
  const bone=root.getObjectByName(joint)
  if(!bone)throw Error('Os absent · '+joint)
  const add=(geo,mat,x,y,z)=>{
   const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m
  }
  draw(add,bone.getWorldPosition(new T.Vector3()))
  bone.attach(group);items[name]=group
 }
 const eye=male?1.700:1.656,cap=eye+.053
 const ball=(radius=1)=>new T.SphereGeometry(radius,28,16)
 const box=(x,y,z)=>{
  const g=new T.BoxGeometry(x,y,z,6,6,6),p=g.attributes.position
  const r=Math.min(.028,x*.3,y*.3,z*.3)
  const limit=new T.Vector3(x/2-r,y/2-r,z/2-r)
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i),q=v.clone().clamp(limit.clone().negate(),limit)
   v.sub(q).setLength(r).add(q);p.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals();return g
 }
 mount('cap','Head',add=>{
  add(ball(),cloth,0,cap,-.018).scale.set(.108,.083,.122)
  add(ball(),cloth,0,cap-.015,.111).scale.set(.098,.009,.086)
  add(ball(.013),dark,0,cap+.087,-.018)
 })
 mount('beanie','Head',add=>{
  add(ball(),cloth,0,cap+.005,-.015).scale.set(.112,.115,.126)
  add(new T.CylinderGeometry(.113,.113,.044,32),cloth,0,cap,-.015).scale.z=1.12
  add(ball(.032),cloth,0,cap+.128,-.015)
 })
 mount('glasses','Head',add=>{
  for(const sign of [-1,1]){
   add(new T.TorusGeometry(.030,.0035,8,30),dark,sign*.036,eye,.101).scale.y=.81
   add(box(.005,.006,.12),dark,sign*.072,eye+.003,.043).rotation.y=-sign*.10
  }
  add(box(.019,.005,.005),metal,0,eye+.003,.101)
 })
 mount('watch','lowerarm_l',(add)=>{
  const hand=root.getObjectByName('hand_l').getWorldPosition(new T.Vector3())
  const x=hand.x-.026
  add(new T.CylinderGeometry(.041,.041,.028,24),dark,x,hand.y,hand.z).rotation.z=Math.PI/2
  add(new T.CylinderGeometry(.021,.021,.01,24),metal,x,hand.y+.04,hand.z)
  add(new T.CylinderGeometry(.017,.017,.011,24),dark,x,hand.y+.042,hand.z)
 })
 mount('pack','spine_03',add=>{
  const y=male?1.28:1.25
  add(box(.275,.366,.138),cloth,0,y,-.211)
  add(box(.242,.14,.05),dark,0,y-.078,-.303)
  for(const sign of [-1,1]){
   add(box(.022,.365,.012),dark,sign*.094,y,-.283)
   add(new T.TorusGeometry(.158,.016,8,28),dark,sign*.121,y+.024,-.027).rotation.y=Math.PI/2
  }
 })
 return {items,cloth}
}

export function dress(root,model,origin,input){
 const female=model.role==='human_f'
 const parts={}
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  if(o.isSkinnedMesh)parts[origin.materialSlot(o.material.name)]=o
 })
 const {top,lower,shoes,skin}=parts
 if(!top||!lower||!shoes||!skin||top.geometry.userData.garment)throw Error('Modèle Origins au repos requis')
 const rawTop=top.geometry,rawLower=lower.geometry
 const armMaterial=origin.sourceFootMaterial(skin).material
 const result=origin.fitGarmentShells(root,model,{footwear:true})
 if(result.length!==3)throw Error('Modèle ou empreinte incompatible')
 const jacket=origin.prepareGarmentLayer(root,model)
 const feet=root.getObjectByName('ARKHE_BarefootProxy')
 if(!jacket||!feet)throw Error('Couche ou pieds manquants')
 const baseFeet=feet.material
 const arms=piece(top,cut(rawTop,(p,i)=>Math.abs(p.getX(i))-.26),armMaterial,'arms')
 const legs=piece(lower,cut(rawLower,(p,i)=>.72-p.getY(i)),armMaterial,'legs')
 const cloth=new T.MeshStandardMaterial({roughness:.88})
 const fabric=(source,geometry,name)=>{
  const mat=source.material.clone()
  mat.normalMap=null;mat.vertexColors=false
  const mesh=piece(source,geometry,mat,name)
  // Fit only this fresh partition with the Origins import pipeline.
  const stage=new T.Group()
  stage.add(mesh)
  if(!origin.fitGarmentShells(stage,model).length)throw Error('Coupe incompatible · '+name)
  source.parent.add(mesh);geometry.dispose()
  return mesh
 }
 const tops={long:top},bottoms={pants:lower}
 for(const [key,x] of [['tee',female?.315:.347],['elbow',female?.511:.562]]){
  tops[key]=fabric(top,cut(rawTop,(p,i)=>x-Math.abs(p.getX(i))),key)
 }
 for(const [key,y] of [['crop',.36],['short',female?.635:.655]]){
  bottoms[key]=fabric(lower,cut(rawLower,(p,i)=>p.getY(i)-y),key)
 }
 function cuff(name,height,offset){
  const g=cut(rawLower,(p,i)=>height-p.getY(i))
  const {position:p,normal:n}=g.attributes
  for(let i=0;i<p.count;i++){
   const k=offset*(p.getY(i)>height-.02?1.18:1)
   p.setXYZ(i,p.getX(i)+n.getX(i)*k,p.getY(i)+n.getY(i)*k,p.getZ(i)+n.getZ(i)*k)
  }
  const m=cloth.clone();m.side=T.DoubleSide
  return piece(lower,g,m,name)
 }
 const shortSock=cuff('ankle',.168,.0045),highSock=cuff('high',.32,.0045),boots=cuff('boots',.217,.014)
 rawTop.dispose();rawLower.dispose()
 // A rounded sole and toe box, weighted from the ankle to the ball joint.
 // Keep the original CALCEUS shoe for the ankle and its support readings.
 const positions=[],indices=[],joints=[],weights=[]
 const slices=[[-.163,.006,.04],[-.157,.035,.057],[-.14,.056,.069],[-.1,.063,.071],[-.05,.069,.073],
  [0,.072,.077],[.045,.076,.07],[.078,.076,.062],[.112,.067,.056],[.139,.049,.048],[.152,.022,.038],[.154,.003,.026]]
 for(const [sign,side] of [[1,'l'],[-1,'r']]){
  const bone=name=>shoes.skeleton.bones.findIndex(b=>b.name===name+'_'+side)
  const ankle=bone('foot'),ball=bone('ball')
  const offset=positions.length/3
  for(const [j,[z,w,y]] of slices.entries()){
   const t=T.MathUtils.smoothstep(z,.012,.097)
   for(let i=0;i<24;i++){
    const a=2*Math.PI*i/24
    const x=(.12+.009*Math.sin((z+.14)*10))*sign
    positions.push(x+w*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.61,
     -.021+(y+.021)*(.5+.5*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.56),z)
    joints.push(ankle,ball,0,0);weights.push(1-t,t,0,0)
    if(j){
     const u=offset+24*j+i,v=offset+24*j+(i+1)%24
     indices.push(u-24,v-24,u,v-24,v,u)
    }
   }
  }
  const end=offset+24*(slices.length-1)
  for(let i=1;i<23;i++)indices.push(offset,offset+i+1,offset+i,end,end+i,end+i+1)
 }
 const last=new T.BufferGeometry()
 last.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 last.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 last.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 last.setIndex(indices);last.computeVertexNormals()
 const sole=piece(shoes,last,new T.MeshStandardMaterial({roughness:.65}),'sole')
 const gear=accessories(root,!female)
 const flex=origin.garmentFlexRig(root),flutter=origin.garmentFlutterRig(root)
 let current
 function apply(value){
  const r=recipe(value)
  current=r
  for(const [k,m] of Object.entries(tops))m.visible=k===r.top
  for(const [k,m] of Object.entries(bottoms))m.visible=k===r.lower
  arms.visible=r.top!=='long';legs.visible=r.lower!=='pants'
  jacket.visible=r.jacket==='on';jacket.material.color.set(r.jacketColor)
  const selected=tops[r.top]
  bands(selected,y=>r.pattern==='stripe'&&Math.sin(y*96)>.13||r.pattern==='block'&&y>1.31?r.accent:r.topColor)
  bottoms[r.lower].material.color.set(r.lowerColor)
  shoes.visible=r.shoes!=='none';feet.visible=!shoes.visible
  feet.material=r.socks==='none'?baseFeet:cloth
  cloth.color.set(r.socksColor)
  boots.visible=r.shoes==='boots';boots.material.color.set(r.shoeColor)
  sole.visible=shoes.visible
  shoes.material.color.set(r.shoeColor)
  tint(sole,(_,y,z)=>y<.001?(r.shoes==='street'?'#f4ecdf':'#261f20'):
    r.shoes==='street'&&z>.118?'#f4ecdf':r.shoeColor)
  highSock.visible=['sport','high'].includes(r.socks)&&r.lower!=='pants'
  shortSock.visible=r.socks==='ankle'&&!boots.visible&&r.lower!=='pants'
  shortSock.material.color.set(r.socksColor)
  bands(highSock,y=>r.socks==='sport'&&((y>.29&&y<.304)||(y>.263&&y<.277))?r.accent:r.socksColor)
  gear.cloth.color.set(r.accent)
  for(const [k,m] of Object.entries(gear.items))m.visible=k===r.hat||r[k]===true
 }
 function tick(dt,forward=0,gust=0){
  const foldRate=origin.updateGarmentFlex(flex,dt,true)
  origin.updateGarmentFlutter(flutter,dt,true,{forward,gust,foldRate})
 }
 apply(input)
 return {apply,tick,read:()=>({...current}),dispose(){cloth.dispose();if(baseFeet!==skin.material)baseFeet.dispose()}}
}

export async function originAdapter(){
 const [garments,human]=await Promise.all([import('/speculum-adapters/garment-presentation.js'),import('/speculum-adapters/humanitas.js')])
 return {...garments,materialSlot:human.materialSlot}
}
