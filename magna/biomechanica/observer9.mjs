import {sources10} from './references10.mjs'
import {surfaceName} from './geometria10.mjs'
import {guides} from './reperes9.mjs'
import {study} from './perfectio.mjs'
const label=s=>s==='l'?'Gauche':'Droite'
const pref=code=>code.startsWith('F06')?'S03-04':study(code,'l').arm?'S01-04':'S02-01'
const classOf=code=>code.startsWith('F06')?'Sanda':study(code,'l').arm?'Boxe':'Pieds-poings'
const cameraPoses={front:[0,.035],three:[.92,.1],profile:[Math.PI*.5,.035],back:[Math.PI,.05],top:[0,1.51]}
const safe=x=>'"'+(/^[\s]*[=+@-]/.test(String(x))?"'":'')+String(x).replaceAll('"','""')+'"'

// Un avis est une annotation du spectateur. Il n'est jamais lu par le solveur.
const criteria=[['appui','Appuis / équilibre'],['bassin','Bassin / rotation'],['trajet','Trajectoire / angles'],['distance','Distance / surface visible'],['garde','Garde / rappel'],['fluidite','Fluidité / continuité']]
export function annotationCount(rows,actor,version,codes){
 const filled=v=>v?.memo?.trim()||(v?.state&&v.state!=='À examiner')
 const viewed=new Set()
 for(const r of rows){
  if(!actor||r.a!==actor||(r.version||'9')!==version||!codes.includes(r.code)||!['l','r'].includes(r.side))continue
  if(filled(r)||(version==='10'&&Object.values(r.criteria||{}).some(filled)))viewed.add(r.code+r.side)
 }
 return viewed.size
}

function notebook($,A,B,names,codes,is10){
 const panel=$('criteria10')
 for(const [id,title] of criteria){
  const block=document.createElement('div');block.className='criterion10'
  const label=document.createElement('label');label.textContent=title
  const select=document.createElement('select');select.id='state10_'+id
  for(const name of ['À examiner','Non conforme','Conforme visuellement'])select.add(new Option(name))
  const memo=document.createElement('textarea');memo.id='memo10_'+id;memo.maxLength=800;memo.placeholder='Défaut ou remarque sur '+title.toLowerCase();memo.setAttribute('aria-label',memo.placeholder)
  label.append(select);block.append(label,memo);panel.append(block)
 }

 const storeKey='arkhe.officina.perfectio.ix.avis.1'
 const rows=new Map()
 let id,context,session=false
 try{
  for(const [k,v] of JSON.parse(localStorage.getItem(storeKey)||'[]')){
   if(typeof k==='string'&&typeof v?.memo==='string'&&typeof v?.state==='string')rows.set(k,v)
  }
 }catch{session=true}
 function count(){
  const count=annotationCount(rows.values(),A.skin?.id,is10()?'10':'9',codes)
  $('count9').textContent=(A.skin?.id||'Chargement')+'   /   '+count+' sur '+(codes.length*2)+' annotées'

  $('saved9').textContent=session?'Session temporaire · exporter avant de fermer':'Avis enregistrés dans ce navigateur'
 }
 function open(g,style){
  const pair=$('duo').checked
  const key=[A.skin?.id,g.code,g.side,style,pair?B.skin?.id:'solo',pair?$('gap').value:'',pair?$('defense9').value:'',A.skin?.lod,...(is10()?['10', $('padOffset10').value]:[])]
  const k=key.join('|')
  if(k===id)return
  id=k
  const [a,code,side,profil,b,cm,defense,lod,version='9',offset='']=key
  context={a,code,side,profil,b,cm,defense,lod,version,offset}
  $('verdict9').value=rows.get(k)?.state||'À examiner'
  $('memo9').value=rows.get(k)?.memo||''
  for(const [id] of criteria){$('state10_'+id).value=rows.get(k)?.criteria?.[id]?.state||'À examiner';$('memo10_'+id).value=rows.get(k)?.criteria?.[id]?.memo||''}
  count()
 }
 function save(){
  if(!context?.a||$('msg').textContent.startsWith('Chargement'))return
  const memo=$('memo9').value.trim();let state=$('verdict9').value
  const prior=rows.get(id),video=$('video10'),media=is10()?{name:$('videoFile10').files[0]?.name||'',time:video.hidden?'':video.currentTime.toFixed(3)}:{}
  const fields=is10()?Object.fromEntries(criteria.map(([id])=>[id,{state:$('state10_'+id).value,memo:$('memo10_'+id).value.trim(),frame:($('state10_'+id)===document.activeElement||$('memo10_'+id)===document.activeElement)?$('t').value:prior?.criteria?.[id]?.frame||$('t').value}])):{}
  const changed=Object.values(fields).some(v=>v.state!=='À examiner'||v.memo)
  if(is10()&&state==='Approuvé visuellement'&&Object.values(fields).some(v=>v.state!=='Conforme visuellement')){
   state=Object.values(fields).some(v=>v.state==='Non conforme')?'À corriger':'À revoir'
   $('verdict9').value=state
  }
  if(!memo&&state==='À examiner'&&!changed)rows.delete(id)
  else rows.set(id,{...context,state,memo,criteria:fields,frame:$('t').value,media})
  try{localStorage.setItem(storeKey,JSON.stringify([...rows]));session=false}catch{session=true}
  count()
 }
 $('verdict9').onchange=$('memo9').oninput=save
 for(const [id] of criteria){$('state10_'+id).onchange=save;$('memo10_'+id).oninput=save}
 $('annotate10').onclick=()=>{$('review9').open=true;$('review9').scrollIntoView({block:'start'});$('verdict9').focus()}
 $('save10').onclick=()=>$('sheet9').click()
 $('sheet9').onclick=()=>{
  const header=['version','modèle','code','geste','côté','style','partenaire','distance_cm','défense','LOD','repère_décalage_cm','pose_annotée','avis','notes','reference_video_locale','temps_video_s',...criteria.flatMap(([id])=>[id+'_avis',id+'_note',id+'_pose'])]
  const values=[...rows.values()].filter(r=>(r.version||'9')===(is10()?'10':'9'))
  if(is10()){
   const represented=new Set(values.map(r=>[r.a,r.code,r.side].join('|')))
   for(let j=1;j<=8;j++)for(const code of codes)for(const side of ['l','r']){
    const a='HUM-00'+j
    if(!represented.has([a,code,side].join('|')))values.push({version:'10',a,code,side,state:'À examiner'})
   }
  }
  const all=[header,...values.map(r=>[r.version||'9',r.a,r.code,names[r.code],label(r.side),r.profil||'',r.b||'',r.cm||'',r.defense||'',r.lod??'',r.offset||'',r.frame||'',r.state,r.memo||'',r.media?.name||'',r.media?.time||'',...criteria.flatMap(([id])=>[r.criteria?.[id]?.state||'À examiner',r.criteria?.[id]?.memo||'',r.criteria?.[id]?.frame||''])])]
  const csv=all.map(row=>row.map(safe).join(';')).join('\r\n')
  const link=document.createElement('a')
  link.download=is10()?'GEOMETRIA-X-validations.csv':'PERFECTIO-avis.csv'
  link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 return open
}

export function observatory({$,T,A,B,F,byName,scene,camera,profiles,codes,reset8,stop,draw,export8,replay,orient,is9,is10,measure10,clearance10,invalidate8}){
 let videoURL
 $('videoFile10').onchange=()=>{
  const file=$('videoFile10').files[0],player=$('video10')
  if(!file)return
  if(videoURL)URL.revokeObjectURL(videoURL)
  videoURL=URL.createObjectURL(file)
  player.src=videoURL;player.hidden=false
  $('videoStatus10').textContent='Référence locale · le nom et le temps lu sont exportés avec l’avis.'
 }
 $('video10').onerror=()=>{$('videoStatus10').textContent='Format non lisible par ce navigateur.'}
 const names=Object.fromEntries(F.map(([code,n])=>[code,n]))
 for(const [code,n] of F)$('allMoves10').add(new Option(code+' · '+n+(codes.includes(code)?' · X':' · VII / ébauche'),code))
 $('openMove10').onclick=()=>{
  const code=$('allMoves10').value
  if(codes.includes(code)){
   $('gesture9').value=code;change()
  }else{
   $('version').value='7';$('f').value=F.findIndex(f=>f[0]===code)
   $('side').value=$('side9').value
   $('version').dispatchEvent(new Event('input'))
   $('t').value=0;draw()
  }
 }
 $('csvCatalog10').onclick=()=>{
  const rows=[['code','technique','surface_catalogue','position_catalogue','statut','reference'],...F.map(([code,name,surface,origin,x,y,u,v,position])=>[code,name,surface,position,codes.includes(code)?'Candidat X · à examiner':'Ébauche VII · non qualifiée', (sources10[code]||[]).map(x=>x.url).join(' | ')])]
  const link=document.createElement('a');link.download='GEOMETRIA-X-catalogue.csv';link.href=URL.createObjectURL(new Blob(['\ufeff'+ rows.map(r=>r.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }

 const annotate=notebook($,A,B,names,codes,is10)
 const views=[...$('views9').querySelectorAll('button')]
 const id=()=>$('gesture9').value, side=()=>$('side9').value
 const number=()=>codes.indexOf(id())*2+(side()==='r'?1:0)
 for(const code of codes)$('gesture9').add(new Option(names[code],code))
 $('style9').add(new Option('Selon le geste','auto'))
 for(const p of profiles)$('style9').add(new Option(p.name,p.id))
 const rim=new T.DirectionalLight(0xbde2ff,1.45)
 rim.position.set(-2,3,-3)
 const trace=new T.Group()
 for(const color of [0x73f0cf,0xffc270]){
  const line=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color,transparent:true,opacity:.93,depthTest:false}))
  line.frustumCulled=false;line.renderOrder=6;trace.add(line)
 }
 const tip=new T.Mesh(new T.SphereGeometry(.016,12,10),new T.MeshBasicMaterial({color:0xffffff,depthTest:false}))
 tip.renderOrder=7;trace.add(tip)
 const pad=new T.Mesh(new T.SphereGeometry(.040,20,14),new T.MeshBasicMaterial({color:0xffcd83,wireframe:true,depthTest:false}))
 const pointer=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffcd83,depthTest:false}))
 pad.renderOrder=8;pointer.renderOrder=8;pad.visible=pointer.visible=false;scene.add(pad,pointer)
 scene.add(trace,rim)
 let calibration,calKey=''
 function calibrationFor(epoch){
  const stamp=[epoch,A.skin?.id,B.skin?.id,A.skin?.lod].join(':')
  if(calKey!==stamp){calibration=measure10();calKey=stamp;return true}return false
 }
 function fit(){
  calibration=measure10()
  if($('duo').checked){
   const cm=Math.round(calibration.fit.distance*100)
   $('gap9').value=$('gap').value=cm
   $('distance9').value=(cm/100).toFixed(2)+' m'
   $('fitStatus10').textContent=calibration.fit.reachable?'Écart calculé sur les capsules, sans garantie de contact réel.':'Cible hors plan · écart résiduel, revoir la pose.'
  }else{
   $('padOffset10').value=0
   $('padOffsetValue10').value=0
   $('fitStatus10').textContent='Repère recalé sur l’extension du modèle (non issu de mesure vidéo).'
  }
  invalidate8();calKey=''
 }
 $('fit10').onclick=()=>{stop();fit();draw()}
 function clear(){
  const v=clearance10()
  if(v.distance!==null){
   $('gap').value=$('gap9').value=v.distance;$('distance9').value=(v.distance/100).toFixed(2)+' m'
   $('fitStatus10').textContent='33 poses : profondeur max. '+(v.depth*1000).toFixed(1)+' mm · éloignement possible de la cible.'
  }else $('fitStatus10').textContent='Aucun écart sans chevauchement trouvé dans la plage.'
  invalidate8();calKey=''
 }
 $('clear10').onclick=()=>{stop();clear();draw()}
 $('pad10').onchange=draw
 $('padOffset10').oninput=()=>{ $('padOffsetValue10').value=$('padOffset10').value;draw() }
 $('all10').onclick=()=>{
  stop();$('gesture9').value=codes[0];$('side9').value='l'
  $('advance9').checked=true;$('loop9').checked=false;change();$('play').click()
 }

 let prior,view='three',key='',g,poseAtExit=0
 function setView(p){
  view=p
  const [az,el]=cameraPoses[p]
  orient(az*(side()==='r'?-1:1),el)
  views.forEach(b=>b.setAttribute('aria-pressed',String(p===b.dataset.view)))
 }
 function load(){
  $('duo').checked=$('pair9').checked
  $('gap').value=$('gap9').value
  $('distance9').value=(+$('gap9').value/100).toFixed(2).replace('.',',')+' m'
  $('partner9').hidden=!$('pair9').checked
  $('clear10').hidden=!$('pair9').checked
 }
 function enable(on){
  rim.visible=on;trace.visible=false;pad.visible=pointer.visible=false;document.body.classList.toggle('v10',is10())
  if(on){
   if(!prior)prior=['gap','speed','boundary'].map(k=>$(k).value).concat($('duo').checked)
   poseAtExit=$('t').value
   load();$('speed').value=$('rate9').value;$('boundary').value='open'
   setView('three')
  }else if(prior){
   [$('gap').value,$('speed').value,$('boundary').value,$('duo').checked]=prior
   $('t').value=poseAtExit
   prior=null;orient(1.07,.14)
  }
 }
 function select(item){
  g=item
  $('allMoves10').value=g.code
  const guide=guides[g.code]
  $('index9').textContent=String(number()+1).padStart(2,'0')+' / 44'
  $('move9').textContent=names[g.code]
  $('meta9').textContent=g.code+'   /   '+classOf(g.code)+'   /   '+label(g.side)+'   ·   '+label(g.lead).toLowerCase()+' devant'
  $('focus9').textContent=guide.focus
  $('hint9').textContent=guide.review
  $('sources10').replaceChildren()
  for(const src of sources10[g.code]||[]){
   const container=document.createElement('div'),a=document.createElement('a'),small=document.createElement('small')
   a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=src.title;small.textContent=src.status
   container.append(a,small);$('sources10').append(container)
  }
  $('fitStatus10').textContent=''

  $('elbow9').textContent=g.arm?'Coude':'Genou'
  $('best9').textContent='Angle conseillé   ›'
  if(view)setView(view)
 }
 function change(){
  reset8();if(is10()){fit();if($('pair9').checked)clear()}draw()
 }
 function next(d){
  const n=(number()+d+codes.length*2)%(codes.length*2)
  $('gesture9').value=codes[Math.floor(n/2)]
  $('side9').value=n%2?'r':'l'
  change()
 }
 function loop(){
  if($('advance9').checked){
   if(number()===codes.length*2-1){$('advance9').checked=false;return false}
   next(1);$('play').textContent='Pause';return true
  }
  return $('loop9').checked
 }
 function seek(n){
  stop();$('t').value=Math.min(32,Math.max(0,n));draw()
 }
 for(const k of ['gesture9','side9','style9','defense9'])$(k).oninput=change
 $('pair9').oninput=()=>{load();change()}
 $('gap9').oninput=()=>{load();reset8();draw()}
 $('path9').onchange=draw
 $('advance9').onchange=()=>{if($('advance9').checked)$('loop9').checked=false}
 $('loop9').onchange=()=>{if($('loop9').checked)$('advance9').checked=false}
 $('rate9').oninput=()=>{$('speed').value=$('rate9').value}
 $('before9').onclick=()=>next(-1);$('after9').onclick=()=>next(1)
 $('prev9').onclick=()=>seek(+$('t').value-1);$('next9').onclick=()=>seek(+$('t').value+1)
 $('start9').onclick=()=>seek(0);$('load9').onclick=()=>seek(g.start)
 $('apex9').onclick=()=>seek(g.peak);$('return9').onclick=()=>seek(g.end)
 $('best9').onclick=()=>{setView(guides[g.code].view);draw()}
 $('export9').onclick=export8
 for(const b of views)b.onclick=()=>{setView(b.dataset.view);draw()}
 $('zoom9').oninput=draw
 $('resetZoom9').onclick=()=>{$('zoom9').value=100;draw()}
 $('view').addEventListener('pointermove',e=>{
  if(is9()&&e.buttons){view=null;views.forEach(b=>b.setAttribute('aria-pressed','false'))}
 })
 document.addEventListener('keydown',e=>{
  if(!is9()||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,select,summary,[contenteditable]'))return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   const d=e.key==='ArrowRight'?1:-1
   e.shiftKey?next(d):seek(+$('t').value+d)
  }else if(e.key===' '&&!e.target.closest('button'))$('play').click()
  else return
  e.preventDefault()
 })
 function render({i,a,detail,az,el,epoch,g:gap,config}){
  const duo=$('duo').checked,r=detail.reference
  if(is10()){
   if(calibrationFor(epoch))replay(i)
   const e=detail.e,center=calibration.center.clone()
   center.z+=2*calibration.radius+(+$('padOffset10').value/100)
   const gap=e.center.distanceTo(center)-e.radius-calibration.radius
   pad.visible=pointer.visible=$('pad10').checked&&!duo
   pad.position.copy(center);pad.scale.setScalar(calibration.radius/.04)
   pointer.geometry.dispose();pointer.geometry=new T.BufferGeometry().setFromPoints([e.center,center])
   const fmt=v=>Math.round(v*1000)+' mm'
   $('rangeRead10').textContent=surfaceName(g)+' · '+(duo?'partenaire / distance initiale '+Number($('gap').value)+' cm':'repère issu du modèle, non indépendant')+
    '\n'+(duo?'Écart signé surface B : '+fmt(detail.gap10)+' · écart conseillé '+Math.round(calibration.fit.distance*100)+' cm'+(!calibration.fit.reachable?' (hors plan)':''):'Portée longitudinale au sommet : '+fmt(calibration.center.z-calibration.root.z)+' · écart au repère : '+fmt(gap))+
    '\n'+(duo&&detail.gap10<0?'Contact potentiel / formes approximées. ':'')+'Trajectoire non raccourcie · contrôle visuel obligatoire.'
  }else pad.visible=pointer.visible=false
  annotate(g,config.A.id)
  $('pair').textContent=(A.skin?.id||'A')+(duo?'   ×   '+(B.skin?.id||'B'):'   /   Solo')+'   ·   LOD '+$('lod').value
  $('support9').textContent='Appui   '+r.planted.map(s=>s==='l'?'G':'D').join(' + ')
  const j=(g.side==='l'?4:0)+(g.arm?0:2)
  $('angle9').textContent=Math.round(a.stats[j])+'°'
  $('phase').textContent=r.phase+'   ·   '+(g.arm?'Poing':'Pied')+' '+(g.side==='l'?'gauche':'droit')+'   ·   '+(duo?detail.status:'Solo')+'   ·   '+config.A.name
  const z=duo?gap/2:g.arm?.14:.24
  const zoom=+$('zoom9').value/100,aspect=camera.aspect
  const height=g.arm?.91:.86
  const radius=Math.max(3.43,(duo?3.5:2.68)/aspect)/zoom
  const y=height+(g.arm?.43:.055)*Math.min(1,Math.max(0,zoom-1))
  const tilt=Math.max(-1.54,Math.min(1.54,el))
  camera.position.set(radius*Math.sin(az)*Math.cos(tilt),y+radius*Math.sin(tilt),z+radius*Math.cos(az)*Math.cos(tilt))
  camera.lookAt(0,y,z)
  trace.visible=$('path9').checked
  if(trace.visible){
   const joint=byName[(g.arm?'middle_01_':'foot_')+g.side]
   const stamp=[epoch,A.skin?.id,B.skin?.id,A.skin?.lod].join(':')
   if(key!==stamp){
    const pts=Array.from({length:33},(_,k)=>{const d=replay(k);return is10()?d.detail.e.center:d.a.pts[joint]})
    for(const [k,path] of [pts.slice(0,g.peak+1),pts.slice(g.peak)].entries()){
     const line=trace.children[k];line.geometry.dispose()
     line.geometry=new T.BufferGeometry().setFromPoints(path)
    }
    // La prélecture pour tracer la courbe modifie les groupes de pose.
    // Rétablir exactement l'image affichée avant le rendu.
    replay(i);key=stamp
   }
   tip.position.copy(is10()?detail.e.center:a.pts[joint])
  }
 }
 return {enable,select,render,loop,fit,clear,styleFor:code=>$('style9').value==='auto'?pref(code):$('style9').value}
}
