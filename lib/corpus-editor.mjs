import * as T from '../three/build/three.module.js'
const V=T.Vector3,up=new V(0,1,0),deg=T.MathUtils.radToDeg
export function axisDelta(frame,worldAxis,meters,snap){
 const distance=snap?Math.round(meters*100)/100:meters
 return frame.worldToLocal(frame.getWorldPosition(new V()).addScaledVector(worldAxis,distance))
}
export function angleDelta(a,b,normal,snap){
 const degrees=deg(Math.atan2(normal.dot(a.clone().cross(b)),a.dot(b)))
 return snap?Math.round(degrees/15)*15:degrees
}
export function editor({scene,camera,canvas,controls,current,entry,commit,active,status,reset}){
 const rig=new T.Group(),ray=new T.Raycaster(),parts=[],past=[],future=[]
 let selected=null,drag=null
 scene.add(rig);rig.visible=false
 const add=(geometry,color,axis,spin=false)=>{
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,opacity:.94}))
  mesh.userData={axis,spin};mesh.renderOrder=1200
  rig.add(mesh);parts.push(mesh);return mesh
 }
 for(const [axis,color] of [[new V(1,0,0),0xff615b],[up,0x71e998],[new V(0,0,1),0x51afff]]){
  const q=new T.Quaternion().setFromUnitVectors(up,axis)
  for(const geo of [new T.CylinderGeometry(.032,.032,.8,10).translate(0,.4,0),new T.ConeGeometry(.085,.24,16).translate(0,.92,0)])add(geo,color,axis).quaternion.copy(q)
 }
 add(new T.TorusGeometry(.62,.032,8,64),0xffc258,up,true).rotation.x=Math.PI/2
 const pointer=add(new T.ConeGeometry(.075,.21,12).rotateX(Math.PI/2).translate(0,0,.62),0xffc258,up,true)
 const preview=new T.Group()
 rig.add(preview)
 const digits=Array.from({length:5},(_,i)=>{
  const part=new T.Mesh(new T.BoxGeometry(.046,.04,.24).translate(0,0,.12),new T.MeshBasicMaterial({color:i?0x58ecc6:0xffc258,depthTest:false}))
  part.position.set((i-2)*.072,0,.15)
  part.renderOrder=1201;preview.add(part);return part
 })
 function close(){
  if(drag)finish(null,false)
  selected=null;rig.visible=false
 }
 function choose(o,index){
  if(active())return
  close();reset();selected={o,index}
  status('CORPUS · Glisser X rouge, Y vert, Z bleu. Anneau or = orientation. Maj = 1 cm ou 15°. Échap = fermer.')
  draw()
 }
 function draw(){
  if(!selected)return
  const {o,index}=selected,a=o.anchors[index]
  if(current()!==o||active()||!a)return close()
  if(drag)return
  const g=entry(o.id).group
  rig.position.copy(g.localToWorld(new V(...a.position)))
  pointer.rotation.y=T.MathUtils.degToRad(a.yaw||0)
  preview.visible=['grasp','hand'].includes(a.kind)
  preview.rotation.set(0,pointer.rotation.y,T.MathUtils.degToRad(a.roll??0),'YXZ')
  digits.forEach((p,i)=>{p.rotation.x=(i?-1:1)*(a.curl?.[i]??1)*1.1})
  g.getWorldQuaternion(rig.quaternion)
  rig.scale.setScalar(Math.max(.05,camera.position.distanceTo(rig.position)*.16))
  rig.visible=true;rig.updateMatrixWorld(true)
 }
 function cast(e){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!selected||drag||e.button!==0)return
  draw();if(!selected)return
  cast(e)
  const hit=ray.intersectObjects(parts,false)[0]
  if(!hit)return
  const {axis,spin}=hit.object.userData,n=axis.clone().applyQuaternion(rig.quaternion)
  const normal=spin?n:ray.ray.direction.clone().addScaledVector(n,-ray.ray.direction.dot(n)).normalize()
  if(Math.abs(normal.dot(ray.ray.direction))<.025)return status('Tournez la caméra pour dégager cet axe.')
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,rig.position)
  const start=ray.ray.intersectPlane(plane,new V())
  if(!start)return
  e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId)
  const {o,index}=selected
  drag={id:e.pointerId,plane,start,n,spin,origin:rig.position.clone(),old:o.anchors[index],enabled:controls.enabled}
  controls.enabled=false
 },true)
 canvas.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  cast(e)
  const {start,plane,n,spin,origin,old}=drag,point=ray.ray.intersectPlane(plane,new V())
  if(!point)return
  if(spin){
   const yaw=(old.yaw||0)+angleDelta(start.clone().sub(origin),point.sub(origin),n,e.shiftKey)
   pointer.rotation.y=T.MathUtils.degToRad(yaw)
   drag.next={...old,yaw:((yaw+540)%360)-180}
  }else{
   const frame=entry(selected.o.id).group
   const local=axisDelta(frame,n,point.sub(start).dot(n),e.shiftKey).add(new V(...old.position))
   drag.next={...old,position:local.toArray()}
   rig.position.copy(frame.localToWorld(local))
  }
  status('CORPUS · '+(spin?drag.next.yaw.toFixed(1)+'°':drag.next.position.map(x=>x.toFixed(3)).join(' / ')+' m'))
 },true)
 function apply(change,reverse){
  const {o,index,old,next}=change
  if(current()!==o||o.anchors[index] !== (reverse?next:old)||active())throw Error('Ce repère a changé. Sélectionnez de nouveau le point.')
  commit(o,o.anchors.map((a,i)=>i===index?(reverse?old:next):a))
 }
 function finish(e,save){
  if(!drag||e&&drag.id!==e.pointerId)return
  const d=drag;drag=null;controls.enabled=d.enabled
  if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id)
  if(save&&d.next){
   const change={...selected,old:d.old,next:d.next}
   try{apply(change,false);past.push(change);if(past.length>64)past.shift();future.length=0}
   catch(err){status(err.message,true)}
  }
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>finish(e,type==='pointerup'),true)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')close()})
 function undo(reverse){
  const src=reverse?past:future,dst=reverse?future:past
  if(!src.length)return
  const c=src.at(-1)
  try{apply(c,reverse);dst.push(src.pop());choose(c.o,c.index)}
  catch(e){src.length=0;status(e.message,true)}
 }
 return {choose,undo,draw,close}
}
