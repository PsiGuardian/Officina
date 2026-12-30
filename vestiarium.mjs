import {heat,snapshot,localCuts} from './lib/adhaesio.mjs'
import {editor} from './lib/coutura-editor.mjs'
import {linkPlayer} from './lib/coutura-link.mjs'
import {studioUI,inputGroup} from './lib/pannea-ui.mjs'
import {inspection,neutral,patternControls,proposals,improves,preserves} from './lib/draperia.mjs'
import {adjustments} from './lib/sartoria.mjs'
import {locateSegments,surfacePair} from './lib/sartoria-scan.mjs'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createGLBLoader} from './lib/glb-view.mjs'
import {dependencies} from './lib/autonomia.mjs'
import {choices,colors,extras,looks,recipe,dress,keyFor,originAdapter} from './lib/vestiarium.mjs'

const $=id=>document.getElementById(id)
const say=text=>$('status').textContent=text
const stage=$('stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.015,40)
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}
catch(e){say('WebGL indisponible sur ce navigateur.');throw e}
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
stage.append(renderer.domElement)
const controls=new OrbitControls(camera,renderer.domElement)
controls.minDistance=.19;controls.maxDistance=8
scene.add(new T.HemisphereLight(0xfff8ec,0xb7d2ef,1.8))
for(const [x,y,z,p] of [[3,5,3,2],[-2,3,-4,2.4]]){
 const light=new T.DirectionalLight(0xfff5e4,p)
 light.position.set(x,y,z);scene.add(light)
}
const base=new T.Mesh(new T.CylinderGeometry(.63,.65,.045,72),new T.MeshStandardMaterial({color:0x30525c}))
base.position.y=-.045;scene.add(base)
const loader=createGLBLoader(renderer)
const parse=data=>loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
function dispose(root){
 const resources=new Set()
 root.traverse(n=>{
  if(n.geometry)resources.add(n.geometry)
  if(n.skeleton)resources.add(n.skeleton)
  for(const m of Array.isArray(n.material)?n.material:[n.material])if(m){
   resources.add(m)
   for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
  }
 })
 for(const r of resources){r.dispose();if(r.isTexture)r.image?.close?.()}
 root.removeFromParent()
}
let twin,storedSex,loadingTwin=false
let actor,action,playing=true,cycle=false,comparison,look=looks.Quotidien,angle='front'
function view(id){
 angle=id
 const h=id==='waist'?1.04:id==='head'?1.61:id==='foot'?.19:.91
 const d=(id==='waist'?1.59:id==='head'?.95:id==='foot'?1.25:3.64)*Math.max(1,(twin?2.16:.92)/camera.aspect)
 const focus=twin&&['head','waist','foot'].includes(id)?.57:0
 controls.target.set(focus,h,0)
 camera.position.set(id==='side'?d:focus,h+.075,id==='side'?0:id==='back'?-d:d)
 controls.update()
}
new ResizeObserver(()=>{
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();view(angle)
}).observe(stage)
for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>view(button.dataset.view)
const inputs={}
function input(k,el){
 inputs[k]=el
 el.oninput=()=>change({...look,[k]:el.type==='checkbox'?el.checked:el.type==='range'?el.valueAsNumber:el.value})
 return el
}
for(const [k,[label,items]] of Object.entries(choices)){
 const row=document.createElement('label')
 row.textContent=label
 const select=input(k,document.createElement('select'))
 for(const [id,title] of Object.entries(items))select.add(new Option(title,id))
 row.append(select);$(k.endsWith('Fabric')?'weaves':'clothes').append(row)
 const key=k==='shoes'?'shoeColor':k==='hat'?'accent':k+'Color'
 if(colors[key]){
  const el=input(key,document.createElement('input'))
  el.type='color';el.title=colors[key];el.setAttribute('aria-label','Couleur · '+colors[key])
  row.append(el)
 }
}
for(const [k,[label,min,max]] of Object.entries(adjustments)){
 const row=document.createElement('label')
 row.textContent=label
 const slider=input(k,document.createElement('input'))
 const value=document.createElement('output')
 value.id='value-'+k
 Object.assign(slider,{type:'range',min,max,step:1})
 row.append(slider,value);$(inputGroup(k)??(Object.hasOwn(patternControls,k)?'patternInputs':'measures')).append(row)
}
for(const [k,label] of Object.entries(extras)){
 const l=document.createElement('label'),box=input(k,document.createElement('input'))
 box.type='checkbox';l.append(box,label);$('extras').append(l)
}
for(const [name,r] of Object.entries(looks)){
 const b=document.createElement('button');b.textContent=name;b.style.setProperty('--swatch',r.topColor)
 b.onclick=()=>change(r);$('looks').append(b)
}
const trials=new Map()
function groupKey(){return JSON.stringify([actor?.sex,look])}
function recordKey(){return groupKey()+'|'+$('clip').value}
function trialsForLook(){return actor?.clips.map(c=>trials.get(groupKey()+'|'+c.name)).filter(Boolean)??[]}
function refreshTrials(){
 const row=trials.get(recordKey())
 $('note').value=row?.note??''
 $('revisit').disabled=!row
 $('count').textContent=trialsForLook().length+' / '+(actor?.clips.length??0)+' clips · '+(row?.result??'non testé')
}
for(const [id,result] of [['good','conforme'],['review','à revoir']]){
 $(id).onclick=()=>{
  if(!actor||!action)return
  trials.set(recordKey(),{sex:actor.sex,look:{...look},clip:$('clip').value,timeS:action.time,
   result,textile:snapshot(actor.kit.dynamics()),note:$('note').value.trim(),wind:+$('wind').value})
  refreshTrials()
  say('Avis mémorisé pour cette session · exporter le bilan avant de quitter.')
 }
}
$('unseen').onclick=()=>{
 if(!actor)return
 const clip=actor.clips.find(c=>!trials.has(groupKey()+'|'+c.name))
 if(clip)selectClip(clip.name)
 else say('Tous les clips de cette tenue ont été examinés.')
}
$('revisit').onclick=()=>{
 const trial=trials.get(recordKey())
 if(trial){$('wind').value=trial.wind;seek(trial.timeS)}
}
$('report').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'vestiarium/trials/1',trials:[...trials.values()],scans:scanRecords},null,2)],{type:'application/json'}))
 download('Essais-vestiarium.json',url);setTimeout(()=>URL.revokeObjectURL(url),2000)
}
const scanRecords=[]
let worker,lines,undo
function clearScan(){
 worker?.terminate();worker=null
 if(lines){dispose(lines);lines=null}
 $('finding').textContent='La lecture s’arrête sur la pose analysée.'
}
$('inspection').onchange=inspect
$('neutral').onclick=()=>change({...look,...neutral})
$('undoFit').onclick=()=>{if(undo)change(undo)}
$('zone').onchange=clearScan
$('repair').onclick=()=>bench(true)
$('localFit').onclick=()=>bench(true,true)
$('collection').onclick=()=>bench(false)

// Each comparison snapshots the same pose and restores the active outfit
// before yielding to the worker. Cancellation never leaves a trial fitted.
function bench(repair,local=false){
 if(!actor||!action)return
 setPlaying(false);clearScan()
 const note=$('finding'),zone=$('zone').value,saved=look
 const savedSpec=actor.kit.tela()
 if(local&&(!savedSpec||!['custom','customOuter','freeLegs','freeArms','freeLayers'].includes(zone))){
  note.textContent='Choisissez un patron libre et une paire de surfaces incluant ce patron.'
  return
 }
 const rows=local?[['0',saved]]:repair?proposals(zone,saved).map((value,i)=>[String(i),value]):Object.entries(looks)
 const running=worker=new Worker(new URL('./lib/penetratio-worker.mjs',import.meta.url),{type:'module'})
 let input,trial,reference
 let at=0,best=null,baseRow=null,tested=0,guard=null,guardBase=null
 const secondary={upper:'torso',torso:'upper',layers:'torso',waist:'torso',legs:'thighs',thighs:'legs'}[zone]
 function fail(message){
  if(worker!==running)return
  clearScan();note.textContent=message
 }
 function finish(){
  clearScan()
  if(!best){note.textContent='Paire absente. Vérifiez la tenue ou la zone.';return}
  if(!repair){
   note.textContent=tested+' / '+rows.length+' tenues comparables · maximum '+best.name+' · '+best.row.segment+' segments · '+(1000*best.row.lengthM).toFixed(1)+' mm. Détail dans le bilan JSON.'
   return
  }
  if(best.value===saved){note.textContent='Coupe conservée · '+baseRow.segment+' segments. Aucun gain vérifié sur cette paire.';return}
  change(best.value)
  if(local){settle();textileStats()}
  undo=saved;$('undoFit').disabled=false
  $('pattern').open=true
  const keys=Object.keys(saved).filter(k=>saved[k]!==best.value[k])
  const changes=local?best.value.coutura.pieces.flatMap((p,i)=>
   (p.relief?.length??0)>(saved.coutura.pieces[i].relief?.length??0)?['Pièce '+(i+1)+' +'+p.relief.at(-1)[2]+' mm']:[]).join(' · '):
   keys.map(k=>adjustments[k][0]+' '+best.value[k]).join(' · ')
  note.textContent=changes+' · '+baseRow.segment+' → '+best.row.segment+' segments · '+(1000*baseRow.lengthM).toFixed(1)+' → '+(1000*best.row.lengthM).toFixed(1)+' mm.'
 }
 function settle(){
  actor.kit.tick(.25)
  actor.kit.tick(1/30)
  activeMount.updateMatrixWorld(true)
  return snapshot(actor.kit.dynamics())
 }
 function next(){
  try{
   while(at<rows.length){
    const [name,value]=rows[at]
    try{
     if(value!==saved)actor.kit.apply(value)
     if(local)trial=settle()
     else activeMount.updateMatrixWorld(true)
     input=surfacePair(actor.root,actor.id,guard??zone)
    }finally{
     if(value!==saved){
      actor.kit.apply(saved)
      if(local)settle()
     }
    }
    if(!input){at++;continue}
    note.textContent=guard?'Contrôle croisé '+(at+1)+' / 2…':(repair?'Coupe ':'Collection · '+name+' · ')+(at+1)+' / '+rows.length
    running.postMessage({id:at,input})
    return
   }
   if(!guard&&repair&&secondary&&best&&best.value!==saved){
    guard=secondary
    rows.splice(0,rows.length,['avant',saved],['après',best.value])
    at=0
    next()
   }else finish()
  }catch(e){fail(e.message)}
 }
 running.onerror=()=>fail('Analyse indisponible.')
 running.onmessage=({data})=>{
  if(worker!==running)return
  if(data.error){fail(data.error);return}
  const [name,value]=rows[at],row=data.result.summary[0]
  tested++
  baseRow??=row
  if(local&&at===0){
   reference=trial
   for(const cut of localCuts(saved,savedSpec,input,data.result.hits))rows.push([String(rows.length),cut])
  }
  const stable=!local||!at||!reference||trial&&!trial.limited&&trial.maxGap<=reference.maxGap+.0001&&trial.maxStretch<=reference.maxStretch+.005
  if(!guard&&stable&&(!best||(repair?improves(row,best.row):row.lengthM>best.row.lengthM)))best={row,value,name}
  scanRecords.push({sex:actor.sex,clip:action.getClip().name,phase:action.time/action.getClip().duration,
   zone:guard??zone,control:!!guard,textile:trial,look:value,wind:+$('wind').value,collection:repair?null:name,trial:repair?at:null,...row})
  if(scanRecords.length>500)scanRecords.shift()
  if(guard){
   if(at===0)guardBase=row
   else if(!guardBase||!preserves(row,guardBase)){
    fail('Retouche refusée · le contrôle croisé relève une dégradation. Coupe initiale conservée.')
    return
   }
  }
  at++
  if(repair&&!baseRow.segment)finish()
  else next()
 }
 next()
}
$('cancelScan').onclick=clearScan
$('scan').onclick=()=>analyze(false)
$('sweep').onclick=()=>analyze(true)
$('sweepAll').onclick=()=>analyze(true,true)
function analyze(sweep,all=false){
 if(!actor||!action)return
 setPlaying(false);clearScan()
 const note=$('finding')
 try{
  const phases=all?actor.clips.map(()=>.48):sweep?[.05,.25,.48,.72,.90]:[action.time/action.getClip().duration]
  const zone=$('zone').value
  let pass=0,worst=null,input
  function pose(phase,clip){
   if(all)selectClip(clip,true)
   action.time=phase*action.getClip().duration
   actor.mixer.update(0);actor.kit.tick(.9,0,+$('wind').value)
   if(actor.kit.dynamics()?.enabled)actor.kit.tick(1/30)
   syncTwin(.9,0)
  }
  function next(){
   if(sweep)pose(phases[pass],actor.clips[pass]?.name)
   activeMount.updateMatrixWorld(true)
   input=surfacePair(actor.root,actor.id,zone)
   if(!input){clearScan();note.textContent='Ces deux surfaces ne sont pas présentes ensemble.';return}
   note.textContent='Analyse '+(pass+1)+' / '+phases.length+'…'
   worker.postMessage({id:pass,input})
  }
  worker=new Worker(new URL('./lib/penetratio-worker.mjs',import.meta.url),{type:'module'})
  worker.onerror=()=>{clearScan();note.textContent='Analyse indisponible.'}
  const running=worker
  worker.onmessage=({data})=>{
   if(running!==worker)return
   if(data.error){clearScan();note.textContent=data.error;return}
   const row={...data.result.summary[0],textile:snapshot(actor.kit.dynamics()),regions:locateSegments(input,data.result.hits,actor.kit.measures)}
   const phase=phases[pass]
   scanRecords.push({sex:actor.sex,clip:action.getClip().name,look:{...look},phase,zone,wind:+$('wind').value,...row})
   if(scanRecords.length>500)scanRecords.shift()
   if(!worst||row.lengthM>worst.row.lengthM)worst={row,phase,result:data.result,clip:action.getClip().name}
   if(++pass<phases.length){next();return}
   worker.terminate();worker=null
   if(sweep)pose(worst.phase,worst.clip)
   const {hits,detailTruncated}=worst.result
   const {segment,sharedEdge,point,coplanar,lengthM}=worst.row
   const positions=hits.filter(h=>h.kind==='segment').flatMap(h=>h.vertices.flat())
   if(positions.length){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xff3162,depthTest:false,depthWrite:false}))
    lines.renderOrder=20;scene.add(lines)
   }
   note.textContent=(all?'Maximum sur '+phases.length+' clips · '+worst.clip+' à 48 % · ':sweep?'Maximum sur 5 poses à '+Math.round(worst.phase*100)+' % · ':'')+segment+' segments à examiner · '+(1000*lengthM).toFixed(1)+' mm cumulés · '+coplanar+' coplanaires · '+point+' points · '+sharedEdge+' arêtes communes.'+' '+Object.entries(worst.row.regions).map(([label,n])=>label+' '+n).join(' · ')+(detailTruncated?' Affichage limité à 500 contacts.':'')
  }
  next()
 }catch(e){clearScan();note.textContent=e.message}
}
function change(value){
 clearScan();undo=null;$('undoFit').disabled=true
 const next=recipe(value)
 actor?.kit.apply(next)
 look=next
 for(const [k,el] of Object.entries(inputs))if(el.type==='checkbox')el.checked=look[k];else el.value=look[k]
 for(const b of $('looks').children)b.setAttribute('aria-pressed',String(!look.coutura&&Object.keys(look).every(k=>looks[b.textContent][k]===look[k])))
 for(const k of Object.keys(adjustments))$('value-'+k).value=look[k]
 if(actor)inspect()
 updateDraft()
 refreshTrials()
 $('fit').textContent=[['pants','jeans','cargo','jog'].includes(look.lower)&&look.socks!=='none'?'Le pantalon recouvre les chaussettes.':'',
  look.shoes==='boots'&&look.socks==='ankle'?'Les bottines couvrent les chevilles.':'',
  ['zip','coat'].includes(look.jacket)?'Le vêtement fermé remplace le haut visible.':'',
  'La teinte de la coiffe sert aussi aux motifs et au sac.'].filter(Boolean).join(' ')
}
function setPlaying(value){
 if(value)clearScan()
 playing=value;$('play').textContent=value?'Pause':'Lecture'
}
function selectClip(name,scanning=false){
 if(!scanning)clearScan()
 if(!actor)return
 const clip=actor.clips.find(c=>c.name===name)??actor.clips.find(c=>c.name==='Idle_Loop')
 $('clip').value=clip.name
 refreshTrials()
 actor.mixer.stopAllAction()
 action=actor.mixer.clipAction(clip).reset().play()
 actor.mixer.update(0);actor.kit.tick(.5,0,+$('wind').value);syncTwin(.5,0)
 say(actor.clips.length+' animations · '+clip.name+' · glisser pour tourner, molette pour zoomer')
}
function inspect(){
 if(!actor)return
 actor.helper.visible=$('bones').checked
 actor.root.traverse(m=>{if(m.isMesh)m.material.wireframe=$('wire').checked})
 inspection(actor.root,$('inspection').value)
 const d=actor.kit.form.dims
 $('dimensions').textContent='Repères en mm · épaules '+d.shoulders+' · hanches '+d.hips+' · bras '+d.arm+' · jambe '+d.leg+' · pied '+d.foot
}
const activeMount=new T.Group()
scene.add(activeMount)
function syncTwin(dt,speed){
 if(!twin||!action)return
 const source=action.getClip()
 if(twin.source!==source){
  twin.source=source
  twin.mixer.stopAllAction()
  const name=source.name.replace(/Female|Male/,twin.sex==='F'?'Female':'Male')
  const clip=twin.clips.find(c=>c.name===name)??twin.clips.find(c=>c.name===source.name)
  twin.action=clip?twin.mixer.clipAction(clip).reset().play():null
  twin.mount.visible=!!clip
  $('pairInfo').textContent=clip?'Gauche · A mémorisée / Droite · tenue active':'Clip absent de la silhouette A.'
 }
 if(!twin.action)return
 twin.action.time=action.time/source.duration*twin.action.getClip().duration
 twin.mixer.update(0)
 twin.kit.tick(dt,speed,+$('wind').value)
}
function releaseTwin(){
 clearScan()
 if(twin){
  twin.mixer.stopAllAction();twin.mixer.uncacheRoot(twin.root)
  twin.kit.dispose();dispose(twin.root);twin.mount.removeFromParent()
  twin=null
 }
 activeMount.position.x=0;base.scale.x=1
 $('parallel').setAttribute('aria-pressed','false')
 $('pairInfo').textContent='Référence A mémorisée · '+storedSex
 view(angle)
}
$('parallel').disabled=true
$('parallel').onclick=async()=>{
 if(twin){releaseTwin();return}
 if(!comparison||!actor||loadingTwin)return
 clearScan()
 loadingTwin=true
 $('parallel').disabled=$('save').disabled=$('swap').disabled=true
 let root
 try{
  const {glb,avatar}=await dependencies(storedSex,parse,dispose)
  root=glb.scene
  const kit=dress(root,avatar.m,{...await originAdapter(),maxAnisotropy:renderer.capabilities.getMaxAnisotropy()},comparison)
  const mount=new T.Group()
  mount.add(root);scene.add(mount)
  kit.simulate($('simulate').checked)
  twin={root,kit,mount,sex:storedSex,clips:glb.animations,mixer:new T.AnimationMixer(root)}
  root=null
  clearScan()
  base.scale.x=2;activeMount.position.x=.57;mount.position.x=-.57
  $('parallel').setAttribute('aria-pressed','true')
  syncTwin(.3,0);view('front')
 }catch(e){if(root)dispose(root);say(e.message)}
 finally{loadingTwin=false;$('parallel').disabled=$('save').disabled=$('swap').disabled=false}
}
async function load(){
 clearScan();undo=null;$('undoFit').disabled=true
 const sex=$('sex').value,prior=$('clip').value
 $('sex').disabled=true;$('equip').disabled=true
 $('reset').disabled=true
 say('Préparation des coupes et du squelette…')
 let root
 try{
  const origin=await originAdapter()
  const {glb,avatar}=await dependencies(sex,parse,dispose)
  root=glb.scene
  if(!actor){
   try{const saved=localStorage.getItem(keyFor(sex));if(saved)change(JSON.parse(saved))}catch{}
  }
  const kit=dress(root,avatar.m,{...origin,maxAnisotropy:renderer.capabilities.getMaxAnisotropy()},look)
  kit.simulate($('simulate').checked)
  const helper=new T.SkeletonHelper(root)
  helper.material.depthTest=false;helper.renderOrder=10
  if(actor){
   actor.mixer.stopAllAction();actor.mixer.uncacheRoot(actor.root)
   actor.helper.removeFromParent();actor.helper.dispose()
   actor.kit.dispose();dispose(actor.root)
  }
  actor={id:avatar.m.id,root,sex,kit,helper,mixer:new T.AnimationMixer(root),clips:glb.animations}
  activeMount.add(root,helper);root=null
  $('clip').replaceChildren(...actor.clips.map(c=>new Option(c.name,c.name)))
  selectClip(prior.replace(/Female|Male/,sex==='F'?'Female':'Male')||'Walk_Loop')
  inspect();updateDraft();view(angle)
 }catch(e){
  if(root)dispose(root)
  if(actor)$('sex').value=actor.sex
  say(e.message+' · Vérifier OFFICINA_ORIGINS et les modèles installés.')
 }finally{$('sex').disabled=false;$('equip').disabled=!actor;$('reset').disabled=false}
}
function seek(time,step=.3){
 clearScan()
 if(!action)return
 setPlaying(false)
 const duration=action.getClip().duration
 action.time=T.MathUtils.clamp(time,0,duration-1e-6)
 actor.mixer.update(0);actor.kit.tick(step,0,+$('wind').value);syncTwin(step,0)
}
$('wind').oninput=()=>{clearScan();if(!playing&&action)seek(action.time)}
$('sex').onchange=load
$('bones').onchange=$('wire').onchange=inspect
$('play').onclick=()=>setPlaying(!playing)
$('time').oninput=()=>{if(action)seek(+$('time').value*action.getClip().duration)}
$('prev').onclick=()=>seek((action?.time??0)-1/30)
$('next').onclick=()=>seek((action?.time??0)+1/30,1/30)
$('clip').onchange=()=>selectClip($('clip').value)
$('cycle').onclick=()=>{
 cycle=!cycle;$('cycle').setAttribute('aria-pressed',String(cycle))
 if(cycle)setPlaying(true)
}
$('swap').disabled=true
$('save').onclick=()=>{if(!actor||loadingTwin)return;storedSex=actor.sex;releaseTwin();$('parallel').disabled=false;comparison={...look};$('swap').disabled=false;say('Tenue A mémorisée pour cette session.')}
$('swap').onclick=()=>{if(!actor||loadingTwin)return;storedSex=actor.sex;releaseTwin();const old=look;change(comparison);comparison=old}
function download(name,url){
 const a=document.createElement('a');a.href=url;a.download=name;a.click()
}
$('export').onclick=()=>{
 const json=JSON.stringify({schema:'vestiarium/1',look,clip:$('clip').value},null,2)
 const url=URL.createObjectURL(new Blob([json],{type:'application/json'}))
 download('Tenue.json',url);setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>131072)throw Error('Fichier trop volumineux')
  const d=JSON.parse(await file.text())
  if(d.schema!=='vestiarium/1')throw Error('Recette incompatible')
  change(d.look)
  if(typeof d.clip==='string')selectClip(d.clip)
  say('Tenue importée.')
 }catch(err){say(err.message)}finally{e.target.value=''}
}
for(const id of ['equip','reset'])$(id).onclick=()=>{
 try{
  const key=keyFor($('sex').value)
  if(id==='equip')localStorage.setItem(key,JSON.stringify(look))
  else {localStorage.removeItem(key);change(looks.Quotidien)}
  say(id==='equip'?'Tenue enregistrée pour la prochaine incarnation.':'Tenue native rétablie pour la prochaine incarnation.')
 }catch(e){say(e.message)}
}
$('shot').onclick=()=>{
 renderer.render(scene,camera)
 download('Vestiarium.png',renderer.domElement.toDataURL())
}
let last=0,lastReading=0
function textileStats(){
 const s=actor?.kit.dynamics(),mode=$('stress').value
 const message=heat(actor?.kit,mode)
 $('stressKey').hidden=!message
 $('stressLegend').textContent=message
 if(twin)heat(twin.kit,mode)
 $('textileStats').textContent=!s?'':s.error?'Simulation arrêtée · '+s.error:!s.enabled?'Tissu au repos · suivi du squelette':
  'Tissu · '+s.cpuMs.toFixed(1)+' ms / pas · couture '+(1000*s.maxGap).toFixed(2)+' mm · appuis '+(1000*s.maxPenetration).toFixed(1)+' mm · allongement '+((s.maxStretch??s.maxStrain)*100).toFixed(1)+' %'
 const info=snapshot(s)
 $('surfaceStats').textContent=info?'Sur ce pas · '+info.body+' contacts avec le support · '+info.self+' sur une couche · '+info.layers+' entre couches · '+info.crossings+' franchissements détectés · pli '+(1000*info.maxFold).toFixed(1)+' mm'+(info.limited?' · budget atteint':''):s&&!s.support?'Surfaces indisponibles · vérifiez la version du jeu.':''
}
$('stress').onchange=textileStats
$('simulate').onchange=()=>{
 for(const a of [actor,twin])a?.kit.simulate($('simulate').checked)
 textileStats()
}
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.06,(now-last)/1000)*Number($('speed').value);last=now
 if(action){
  if(playing){
   const old=action.time
   actor.mixer.update(dt)
   if(cycle&&action.time<old)selectClip(actor.clips[($('clip').selectedIndex+1)%actor.clips.length].name)
   const name=action.getClip().name
   const speed=/Sprint/.test(name)?5:/Jog/.test(name)?3:/Walk/.test(name)?1.5:0
   actor.kit.tick(dt,speed,+$('wind').value);syncTwin(dt,speed)
  }
  $('time').value=action.time/action.getClip().duration
  $('stamp').textContent=action.time.toFixed(2)+' / '+action.getClip().duration.toFixed(2)+' s'
 }
 if(now-lastReading>=250){textileStats();lastReading=now}
 renderer.render(scene,camera)
})
const read=()=>({actor,action,look})
const updatePanels=studioUI({$,read,change,download,say})
const refreshEditor=editor($('coutura'),{read:()=>look.coutura??null,apply:coutura=>change({...look,coutura}),say})
linkPlayer({$,read,say})
function updateDraft(){
 updatePanels()
 refreshEditor()
 const fit=actor?.kit.coutura()
 $('stitches').textContent=fit?fit.stitches+' points de couture · écart maximal '+(fit.gap*1000).toFixed(2)+' mm au repos · '+fit.vertices+' sommets. '+
 (fit.gap>.002?'Vérifiez le sens et la position de '+fit.gaps.flatMap((gap,i)=>gap>.002?['S'+(i+1)]:[]).join(', ')+'. ':'')+
 (fit.penetration>.001?'Appui non résolu · '+(1000*fit.penetration).toFixed(1)+' mm. ':'')+
 'Déformation maximale des arêtes après mise en forme '+Math.round(100*fit.strain)+' %. '+
 (fit.limit??(actor.kit.dynamics()?'Lancez un clip pour observer le tissu en mouvement.':'Mettez à jour le dossier ARKHÉ Origins pour activer TELA.')):''
 textileStats()
}
change(look)
load()
