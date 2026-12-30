import {fullPatterns,grades,pattern,shape,assemble} from './pannea.mjs'
import {patternControls,returns} from './draperia.mjs'
import * as T from 'three'

export const adjustments={...grades,...patternControls,grain:['Grain (%)',0,160,100],folds:['Plis (%)',0,140,100],drape:['Flottement (%)',0,100,100],gap:['Écart veste (mm)',0,22,0],ease:['Aisance (mm)',0,18,3],length:['Allongement (cm)',0,9,0]}
export function measure(root){
 const point=name=>root.getObjectByName(name).getWorldPosition(new T.Vector3())
 const shoulder=point('upperarm_l'),elbow=point('lowerarm_l'),wrist=point('hand_l')
 const hip=point('thigh_l'),knee=point('calf_l')
 return {shoulder:shoulder.x,arm:elbow.x-shoulder.x,forearm:wrist.x-elbow.x,elbow:elbow.x,neck:point('neck_01').y,
  waist:point('pelvis').y,thigh:hip.y-knee.y,knee:knee.y}
}

// Work from an immutable pattern. Only adjust when dimensions or style change.
// The stock hem shares thigh weights with the source suit. Re-anchor the
// last band to the pelvis so a lifted knee cannot pull individual spikes.
export function anchorHem(mesh,m){
 const g=mesh.geometry,{position:p,skinIndex:j,skinWeight:w}=g.attributes
 const hip=mesh.skeleton.bones.findIndex(b=>b.name==='pelvis')
 if(hip<0)throw Error('Bassin absent')
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)
  if(y>m.waist+.072)continue
  j.setXYZW(i,hip,0,0,0);w.setXYZW(i,1,0,0,0)
  p.setY(i,m.waist+.006+.34*(y-m.waist))
 }
}
export function tailor(m){
 const originals=new WeakMap()
 const fit=(mesh,r,style)=>{
  const g=mesh.geometry,p=g.attributes.position
  const sizes=[r.bustSize,r.midSize,r.hipSize]
  const key=sizes.concat(g.userData.garment.slot==='lower'?[style,r.ease,r.leg,r.edge,r.kneeRoom,r.ankleWidth]:[style,!!r.coutura,r.ease,r.length,r.gap,r.belt,r.chest,r.sleeve,r.edge,r.neckline,r.frontDrop,r.backDrop,r.flare,r.cuffWidth]).join('/')
  if(!originals.has(g))originals.set(g,{rest:p.clone()})
  const data=originals.get(g)
  if(data.key===key)return
  data.key=key
  const a=data.rest,lower=g.userData.garment.slot==='lower'
  const extra=r.ease*.001,coat=style==='coat'
  for(let i=0;i<p.count;i++){
   let x=a.getX(i),y=a.getY(i),z=a.getZ(i)
   const side=Math.sign(x),smooth=T.MathUtils.smoothstep
   if(style==='outer'){
    // Open front panels follow the waist while leaving the cuffs unscaled.
    const extraPanel=smooth(m.shoulder,.16,.21)*.012
    const delta=(extraPanel+r.gap*.001)*(1-smooth(Math.abs(x),.22,.42))*(1-smooth(y,1.18,1.43))
    const dist=Math.hypot(x,z+.04)||1
    x+=x*delta/dist
    z+=(z+.04)*delta/dist
    y+=Math.min(.018,delta*1.5)*(1-smooth(y,1.06,1.18))
   }else if(lower){
    const t=T.MathUtils.smoothstep(m.knee+.22-y,0,.24)
    const width=style==='jog'?.023*Math.sin(Math.PI*T.MathUtils.clamp((y-.09)/.73,0,1)):style==='cargo'?.018:style==='jeans'?.011:0
    const scale=1+((width+extra*.45)*t+r.leg*.001*(1-smooth(y,m.waist-.14,m.waist+.025)))/.092
    x=side*.112+(x-side*.112)*scale;z=(z+.04)*scale-.04
   }else{
    const hem=1-T.MathUtils.smoothstep(y,m.waist+.03,m.waist+(style==='inner'?.104:.172))
    const sleeve=T.MathUtils.smoothstep(Math.abs(x),m.shoulder+.018,m.shoulder+.11)
    const amount=style==='inner'?0:extra+(coat?.017:style==='hood'?.012:0)
    const radial=Math.hypot(x,z+.04)||1
    // Keep the inner hem closer to the trousers under a drafted panel.
    const inset=r.coutura&&r.jacket==='off'
    const hipRadius=1/Math.hypot(x/radial/(inset?.204:.235),(z+.04)/radial/(inset?.139:.177))
    const flare=Math.max(0,hipRadius+(style==='inner'?0:.008)-radial)*hem
    const free=amount*(1-T.MathUtils.smoothstep(y,m.neck-.06,m.neck+.035))
    const allowance=(r.belt*hem+r.chest*(1-hem)*(1-smooth(y,m.neck-.12,m.neck)))*.001
    const expansion=(1-sleeve)*(flare+free+allowance)/radial
    x+=x*expansion
    const underarm=smooth(y,m.waist+.13,m.waist+.29)*(1-smooth(y,m.neck-.18,m.neck-.04))
    const nearArm=smooth(Math.abs(x),.09,m.shoulder+.04)
    x-=side*.012*underarm*nearArm*(1-sleeve)
    z+=(z+.04)*expansion
    const axis=m.neck-.066
    const cuff=smooth(Math.abs(x),m.elbow+.015,m.elbow+.09)*(1-smooth(Math.abs(x),m.elbow+.145,m.elbow+.19))
    y-=cuff*(y-axis)*.13
    z-=cuff*(z+.055)*.13
    const armEase=amount+r.sleeve*.001*(1-smooth(Math.abs(x),m.elbow+.14,m.elbow+m.forearm))
    y+=sleeve*(y-axis)*armEase/.08
    z+=sleeve*(z+.055)*armEase/.08
    y-=hem*(r.length*.01+(coat?.099:0))
   }
   p.setXYZ(i,x,y,z)
  }
  shape(p,m,r)
  if(r.neckline||r.frontDrop||r.backDrop||r.flare||r.cuffWidth||r.kneeRoom||r.ankleWidth)
   assemble(data.plan??=pattern(g,a,m),p,m,r)
  returns(g,r.edge)
  p.needsUpdate=true
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 }
 fit.plan=mesh=>{
  const g=mesh.geometry,data=originals.get(g)
  if(!data)throw Error('Patron indisponible')
  return data.plan??=pattern(g,data.rest,m)
 }
 return fit
}

export function trims(root,m){
 const groups={},cloth=new T.MeshStandardMaterial(),metal=new T.MeshStandardMaterial({color:0xe9d8b8,metalness:.4})
 function mount(key,bone,draw){
  const group=new T.Group()
  group.name='Vestis_'+key
  draw((x,y,z,w,h,d,mat=cloth,rounded=false)=>{
   const part=new T.Mesh(rounded?new T.SphereGeometry(1,20,12):new T.BoxGeometry(2,2,2),mat)
   part.position.set(x,y,z);part.scale.set(w,h,d);group.add(part)
   return part
  })
  root.getObjectByName(bone).attach(group);groups[key]=group
 }
 mount('hood','spine_03',add=>{
  add(0,m.neck-.1,-.169,.151,.152,.091,cloth,true)
  for(const s of [-1,1])add(s*.081,m.neck-.029,-.05,.049,.043,.115,cloth,true)
 })
 mount('collar','spine_03',add=>{
  for(const s of [-1,1])add(s*.054,m.neck-.019,.072,.025,.048,.009).rotation.z=-s*.62
 })
 for(const [side,s] of [['l',1],['r',-1]]){
  mount('cargo_'+side,'thigh_'+side,add=>{
   add(s*.226,m.knee+.187,-.024,.018,.075,.069)
   add(s*.242,m.knee+.242,-.024,.009,.023,.072)
   add(s*.251,m.knee+.233,-.024,.004,.008,.008,metal,true)
  })
 }
 return r=>{
  const closed=['zip','coat'].includes(r.jacket)
  groups.hood.visible=r.top==='hood'&&!closed
  groups.collar.visible=r.top==='shirt'&&!closed
  groups.cargo_l.visible=groups.cargo_r.visible=r.lower==='cargo'
  cloth.color.set(r.accent)
 }
}

// Front-only bind projection for small details, preserving the existing stripe map.
export function front(mesh,style,accent,m){
 const g=mesh.geometry,p=g.attributes.position,map=mesh.material.map
 const active=['shirt','zip'].includes(style)
 const width=active?256:1
 let cached=g.userData.frontStyle
 if(!active&&!cached)return
 const uv=g.attributes.uv1
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)
  let u=p.getZ(i)>.008?T.MathUtils.clamp(.5+x,0,1):0
  if(style==='shirt'&&Math.abs(x)>m.elbow+m.forearm*.77)u=1
  uv.setXY(i,u,y/2)
 }
 uv.needsUpdate=true
 if(active){
  const data=new Uint8Array(width*1024*4)
  const rgb=parseInt(accent.slice(1),16)
  for(let i=0;i<1024;i++){
   const j=i*4
   for(let x=0;x<width;x++){
    const at=(i*width+x)*4,d=Math.abs(x-127.5)
    data[at]=map.image.data[j];data[at+1]=map.image.data[j+1];data[at+2]=map.image.data[j+2];data[at+3]=255
    if(d<2||style==='shirt'&&x>=254)data.set([rgb>>16,(rgb>>8)&255,rgb&255,255],at)
    if(style==='shirt'?Math.hypot(d*2,i%38-19)<4:d<1&&i%4<2)data.set([244,232,206,255],at)
   }
  }
  const expanded=new T.DataTexture(data,width,1024)
  expanded.channel=1;expanded.colorSpace=T.SRGBColorSpace;expanded.magFilter=expanded.minFilter=T.LinearFilter
  expanded.needsUpdate=true
  mesh.material.map=expanded;map.dispose()
 }
 g.userData.frontStyle=active
}

// A presentation corrective driven by local hip flexion. It is evaluated by
// Vestiarium's existing tick, without advancing an independent clock.
export function hipFold(root,tops,m){
 const legs=['l','r'].map(s=>{
  const bone=root.getObjectByName('thigh_'+s)
  return {bone,bind:bone.quaternion.clone()}
 })
 const channels=[]
 for(const mesh of Object.values(tops)){
  const g=mesh.geometry,p=g.attributes.position
  const indices=[]
  for(const sign of [1,-1]){
   const delta=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
   delta.name='sartoria_'+(sign===1?'l':'r')
   for(let i=0;i<p.count;i++){
    const hem=1-T.MathUtils.smoothstep(p.getY(i)-m.waist,.012,.17)
    const side=T.MathUtils.smoothstep(sign*p.getX(i),-.095,.095)
    const front=T.MathUtils.smoothstep(p.getZ(i),-.075,.064)
    const amount=hem*side*front
    delta.setXYZ(i,sign*.013*amount,.106*amount,.051*amount)
   }
   indices.push(g.morphAttributes.position.push(delta)-1)
  }
  mesh.updateMorphTargets()
  channels.push({mesh,indices})
 }
 return (gain=1)=>{
  for(let i=0;i<2;i++){
   const {bone,bind}=legs[i]
   const strength=T.MathUtils.smoothstep(bind.angleTo(bone.quaternion),.14,1.42)
   for(const {mesh,indices} of channels)if(mesh.visible)mesh.morphTargetInfluences[indices[i]]=strength*gain
  }
 }
}

// Keep the placket, cuffs and border overlap. Drop only triangles whose
// three corners lie inside the covered panels of the Origins open jacket.
export function lining(tops){
 const patterns=Object.values(tops).map(({geometry:g})=>{
  const p=g.attributes.position,full=g.index,visible=[]
  fullPatterns.set(g,full)
  const covered=i=>{
   const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
   return y>1.063&&x<.505&&(x>.078+.10*(y-1.035)||z<-.005&&y<1.416)
  }
  for(let i=0;i<full.count;i+=3){
   const a=full.getX(i),b=full.getX(i+1),c=full.getX(i+2)
   if(!(covered(a)&&covered(b)&&covered(c)))visible.push(a,b,c)
  }
  return {g,full,lining:new T.Uint32BufferAttribute(visible,1)}
 })
 return open=>{
  for(const {g,full,lining} of patterns)g.setIndex(open?lining:full)
 }
}
