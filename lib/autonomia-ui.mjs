import {diagnostics} from './autonomia.mjs'
function add(p,tag,text){
 const e=document.createElement(tag);if(text!=null)e.textContent=text;p.append(e);return e
}
function button(p,text,fn){
 const b=add(p,'button',text);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){p.querySelector('output').textContent=e.message}finally{b.disabled=false}}
 return b
}
export function localLaunch(parent,fn){
 const box=add(parent,'fieldset')
 add(box,'legend','AUTONOMIA · scène locale')
 const out=add(box,'output','Corps Origins + UAL, collisions ACTUS. ZQSD / WASD, Maj, E, Échap.')
 out.style.display='block'
 for(const [sex,name] of [['F','Incarner une femme'],['M','Incarner un homme']]){
  button(box,name,async()=>{out.textContent='Chargement du personnage…';await fn(sex);out.textContent='Personnage prêt.'})
 }
}
export function workshop({objects,entry,play,launch,download,live,measure,sample,activeActor,exportActus,beforeOpen,demo}){
 let before=null
 const trigger=add(document.querySelector('header nav'),'button','AUTONOMIA')
 trigger.parentNode.prepend(trigger)
 const hud=add(document.getElementById('play-hud'),'button','Ajuster la scène')
 trigger.onclick=hud.onclick=()=>{
  beforeOpen()
  const d=add(document.body,'dialog')
  d.style.cssText='max-width:min(720px,94vw);max-height:88dvh;overflow:auto;background:#10252e;color:#eef8fc;border:1px solid #68adbb;border-radius:12px;padding:18px'
  const out=add(d,'output','');out.style.cssText='display:block;white-space:pre-wrap;color:#ffd9a1'
  button(d,'Fermer',()=>d.close())
  const target=add(d,'select')
  target.add(new Option('Sol libre',''))
  if(!objects().length&&demo)target.add(new Option('CONTACTUS · seau et table','@bucket'))
  if(!objects().length&&demo)target.add(new Option('DEXTERITAS · pelle à deux mains','@shovel'))
  if(!objects().length&&demo)target.add(new Option('EROSIO · barrage et sédiments','@dam'))
  if(!objects().length&&demo)target.add(new Option('TRANSFORMATIO · rigole, pelle et seau','@channel'))
  if(!objects().length&&demo)target.add(new Option('OPERATIO · réserve, seau et bac','@water'))
  for(const o of objects())if(!o.actor)target.add(new Option(o.name,o.id))
  const picked=()=>objects().find(o=>o.id===target.value)
  const isPlaying=!!play.state()
  if(!isPlaying){
   let busy=false
   localLaunch(d,async sex=>{
    if(busy)throw Error('Chargement en cours.')
    busy=true;d.inert=true
    try{
     if(['@bucket','@shovel','@water','@channel','@dam'].includes(target.value))await demo(sex,target.value==='@shovel',target.value==='@water',target.value==='@channel'||target.value==='@dam',target.value==='@dam')
     else await launch(sex,picked())
     d.close()
    }finally{busy=false;d.inert=false}
   })
  }
  else{
   play.suspend(true)
   add(d,'p','Simulation suspendue. Les changements validés sont conservés dans la scène.')
   const fields=add(d,'div')
   const redraw=()=>{
    fields.replaceChildren()
    const o=picked();if(!o)return
    const values={}
    for(const [key,label] of [['position','Position'],['rotation','Angles °'],['scale','Échelle'],...o.anchors.map((a,i)=>['#'+i,a.kind+' '+(i+1)])]){
     const group=add(fields,'div',label+' ')
     const current=key.startsWith('#')?o.anchors[+key.slice(1)].position:[o[key]].flat()
     values[key]=current.map(x=>{const el=add(group,'input');el.type='number';el.step='any';el.value=x;el.style.width='6em';return el})
    }
    const apply=add(fields,'button','Appliquer')
    apply.onclick=()=>{
     try{
      const data=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v.map(x=>x.valueAsNumber)]))
      live(o,{position:data.position,rotation:data.rotation,scale:data.scale[0],anchors:o.anchors.map((a,i)=>({...a,position:data['#'+i]}))})
      out.textContent='Changement validé.'
     }catch(e){out.textContent=e.message}
    }
   }
   target.onchange=redraw;redraw()
  }
  const snapshot=()=>objects().map(o=>({...diagnostics(o,entry(o.id)),...sample(o),position:o.position,scale:o.scale,rotation:o.rotation,anchors:o.anchors,actions:o.interactions}))
  button(d,'Mémoriser A',()=>{before=structuredClone({objects:snapshot(),frames:measure()});out.textContent='État A mémorisé pour cette ouverture de l’atelier.'})
  button(d,'Exporter A / B',()=>download('AUTONOMIA.json',{schema:'autonomia/1',before,after:snapshot(),frames:measure()}))
  if(!isPlaying)button(d,'Exporter la scène ACTUS',exportActus)
  if(!isPlaying)button(d,'Essayer les actions à portée',()=>{
   const actor=activeActor()??objects().find(o=>o.actor&&entry(o.id).native)
   if(!actor)throw Error('Charger un personnage Origins puis quitter le contrôle avec Échap.')
   const rows=play.rehearse(actor)
   out.textContent=rows.map(r=>r.label+' · '+r.message).join('\n')||'Aucune action configurée'
   download('AUTONOMIA-actions.json',{schema:'autonomia/actions/1',rows})
  })
  const info=add(d,'pre');info.style.whiteSpace='pre-wrap'
  info.textContent=snapshot().map(x=>x.name+' · '+x.triangles+' triangles · '+x.bones+' os · '+x.clips+' clips · '+x.geometryBytes+' o'+(x.native?' · '+(x.native.palm?'paume':x.native.hand?'poignet':'main absente')+' · '+x.native.rejected.length+' clips incompatibles':'')+(x.missingBindings.length?' · clips absents '+x.missingBindings.join(', '):'')+(x.missingAnchors.length?' · repères par défaut '+x.missingAnchors.join(', '):'')).join('\n')
  d.onclose=()=>{play.suspend(false);d.remove()}
  d.showModal()
 }
}
