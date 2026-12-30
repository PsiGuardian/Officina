import {bindOssa} from './humanum/ossa.mjs'
import {Raycaster,Vector2} from 'three'
const el=id=>document.getElementById(id)
const path='./humanum/ossa/'
const data=async name=>{
 const response=await fetch('./humanum/'+name+'.json')
 if(!response.ok)throw Error(name)
 return response.json()
}
export function inspector({scene,loader,camera,canvas,current,draw,reframe}){
 const original=new WeakMap(),ghosts=new WeakMap()
 let id='OS-085',serial=0,atlas,graph,model
 const list=el('catalog'),mode=el('layer')
 const ray=new Raycaster()
 const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 function label(r){
  return [r.region,r.name,{G:'gauche',D:'droite',Axial:''}[r.side]].join(' ').trim()
 }
 function options(){
  if(!atlas)return
  const query=norm(el('find').value)
  const rows=atlas.bones.filter(r=>norm([r.id,label(r),r.latin].join(' ')).includes(query))
  list.replaceChildren(...rows.map(r=>new Option(r.id.slice(-3)+' · '+label(r),r.id)))
  list.disabled=!rows.length
  if(rows.some(r=>r.id===id))list.value=id
  el('results').textContent=rows.length+' / 206'
 }
 function select(next,refresh=false){
  if(!model||!next)return
  id=next
  surfaces(current(),false)
  const part=model.select(id,el('isolate').checked,el('guides').checked)
  if(refresh){el('find').value='';options()}
  list.value=id
  const {meta:m,record:r}=part
  const mm=a=>a.map(v=>(v*1000).toFixed(1)).join(' × ')
  el('part').textContent=label(r)+' · '+r.latin
  el('stats').textContent=mm(m.dimensionsM)+' mm · '+(m.massKg*1000).toLocaleString('fr-FR',{maximumSignificantDigits:4})+' g estimés · '+r.provenance
  el('coords').textContent='Centre en pose neutre (X, Y, Z en mm) · '+m.centerM.map(v=>(v*1000).toFixed(2)).join(' / ')+
   ' · Quaternion local (X, Y, Z, W) · '+m.orientationXYZW.map(v=>v.toFixed(4)).join(' / ')+
   ' · Pivot du rig · '+m.driver
  el('neighbors').replaceChildren(...part.links.map(link=>{
   const b=document.createElement('button')
   b.textContent=label(model.byId.get(link.to).record)+(link.kind==='indirecte'?' · indirecte':'')+' · '+link.type+' · '+link.mobility
   b.onclick=()=>select(link.to,true)
   return b
  }))
  if(el('isolate').checked)reframe()
  else draw()
 }
 function surfaces(actor,visible){
  const showShell=!visible&&el('shell').checked&&!el('isolate').checked
  actor.root.traverse(o=>{
   if(!o.isSkinnedMesh)return
   if(!original.has(o))original.set(o,o.material)
   if(showShell&&!ghosts.has(o)){
    const shell=original.get(o).clone()
    shell.transparent=true;shell.opacity=.18;shell.depthWrite=false;shell.forceSinglePass=true
    ghosts.set(o,shell)
   }
   o.material=showShell?ghosts.get(o):original.get(o)
   o.visible=visible||showShell
  })
 }
 function hide(actor){
  serial++
  if(actor){surfaces(actor,true);if(actor.ossa)actor.ossa.group.visible=false}
  model=null
 }
 async function load(){
  const actor=current()
  hide(actor)
  const job=serial
  const panel=el('atlas')
  panel.hidden=mode.value==='body'
  if(!actor||panel.hidden){reframe();return}
  el('statusOssa').textContent='Chargement des surfaces…'
  el('ossacontrols').hidden=true
  try{
   if(!actor.pending){
    actor.pending=Promise.all([loader.loadAsync(path+'Ossa-'+actor.sex+'.glb'),data('ossa/Ossa-'+actor.sex),
     atlas||data('Humanum-Anatomie'),graph||data('ossa/Relations')]).then(([g,ledger,a,j])=>{
      atlas=a;graph=j
      const result=bindOssa(actor.root,g.scene,ledger,a,j)
      result.group.visible=false
      scene.add(result.group)
      actor.ossa=result
      return result
    }).catch(e=>{actor.pending=null;throw e})
   }
   const loaded=await actor.pending
   if(job!==serial||actor!==current())return
   model=loaded
   model.group.visible=true
   el('statusOssa').textContent='Orange · os sélectionné. Vert · voisins directs.'
   el('ossacontrols').hidden=false
   options();select(id,true);reframe()
  }catch(e){
   console.error(e)
   if(job===serial){el('statusOssa').textContent='Accès OSSA indisponible. Réessayez depuis la vue Corps.';draw()}
  }
 }
 mode.onchange=load
 el('find').oninput=()=>{options();if(list.value)select(list.value)}
 list.onchange=()=>select(list.value)
 for(const k of ['isolate','guides','shell'])el(k).onchange=()=>select(id)
 let down=null
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
 canvas.addEventListener('pointerup',e=>{
  if(!model||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera(new Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
  const selected=model.pick(ray)
  if(selected)select(selected,true)
 })
 return {hide,load,update:()=>model?.update(),view:()=>model&&el('isolate').checked?model.inspect():null}
}
