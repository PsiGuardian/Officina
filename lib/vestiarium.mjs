import {validate} from './coutura-cut.mjs'
import {fittings} from './coutura-fit.mjs'
import {standard,resizeForm} from './pannea.mjs'
import {compression,mannequin,neutral} from './draperia.mjs'
import {textileStudio,textileChoices} from './textilis.mjs'
import {lining,hipFold,anchorHem,front,measure,tailor,trims,adjustments} from './sartoria.mjs'
import {footwear} from './calceamenta.mjs'
import * as T from 'three'

// Presentation recipes only. Dimensions refer to the two verified Origins bind poses.
const textiles={topFabric:'cotton',lowerFabric:'denim',coatFabric:'wool'}
export const choices={
 topFabric:['Tissu du haut',textileChoices],
 lowerFabric:['Tissu du bas',textileChoices],
 coatFabric:['Tissu veste',textileChoices],
 top:['Haut',{tee:'T-shirt rond',v:'T-shirt col V',tank:'Débardeur',shirt:'Chemise',hood:'Sweat à capuche',elbow:'Manches ¾',long:'Manches longues'}],
 lower:['Bas',{pants:'Pantalon',jeans:'Jean droit',cargo:'Cargo',jog:'Jogging',bermuda:'Bermuda',crop:'Pantacourt',short:'Short'}],
 socks:['Chaussettes',{none:'Sans',ankle:'Courtes',high:'Montantes',sport:'Sport à bandes'}],
 shoes:['Chaussures',{street:'Baskets',sandals:'Sandales',leather:'Ville',boots:'Bottines',none:'Sans chaussures'}],
 jacket:['Veste',{off:'Sans',on:'Veste ouverte',zip:'Blouson fermé',coat:'Manteau'}],
 hat:['Tête',{none:'Sans',cap:'Casquette',beanie:'Bonnet'}],
 pattern:['Motif du haut',{plain:'Uni',stripe:'Marinière',block:'Bicolore'}]
}
export const colors={topColor:'Haut',lowerColor:'Bas',socksColor:'Chaussettes',shoeColor:'Chaussures',jacketColor:'Veste',accent:'Accessoires'}
export const extras={glasses:'Lunettes',watch:'Montre',pack:'Sac à dos'}
const base={...standard,...neutral,...textiles,grain:100,folds:100,drape:100,gap:0,ease:3,length:0,top:'tee',lower:'pants',socks:'ankle',shoes:'street',jacket:'off',hat:'none',pattern:'plain',glasses:false,watch:false,pack:false,
 topColor:'#ece5d7',lowerColor:'#365274',socksColor:'#ece4d4',shoeColor:'#b74e36',jacketColor:'#32465c',accent:'#bf5938'}
export const looks={
 'Canopée':{...base,top:'v',lower:'bermuda',frontDrop:16,backDrop:34,flare:18,kneeRoom:12,waistBand:44,topColor:'#26756b',lowerColor:'#dcc49c',shoeColor:'#604733',accent:'#db8840'},
 'Fjord':{...base,top:'long',lower:'jeans',topFabric:'wool',pattern:'block',cuffWidth:12,backDrop:46,neckline:12,ankleWidth:14,soleRise:5,topColor:'#375a7c',lowerColor:'#2e3745',accent:'#b55a39',shoes:'boots',shoeColor:'#523327'},
 'Rivage':{...base,top:'tank',lower:'bermuda',shoes:'sandals',socks:'none',topColor:'#248c91',lowerColor:'#cc985f',shoeColor:'#864126'},
 'Campus':{...base,topFabric:'wool',lowerFabric:'cotton',top:'hood',lower:'jog',topColor:'#944539',accent:'#593333',lowerColor:'#2b3843',shoeColor:'#c48f45',ease:8},
 'Safari':{...base,top:'v',lower:'cargo',shoes:'boots',topColor:'#d8cba8',accent:'#69583b',lowerColor:'#80704b',shoeColor:'#673921'},
 'Bureau':{...base,top:'shirt',lower:'jeans',shoes:'leather',topColor:'#abcde3',accent:'#325477',shoeColor:'#502f25'},
 'Hiver':{...base,top:'long',jacket:'coat',hat:'beanie',shoes:'boots',accent:'#ba955b',shoeColor:'#353037'},
 'Moto':{...base,coatFabric:'leather',jacket:'zip',lower:'jeans',shoes:'boots',jacketColor:'#872d28',shoeColor:'#342c29'},
 'Quotidien':{...base,watch:true},
 'Athlétisme':{...base,lowerFabric:'cotton',lower:'short',socks:'sport',topColor:'#126764',lowerColor:'#202c45',shoeColor:'#227778',hat:'cap',accent:'#ec762f'},
 'Bord de mer':{...base,lower:'crop',pattern:'stripe',accent:'#1e476a',lowerColor:'#ba9467',glasses:true},
 'Randonnée':{...base,top:'elbow',lower:'crop',socks:'high',shoes:'boots',pack:true,watch:true,hat:'beanie',accent:'#bd5b30',topColor:'#617344',lowerColor:'#403d31',shoeColor:'#724028',socksColor:'#a3a47a'},
 'Atelier':{...base,top:'long',jacket:'on',shoes:'boots',jacketColor:'#b46933',topColor:'#354759',lowerColor:'#293643',shoeColor:'#47352b',hat:'cap',accent:'#354759'},
 'Ville':{...base,top:'long',jacket:'on',jacketColor:'#623046',lowerColor:'#242933',shoes:'leather',shoeColor:'#392f2a',glasses:true,watch:true,accent:'#233036'},
 'Détente':{...base,top:'elbow',pattern:'block',topColor:'#8f5a78',lower:'short',socks:'high',shoes:'none',accent:'#eca786'}
}
export function recipe(input){
 input={...textiles,...input}
 const out={}
 for(const [k,[,min,max,initial]] of Object.entries(adjustments)){
  const value=input?.[k]===undefined?initial:input[k]
  if(!Number.isInteger(value)||value<min||value>max)throw Error('Mesure invalide · '+k)
  out[k]=value
 }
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
 if(input.coutura!=null)out.coutura=validate(input.coutura)
 return out
}
export const keyFor=sex=>'officina.vestiarium.1.'+sex

// Clip in bind space. New seam vertices share interpolated skin weights across faces.
// The signed field is interpolated linearly within each source triangle.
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
// A dedicated longitudinal UV avoids stretching bands across sparse triangles.
function bands(mesh,fn){
 const g=mesh.geometry,p=g.attributes.position
 if(!mesh.material.map?.isDataTexture||mesh.material.map.image.width!==1){
  if(mesh.material.map?.isDataTexture)mesh.material.map.dispose()
  const uv=g.attributes.uv1??new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++)uv.setXY(i,.5,p.getY(i)/2)
  uv.needsUpdate=true;g.setAttribute('uv1',uv)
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
 const form=mannequin(root,{torso:top,thighs:lower,foot:shoes},piece,cut)
 const rawTop=form.refs.torso.geometry,rawLower=form.refs.thighs.geometry
 const sources=[top.geometry,lower.geometry]
 const armMaterial=origin.sourceFootMaterial(skin).material
 const result=origin.fitGarmentShells(root,model,{footwear:true})
 if(result.length!==3)throw Error('Modèle ou empreinte incompatible')
 const jacket=origin.prepareGarmentLayer(root,model)
 const feet=root.getObjectByName('ARKHE_BarefootProxy')
 if(!jacket||!feet)throw Error('Couche ou pieds manquants')
 const baseFeet=feet.material
 const measures=measure(root),fit=tailor(measures),details=trims(root,measures)
 const arms={},legs={}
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
 const {shoulder,arm,elbow,forearm,knee,thigh,neck}=measures
 for(const [key,x] of [['tee',shoulder+arm*.61],['elbow',elbow+.45*forearm],['tank',shoulder+.15*arm],['v',shoulder+.54*arm]]){
  const edge=(p,i)=>{
   const u=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
   const neckCut=key==='v'?Math.max(-.022-z,neck-.136+1.53*u-y):1
   const sleeve=key==='tank'?Math.max(x-u,neck-.237-y):x-u
   return Math.min(sleeve,neckCut)
  }
  tops[key]=fabric(top,cut(rawTop,edge),key)
  arms[key]=piece(top,cut(rawTop,(p,i)=>-edge(p,i)),armMaterial,'arms_'+key)
 }
 for(const [key,y] of [['crop',knee-.175],['short',knee+.26*thigh],['bermuda',knee-.03]]){
  bottoms[key]=fabric(lower,cut(rawLower,(p,i)=>p.getY(i)-y),key)
  legs[key]=piece(lower,cut(rawLower,(p,i)=>y-p.getY(i)),armMaterial,'legs_'+key)
 }
 function cuff(name,height,offset){
  const g=cut(rawLower,(p,i)=>height-p.getY(i))
  const {position:p,normal:n}=g.attributes
  for(let i=0;i<p.count;i++){
   const k=offset*(p.getY(i)>height-.02?1.45:1)+.00085*Math.cos(32*Math.atan2(Math.abs(p.getX(i))-.112,p.getZ(i)+.046))
   p.setXYZ(i,p.getX(i)+n.getX(i)*k,p.getY(i)+n.getY(i)*k,p.getZ(i)+n.getZ(i)*k)
  }
  const m=cloth.clone();m.side=T.DoubleSide
  const mesh=piece(lower,g,m,name)
  if(name!=='boots'){
   const shift=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
   for(let i=0;i<p.count;i++)shift.setXYZ(i,n.getX(i)*.006,n.getY(i)*.006,n.getZ(i)*.006)
   shift.name='sockFit'
   g.morphAttributes.position=[shift];g.morphTargetsRelative=true;mesh.updateMorphTargets()
  }
  return mesh
 }
 const shortSock=cuff('ankle',.168,.0045),highSock=cuff('high',.32,.0045),boots=cuff('boots',.217,.014)
 for(const g of sources)g.dispose()
 const footwearApply=footwear(shoes,piece)
 shoes.visible=false
 for(const t of Object.values(tops))anchorHem(t,measures)
 const panels=lining(tops)
 const correct=hipFold(root,tops,measures)
 const compress=compression(root,tops,jacket,measures)
 const gear=accessories(root,!female)
 const flex=origin.garmentFlexRig(root),flutter=origin.garmentFlutterRig(root)
 const studio=textileStudio(origin,[...Object.values(tops),...Object.values(bottoms),jacket],measures,flex,flutter)
 studio.socks([shortSock,highSock])
 const resize=resizeForm(form,measures)
 const custom=fittings(form,measures,piece,origin.createTela)
 let current,active,inserts
 function apply(value){
  const r=recipe(value)
  resize(r)
  const closed=r.jacket==='coat'||r.jacket==='zip'
  const upper=closed||!tops[r.top]?'long':r.top,lowerKey=bottoms[r.lower]?r.lower:'pants'
  for(const [k,m] of Object.entries(tops))m.visible=k===upper
  for(const [k,m] of Object.entries(bottoms))m.visible=k===lowerKey
  for(const [k,m] of Object.entries(arms))m.visible=k===upper
  for(const [k,m] of Object.entries(legs))m.visible=k===lowerKey
  jacket.visible=r.jacket==='on';jacket.material.color.set(r.jacketColor)
  panels(jacket.visible)
  if(jacket.visible)fit(jacket,r,'outer')
  const selected=tops[upper],bottom=bottoms[lowerKey]
  fit(selected,r,closed?r.jacket:jacket.visible?'inner':r.top);fit(bottom,r,r.lower)
  const under=jacket.visible?[selected,jacket]:[selected]
  const supports=[...under,bottom,arms[upper],legs[lowerKey]].filter(o=>o?.visible)
  try{custom.apply(r,under,supports)}
  catch(error){
   if(current){const restore=current;current=null;apply(restore)}
   throw error
  }
  current=r
  inserts={arms:arms[upper],legs:legs[lowerKey],feet}
  active={top:selected,lower:bottom,outer:jacket.visible?jacket:null}
  correct(r.seat/100);compress(r.compression/100)
  studio.apply(selected,bottom,jacket,r)
  details(r)
  bands(selected,y=>closed?r.jacketColor:r.pattern==='stripe'&&Math.sin(y*96)>.13||r.pattern==='block'&&y>1.31?r.accent:r.topColor)
  front(selected,closed?'zip':r.top,r.accent,measures)
  bands(bottom,y=>y>measures.waist+.015&&y<measures.waist+.015+r.waistBand/1000||r.lower==='jog'&&y<.156?r.accent:r.lowerColor)
  footwearApply(r)
  feet.visible=['none','sandals'].includes(r.shoes)
  feet.material=r.socks==='none'?baseFeet:cloth
  cloth.color.set(r.socksColor)
  boots.visible=r.shoes==='boots';boots.material.color.set(r.shoeColor)
  highSock.visible=['sport','high'].includes(r.socks)&&lowerKey!=='pants'
  shortSock.visible=r.socks==='ankle'&&!boots.visible&&lowerKey!=='pants'
  highSock.morphTargetInfluences[0]=shortSock.morphTargetInfluences[0]=r.sockFit/6
  shortSock.material.color.set(r.socksColor)
  bands(highSock,y=>r.socks==='sport'&&((y>.29&&y<.304)||(y>.263&&y<.277))?r.accent:r.socksColor)
  gear.cloth.color.set(r.accent)
  for(const [k,m] of Object.entries(gear.items))m.visible=k===r.hat||r[k]===true
 }
 function tick(dt,forward=0,gust=0){
  correct(current.seat/100);compress(current.compression/100)
  const foldRate=origin.updateGarmentFlex(flex,dt,true)
  origin.updateGarmentFlutter(flutter,dt,true,{forward,gust,foldRate})
  studio.update()
  if(custom.state()&&dt>0){
   root.updateWorldMatrix(true,true)
   custom.tick(dt)
  }
 }
 apply(input)
 function exportables(transfer=false){
  const rows=custom.rows().slice()
  for(const [slot,mesh] of Object.entries({...active,...(transfer?inserts:{}),shoes:root.getObjectByName('Vestis_sole'),highSock,shortSock,boots}))
   if(mesh?.visible)rows.push({slot,mesh})
  return rows
 }
 return {form,measures,exportables,coutura:custom.report,tela:custom.tela,dynamics:custom.state,simulate:custom.enable,panels(slot){const mesh=active[slot];return mesh?{mesh,plan:fit.plan(mesh)}:null},apply,tick,read:()=>({...current}),dispose(){custom.clear();studio.dispose();cloth.dispose();if(baseFeet!==skin.material)baseFeet.dispose()}}
}

export async function originAdapter(){
 const [garments,human,manifest]=await Promise.all([import('/speculum-adapters/garment-presentation.js'),import('/speculum-adapters/humanitas.js'),fetch('/speculum-manifest.json').then(r=>r.json())])
 const ports=manifest.renderIdentity?.ports??[]
 const supports=ports.some(p=>p.path==='src/tela-presentation.js'&&p.sha256)
 const tela=supports?await import('/speculum-adapters/tela-presentation.js'):{}
 return {...garments,createTela:tela.createTela,materialSlot:human.materialSlot}
}
