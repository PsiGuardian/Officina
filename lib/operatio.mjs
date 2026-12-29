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
 const domain=port.createOperatio(origin.toArray(),[...items.values()])
 s.site={domain,items}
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
 return {tx,phase,item,source,bins:0,profile:item.tip?{...profile,tip:item.tip,custom:true}:profile}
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
 }
 return {revision:domain.revision,cells:s.site.cells,cell:domain.cell,vessels,workJ:s.site.audit.workSpentUJ/1e6,deltaG:s.site.audit.deltaG}
}

// A single draw for the patch, updated only on a material revision or replay.
export function siteRenderer(scene,entry){
 let tiles,last
 const fills=new Map(),tmp=new T.Object3D(),dry=new T.Color(0x966742),wet=new T.Color(0x3c3930)
 function dispose(m){m.removeFromParent();m.geometry.dispose();m.material.dispose();m.dispose?.()}
 return function render(site){
  if(!site){
   if(tiles)dispose(tiles)
   for(const m of fills.values())dispose(m)
   fills.clear();tiles=last=null;return
  }
  if(!tiles){
   tiles=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:1}),site.cells.length)
   scene.add(tiles)
  }
  if(last!==site.cells){
   last=site.cells
   last.forEach((c,i)=>{
    const h=.21+c.height
    tmp.position.set(c.x,c.height-h/2,c.z);tmp.scale.set(site.cell,h,site.cell);tmp.updateMatrix()
    tiles.setMatrixAt(i,tmp.matrix)
    tiles.setColorAt(i,c.excessL>0?new T.Color(0x478eb1):dry.clone().lerp(wet,Math.sqrt(c.wet)))
   })
   tiles.instanceMatrix.needsUpdate=tiles.instanceColor.needsUpdate=true
   tiles.computeBoundingSphere()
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
