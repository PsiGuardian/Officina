import {localLaunch} from './lib/autonomia-ui.mjs'
import {addStage} from './incarnatio.mjs'
import {nativeBox,history,archive,shape} from './utilitas-ui.js'
const sessionId=globalThis.crypto?.randomUUID?.()??String(Date.now())
import {row,request} from './glb-meter.js'
import {base} from './glb-index.js'
export function panel(parent,models,select,off=false,refresh=()=>{},reviews=null,pause=()=>{},local=null,profile){
 const list=new Map(base.map(m=>[m.id,m]))
 for(const m of models)list.set(m.id,{...list.get(m.id),...m})
 const make=(p,t,s)=>{const e=document.createElement(t);e.textContent=s??'';p.append(e);return e}
 const button=(p,s,fn)=>{const e=make(p,'button',s);e.type='button';e.onclick=fn;return e}
 const d=document.createElement('dialog')
 d.style.cssText='background:#10232d;color:#eef7ff;width:min(940px,94vw);max-height:88dvh;border:1px solid #518e96;border-radius:12px;padding:14px;overflow:auto;text-align:left'
 const open=button(parent,'Registre GLB · '+list.size,()=>{document.body.append(d);d.showModal();render()})
 parent.prepend(open)
 d.onclose=()=>d.remove()
 button(d,'Fermer',()=>d.close())
 make(d,'strong','   REGISTRUM II · '+(off?'OFFICINA':'ORIGINS'))
 make(d,'p','Session locale · 0 = aucune utilisation captée. — = non mesuré. Les tests sont séparés du jeu.')
 const q=make(d,'input');q.placeholder='Nom, action, lieu…'
 const filter=make(d,'select')
 for(const s of ['Tous','Usage en jeu observé','Sans usage capté','Tests atelier','Remplacés','Sans action identifiée','Fichier absent','À revoir','Conserver','Retirer','Chargés sans dessin observé','Géométries proches','Essais natifs'])filter.add(new Option(s))
 const msg=make(d,'p')
 const picker=make(d,'input');picker.type='file';picker.webkitdirectory=true;picker.hidden=true
 const files=new Map()
 button(d,'Relier le dossier du jeu',()=>picker.click())
 picker.onchange=()=>{
  files.clear()
  for(const f of picker.files)if(/\.glb$/i.test(f.name)){
   const path=f.webkitRelativePath.split('/').slice(1).join('/')
   files.set(path,f)
  }
  for(const m of list.values())row(m.id).disk=files.has(m.file)
  msg.textContent=files.size+' fichiers GLB locaux. Sélectionner la racine contenant assets/. Aucun envoi.'
  render()
 }
 if(!off)button(d,'Vérifier les URL',async e=>{
  const b=e.currentTarget;b.disabled=true
  const queue=[...list.values()]
  await Promise.all(Array.from({length:3},async()=>{while(queue.length){
   const m=queue.shift()
   try{const a=await fetch(m.file,{method:'HEAD',cache:'no-store'})
    row(m.id).url=a.status===404?false:a.ok&&!/text\/html/.test(a.headers.get('content-type'))?true:null
   }catch{row(m.id).url=null}
  }}));b.disabled=false;render()
 })
 let imported={}
 if(off){
  const input=make(d,'input');input.type='file';input.hidden=true
  button(d,'Lire un bilan Origins',()=>input.click())
  input.onchange=async()=>{try{
   const f=input.files[0];if(f.size>8000000)throw Error()
   const doc=JSON.parse(await f.text());if(doc.schema!=='registrum/2'||doc.source!=='Origins')throw Error()
   const next=Object.create(null)
   for(const a of doc.rows)if(list.get(a.id)?.sha256===a.sha256&&Number.isSafeInteger(a.player)&&Number.isSafeInteger(a.auto))next[a.id]=a
   imported=next;msg.textContent=Object.keys(next).length+' fiches Origins reconnues';render()
  }catch{msg.textContent='Bilan Origins invalide'}}
 }
 const vote=m=>{if(reviews)return reviews.get(m);try{return localStorage.getItem('glb2.'+m.sha256)||'À revoir'}catch{return 'À revoir'}}
 const checklist=m=>{try{return JSON.parse(localStorage.getItem('glb2.check.'+m.sha256)||'{}')}catch{return {}}}
 const data=m=>({...row(m.id),impact:[m.zone,m.loc,m.act,m.src],origins:imported[m.id],id:m.id,sha256:m.sha256,decision:vote(m),manual:checklist(m)})
 button(d,'Archiver la session',()=>{
  try{archive([...list.values()].map(data),sessionId,off?'Officina':'Origins');msg.textContent=history().length+' sessions archivées dans ce navigateur';render()}
  catch{msg.textContent='Stockage local indisponible'}
 })
 button(d,'Comparer les géométries',async e=>{
  const b=e.currentTarget;b.disabled=true
  const groups=new Map();let count=0
  for(const m of list.values()){
   const f=files.get(m.file);row(m.id).similar=[]
   if(!f)continue
   try{
    const k=await shape(f)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(m.id);count++
   }catch{}
  }
  for(const group of groups.values())if(group.length>1)for(const id of group)row(id).similar=group.filter(x=>x!==id)
  msg.textContent=count+' géométries comparées. Relier la racine pour inclure les GLB locaux. Les formes proches ne sont pas interchangeables.'
  b.disabled=false;render()
 })
 button(d,'Exporter JSON',()=>{
  refresh();const a=document.createElement('a');a.download='GLB-'+(off?'Officina':'Origins')+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify({schema:'registrum/2',history:history(),source:off?'Officina':'Origins',date:new Date(),rows:[...list.values()].map(data)})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 })
 button(d,'Mesurer la prochaine image',()=>{refresh();request();msg.textContent='Capture demandée. Actualiser après une image 3D.'})
 button(d,'Actualiser',()=>render())
 const detail=make(d,'section'),total=make(d,'p'),grid=make(d,'div')
 grid.style.cssText='overflow:auto;max-height:42vh'
 let chosen
 const fmt=v=>v==null?'—':v===true?'Oui':v===false?'Non':v
 function show(m){
  chosen=m;detail.replaceChildren()
  const r=row(m.id),g=imported[m.id]??r
  make(detail,'strong',m.id+' · '+m.file)
  const p=make(detail,'div');p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55'
  p.textContent=[
   [m.zone,m.loc,m.src].filter(Boolean).join(' · '),
   '01 Disque '+fmt(r.disk)+' / URL '+fmt(r.url)+'   02 Catalogue oui   03 Chargé '+fmt(r.load),
   '04 Maillages en scène '+fmt(r.meshes)+'   05 Dessins caméra '+fmt(r.calls)+'   06 Collision '+fmt(r.collision),
   '07 '+(m.act||'Sans fiche')+'   08 Manipulation prévue '+fmt(m.hand),
   '09 Autonome '+(off&&!imported[m.id]?'—':g.auto)+'   10 Joueur '+(off&&!imported[m.id]?'—':g.player)+'   11 Clips '+fmt(r.clips)+' / lecture '+fmt(r.clip),
   '12 CPU préparation '+fmt(r.cpu)+' ms / charge GPU estimée '+fmt(r.tris)+' triangles',
   '13 Tampons géométrie '+fmt(r.bytes)+' o   14 Usages jeu '+(g.auto+g.player)+' / atelier '+r.tests+'   15 Dernier jeu '+fmt(off?imported[m.id]?.last:g.last),
   ...(Array.isArray(g.events)?g.events:[]).slice(0,3).map(String),...(off?r.events.slice(0,3).map(String):[])
  ].join('\n')
  const past=history().map(x=>x.rows?.find(y=>y.sha===m.sha256)).filter(Boolean)
  make(detail,'p','Sessions archivées '+past.length+' · usages '+past.reduce((v,x)=>v+x.count,0)+' · estim. ressources GPU '+fmt(r.gpuBytes)+' o · captures visibles '+fmt(r.seen)+' · formes similaires '+(r.similar?.join(', ')||'—'))
  if(off&&local)localLaunch(detail,async sex=>{await local(sex,m,files.get(m.file));d.close()})
  if(off)addStage(detail,m,list,pause,profile)
  if(off&&['interactive','portable','static'].includes(m.mode))nativeBox(detail,m,r,make,button)
  const decision=make(detail,'select')
  for(const s of ['À revoir','Conserver','Retirer'])decision.add(new Option(s))
  decision.value=vote(m);decision.onchange=()=>{try{if(reviews)reviews.set(m,decision.value);else localStorage.setItem('glb2.'+m.sha256,decision.value);render()}catch{msg.textContent='Stockage indisponible'}}
  if(m.act&&m.act!=='—'){
   const box=make(detail,'details');make(box,'summary','Vérifications manuelles · '+m.id)
   for(const action of new Set(m.act.split(/ · |, | \| /).filter(Boolean))){
    const line=make(box,'div',action+'  ')
    const result=make(line,'select')
    for(const state of ['À tester','Réussi','Échec','Non applicable'])result.add(new Option(state))
    result.value=checklist(m)[action]||'À tester'
    result.onchange=()=>{try{localStorage.setItem('glb2.check.'+m.sha256,JSON.stringify({...checklist(m),[action]:result.value}))}catch{msg.textContent='Stockage indisponible'}}
   }
  }
  if(off&&m.id==='football-stadium'){make(detail,'p','Stade de 74,7 Mio • hors plafond ACTUS de 48 Mio. Tester via le grand terrain dans Origins.');return}
  button(detail,off?'Charger et tester':'Ouvrir la fiche et tester',async e=>{
   const b=e.currentTarget;b.disabled=true
   try{await select(m,files.get(m.file));d.close()}catch(err){msg.textContent=err.message}finally{b.disabled=false}
  })
 }
 function render(){
  refresh();grid.replaceChildren();let n=0
  for(const m of list.values()){
   const r=row(m.id),g=imported[m.id]??r,u=g.player+g.auto
   if(![true,u>0,(!off||!!imported[m.id])&&!u,r.tests,m.zone==='Remplacé',m.act==='—',r.disk===false||r.url===false,...['À revoir','Conserver','Retirer'].map(s=>vote(m)===s),r.load&&r.calls===0&&!r.seen,r.similar?.length,r.native?.length][filter.selectedIndex])continue
   if(![m.id,m.file,m.act,m.zone,m.loc,m.name].join(' ').toLowerCase().includes(q.value.toLowerCase()))continue
   n++
   const b=button(grid,m.id+'  ·  '+(m.zone||m.role)+'  ·  jeu '+(off&&!imported[m.id]?'—':u)+'  ·  tests '+r.tests+'  ·  natifs '+(r.native?.filter(x=>x.confirmed).length||0)+'  ·  '+vote(m),()=>show(m))
   b.style.cssText='display:block;width:100%;text-align:left;padding:7px;white-space:normal'
  }
  total.textContent=n+' / '+list.size+' modèles'
  if(chosen)show(chosen)
 }
 q.oninput=filter.onchange=render
}
