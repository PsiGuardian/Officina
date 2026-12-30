import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {archive} from '../store.mjs'
import {bindPerformance} from '../preview.mjs'
import {sampleIdle} from '../face.mjs'
import {expression,styleUAL} from './style.mjs'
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
const cache=[]
async function select(){
 const id=$('actor').selectedIndex,seq=++token
 out.value='Chargement…'
 try{
  cache[id]??=id?new GLTFLoader().loadAsync('../../humanum/Humanum-Feminin.glb').then(bindPerformance):pool.then(db=>db.pool.acquire(0))
  const next=await cache[id]
  if(seq!==token)return
  actor?.root.removeFromParent();actor=next;scene.add(actor.root)
  $('style').value=id?'elegante':'directe'
  $('mood').disabled=!!id
  out.value=id?'CORPUS · 30 phalanges':'HUM-005 · LOD 0'
 }catch(err){out.value=err.message;cache[id]=null}
}
$('actor').onchange=select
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
 for(const side of ['l','r'])actor.pose[side]=inputs.map(i=>+i.value/100)
 actor.idle.sample=sampleIdle(t)
 Object.assign(actor.expression,expression({emotion:$('mood').disabled?'':$('mood').value}))
 actor.apply();stride(actor,phase,speed)
 const busy=inputs.some(i=>+i.value>0)
 styleUAL(actor.root,{family:{motionStyle:$('style').value}},phase,speed*1.6,{left:busy,right:busy},()=>{})
 actor.root.updateMatrixWorld(true)
 const view=$('view').value,[center,span,angle,tilt]=actor.model.view(view)
 const radius=(view==='body'?1.98:span)*1.75/Math.min(1,camera.aspect)
 camera.position.setFromSphericalCoords(radius,Math.PI/2-tilt,yaw+angle).add(center)
 camera.lookAt(center);renderer.render(scene,camera)
}
renderer.setAnimationLoop(draw)
