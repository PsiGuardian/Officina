const el=(p,tag,text)=>{
 const n=document.createElement(tag);p.append(n)
 if(text!=null)n.textContent=text
 return n
}
const btn=(p,label,fn)=>{
 const b=el(p,'button',label);b.type='button';b.onclick=fn;return b
}
export function gameURL(host,port,workshop){
 if(!['127.0.0.1','localhost'].includes(host)||!/^\d{1,5}$/.test(port)||+port<1||+port>65535||+port===+workshop)throw Error('Port Origins invalide')
 return new URL('http://'+host+':'+port+'/?officina='+workshop)
}
export function reportIssues(state){
 const issues=[]
 if(state.error)issues.push(state.error)
 if(state.mode!=='3d')issues.push('Vue 3D inactive')
 if(!state.actor)issues.push('Aucun contrôle actif')
 if(state.view&&state.actor&&!state.view.body)issues.push('Corps absent ou masqué')
 if(state.held&&state.view?.hand!==state.held)issues.push('Objet tenu sans montage visible à la main droite')
 return issues
}
export function addStage(panel,m,models,pause,profile){
 const box=el(panel,'details')
 el(box,'summary','INCARNATIO · jouer dans Origins en 3D')
 const msg=el(box,'p','Deux serveurs locaux requis. ZQSD / WASD pour marcher, Maj pour courir, E pour le véhicule. Cliquer dans la vue pour reprendre le clavier.')
 function choose(label,entries){
  const line=el(box,'label',label+' '),s=el(line,'select')
  for(const [value,name] of entries)s.add(new Option(name,value))
  return s
 }
 const port=el(box,'input');port.type='number';port.value='8760';port.title='Port du serveur Origins';port.style.width='6rem'
 const sex=choose('Personnage',[['','Adulte disponible'],['F','Femme'],['M','Homme']])
 const variants={'props-table-large':['kitchen','Cuisine'],'props-bucket-wooden-1':['trough','Abreuvoir'],'props-farmcrate-empty':['feeder','Mangeoire'],'medieval-prop-woodenfence-single':['pen','Enclos'],'habitat-chess':['arena','Arène']}
 const variant=choose('Usage',[['','Normal'],...(variants[m.id]?[variants[m.id]]:[])])
 if(m.id==='props-table-large'){variant.add(new Option('Réfrigérateur du foyer','fridge'));el(box,'p','Cuisine • deux provisions au minimum au départ. Réfrigérateur • utilisation du foyer existant.')} 
 const extra=el(box,'select');extra.multiple=true;extra.size=4;extra.style.cssText='display:block;width:100%'
 el(box,'p','Jusqu’à cinq compagnons de scène. Ctrl ou Maj pour sélectionner plusieurs modèles.')
 for(const x of models.values())if(x.mode&&x.id!==m.id)extra.add(new Option(x.id,x.id))
 btn(box,'Lancer la scène jouable',()=>{
  try{
   const url=gameURL(location.hostname,port.value,location.port)
   const picks=[m,...Array.from(extra.selectedOptions,o=>models.get(o.value))]
   if(picks.length>6)throw Error('Six GLB maximum')

   launch(url,picks.map(({id,sha256},i)=>{
    const config=profile?.(sha256),anchors=Array.isArray(config)?config:config?.anchors
    return {id,sha256,variant:i?'':variant.value,...(config?.contacts?.length?{contacts:config.contacts}:{}),...(anchors?.length?{anchors}:{})}
   }),sex.value,pause)
  }catch(e){msg.textContent=e.message}
 })
}
function launch(url,items,sex,pause){
 const d=el(document.body,'dialog')
 d.style.cssText='background:#0b2028;color:#effaf8;width:98vw;height:96dvh;max-width:none;max-height:none;padding:6px;border:1px solid #34747a;margin:auto;box-sizing:border-box'
 const grid=el(d,'div')
 grid.style.cssText='height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:4px'
 const top=el(grid,'div');top.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center'
 const frame=el(grid,'iframe');frame.referrerPolicy='origin';frame.title='ARKHÉ Origins · essai incarné';frame.allowFullscreen=true
 frame.style.cssText='display:block;width:100%;height:100%;border:0;background:#081318'
 const foot=el(grid,'div');foot.style.cssText='max-height:23dvh;overflow:auto'
 const status=el(foot,'div'),feedback=el(foot,'div'),commands=el(foot,'div'),people=el(foot,'div')
 feedback.style.color='#ffcc81'
 const log=[],time=new Date().toISOString()
 let port,timer,bounds=false,signature='',last='',plan
 const focus=()=>frame.contentWindow?.focus()
 function send(data){port?.postMessage(data);focus()}
 btn(top,'Fermer',()=>d.close())
 btn(top,'Recommencer',load)
 btn(top,'Clavier → jeu',focus)
 const toggle=btn(top,'Afficher les emprises',()=>{
  bounds=!bounds;toggle.textContent=bounds?'Masquer les emprises':'Afficher les emprises';send({type:'bounds',enabled:bounds})
 })
 btn(top,'Exporter le rapport',()=>{
  const a=document.createElement('a');a.download='INCARNATIO.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify({schema:'incarnatio/1',time,items,sex,plan,log},null,2)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 })
 function receive({data:s}){
  clearTimeout(timer)
  if(s.type==='error'){feedback.textContent=s.message;return}
  if(s.type==='plan'){plan=s;status.textContent='Assemblage de la vue 3D…';return}
  if(s.type!=='state')return
  const issues=reportIssues(s)
  const checks=(plan?.results??[]).flatMap(r=>r.checks??[])
  const summary=checks.length?['CONTACTUS · '+checks.filter(c=>c.complete).length+'/'+checks.length+' actions avec repères complets']:[]
  feedback.textContent=[...summary,...(plan?.results??[]).filter(x=>x.error).map(x=>x.id+' · '+x.error),...issues].join(' • ')
  status.textContent=[s.name,s.mode,s.paused?'Pause':'',s.position?.map(x=>x.toFixed(1)).join(' / '),s.task,s.vehicle,s.posture,s.view?.clip,s.held,bounds&&s.view?.markers?'CORPUS · '+s.view.markers+' repères':'',s.view?.handOffset!=null?'Pivot main '+Math.round(s.view.handOffset*1000)+' mm':''].filter(Boolean).join(' · ')
  const key=JSON.stringify([s.actions,s.controls,s.actor])
  if(key!==signature){
   signature=key;commands.replaceChildren();people.replaceChildren()
   for(const action of s.actions)btn(commands,JSON.parse(action)[3]||JSON.parse(action)[1],()=>send({type:'action',key:action}))
   for(const [id,name] of s.controls)if(id!==s.actor)btn(people,'Incarner '+name,()=>send({type:'control',id}))
  }
  const stamp=JSON.stringify([key,s.task,s.vehicle,s.held,s.posture,s.view?.clip,s.objects,issues])
  if(last!==stamp){
   last=stamp;log.push({at:new Date().toISOString(),issues,...s})
   if(log.length>300)log.shift()
  }
 }
 function load(){
  clearTimeout(timer);port?.close();log.length=0;plan=null;signature=last='';bounds=false
  toggle.textContent='Afficher les emprises';commands.replaceChildren();people.replaceChildren()
  status.textContent='Ouverture de '+url.origin;feedback.textContent=''
  timer=setTimeout(()=>{feedback.textContent='Pas de réponse. Vérifier le port, la version Origins et le chargement du jeu.'},30000)
  frame.onload=()=>{
   const channel=new MessageChannel();port?.close();port=channel.port1;port.onmessage=receive
   frame.contentWindow.postMessage({type:'incarnatio/1',items,sex},url.origin,[channel.port2])
   focus()
  }
  frame.src=url.href
 }
 d.onclose=()=>{pause(false);clearTimeout(timer);port?.close();frame.onload=null;d.remove()}
 d.showModal();pause(true);load()
}
