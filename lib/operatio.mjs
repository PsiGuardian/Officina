import * as T from '../three/build/three.module.js'
const V=T.Vector3
export function defaultsFor(role){
 const capacityL={source:12,receiver:6,bucket:4,shovel:1}[role]
 return {role,capacityL,waterL:role==='source'||role==='bucket'?capacityL:0,radius:.24,scoopG:1200}
}
export function attachSite(s,objects,entry){
 const port=s.native?.corpus
 if(!port?.createOperatio)return
 const items=new Map()
 for(const o of objects){
  if(o.actor||o===s.actor)continue
  const e=entry(o.id),profile=port.toolProfile(e.mesh)
  const config=o.operation??(profile&&defaultsFor(profile.kind))
  if(!config)continue
  const {role,capacityL,waterL,radius}=config
  const center=new V(...o.center),p=center.clone()
  p.y-=o.size[1]/2
  const position=e.group.localToWorld(p).toArray()
  const key='vessel.'+items.size
  const lip=o.anchors.find(a=>a.kind==='opening')
  const blade=o.anchors.find(a=>a.kind==='edge')
  const top=center.clone();top.y+=o.size[1]/2
  const point=lip?new V(...lip.position):top
  const item={key,role,config,o,position,capacityL,area:Math.PI*radius**2,waterG:Math.round(waterL*1000),point,
   tip:(role==='shovel'?blade:lip)?.position,group:e.group}
  items.set(o.id,item)
 }
 if(!items.size)return
 const origin=s.feet.clone().add(new V(0,0,.9).applyAxisAngle(new V(0,1,0),s.yaw))
 origin.y=0
 const initialYaw=s.yaw
 const domain=port.createOperatio(origin.toArray(),[...items.values()])
 s.site={domain,items,experiment(mode){
  if(s.flow||s.carry)throw Error('Reposer les outils avant de réinitialiser le banc.')
  // Keep the empty bucket clear of the crest and the downstream channel.
  const centre=origin.clone().add(new V(0,0,.5).applyAxisAngle(new V(0,1,0),initialYaw))
  const replacement=port.createOperatio(centre.toArray(),[...items.values()])
  replacement.dam(mode)
  Object.assign(this,{domain:replacement,paused:true,revision:null,fault:null,elapsed:0,locks:[]})
  s.lastTool=null
 }}
}
// Host clock only. Keep the tool transaction isolated until commit or undo.
export function tickSite(s,dt){
 const site=s.site
 if(!site||site.paused||s.flow?.tx||site.fault||!(dt>0))return
 const {domain,items}=site
 const bucket=items.get(s.carry?.id)
 const sprint=!s.flow&&s.walk==='run'&&bucket?.role==='bucket'
 if(!domain.active&&!sprint){site.elapsed=0;return}
 site.elapsed=(site.elapsed??0)+Math.min(.3,dt)
 while(site.elapsed>=.1-1e-9){
  site.elapsed-=.1
  if(sprint&&domain.content(bucket.key).waterG>bucket.capacityL*850){
   const lip=mouth(bucket)
   if(domain.level(lip.x,lip.z)!=null){
    const tx=domain.begin(bucket.key,s.feet.toArray(),lip.toArray())
    try{
     if(!receiver(s,lip)&&tx.pour(lip.toArray(),null,1.66,.04)){
      const receipt=tx.commit()
      s.lastTool={phase:'clapot',...receipt}
     }else tx.cancel()
    }catch{tx.cancel()}
   }
  }
  try{domain.advance()}catch(error){site.fault=error.message;return}
 }
}
export function carriedKg(s,o){
 const x=s.site?.items.get(o.id)
 const contents=x?(s.flow?.tx?.read()??s.site.domain.content(x.key)):null
 return (o.massKg??1)+(contents?.massG??0)/1000
}
function mouth(item){return item.group.localToWorld(item.point.clone())}
function receiver(s,p){
 let best=null,high=-Infinity
 for(const x of s.site.items.values()){
  if(x.o===s.carry||s.hidden.has(x.o.id)||!['receiver','bucket','source'].includes(x.role))continue
  const c=mouth(x)
  if(c.y<=p.y&&c.y>high&&Math.hypot(p.x-c.x,p.z-c.z)<=x.config.radius){high=c.y;best=x}
 }
 // No transfer through a table or another solid.
 for(const {box,id} of s.obstacles){
  if(best?.o.id===id)continue
  if(p.x>=box.min.x&&p.x<=box.max.x&&p.z>=box.min.z&&p.z<=box.max.z&&box.max.y>Math.max(0,high)&&box.min.y<p.y)
   throw Error('Trajet du liquide obstrué')
 }
 return best
}
export function prepareWork(s,o,profile,fill){
 const item=s.site?.items.get(o.id)
 if(!item||item.role!==profile.kind)throw Error('Zone de travail incompatible')
 const {domain}=s.site,stock=domain.content(item.key)
 if(fill&&item.role!=='bucket')throw Error('Tenir un seau pour remplir')
 let source
 if(fill){
  if(stock.waterG>=item.capacityL*1000)throw Error('Seau plein')
  let distance=1.5
  for(const x of s.site.items.values()){
   if(x.role!=='source'||s.hidden.has(x.o.id)||!domain.content(x.key).waterG)continue
   const gap=mouth(x).distanceTo(s.feet)
   if(gap<=distance){distance=gap;source=x}
  }
  if(!source)throw Error('Approcher une réserve contenant de l’eau')
 }else if(item.role==='bucket'&&!stock.waterG)throw Error('Seau vide · B près de la réserve')
 const phase=fill?'remplir':item.role==='bucket'?'verser':stock.soilG?'décharger':'creuser'
 const position=item.group.localToWorld(new V(...o.center)).toArray()
 const tx=domain.begin(item.key,s.feet.toArray(),position)
 const front=s.feet.clone().add(new V(0,0,.8).applyAxisAngle(new V(0,1,0),s.yaw))
 const resistance=phase==='creuser'?domain.resistanceAt(front.x,front.z):1
 return {tx,phase,item,source,resistance,bins:0,profile:item.tip?{...profile,tip:item.tip,custom:true}:profile}
}
export function sampleWork(s,f,tip,pose,ready,active){
 const {tx,phase}=f
 const level=s.site.domain.level(tip.x,tip.z)
 if(phase==='verser'){
  f.spout=null
  if(!ready||pose.tilt<=Math.PI/2)return
  const dest=receiver(s,tip)
  if(!dest&&level==null)throw Error('Viser la parcelle ou un récipient')
  f.floor=dest?mouth(dest).y:level
  // Six metered portions over the central opening interval, independent of RAF.
  const limit=Math.min(6,Math.max(0,Math.floor((f.progress-.37)/.055)+1))
  while(f.bins<limit){
   const g=tx.pour(tip.toArray(),dest?.key,pose.tilt,.066)
   if(g){f.contact=true;f.impact=tip.toArray();f.receiver=dest?.o.name??'Sol'}
   f.bins++
  }
  if(f.contact&&tx.read().waterG>0)f.spout=tip.toArray()
  return
 }
 if(f.contact||!ready||f.progress<.47||f.progress>.61)return
 if(phase==='remplir'){
  tx.fill(f.source.key);f.receiver=f.source.o.name;f.impact=mouth(f.source).toArray()
 }else{
  if(level==null)throw Error('Viser la parcelle de terre')
  if(active.length!==2)return
  if(phase==='creuser'){
   if(Math.abs(tip.y-level)>.012)return
   tx.dig(tip.toArray(),f.item.config.scoopG)
  }else tx.dump(tip.toArray())
  f.impact=tip.toArray();f.floor=level
 }
 f.contact=true
}
export function siteSnapshot(s){
 if(!s.site)return null
 const {items,domain}=s.site
 const pending=s.flow?.reverse?null:s.flow?.tx
 const vessels=[...items.values()].map(x=>({id:x.o.id,role:x.role,capacityL:x.capacityL,radius:x.config.radius,tip:x.tip,point:x.point.toArray(),
  ...(pending?pending.read(x.key):domain.content(x.key))}))
 if(s.site.revision!==domain.revision){
  s.site.revision=domain.revision;s.site.cells=Array.from(domain.columns.values())
  s.site.audit=domain.report()
  s.site.free=s.site.cells.reduce((n,c)=>n+c.waterG-c.boundG,0)
  s.site.bound=s.site.cells.reduce((n,c)=>n+c.boundG,0)
 }
 return {revision:domain.revision,free:s.site.free,bound:s.site.bound,material:domain.material,sediment:s.site.audit.sediment,flux:s.site.audit.flux,cells:s.site.cells,cell:domain.cell,vessels,workJ:s.site.audit.workSpentUJ/1e6,deltaG:s.site.audit.deltaG}
}

// Shared vertices join neighbouring cell centres. Only rebuild on revision.
export function siteRenderer(scene,entry){
 let terrain,pools,last,vectors
 const fills=new Map(),tmp=new T.Object3D(),wet=new T.Color(0x3c3930)
 function dispose(m){m.removeFromParent();m.geometry.dispose();m.material.dispose();m.dispose?.()}
 return function render(site){
  if(!site){
   if(terrain){dispose(terrain);dispose(pools);if(vectors)dispose(vectors);vectors=null}
   for(const m of fills.values())dispose(m)
   fills.clear();terrain=pools=last=null;return
  }
  const n=Math.sqrt(site.cells.length),steps=n*2
  if(!terrain){
   const geo=new T.PlaneGeometry(n*site.cell,n*site.cell,steps,steps)
   geo.rotateX(-Math.PI/2)
   geo.setAttribute('color',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3))
   terrain=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}))
   const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
   pools=new T.InstancedMesh(plane,new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.76,roughness:.16,depthWrite:false}),site.cells.length)
   scene.add(terrain,pools)
   if(n>1){
    const arrows=new T.ConeGeometry(.012,.1,5).rotateX(Math.PI/2)
    vectors=new T.InstancedMesh(arrows,new T.MeshBasicMaterial({color:0xdaffff}),site.cells.length)
    scene.add(vectors)
   }
  }
  if(last!==site.cells){
   last=site.cells
   const dry=new T.Color(({sable:0xd9b97b,argile:0xa95840})[site.material]??0x966742)
   const {position,color}=terrain.geometry.attributes
   const at=(i,j)=>last[Math.max(0,Math.min(n-1,i))*n+Math.max(0,Math.min(n-1,j))]
   for(let j=0,k=0;j<=steps;j++)for(let i=0;i<=steps;i++,k++){
    const x=i/2-.5,z=j/2-.5
    let h=0,w=0
    for(const a of [Math.floor(x),Math.ceil(x)])for(const b of [Math.floor(z),Math.ceil(z)]){
     const c=at(a,b)
     h+=c.height/4;w+=c.wet/4
    }
    position.setXYZ(k,last[0].x+x*site.cell,h,last[0].z+z*site.cell)
    dry.clone().lerp(wet,Math.sqrt(w)).toArray(color.array,k*3)
   }
   position.needsUpdate=color.needsUpdate=true
   terrain.geometry.computeVertexNormals();terrain.geometry.computeBoundingSphere()
   if(vectors)vectors.count=0
   pools.count=0
   for(const c of last)if(c.excessL>0){
    tmp.position.set(c.x,c.height+c.excessL*.001/site.cell**2+.0002,c.z)
    tmp.rotation.set(0,0,0)
    tmp.scale.set(site.cell,1,site.cell);tmp.updateMatrix()
    const turbidity=Math.min(1,(c.suspendedG??0)/(c.excessL*250))
    pools.setColorAt(pools.count,new T.Color(0x439bd4).lerp(new T.Color(0xb87537),turbidity))
    pools.setMatrixAt(pools.count++,tmp.matrix)
    const speed=Math.hypot(c.vx,c.vz)
    if(vectors&&speed>.01){
     tmp.position.y+=.018
     tmp.rotation.y=Math.atan2(c.vx,c.vz)
     tmp.scale.set(1,1,Math.min(1.7,.45+speed*.65))
     tmp.updateMatrix();vectors.setMatrixAt(vectors.count++,tmp.matrix)
    }
   }
   pools.visible=pools.count>0;pools.instanceMatrix.needsUpdate=true
   if(pools.instanceColor)pools.instanceColor.needsUpdate=true
   pools.computeBoundingSphere()
   if(vectors){
    vectors.visible=vectors.count>0;vectors.instanceMatrix.needsUpdate=true
    vectors.computeBoundingSphere()
   }
  }
  for(const x of site.vessels){
   const dirt=x.role==='shovel',g=entry(x.id).group
   let m=fills.get(x.id)
   if(!m){
    m=new T.Mesh(dirt?new T.IcosahedronGeometry(1,1):new T.CylinderGeometry(1,1,.005,32),
      new T.MeshStandardMaterial({color:dirt?0x825632:0x389dd5,roughness:dirt?1:.2}))
    fills.set(x.id,m);scene.add(m)
   }
   m.visible=x.massG>0&&g.visible
   if(!m.visible)continue
   if(dirt){
    m.position.copy(g.localToWorld(new V(...(x.tip??[0,0,-.068])).add(new V(0,.122,.103))))
    m.quaternion.copy(g.quaternion)
    m.scale.set(.082,.083,.045).multiplyScalar(Math.cbrt(x.soilG/1200))
   }else{
    const top=g.localToWorld(new V(...x.point))
    const depth=Math.min(.25,x.capacityL/1000/(Math.PI*x.radius**2))
    m.position.copy(top);m.position.y-=.01+depth*(1-x.waterG/(1000*x.capacityL))
    m.scale.set(x.radius*.91,1,x.radius*.91)
    if(new V(0,1,0).applyQuaternion(g.quaternion).y<.94)m.visible=false
   }
  }
 }
}
