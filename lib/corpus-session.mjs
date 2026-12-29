import {carriedKg,siteSnapshot,siteRenderer} from './operatio.mjs'
import {surface,score,toolVisuals} from './dexteritas.mjs'
import {hold} from './contactus-motion.mjs'
import * as T from '../three/build/three.module.js'
import {supportTop} from './play-space.mjs'
const V=T.Vector3
export function volumes(objects,entry,s){
 return objects.filter(o=>o!==s.actor&&o.collider==='box'&&!s.hidden.has(o.id)).map(o=>{
  const g=entry(o.id).group,c=new V(...o.center),h=new V(...o.size).multiplyScalar(.5)
  g.updateWorldMatrix(true,false)
  return {id:o.id,inverse:g.matrixWorld.clone().invert(),scale:g.scale.x,min:c.clone().sub(h),max:c.add(h)}
 })
}
export function applyContacts(s,entry){
 const started=performance.now()
 const port=s.native.corpus,actor=entry(s.actor.id).group
 const hands=[]
 let support=0,posture=null,implicit=false
 if(s.seat){
  const {o,local,kind,offset}=s.seat,g=entry(o.id).group
  implicit=!o.anchors.some(a=>a.kind===({sit:'seat',lie:'lie',board:'driver'})[kind])
  posture=port.seat(g.localToWorld(local.clone()),g.rotation.y+offset,kind==='lie')
  if(posture&&kind!=='lie'){
   const feet=o.anchors.filter(a=>a.kind==='foot').slice(0,2).map(a=>g.localToWorld(new V(...a.position)))
   if(feet.length)support=port.support(()=>0,feet)
  }
 }
 const f=s.flow,dt=s.dt??0
 const floor=(x,z)=>supportTop(new V(x,s.feet.y,z),.055,s.obstacles,s.feet.y+.105)
 const grounded=!s.seat&&s.grounded&&!s.water
 if(grounded){
  const clip=!s.native.motion?.backward&&['walk','run'].includes(s.walk)?(entry(s.actor.id).playClip?.name??(s.walk==='walk'?'Walk_Loop':'Sprint_Loop')):''
  if(port.stance)support=port.stance.ground(floor,dt,clip,f?.phase,f?.progress)
  else if(s.walk==='idle')support=port.support?.(floor)??0
 }else port.stance?.reset()
 const reaching=f&&!['approche','appuis'].includes(f.phase)
 let fingers=[]
 if(s.carry||reaching&&f.a.kind==='grab'){
  const o=f?.o??s.carry
  implicit=!o.anchors.some(a=>a.kind==='grasp')
  fingers=hold(s,entry,hands)
 }else if(reaching){
  const weight=f.phase==='contact'?f.progress:['retour','relâchement'].includes(f.phase)?1-f.progress:1
  const p=entry(f.o.id).group.localToWorld(new V(...(f.handle?.position??f.o.center)))
  implicit=!f.handle
  port.motion.bend(p.y-s.feet.y,weight,0)
  const hand=s.hand??1
  hands.push(port.reach(hand,p,weight,[],f.handle))
  if(f.handle&&port.stance&&f.phase==='articulation'&&!f.reverse&&!hands[0]?.accepted){
   f.reverse=true;f.error='Poignée hors de portée'
  }
  if(f.handle&&!s.grip)s.grip={object:f.o,anchor:f.handle,patch:surface(port,entry(f.o.id),f.handle),last:-Infinity}
  fingers=[port.motion.close(hand,weight,s.grip?.patch,f.handle?.curl)]
  if(s.grip&&s.time-s.grip.last>.095){
   const info=port.motion.inspection?.(hand,s.grip.patch)
   if(info){
    const sample={...info,side:hand,source:'mesh',near:info.gaps.filter(d=>Math.min(...d)<=.012).length}
    s.grip.samples=[{...sample,grade:score(sample)}]
   }
   s.grip.last=s.time
  }
 }else if(s.reach&&s.reach.until>s.time){
  const {o,a}=s.reach
  hands.push(port.reach(1,entry(o.id).group.localToWorld(new V(...a.position))))
 }
 port.motion?.blend(s.dt??0)
 const load=s.carry?entry(s.carry.id).group.localToWorld(new V(...s.carry.center)):null
 if(grounded)port.stance?.gaze(load??f?.target,dt)
 const balance=grounded?port.stance?.observe(floor,dt,load,s.carry?carriedKg(s,s.carry):0,s.walk==='idle'):null
 if(s.site&&!s.site.paused&&!s.flow&&balance?.soles){
  const site=s.site
  const locks=site.locks??=[]
  balance.soles.forEach((sole,i)=>{
   if(sole.locked&&!locks[i]&&sole.point&&['walk','run'].includes(s.walk)){
    const [x,y,z]=sole.point
    const h=site.domain.support(x,z)
    if(h!=null&&Math.abs(y-h)<.04)site.domain.press(x,z,s.walk==='run'?52000:35000)
   }
   locks[i]=sole.locked
  })
 }
 const grip=fingers.length&&s.grip?.object===(s.carry??f?.o)?s.grip?.samples:null
 const tool=f?.tool?{phase:f.phase,clearance:f.clearance,contact:f.contact,impact:f.impact,spout:f.reverse?null:f.spout,floor:f.floor,preview:true,receiver:f.receiver,...f.tx?.read()}:s.lastTool
 s.contacts={site:siteSnapshot(s),tool,balance,grip,detour:s.detour,blockedBy:s.blockedBy,stationary:s.walk==='idle',cpuMs:performance.now()-started,hands,support,posture,implicit,fingers,phase:f?.phase??(s.carry?'portage':s.seat?.kind),progress:f?.progress,object:f?.o.id??s.carry?.id??s.seat?.o.id,anchor:f?.handle?.kind??(s.seat?({sit:"seat",lie:"lie",board:"driver"})[s.seat.kind]:"grasp"),surface:f?.goal.support}
}
export function qualify(result,contacts){
 if(['approche','appuis','contact','relâchement','retour'].includes(result.phase))return 'transition'
 if(result.implicit||contacts===null||result.posture===false||result.hands.some(x=>!x))return 'incomplet'
 if(result.blockedBy!=null||result.stationary&&result.balance&&(result.balance.margin==null||result.balance.margin<0)||result.grip?.some(g=>!g.near||g.grade==='intersection'||g.grade==='faible'))return 'à contrôler'
 if(result.hands.some(h=>!h.accepted)||contacts.some(c=>c.depth>.025))return 'à contrôler'
 if(!result.hands.length&&result.posture===null&&!result.support)return 'observation'
 return 'dans les seuils'
}
export function capture(nodes){
 const row=new Float32Array(nodes.length*11)
 nodes.forEach((n,i)=>{
  const j=i*11;n.position.toArray(row,j);n.quaternion.toArray(row,j+3);n.scale.toArray(row,j+7);row[j+10]=Number(n.visible)
 })
 return row
}
export function restore(nodes,row){
 nodes.forEach((n,i)=>{
  const j=i*11;n.position.fromArray(row,j);n.quaternion.fromArray(row,j+3).normalize();n.scale.fromArray(row,j+7);n.visible=!!row[j+10]
 })
}
export function monitor({play,objects,entry,scene,download,correct}){
 const host=document.createElement('div')
 host.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap'
 document.getElementById('play-hud').append(host)
 function add(tag,text){
  const e=document.createElement(tag);host.append(e);e.textContent=text;return e
 }
 const button=add('button','CORPUS · enregistrer'),slider=add('input',''),resume=add('button','Reprendre'),out=add('output',''),save=add('button','Rapport')
 const edit=add('button','Corriger le repère')
 add('button','Remplir · B').onclick=()=>play.useTool(false,true)
 add('button','Utiliser · U').onclick=()=>play.useTool()
 add('button','Changer de main · H').onclick=()=>play.useTool(true)
 const toolInfo=add('output','')
 const balances=add('button','Bilan matière')
 const panel=add('details','')
 panel.hidden=true
 function field(tag,text){
  const el=document.createElement(tag);el.textContent=text;panel.append(el);return el
 }
 field('summary','EROSIO · eau, sol et sauvegarde')
 const material=field('select','')
 for(const name of ['terre','sable','argile','mixte']){
  const option=document.createElement('option');option.textContent=name;option.value=name;material.append(option)
 }
 const fields={}
 for(const [key,title,step] of [['slope','Pente limite',.01],['intakeMps','Infiltration m/s',.00001],['mobility','Mobilité /s',.1],['resistance','Résistance',.05]]){
  const label=field('label',title+' ')
  const input=document.createElement('input')
  input.type='number';input.step=step;input.style.width='7em'
  label.append(input);fields[key]=input
 }
 const toggle=field('button','Pause du courant')
 toggle.onclick=()=>action(()=>{const site=play.state().site;site.paused=!site.paused})
 field('button','Pas de 0,1 s').onclick=()=>action(d=>{
  const site=play.state().site;site.paused=true;site.elapsed=0;d.advance()
 })
 const bench=field('div','')
 for(const [mode,label] of [['intact','Crête intacte'],['fixe','Entaille fixe'],['entaille','Entaille érodable']]){
  const button=document.createElement('button')
  button.textContent='Réinitialiser · '+label
  button.onclick=()=>action(()=>play.state().site.experiment(mode))
  bench.append(button)
 }
 const detail=field('output','')
 const info=field('output','')
 let current
 function refresh(domain){
  current=domain;material.value=domain.material
  for(const [k,v] of Object.entries(domain.settings))fields[k].value=v
 }
 function action(fn){
  const s=play.state()
  if(!s?.site||s.flow||live){info.textContent='Terminer le geste ou la relecture.';return}
  try{
   fn(s.site.domain)
   refresh(s.site.domain);info.textContent='OK'
  }catch(e){info.textContent=e.message;refresh(s.site.domain)}
 }
 material.onchange=()=>action(d=>d.configure(material.value))
 field('button','Appliquer').onclick=()=>action(d=>d.configure(material.value,Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.valueAsNumber]))))
 const key='officina.relief.1'
 field('button','Sauver la parcelle').onclick=()=>action(d=>localStorage.setItem(key,JSON.stringify(d.save())))
 field('button','Restaurer').onclick=()=>action(d=>{
  d.restore(JSON.parse(localStorage.getItem(key)))
  const s=play.state()
  s.site.fault=null;s.site.elapsed=0;s.lastTool=null
 })
 balances.hidden=true
 balances.onclick=()=>{
  const s=play.state()
  if(!s?.site)return
  const {domain,items}=s.site
  download('OPERATIO.json',{schema:'operatio/1',...domain.report(),cells:Array.from(domain.columns.values()),
   vessels:Array.from(items.values(),x=>({id:x.o.id,key:x.key,name:x.o.name,...x.config,...domain.content(x.key)}))})
 }
 add('button','Pause / suite · P').onclick=()=>play.pauseGesture()
 add('button','Annuler le geste · X').onclick=()=>play.undoGesture()
 edit.hidden=true
 edit.onclick=()=>{
  const row=frames[+slider.value]?.row
  const o=objects().find(x=>x.id===row?.object)
  const i=o?.anchors.findIndex(a=>a.kind===row.anchor)
  if(i>=0&&correct){back();correct(o,i)}
  else out.textContent='Ajouter le repère manquant dans l’inspecteur.'
 }
 slider.type='range';slider.min=0;slider.title='Relecture des poses'
 const effects=toolVisuals(scene),terrain=siteRenderer(scene,entry)
 const overlay=new T.Group();scene.add(overlay)
 let nodes=[],frames=[],session=null,live=null,enabled=false,last=-1
 function clear(){
  for(const h of [...overlay.children]){h.geometry.dispose();h.material.dispose();overlay.remove(h)}
 }
 function back(){
  if(live){restore(nodes,live);live=null;play.suspend(false);slider.value=slider.max}
  resume.hidden=edit.hidden=true;clear()
 }
 function end(){
  panel.hidden=true;current=null;balances.hidden=true;terrain(null);effects(null);toolInfo.textContent='';back();session=null;nodes=[];frames=[];last=-1;enabled=false
  slider.hidden=save.hidden=true;button.textContent='CORPUS · enregistrer';out.textContent=''
 }
 end()
 function show(row){
  effects(row.tool);terrain(row.site)
  const {contacts,hands,status,time}=row
  out.textContent=time.toFixed(1)+' s · '+(row.phase??'repos')+' · '+status+' · '+hands.map(h=>h?h.side+' '+Math.round(h.error*1000)+' mm':'main absente').join(' ')+' · '+(contacts?contacts.length+' pénétrations':'squelette incomplet')
  const b=row.balance
  if(b)out.textContent+=' · '+b.contacts+' appuis · marge '+(b.margin==null?'—':Math.round(b.margin*1000)+' mm')
  if(row.grip)out.textContent+=' · '+row.grip.map(g=>g.source==='mesh'?g.near+'/5 · '+g.grade:'prise estimée').join(' + ')
  if(row.blockedBy!=null)out.textContent+=' · obstacle '+row.blockedBy
  const body=session.native.corpus.body
  if(!body)return
  for(const [index,l] of body.links.entries()){
   const a=l.start.getWorldPosition(new V()),b=l.end.getWorldPosition(new V())
   const color=contacts?.some(c=>c.link===l.id)?0xff5858:0x52f6c0
   const line=overlay.children[index]
   if(line){
    const pos=line.geometry.attributes.position;pos.setXYZ(0,a.x,a.y,a.z);pos.setXYZ(1,b.x,b.y,b.z);pos.needsUpdate=true
    line.material.color.setHex(color);continue
   }
   const h=new T.Line(new T.BufferGeometry().setFromPoints([a,b]),new T.LineBasicMaterial({color,depthTest:false,depthWrite:false}))
   h.frustumCulled=false;h.renderOrder=999;overlay.add(h)
  }
 }
 button.onclick=()=>{
  if(enabled){back();enabled=false;button.textContent='Nouvelle capture';return}
  end();session=play.state()
  if(!session?.native?.corpus){out.textContent='Incarnez un corps AUTONOMIA.';return}
  for(const o of objects())nodes.push(entry(o.id).group)
  entry(session.actor.id).mesh.traverse(b=>{if(b.isBone)nodes.push(b)})
  enabled=true;button.textContent='Arrêter la capture'
 }
 resume.onclick=back
 slider.oninput=()=>{
  if(!live){live=capture(nodes);play.suspend(true)}
  resume.hidden=false
  const frame=frames[+slider.value]
  restore(nodes,frame.pose);show(frame.row)
  edit.hidden=!frame.row.object||!correct
 }
 save.onclick=()=>download('CORPUS.json',{schema:'corpus/1',actor:session.actor.id,origin:session.native.identity,bank:session.native.bank,
  scene:objects().map(o=>({id:o.id,name:o.name,anchors:o.anchors})),matter:session.site?.domain.report(),samples:frames.map(f=>f.row)})
 function sample(){
  const state=play.state(),rowTool=state?.contacts?.tool
  if(!live){effects(rowTool);terrain(state?.contacts?.site)}
  const label=state?.carry?(state.contacts?.hands?.length===2?'Deux mains':state.hand===0?'Gauche':'Droite')+' · '+(rowTool?.phase??'portage'):''
  const site=state?.contacts?.site
  panel.hidden=balances.hidden=!site
  if(site&&current!==state.site.domain)refresh(state.site.domain)
  if(site){
   const m=site.sediment
   bench.hidden=!m.damMode
   const label=state.site.paused?'Lancer le courant':'Pause du courant'
   if(toggle.textContent!==label)toggle.textContent=label
   const text=[m.steps+' pas',m.erodedG+' g arrachés',m.suspendedG+' g en suspension',m.depositedG+' g déposés',
    m.displacedG+' g déplacés par appui',m.peakMps.toFixed(2)+' m/s max.',
    m.damMode&&('Crête '+(1000*m.crestM).toFixed(1)+' mm · aval '+m.downstreamG+' ml · '+(m.breachStep==null?'seuil non atteint':'brèche au pas '+m.breachStep))].filter(Boolean).join(' · ')
   if(detail.textContent!==text)detail.textContent=text
  }
  const stocks=site?.vessels.map(x=>x.role==='shovel'?'Pelle '+x.soilG+' g':({source:'Réserve',receiver:'Bac',bucket:'Seau'})[x.role]+' '+x.waterG+' ml').join(' · ')
  const message=state?.site?.fault??rowTool?.error??[label,stocks,site&&(site.material+' · surface '+site.free+' ml · retenue '+site.bound+' ml · transit '+site.flux.runoffG+' g/pas'),state?.carry&&site&&(carriedKg(state,state.carry).toFixed(2)+' kg portés'),site&&('Δ '+site.deltaG.join('/')+' g · '+site.workJ.toFixed(2)+' J')].filter(Boolean).join(' · ')
  if(message!==toolInfo.textContent)toolInfo.textContent=message
  if(!enabled||live||session!==play.state()||session.time-last<.099||!session.contacts)return
  last=session.time
  const contacts=session.native.corpus.scan(volumes(objects(),entry,session))
  const row={time:last,...session.contacts,contacts,status:qualify(session.contacts,contacts),carry:session.carry?.id,seat:session.seat?.o.id}
  frames.push({row,pose:capture(nodes)})
  if(frames.length>150)frames.shift()
  slider.hidden=save.hidden=false;slider.max=frames.length-1;slider.value=slider.max
  show(row)
 }
 return {sample,end,back}
}
