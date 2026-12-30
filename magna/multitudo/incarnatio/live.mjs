import {assetKey,restPalms} from './naturalitas.mjs'
import {archive} from '../store.mjs'
import {batch,animate} from '../batches.mjs'
import {indexRig} from './style.mjs'
import {Vector3,Quaternion} from 'three'
import {aim,orientFoot,retarget} from './retarget.mjs'

const lateral=new Vector3(1,0,0)
export function stride(driver,phase,speed,accent=0){
 const rig=indexRig(driver.root)
 const base=driver.root.getWorldQuaternion(new Quaternion())
 for(const side of ['l','r']){
  const swing=Math.sin(phase)*(side==='l'?1:-1)
  rig['thigh_'+side].rotateX(swing*.41*speed)
  rig['calf_'+side].rotateX(Math.max(0,-swing)*.55*speed)
  // OFFICINA and distant poses share one heel strike / toe-off curve.
  const pitch=speed*swing*(swing>0?.23:.09)
  const rotation=new Quaternion().setFromAxisAngle(lateral,pitch).premultiply(base)
  orientFoot(driver.root,rig['foot_'+side],rotation)
  const sign=side==='l'?1:-1
  const arm=rig['upperarm_'+side],elbow=rig['lowerarm_'+side],hand=rig['hand_'+side]
  aim(arm,elbow,new Vector3(sign*.19,-1,swing*.39*speed-.12))
  aim(elbow,hand,new Vector3(sign*.13,-1,.19+swing*.42*speed+Math.max(0,speed-1)+accent*.89))
  aim(hand,rig['middle_01_'+side],new Vector3(sign*.05,-1,.11+swing*.34*speed))
 }
 restPalms(driver,accent)
}
function distant(driver,i,ms){
 animate(driver,i,ms)
 stride(driver,ms*(i>=4 ? .011 : .007)+(i%2)*Math.PI,i<2?0:i>=4?1.38:1)
}
export function levelFor(distance,last,contact){
 const limits=[4,10,23,48]
 let level=last??0
 while(level<4&&distance>limits[level]*(last==null?1:1.1))level++
 while(level>0&&distance<limits[level-1]*.9)level--
 return contact?Math.min(2,level):level
}
// Only hide the original once the replacement can be drawn in this frame.
export function liveWorld(scene,renderer,loader,report){
 const states=new Map(),groups=new Map(),hidden=[]
 let db,epoch=0,time=0,frame=0,stats,capacity
 function restore(){for(const n of hidden)n.visible=true;hidden.length=0}
 function dispose(){
  epoch++;restore()
  for(const s of [...states.values(),...groups.values()]){
   s.batch?.dispose();s.driver?.release()
  }
  states.clear();groups.clear();db?.then(x=>x?.close());db=null
 }
 function request(s,level,far){
  if(s.pending||s.level===level||s.failed===level)return
  const generation=epoch
  s.pending=true
  db??=archive(renderer,loader).catch(err=>{report(err);return null})
  db.then(async data=>{
   if(!data)throw Error('Archive indisponible')
   const driver=await data.pool.acquire(level)
   if(epoch!==generation||s.expired){driver.release();return}
   driver.root.visible=false
   if(far){
    try{s.batch=batch(scene,driver,capacity,6,distant)}
    catch(err){driver.release();throw err}
   }else{
    driver.root.traverse(n=>{if(n.isMesh){n.castShadow=typeof level==="string"?/-LOD[01]$/.test(level):level<2;n.receiveShadow=true}})
    scene.add(driver.root)
   }
   s.driver?.release();s.driver=driver;s.level=level
  }).catch(err=>{s.failed=level;report(err)}).finally(()=>{s.pending=false})
 }
 function begin(w,dt){
  restore();frame++;time+=dt;capacity=Math.max(512,w.agents.length)
  stats={paletteSolves:0,poseMs:0,female:0,near:0,instances:0,styles:0,occluded:0,waiting:0,handError:0,footError:0}
  for(const s of states.values())if(s.driver)s.driver.root.visible=false
  for(const g of groups.values())g.batch?.reset()
 }
 function pose(e,a,ctx){
  if(!e.root.visible||!indexRig(e.root).spine_03)return
  let s=states.get(a.id)
  if(s&&s.identity!==ctx.identity){s.expired=true;s.driver?.release();states.delete(a.id);s=null}
  if(!s){s={identity:ctx.identity,motion:{}};states.set(a.id,s)}
  s.seen=frame
  const contact=ctx.vehicle||ctx.bed||ctx.seat||ctx.hands.left||ctx.hands.right||ctx.important||a.traversal
  const level=s.lod=levelFor(ctx.distance,s.lod,contact)
  if(level>=3){
   const key=assetKey(ctx.identity,level)
   if(!groups.has(key))groups.set(key,{})
   const g=groups.get(key)
   g.seen=frame
   request(g,key,true)
   if(!g.batch){stats.waiting++;return}
   const speed=e.frameMotion?.speed||0
   const id=(speed>2.6?4:speed>.1?2:0)+(String(a.id).charCodeAt(String(a.id).length-1)&1)
   g.batch.put({...e.root.position,yaw:e.root.rotation.y,scale:ctx.scale,id},1)
   stats.instances++
  }else{
   s.last=frame;request(s,assetKey(ctx.identity,level),false)
   if(!s.driver){stats.waiting++;return}
   const start=performance.now()
   const errors=retarget(s.driver,e,a,{...ctx,time,state:s.motion})
   stats.poseMs+=performance.now()-start
   if(a.sex==='F')stats.female++
   stats.handError=Math.max(stats.handError,errors.handError)
   stats.footError=Math.max(stats.footError,errors.footError)
   s.driver.root.userData.agent=a.id;s.driver.root.visible=true;stats.near++
  }
  function hide(n){
   if(!n.visible||n===e.dailyProp||n===e.dailyProp?.root||n===e.phone||n===e.phone?.root)return
   if(n.isMesh){hidden.push(n);n.visible=false}
   for(const c of n.children)hide(c)
  }
  hide(e.root)
 }
 function end(){
  for(const [id,s] of states)if(frame-s.seen>120||s.last!=null&&frame-s.last>120){
   s.expired=true;s.driver?.release();states.delete(id)
  }
  for(const [key,g] of groups){
   if(frame-g.seen>120){g.expired=true;g.batch?.dispose();g.driver?.release();groups.delete(key)}
   else if(g.batch)stats.paletteSolves+=g.batch.flush(Math.floor(time*15)*1000/15)
  }
  return stats
 }
 return {dispose,begin,pose,end,styled(){stats.styles++},culled(){stats.occluded++;return true}}
}
