import * as T from 'three'
import {assetKey,dynamics,express,fingers} from './naturalitas.mjs'
import {archive} from '../store.mjs'

import {sampleIdle} from '../face.mjs'
import {expression,styleUAL,signature} from './style.mjs'
import {stride} from './live.mjs'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),out=document.querySelector('output')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.005,30)
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
renderer.setClearColor(0x21353f)
const key=new T.DirectionalLight(0xffeddb,2.4),rim=new T.DirectionalLight(0xbedfff,2.1)
key.position.set(3,5,4);rim.position.set(-2,3,-2)
scene.add(key,rim,new T.HemisphereLight(0xe4efff,0xdbbfaa,1.45))
const inputs=['Pouce','Index','Majeur','Annulaire','Auriculaire'].map(name=>{
 const label=document.createElement('label'),input=document.createElement('input')
 input.type='range';input.min=0;input.max=100;input.value=0
 label.append(name,input);$('fingers').append(label);return input
})
let yaw=0,paused=false,t=0,last=0,actor,token=0
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))yaw+=e.movementX*.01}
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Reprendre':'Figer la pose'}
const pool=archive(renderer)
let resident,state={}
async function select(){
 const id=$('actor').value,seq=++token
 out.value='Chargement…'
 try{
  const next=await (await pool).pool.acquire(assetKey(id,+$('lod').value))
  if(seq!==token){next.release();return}
  actor?.release();actor=next;scene.add(actor.root)
  resident={id,sex:+id.slice(-1)%2?'M':'F',family:{}}
  $('sculpt').hidden=id!=='HUM-002'||+$('lod').value>2
  state={}
  $('style').value=resident.sex==='F'?'elegante':'directe'
  out.value=id+' · LOD '+$('lod').value+(+$('lod').value>2?' · visage simplifié':' · 30 phalanges')
 }catch(err){out.value=err.message}
}
$('actor').onchange=$('lod').onchange=select
$('angle').onchange=()=>{yaw=(Number($('angle').value)||0)*Math.PI/180}
$('neutral').onclick=()=>{
 paused=true;t=0;state={};yaw=0
 $('pause').textContent='Reprendre'
 for(const id of ['angle','action','speed','mood'])$(id).selectedIndex=0
 for(const id of ['smile','openSmile','lids'])$(id).value=0
 $('view').value='face'
}
select()
function draw(now){
 const dt=Math.min(.06,(now-last)/1000);last=now
 if(!actor)return
 const speed=+$('speed').value
 if(!paused)t+=dt
 const phase=t*(speed>1?11:speed?7:1.6)
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!(w&&h))return
 if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 resident.family.motionStyle=$('style').value
 const k=dynamics(state,resident,{time:t,speed:speed*1.6,phase,talking:$('action').selectedIndex===1})
 const busy=inputs.some(i=>+i.value>0)||$('action').selectedIndex===2
 for(const side of ['l','r'])actor.pose[side]=inputs.map((input,i)=>busy?
  (inputs.some(e=>+e.value)?+input.value/100:.67):fingers(signature(resident),k,i,side==='l'?1:-1))
 actor.pose.gaze=k.focus
 actor.pose.head=k.gaze
 actor.pose.jaw=k.accent*.23
 actor.idle.sample=sampleIdle(t)
 Object.assign(actor.expression,expression({emotion:$('mood').disabled?'':$('mood').value}))
 actor.expression.Smile=Math.max(actor.expression.Smile||0,+$('smile').value/100)
 if(!$('sculpt').hidden){
  const open=+$('openSmile').value/100
  actor.expression.Smile_Open=open
  actor.pose.jaw+=.26*open
  actor.expression.Blink_L=actor.expression.Blink_R=+$('lids').value/100
  if(paused&&t===0){actor.pose.head=actor.pose.gaze=0;actor.idle.sample=null}
 }
 actor.apply();stride(actor,phase,speed,k.accent)
 styleUAL(actor.root,{family:{motionStyle:$('style').value}},phase,speed*1.6,{left:true,right:true},()=>{})
 if(!busy)express(actor,resident,k,{})
 const spine=actor.root.getObjectByName('spine_02')
 spine.rotateZ(k.sway)
 actor.root.updateMatrixWorld(true)
 const view=$('view').value,[center,span,angle,tilt]=actor.model.view(view)
 const radius=(view==='body'?1.98:view==='face'?.37:span)*1.75/Math.min(1,camera.aspect)
 camera.position.setFromSphericalCoords(radius,Math.PI/2-tilt-($('angle').value==='up'?.5:$('angle').value==='down'?-.5:0),yaw+angle).add(center)
 camera.lookAt(center);renderer.render(scene,camera)
}
renderer.setAnimationLoop(draw)
