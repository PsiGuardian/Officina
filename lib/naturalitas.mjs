import * as T from '../three/build/three.module.js'
const V=T.Vector3,cache=new WeakMap()
// Index the static GLB in ACTUS object coordinates. Only nearby triangles
// are retained by a grip patch. Skinning and instancing need another index.
function triangles(e){
 if(!e?.mesh||!e.group)return []
 if(cache.has(e.mesh))return cache.get(e.mesh)
 const rows=[]
 let count=0,invalid=false
 e.group.updateWorldMatrix(true,true)
 const inverse=e.group.matrixWorld.clone().invert()
 e.mesh.traverse(n=>{
  if(!n.isMesh)return
  const g=n.geometry,index=g.index,length=index?.count??g.attributes.position.count
  count+=length/3
  if(n.isSkinnedMesh||n.isInstancedMesh||n.morphTargetInfluences||count>60000){invalid=true;return}
  const matrix=inverse.clone().multiply(n.matrixWorld)
  const v=i=>new V().fromBufferAttribute(g.attributes.position,index?index.getX(i):i).applyMatrix4(matrix)
  for(let i=0;i+2<length;i+=3){
   const t=new T.Triangle(v(i),v(i+1),v(i+2))
   if(t.getArea()>1e-12)rows.push({t,box:new T.Box3().setFromPoints([t.a,t.b,t.c]),name:n.name})
  }
 })
 const result=invalid?[]:rows
 cache.set(e.mesh,result);return result
}
function nearest(rows,p){
 const work=new V(),point=new V()
 let distance=Infinity,name
 for(const r of rows){
  if(r.box.distanceToPoint(p)>distance)continue
  r.t.closestPointToPoint(p,work)
  const d=work.distanceTo(p)
  if(d<distance){distance=d;point.copy(work);name=r.name}
 }
 return name===undefined?null:{point,distance,name}
}
export function gripPatch(e,a){
 if(!e?.group)return null
 const center=new V(...a.position),scale=e.group.scale.x
 const rows=triangles(e).filter(r=>r.box.distanceToPoint(center)*scale<.135)
 if(!rows.length||rows.length>3000)return null
 const first=nearest(rows,center)
 if(!first||first.distance*scale>.055)return null
 const inv=new T.Matrix4(),local=new V()
 function update(){
  e.group.updateWorldMatrix(true,false);inv.copy(e.group.matrixWorld).invert()
 }
 // Reuse scratch space for the high-frequency queries during finger fitting.
 const scratch=new V(),best=new V()
 function distance(p){
  local.copy(p).applyMatrix4(inv)
  let d=Infinity
  for(const row of rows){
   if(row.box.distanceToPoint(local)>=d)continue
   row.t.closestPointToPoint(local,scratch)
   const gap=scratch.distanceTo(local)
   if(gap<d){best.copy(scratch);d=gap}
  }
  return d*scale
 }
 function project(p){
  const gap=distance(p)
  return {point:best.clone().applyMatrix4(e.group.matrixWorld),distance:gap}
 }

 update()
 const ray=new T.Ray(),end=new V(),hit=new V()
 function crosses(a,b){
  ray.origin.copy(a).applyMatrix4(inv)
  end.copy(b).applyMatrix4(inv)
  const len=ray.origin.distanceTo(end)
  if(len<1e-8)return false
  ray.direction.subVectors(end,ray.origin).normalize()
  for(const {box,t} of rows){
   if(!ray.intersectsBox(box)||!ray.intersectTriangle(t.a,t.b,t.c,false,hit))continue
   const d=hit.distanceTo(ray.origin)
   if(d>.0001&&d<len-.0001)return true
  }
  return false
 }
 return {update,project,distance,crosses,triangles:rows.length,anchorGap:first.distance*scale}
}
export function suggest(o,e,port){
 const rows=triangles(e)
 if(!rows.length)return []
 const pot=port?.potHandles?.(e.mesh)
 if(pot)return pot
 const [x,y,z]=o.size,center=new V(...o.center)
 const dual=x*o.scale>=.4&&x*o.scale<=.78&&x>y*1.12&&z>.25*y
 const candidates=dual?[-1,1].map(side=>center.clone().add(new V(side*x*.49,y*.38,-z*.32))):
  [center.clone().add(new V(0,y*(y>x*2?.18:.37),-z*.4))]
 const points=candidates.map(p=>nearest(rows,p))
 if(points.some(p=>!p))return []
 return points.map(p=>({kind:'grasp',position:p.point.toArray()}))
}
// Conservative envelope of an interpolated orientation and linear travel.
export function sweptLoad(o,g,from,to,boxes){
 if(!boxes.length)return null
 const half=new V(...o.size).multiplyScalar(g.scale.x*.5)
 const offset=new V(...o.center).multiplyScalar(g.scale.x)
 const start=offset.clone().applyQuaternion(from.quaternion).add(from.position)
 const end=offset.clone().applyQuaternion(to.quaternion).add(to.position)
 const delta=end.clone().sub(start),length=delta.length()
 const q=from.quaternion.clone().slerp(to.quaternion,.5)
 const ext=new T.Box3(half.clone().negate(),half).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)).getSize(new V()).multiplyScalar(.5)
 const angle=from.quaternion.angleTo(to.quaternion)
 const vertical=ext.y
 ext.addScalar((half.length()+offset.length())*angle*.5)
 if(Math.abs(to.quaternion.clone().multiply(from.quaternion.clone().invert()).y)>=Math.sin(angle/2)-1e-10)ext.y=vertical
 const ray=new T.Ray(start,delta.normalize()),hit=new V()
 for(const {box,id} of boxes){
  if(id===o.id)continue
  const expanded=box.clone().expandByVector(ext).expandByScalar(-.001)
  if(expanded.containsPoint(start))return id
  if(length&&ray.intersectBox(expanded,hit)&&hit.distanceTo(start)<=length)return id
 }
 return null
}
export function carryAdmission(s,entry,next,yaw){
 if(!s.carry||s.flow)return true
 const o=s.carry,g=entry(o.id).group
 const turn=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw-s.yaw)
 const target={position:g.position.clone().sub(s.feet).applyQuaternion(turn).add(next),quaternion:turn.clone().multiply(g.quaternion)}
 const hit=sweptLoad(o,g,g,target,s.obstacles)
 s.blockedBy=hit
 return hit===null
}
