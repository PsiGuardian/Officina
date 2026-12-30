import {guides} from './reperes9.mjs'
import {study} from './perfectio.mjs'
const label=s=>s==='l'?'Gauche':'Droite'
const pref=code=>code.startsWith('F06')?'S03-04':study(code,'l').arm?'S01-04':'S02-01'
const classOf=code=>code.startsWith('F06')?'Sanda':study(code,'l').arm?'Boxe':'Pieds-poings'
const cameraPoses={front:[0,.035],three:[.92,.1],profile:[Math.PI*.5,.035],back:[Math.PI,.05],top:[0,1.51]}
const safe=x=>'"'+(/^[\s]*[=+@-]/.test(String(x))?"'":'')+String(x).replaceAll('"','""')+'"'

// Un avis est une annotation du spectateur. Il n'est jamais lu par le solveur.
function notebook($,A,B,names){
 const storeKey='arkhe.officina.perfectio.ix.avis.1'
 const rows=new Map()
 let id,context,session=false
 try{
  for(const [k,v] of JSON.parse(localStorage.getItem(storeKey)||'[]')){
   if(typeof k==='string'&&typeof v?.memo==='string'&&typeof v?.state==='string')rows.set(k,v)
  }
 }catch{session=true}
 function count(){
  const viewed=new Set([...rows.values()].filter(r=>r.a===A.skin?.id&&(r.memo||r.state!=='À examiner')).map(r=>r.code+r.side))
  $('count9').textContent=(A.skin?.id||'Chargement')+'   /   '+viewed.size+' sur 44 annotées'
  $('saved9').textContent=session?'Session temporaire · exporter avant de fermer':'Avis enregistrés dans ce navigateur'
 }
 function open(g,style){
  const pair=$('duo').checked
  const key=[A.skin?.id,g.code,g.side,style,pair?B.skin?.id:'solo',pair?$('gap').value:'',pair?$('defense9').value:'',A.skin?.lod]
  const k=key.join('|')
  if(k===id)return
  id=k
  const [a,code,side,profil,b,cm,defense,lod]=key
  context={a,code,side,profil,b,cm,defense,lod}
  $('verdict9').value=rows.get(k)?.state||'À examiner'
  $('memo9').value=rows.get(k)?.memo||''
  count()
 }
 function save(){
  if(!context?.a||$('msg').textContent.startsWith('Chargement'))return
  const memo=$('memo9').value.trim(),state=$('verdict9').value
  if(!memo&&state==='À examiner')rows.delete(id)
  else rows.set(id,{...context,state,memo,frame:$('t').value})
  try{localStorage.setItem(storeKey,JSON.stringify([...rows]));session=false}catch{session=true}
  count()
 }
 $('verdict9').onchange=$('memo9').oninput=save
 $('sheet9').onclick=()=>{
  const header=['modèle','code','geste','côté','style','partenaire','distance_cm','défense','LOD','pose_annotée','avis','notes']
  const all=[header,...[...rows.values()].map(r=>[r.a,r.code,names[r.code],label(r.side),r.profil,r.b,r.cm,r.defense,r.lod,r.frame,r.state,r.memo])]
  const csv=all.map(row=>row.map(safe).join(';')).join('\r\n')
  const link=document.createElement('a')
  link.download='PERFECTIO-avis.csv'
  link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 return open
}

export function observatory({$,T,A,B,F,byName,scene,camera,profiles,codes,reset8,stop,draw,export8,replay,orient,is9}){
 const names=Object.fromEntries(F.map(([code,n])=>[code,n]))
 const annotate=notebook($,A,B,names)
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
 scene.add(trace,rim)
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
 }
 function enable(on){
  rim.visible=on;trace.visible=false
  if(on){
   prior=['gap','speed','boundary'].map(k=>$(k).value).concat($('duo').checked)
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
  const guide=guides[g.code]
  $('index9').textContent=String(number()+1).padStart(2,'0')+' / 44'
  $('move9').textContent=names[g.code]
  $('meta9').textContent=g.code+'   /   '+classOf(g.code)+'   /   '+label(g.side)+'   ·   '+label(g.lead).toLowerCase()+' devant'
  $('focus9').textContent=guide.focus
  $('hint9').textContent=guide.review
  $('elbow9').textContent=g.arm?'Coude':'Genou'
  $('best9').textContent='Angle conseillé   ›'
  if(view)setView(view)
 }
 function change(){
  reset8();draw()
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
 for(const k of ['pair9','gap9'])$(k).oninput=()=>{load();change()}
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
    const pts=Array.from({length:33},(_,k)=>replay(k).a.pts[joint])
    for(const [k,path] of [pts.slice(0,g.peak+1),pts.slice(g.peak)].entries()){
     const line=trace.children[k];line.geometry.dispose()
     line.geometry=new T.BufferGeometry().setFromPoints(path)
    }
    // La prélecture pour tracer la courbe modifie les groupes de pose.
    // Rétablir exactement l'image affichée avant le rendu.
    replay(i);key=stamp
   }
   tip.position.copy(a.pts[joint])
  }
 }
 return {enable,select,render,loop,styleFor:code=>$('style9').value==='auto'?pref(code):$('style9').value}
}
