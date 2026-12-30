import * as T from 'three'
import {rank,hidden,transition,coverage,fit,profile,cost} from './policy.mjs'
import {archive} from './store.mjs'
import {animate,batch,dissolve} from './batches.mjs'

export function population(n){
 return Array.from({length:n},(_,id)=>{
  // Fixed deterministic layout, stable prefixes across all five loads.
  const i=id*137%250
  return {id,x:((i%25)-12)*1.62,z:-Math.floor(i/25)*1.85,yaw:.52*Math.sin(i*31.44+i*.47)}
 })
}
export async function createCrowd(renderer,scene,config=profile(),capacity=250){
 const db=await archive(renderer)
 const cache=new Map(),actors=new Map(),states=new Map()
 const frustum=new T.Frustum(),vp=new T.Matrix4(),v=new T.Vector3(),box=new T.Sphere(v,1.43)
 let stopped=false,clock=0
 function reserve(n){
  let entry=cache.get(n)
  if(!entry){
   entry={n,used:clock}
   cache.set(n,entry)
   entry.promise=db.pool.acquire(n).then(driver=>{
    if(stopped||cache.get(n)!==entry){driver.release();return}
    entry.driver=driver
    if(n>=3)entry.batch=batch(scene,driver,capacity,config.phases)
   }).catch(err=>{cache.delete(n);entry.driver?.release();throw err})
  }
  entry.used=clock
  return entry.promise
 }
 function evict(e){
  cache.delete(e.n);e.batch?.dispose();e.driver?.release()
 }
 function individual(key,p,n,alpha,time,classic){
  let a=actors.get(key)
  if(!a){
   a={cut:{value:1},closed:false,materials:[]}
   actors.set(key,a)
   a.promise=db.pool.acquire(n).then(d=>{
    if(a.closed){d.release();return}
    a.driver=d
    if(!classic)d.root.traverse(m=>{
     if(!m.isMesh)return
     const orig=m.material,personal=orig.clone()
     personal.onBeforeCompile=orig.onBeforeCompile
     personal.customProgramCacheKey=()=>orig.customProgramCacheKey()
     dissolve(personal,a.cut)
     m.material=personal;a.materials.push(personal)
    })
    scene.add(d.root)
   })
  }
  a.used=true;a.cut.value=coverage(alpha)
  if(!a.driver)return a.promise
  const root=a.driver.root
  root.visible=true;root.position.set(p.x,0,p.z);root.rotation.y=p.yaw
  if(a.tick!==time){animate(a.driver,classic?p.id%config.phases:p.id,time);a.tick=time;return 1}
  return 0
 }
 function drop(key,a){
  a.closed=true;a.driver?.release()
  for(const m of a.materials)m.dispose()
  actors.delete(key)
 }
 async function update(points,camera,height,now,{wall=null,classic=false,fixed=null,focus=null,velocity=0,wait=false}={}){
  if(stopped||points.length>capacity)throw Error('État de foule invalide')
  clock=now
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const scale=height*camera.projectionMatrix.elements[5]*.905
  const records=[],wants=[],predict=[],selected=new Set(),pending=[]
  let culled=0,occluded=0,solves=0
  for(const p of points){
   selected.add(p.id)
   v.set(p.x,.92,p.z)
   if(!frustum.intersectsSphere(box)){culled++;continue}
   if(!classic&&hidden(p,camera.position,wall)){occluded++;continue}
   const d=Math.max(.1,-v.applyMatrix4(camera.matrixWorldInverse).z)
   const state=states.get(p.id)??{}
   states.set(p.id,state)
   const goal=fixed??rank(scale/d,state.intent??null,p.id===focus)
   state.intent=goal
   records.push({p,state,goal});wants.push(goal)
   if(velocity&&fixed===null)predict.push(rank(scale/Math.max(.1,d-velocity*config.lead),goal,false))
  }
  for(const id of states.keys())if(!selected.has(id))states.delete(id)
  const plan=fit(wants,config.budget)
  const live=new Set(plan.keep)
  let planned=plan.used
  for(const n of new Set(predict)){
   if(!live.has(n)&&planned+cost[n]<=config.budget/1048576){live.add(n);planned+=cost[n]}
  }
  for(const e of cache.values()){
   if(!live.has(e.n)&&e.until>now&&planned+cost[e.n]<=config.budget/1048576){
    live.add(e.n);planned+=cost[e.n]
   }
  }
  for(const n of live){
   const task=reserve(n)
   if(predict.includes(n))cache.get(n).until=now+650
   if(wait||n===4)pending.push(task)
   else task.catch(config.onError??console.error)
  }
  await Promise.all(pending)
  if(stopped)return
  for(const e of cache.values())e.batch?.reset()
  for(const a of actors.values())a.used=false
  const totals={},jobs=[]
  for(const {p,state,goal} of records){
   let n=plan.resolve(goal)
   if(!cache.get(n)?.driver)n=cache.get(state.level)?.driver?state.level:4
   if(state.from!=null&&!cache.get(state.from)?.driver)state.from=null
   if(!cache.get(state.level)?.driver)state.level=null
   for(const [level,alpha] of transition(state,n,now,config.fadeMs??280)){
    if(alpha===0&&!Object.is(alpha,-0))continue
    const e=cache.get(level);live.add(level);e.used=now
    const time=level>=3?Math.floor(now*(level===4?8:15)/1000)*(1000/(level===4?8:15)):now
    totals[level]=(totals[level]||0)+1
    if(!classic&&level>=3)e.batch.put(p,alpha)
    else{
     const key=(classic?'c':'n')+level+'/'+p.id
     const value=individual(key,p,level,alpha,time,classic)
     if(typeof value==='number')solves+=value
     else jobs.push(value.then(()=>{if(!stopped&&actors.has(key))solves+=individual(key,p,level,alpha,time,classic)}))
    }
   }
  }
  await Promise.all(jobs)
  for(const [key,a] of actors)if(!a.used)drop(key,a)
  let resident=0
  for(const e of cache.values()){
   if(!live.has(e.n)){evict(e);continue}
   if(e.driver)resident+=cost[e.n]
   const hz=e.n===4?8:15
   if(e.batch)solves+=e.batch.flush(Math.floor(now*hz/1000)*1000/hz)
  }
  return {solves,culled,occluded,submitted:records.length,totals,resident,loads:db.counts.loads,bytes:db.counts.bytes}
 }
 return {update,reserve,dispose(){
  stopped=true
  for(const [key,a] of actors)drop(key,a)
  for(const e of cache.values())evict(e)
  db.close()
 }}
}
