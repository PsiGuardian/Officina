import {grades,standard,panelSVG} from './pannea.mjs'
import {garmentGLB} from './pannea-glb.mjs'
import {recipe} from './vestiarium.mjs'

const shelf='officina.pannea.1'
const sizes=['bustSize','midSize','hipSize']
const bottom=['ankleWidth','waistBand','kneeRoom']
export const inputGroup=k=>sizes.includes(k)?'bodyInputs':Object.hasOwn(grades,k)?'gradeInputs':null

export function studioUI({$,read,change,download,say}){
 const player=new URLSearchParams(location.search).get('joueur')==='1'
 document.body.classList.toggle('player',player)
 if(player){
  $('mode').href='./vestiarium.html'
  $('mode').textContent='Atelier complet'
 }
 function load(){
  const raw=JSON.parse(localStorage.getItem(shelf)??'[]')
  if(!Array.isArray(raw)||raw.length>50)throw Error('Collection locale illisible.')
  return raw.map(item=>{
   if(typeof item.name!=='string'||!item.name.trim()||item.name.length>40)throw Error('Nom de tenue invalide.')
   return {name:item.name,look:recipe(item.look)}
  })
 }
 function show(rows,index=0){
  $('library').replaceChildren(...rows.map((r,i)=>new Option(r.name,String(i))))
  $('library').selectedIndex=Math.min(rows.length-1,index)
  $('wear').disabled=$('forget').disabled=!rows.length
 }
 function act(fn){
  try{fn(load())}catch(e){$('shelfInfo').textContent=e.message}
 }
 act(show)
 $('keep').onclick=()=>act(rows=>{
  const name=$('designName').value.trim()
  if(!name)throw Error('Saisissez un nom.')
  if(rows.some(r=>r.name===name))throw Error('Ce nom existe déjà. Choisissez un autre nom.')
  if(rows.length>=50)throw Error('Collection pleine. Exportez puis retirez une tenue.')
  rows.push({name,look:recipe(read().look)})
  localStorage.setItem(shelf,JSON.stringify(rows));show(rows,rows.length-1)
  $('shelfInfo').textContent='Tenue enregistrée · '+name
 })
 $('wear').onclick=()=>act(rows=>{
  const item=rows.find(r=>r.name===$('library').selectedOptions[0]?.text)
  if(!item)throw Error('Sélection périmée. Rechargez la page.')
  change(item.look)
  $('shelfInfo').textContent='Essayage · '+item.name
 })
 $('forget').onclick=()=>act(rows=>{
  const index=rows.findIndex(r=>r.name===$('library').selectedOptions[0]?.text)
  if(index<0||!confirm('Retirer « '+rows[index].name+' » de ce navigateur ?'))return
  rows.splice(index,1);localStorage.setItem(shelf,JSON.stringify(rows));show(rows,index)
  $('shelfInfo').textContent='Tenue retirée de la collection locale.'
 })
 function file(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type}))
  download(name,url);setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 const paper=$('paper')
 let drag=null,frame=0
 function flush(){
  frame=0
  if(!drag)return
  const {key,next}=drag
  const {look}=read()
  if(next!==look[key])change({...look,[key]:next})
 }
 paper.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const [,min,max]=grades[drag.key]
  drag.next=Math.max(min,Math.min(max,drag.start+Math.round((e.clientY-drag.y)/2)))
  if(!frame)frame=requestAnimationFrame(flush)
 }
 paper.onlostpointercapture=paper.onpointerup=paper.onpointercancel=e=>{
  if(drag?.id!==e.pointerId)return
  if(frame)cancelAnimationFrame(frame)
  flush()
  drag=null
 }
 function update(){
  const {actor}=read(),slot=$('part').value
  for(const key of Object.keys(grades)){
   if(sizes.includes(key))continue
   const label=$('value-'+key).parentElement
   label.hidden=!['soleRise','thickness'].includes(key)&&bottom.includes(key)!==(slot==='lower')
  }
  if(!actor)return
  const {chest,waist,hips}=actor.kit.form.sections
  $('sections').textContent='Contours du mannequin en mm · buste '+chest.contour+' · taille '+waist.contour+' · bassin '+hips.contour
  if(!$('draft').open)return
  const part=actor.kit.panels(slot)
  $('svgFile').disabled=$('glbPart').disabled=!part
  if(!part){
   $('paper').replaceChildren()
   $('seams').textContent='Choisissez une veste ouverte pour éditer ses panneaux.'
   return
  }
  const {plan,mesh}=part
  $('paper').innerHTML=panelSVG(plan,mesh.geometry)
  $('seams').textContent=plan.panels.length+' panneaux · '+plan.seams.length+' arêtes de couture'
  $('paper').querySelectorAll('svg > g').forEach((group,i)=>{
   const panel=plan.panels[i].name
   const control=slot==='lower'?'kneeRoom':panel==='front'?'frontDrop':panel==='back'?'backDrop':'cuffWidth'
   group.onpointerdown=e=>{
    if(drag||e.button!==0)return
    const start=read().look[control]
    paper.setPointerCapture(e.pointerId)
    drag={key:control,y:e.clientY,id:e.pointerId,start,next:start}
    $('value-'+control).parentElement.querySelector('input').focus({preventScroll:true})
   }
   group.onclick=()=>$('value-'+control).parentElement.querySelector('input').focus()
  })
 }
 $('part').onchange=$('draft').ontoggle=update
 $('restoreCut').onclick=()=>{
  const value={...read().look}
  for(const [k,v] of Object.entries(standard))if(!sizes.includes(k))value[k]=v
  change(value)
 }
 $('svgFile').onclick=()=>{
  const slot=$('part').value,part=read().actor?.kit.panels(slot)
  if(part)file('PANNEA-'+slot+'.svg',panelSVG(part.plan,part.mesh.geometry),'image/svg+xml')
 }
 for(const id of ['glb','glbPart'])$(id).onclick=()=>{
  const {actor,action}=read()
  if(!actor||!action)return
  try{
   const slot=id==='glb'?'all':$('part').value
   const bytes=garmentGLB(actor.kit,actor.id,action.getClip(),slot)
   file('PANNEA-'+actor.sex+'-'+slot+'.glb',bytes,'model/gltf-binary')
   say('Export GLB · '+action.getClip().name+' · '+Math.round(bytes.length/1024)+' Kio')
  }catch(e){say(e.message)}
 }
 return update
}
