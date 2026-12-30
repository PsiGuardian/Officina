import {registerHooks} from 'node:module'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
registerHooks({resolve(k,c,next){
 const path=k==='three'?'build/three.module.js':k.startsWith('three/addons/')?k.replace('three/addons/','examples/jsm/'):null
 return path?{shortCircuit:true,url:new URL('../three/'+path,import.meta.url).href}:next(k,c)
}})
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const {Scene,Vector3,Quaternion}=await import('three')
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {bindPerformance}=await import('../preview.mjs')
const {cast,dynamics,ids,roll,express,fingers}=await import('../incarnatio/naturalitas.mjs')
const {signature,indexRig}=await import('../incarnatio/style.mjs')
const {batch}=await import('../batches.mjs')
const {stride}=await import('../incarnatio/live.mjs')
const actor={id:'a11',sex:'F'},state={}
assert.equal(cast(actor),cast({...actor}))
assert.equal(cast({...actor,family:{humanum:'original'}}),null)
const a=dynamics(state,actor,{time:1,speed:0})
const b=dynamics(state,actor,{time:1.04,speed:5,talking:true})
assert(b.walk>a.walk&&b.walk<1&&b.voice>0&&b.voice<1)
assert.equal(dynamics(state,actor,{time:1.04,speed:5}).walk,b.walk)
assert.equal(roll(new Vector3(0,-.08,.14),new Vector3(0,.1,0),(x,z)=>z>0?.25:0,actor).y,-.08)
assert(roll(new Vector3(0,-.08,.14),new Vector3(0,.1,0),(x,z)=>z*.25,actor).y>-.08)
const base=new URL('../',import.meta.url)
const manifest=JSON.parse(read(new URL('assets.json',base)))
for(const id of ids){
 const row=manifest[id==='HUM-005'?-1:id]
 const bytes=Buffer.concat(row.parts.map(p=>read(new URL(p,base))))
 const model=bindPerformance(await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,''))
 const rig=indexRig(model.root)
 assert.equal(Object.keys(rig).filter(n=>/^(thumb|index|middle|ring|pinky)_0[123]_[lr]$/.test(n)).length,30)
 assert('Smile'in model.expression&&'Blink_L'in model.expression)
 for(const side of ['l','r'])model.pose[side]=Array.from({length:5},(_,i)=>fingers(signature(actor),b,i,side==='l'?1:-1))
 // Studio and crowd must keep the same sagittal plane through the cycle.
 const soles=[rig.foot_l,rig.foot_r].map(bone=>{
  const local=new Vector3(0,1,0).applyQuaternion(bone.getWorldQuaternion(new Quaternion()).invert())
  return ()=>local.clone().applyQuaternion(bone.getWorldQuaternion(new Quaternion()))
 })
 for(const speed of [1,1.38])for(let n=0;n<16;n++){
  model.apply();stride(model,n*Math.PI/8,speed)
  for(const sample of soles){
   const axis=sample()
   assert(Math.abs(axis.x)<.001&&axis.y>.94)
  }
 }
 model.apply();stride(model,1.3,1,b.accent)
 const wrist=rig.hand_r.quaternion.clone(),free=rig.index_01_l.quaternion.clone()
 express(model,actor,b,{right:true})
 assert(wrist.equals(rig.hand_r.quaternion)&&!free.equals(rig.index_01_l.quaternion))
 for(const bone of Object.values(rig))assert(bone.matrixWorld.elements.every(Number.isFinite))
 const scene=new Scene(),group=batch(scene,model,8,6)
 const put=id=>group.put({id,yaw:0,x:0,z:0},1)
 put(0);put(0);put(2)
 assert.equal(group.flush(60),2)
 assert.equal(group.flush(60),0)
 put(4);assert.equal(group.flush(60),1)
 group.reset();assert.equal(group.flush(120),0)
 group.dispose();assert.equal(scene.children.length,0)
 console.log(id,Object.keys(rig).length,'joints OK')
}
