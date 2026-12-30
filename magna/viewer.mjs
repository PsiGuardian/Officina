import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {bindCorpus,defaults,massTable,digits} from './humanum/corpus.mjs'
import {inspector} from './inspector.mjs'
const el=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
try{
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.01,30)
 const light=new T.DirectionalLight(0xffefd9,2.1)
 light.position.set(3,4,4)
 const rim=new T.DirectionalLight(0xbde2ff,1.65)
 rim.position.set(-2,3,-3)
 scene.add(light,rim,new T.HemisphereLight(0xeaf6ff,0xd1aea7,1.42))
 const cache=new Map(),loader=new GLTFLoader()
 let current,angle=.18,tilt=.015,drag=null,pose=defaults()
 const controls=[]
 const ossa=inspector({scene,loader,camera,canvas,current:()=>current,draw,reframe})
 function draw(){
  if(!current)return
  const [center,r]=ossa.view()??current.view(el('focus').value)
  camera.position.setFromSphericalCoords(r,Math.PI/2-tilt,angle).add(center)
  camera.near=Math.min(.01,r*.06)
  camera.lookAt(center)
  camera.zoom=Number(el('zoom').value)*Math.min(1,camera.aspect/.72)
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
 }
 function pinch(){
  if(!current?.tips)return
  const gap=side=>Math.round(1000*current.tips.get('thumb_03_'+side)().distanceTo(current.tips.get('index_03_'+side)()))
  el('pinch').textContent='Écart pouce–index aux extrémités du rig · gauche '+gap('l')+' mm · droite '+gap('r')+' mm'
 }
 function update(){
  current?.apply(pose)
  ossa.update()
  pinch()
  for(const refresh of controls)refresh()
  draw()
 }
 function reframe(){
  if(!current)return
  const [,,a,t]=current.view(el('focus').value)
  angle=a;tilt=t;el('zoom').value=1
  draw()
 }
 function slider(container,label,key,i,min=0){
  const row=document.createElement('label'),input=document.createElement('input')
  row.append(label,input);el(container).append(row)
  input.type='range';input.min=min;input.max=100;input.step=1
  input.oninput=()=>{
   if(i===undefined)pose[key]=input.valueAsNumber/100
   else pose[key][i]=input.valueAsNumber/100
   update()
  }
  controls.push(()=>{input.value=Math.round((i===undefined?pose[key]:pose[key][i])*100)})
 }
 for(const [key,name] of Object.entries({muscle:'Relief musculaire',volume:'Volume sous-cutané',head:'Rotation cervicale',gaze:'Regard',jaw:'Mâchoire',back:'Flexion du dos',breath:'Inspiration',hips:'Rotation du bassin',shoulder:'Épaules',elbow:'Coudes',knee:'Genoux',toes:'Orteils'})){
  slider('pose',name,key,undefined,['head','gaze','back','hips'].includes(key)?-100:0)
 }
 for(const side of ['l','r'])digits.forEach((_,i)=>slider(side,['Pouce','Index','Majeur','Annulaire','Auriculaire'][i],side,i))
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
    const model=bindCorpus(g.scene,g.animations[0])
    scene.add(g.scene,helper)
    helper.visible=g.scene.visible=false
    return {sex,root:g.scene,helper,...model}
  }))
  try{
   const next=await cache.get(sex)
   if(sex!==el('model').value)return
   ossa.hide(current)
   if(current)current.root.visible=current.helper.visible=false
   current=next
   current.root.visible=true
   current.helper.visible=el('bones').getAttribute('aria-pressed')==='true'
   el('info').textContent='163 pivots d’animation · 30 articulations des doigts'
   update();reframe();measure();ossa.load()
  }catch(error){cache.delete(sex);console.error(error);if(sex===el('model').value)el('info').textContent='Modèle indisponible'}
 }
 const profiles=fetch('./humanum/Humanum-Morphologie.json').then(r=>r.json()).then(d=>d.profiles).catch(()=>null)
 async function measure(){
  const sex=el('model').value
  const active=current
  const p=(await profiles)?.[sex]
  if(current!==active||!current||sex!==el('model').value||current.sex!==sex)return
  if(!p)return
  const fmt=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:2})
  if(!current.tips)current.tips=current.extremities(p)
  pinch()
  const labelsFr={cranium:'Crâne',neck:'Cou',thorax:'Thorax',waist:'Taille',hips:'Bassin'}
  el('cross').textContent='Sections au repos, largeur × profondeur en cm. '+Object.entries(p.sectionsM).map(([k,v])=>labelsFr[k]+' '+fmt(100*v.width)+' × '+fmt(100*v.depth)).join(' · ')
  const m=p.measuresM
  const labels={headNeck:'Tête et cou',trunk:'Tronc',arm:'Bras',forearm:'Avant-bras',hand:'Main',thigh:'Cuisse',leg:'Jambe',foot:'Pied'}
  el('measure').textContent='Taille '+fmt(p.height)+' m · Épaules '+fmt(100*m.upperarmSpan)+' cm · Main gauche '+fmt(m.hand_l*100)+' cm'
  el('mass').textContent='Scénario de '+el('kg').value+' kg. '+massTable(p,+el('kg').value).filter(s=>!s.id.endsWith('_r')).map(s=>labels[s.id.split('_')[0]]+' '+fmt(s.kg)+' kg').join(' · ')
 }
 el('kg').oninput=measure
 el('model').onchange=load
 el('focus').onchange=reframe
 el('resetPose').onclick=()=>{pose=defaults();update();reframe()}
 el('bones').onclick=()=>{
  if(!current)return
  current.helper.visible=!current.helper.visible
  el('bones').setAttribute('aria-pressed',current.helper.visible)
  draw()
 }
 el('grip').onclick=()=>{
  const value=pose.l.every(x=>x===1)&&pose.r.every(x=>x===1)?0:1
  pose.l.fill(value);pose.r.fill(value);update()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onpointermove=e=>{
  if(!drag)return
  angle+=(drag.clientX-e.clientX)*.013
  tilt=T.MathUtils.clamp(tilt+(e.clientY-drag.clientY)*.009,-1.47,1.47)
  drag=e;draw()
 }
 el('zoom').oninput=draw
 canvas.onwheel=e=>{e.preventDefault();el('zoom').value=+el('zoom').value-.001*e.deltaY;draw()}
 load()
}catch{el('info').textContent='WebGL indisponible. Le répertoire reste accessible.'}
