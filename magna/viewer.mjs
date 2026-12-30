import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const el=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
try{
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,30)
 const light=new T.DirectionalLight(0xffefd9,2.1)
 light.position.set(3,4,4)
 scene.add(light,new T.HemisphereLight(0xeaf6ff,0xd1aea7,1.8))
 const cache=new Map(),loader=new GLTFLoader()
 let current,angle=.25,x=null
 function draw(){
  if(!current)return
  camera.position.set(Math.sin(angle)*3.35,.93,Math.cos(angle)*3.35)
  camera.lookAt(0,.93,0)
  camera.zoom=Number(el('zoom').value)*Math.min(1,camera.aspect/.68)
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
 }
 new ResizeObserver(()=>{
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  camera.aspect=canvas.clientWidth/canvas.clientHeight
  draw()
 }).observe(canvas)
 async function load(){
  const sex=el('model').value
  el('info').textContent='Chargement…'
  if(!cache.has(sex))cache.set(sex,loader.loadAsync('./humanum/Humanum-'+sex+'.glb').then(g=>{
    const helper=new T.SkeletonHelper(g.scene)
    helper.material.depthTest=false
    helper.renderOrder=10
    const mixer=new T.AnimationMixer(g.scene)
    mixer.clipAction(g.animations[0]).play()
    scene.add(g.scene,helper)
    helper.visible=g.scene.visible=false
    return {root:g.scene,helper,mixer,duration:g.animations[0].duration}
  }))
  try{
   const next=await cache.get(sex)
   if(sex!==el('model').value)return
   if(current)current.root.visible=current.helper.visible=false
   current=next
   current.root.visible=true
   current.helper.visible=el('bones').getAttribute('aria-pressed')==='true'
   el('grip').setAttribute('aria-pressed','false')
   current.mixer.setTime(0)
   el('info').textContent='163 os de déformation · pose de test'
   draw()
  }catch{cache.delete(sex);if(sex===el('model').value)el('info').textContent='Modèle indisponible'}
 }
 el('model').onchange=load
 el('bones').onclick=()=>{
  if(!current)return
  current.helper.visible=!current.helper.visible
  el('bones').setAttribute('aria-pressed',current.helper.visible)
  draw()
 }
 el('grip').onclick=()=>{
  if(!current)return
  const active=el('grip').getAttribute('aria-pressed')!=='true'
  current.mixer.setTime(active?current.duration/2:0)
  el('grip').setAttribute('aria-pressed',active)
  draw()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX}
 canvas.onlostpointercapture=()=>{x=null}
 canvas.onpointermove=e=>{if(x!==null){angle+=(x-e.clientX)*.013;x=e.clientX;draw()}}
 el('zoom').oninput=draw
 canvas.onwheel=e=>{e.preventDefault();el('zoom').value=+el('zoom').value-.001*e.deltaY;draw()}
 load()
}catch{el('info').textContent='WebGL indisponible. Le répertoire reste accessible.'}
