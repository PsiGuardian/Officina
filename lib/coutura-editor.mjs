import {zones,pairOfLimbs} from './tela-limbs.mjs'
import {sample,boundary,maxPanels} from './coutura-cut.mjs'

const blank=()=>({side:'front',layer:0,color:'#287872',trim:'none',logo:null,points:[]})
export function example(){
 const pieces=['front','back'].map(side=>({
  ...blank(),side,trim:side==='front'?'buttons':'none',
  points:[[0,236,96,164],[80,0],[172,0,250,side==='front'?176:72],[328,0],[420,0,404,164],[500,236],[500,535],[0,535]]
 }))
 return {pieces,seams:[1,3,5,7].map(i=>[0,i,1,i,false])}
}
function ends(seam,p,e){
 return [0,2].some(i=>seam[i]===p&&seam[i+1]===e)
}
function removePiece(d,i){
 d.pieces.splice(i,1)
 d.seams=d.seams.filter(s=>s[0]!==i&&s[2]!==i)
 for(const s of d.seams)for(const k of [0,2])if(s[k]>i)s[k]--
}

// Bisect both sides of a sewn edge and preserve the original pairing order.
export function subdivide(d,i,j){
 const seam=d.seams.find(s=>ends(s,i,j))
 if(seam)d.seams.splice(d.seams.indexOf(seam),1)
 function split(p,e){
  const v=d.pieces[p].points
  const m=sample(v,e,.5),a=v[e],b=v[(e+1)%v.length]
  if(a.length===4){
   m.push((a[2]+b[0])/2,(a[3]+b[1])/2)
   a[2]=(a[2]+a[0])/2
   a[3]=(a[3]+a[1])/2
  }
  v.splice(e+1,0,m)
  for(const s of d.seams)for(const k of [0,2])if(s[k]===p&&s[k+1]>e)s[k+1]++
 }
 split(i,j)
 if(seam){
  const k=seam[0]===i?2:0
  const p=seam[k],e=seam[k+1],rev=seam[4]
  split(p,e)
  d.seams.push([i,j,p,e+Number(rev),rev],[i,j+1,p,e+Number(!rev),rev])
 }
}

export function cut(d,i,a,b){
 const panel=d.pieces[i],v=panel.points,n=v.length
 if(a>b)[a,b]=[b,a]
 if(b-a<2||b-a===n-1)throw Error('Choisissez deux sommets non voisins.')
 // Reject an exterior chord in a concave pattern. The validator also checks
 // each resulting contour for crossings before applying the edit.
 const [x,y]=[(v[a][0]+v[b][0])/2,(v[a][1]+v[b][1])/2]
 const ring=boundary(v)
 let inside=false
 for(let j=0;j<ring.length;j++){
  const [u,h]=ring[j],[r,t]=ring[(j+1)%ring.length]
  if((h>y)!==(t>y)&&x<u+(r-u)*(y-h)/(t-h))inside=!inside
 }
 if(!inside)throw Error('La découpe doit rester dans la pièce.')
 const next=d.pieces.length
 const part=v.slice(b).concat(v.slice(0,a),[v[a].slice(0,2)])
 panel.points=v.slice(a,b).concat([v[b].slice(0,2)])
 d.pieces.push({...panel,points:part})
 for(const s of d.seams)for(const k of [0,2])if(s[k]===i){
  const e=s[k+1]
  if(e>=a&&e<b)s[k+1]=e-a
  else{s[k]=next;s[k+1]=(e+n-b)%n}
 }
}

const title=(p,i)=>(i+1)+' · '+zones[p.zone??'torso']+' '+(p.side==='front'?'devant':'dos')+' · L'+(p.layer+1)
const xy=p=>p[0]+' '+p[1]
const edge=(v,i)=>{
 const p=v[i],q=v[(i+1)%v.length]
 return (p.length===4?'Q'+xy(p.slice(2))+' ':'L')+xy(q)
}
function drawing(d,i,tools=false,selected=null){
 const panel=d.pieces[i],v=panel.points
 let lines='',handles=''
 for(const [x,y,mm] of panel.relief??[]){
  lines+='<g pointer-events="none"><circle cx="'+x+'" cy="'+y+'" r="36" fill="#ffc377" fill-opacity=".16" stroke="#ffc377"/><text x="'+x+'" y="'+(y+6)+'" font-size="18" fill="#ffc377" text-anchor="middle">+'+mm+'</text></g>'
 }
 v.forEach((p,j)=>{
  const seam=d.seams.findIndex(s=>ends(s,i,j))
  const pending=selected?.[0]===i&&selected[1]===j
  const path='M'+xy(p)+edge(v,j)
  const [x,y]=sample(v,j,.5)
  lines+='<path d="'+path+'" stroke="'+(pending?'#fff':seam<0?'#99e7d4':'#ffc377')+'" stroke-width="'+(pending?8:4)+'" fill="none"/>'
  if(seam>=0)lines+='<text x="'+x+'" y="'+(y-15)+'" text-anchor="middle" fill="#ffc377" font-size="21">S'+(seam+1)+'</text>'
  if(!tools)return
  lines+='<path data-edge="'+j+'" d="'+path+'" stroke="transparent" stroke-width="32" fill="none"/>'
  const [cx,cy]=p.length===4?p.slice(2):[x,y]
  if(p.length===4)lines+='<path d="M'+xy(p)+'L'+cx+' '+cy+'L'+xy(v[(j+1)%v.length])+'" stroke="#bcebd7" stroke-width="2" stroke-dasharray="6 6" fill="none" pointer-events="none"/>'
  if(tools==='move')lines+='<rect data-control="'+j+'" x="'+(cx-10)+'" y="'+(cy-10)+'" width="20" height="20" fill="#f3b360" stroke="#13242d" stroke-width="2"/>'
  handles+='<circle data-vertex="'+j+'" cx="'+p[0]+'" cy="'+p[1]+'" r="13" fill="'+(selected===j?'#ffc377':'#e5f7f0')+'" stroke="#13242d" stroke-width="3"/>'
 })
 return '<path data-panel="1" d="M'+xy(v[0])+v.map((_,j)=>edge(v,j)).join('')+'Z" fill="'+panel.color+'" fill-opacity=".72"/>'+lines+handles
}

export function patternSVG(d){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1200mm" height="'+Math.ceil(d.pieces.length/2)*730+'mm" viewBox="0 0 1200 '+Math.ceil(d.pieces.length/2)*730+'" font-family="sans-serif">'+
 d.pieces.map((p,i)=>'<g transform="translate('+(i%2*600+50)+' '+(Math.floor(i/2)*730+80)+')"><rect x="-45" y="-75" width="590" height="720" fill="#10232d"/><text x="0" y="-38" font-size="22" fill="white">'+title(p,i)+'</text>'+drawing(d,i)+'</g>').join('')+'</svg>'
}

async function pixels(file){
 if(!['image/png','image/jpeg'].includes(file.type)||file.size>4000000)throw Error('PNG ou JPEG de 4 Mo maximum.')
 const bmp=await createImageBitmap(file)
 try{
  const c=document.createElement('canvas')
  c.width=c.height=16
  const ctx=c.getContext('2d'),scale=16/Math.max(bmp.width,bmp.height)
  const w=bmp.width*scale,h=bmp.height*scale
  ctx.drawImage(bmp,(16-w)/2,(16-h)/2,w,h)
  return Array.from(ctx.getImageData(0,0,16,16).data)
 }finally{bmp.close()}
}

const grid='<defs><pattern id="cou-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M0 50V0H50" stroke="#33505e" fill="none" stroke-width="2"/></pattern></defs><rect width="500" height="600" fill="url(#cou-grid)" stroke="#497080"/><path d="M250 0V600M0 500H500" stroke="#94e6ce" stroke-dasharray="8 8" stroke-opacity=".5" stroke-width="2"/>'
const hints={
 move:'Glissez l’intérieur pour déplacer la pièce, les points pour la former et les carrés pour arrondir les bords.',
 split:'Touchez le bord à subdiviser. La couture associée sera aussi divisée.',
 cut:'Touchez deux sommets non voisins pour découper la pièce en deux.',
 sew:'Touchez un premier bord, changez de pièce puis touchez le bord à coudre. Touchez une couture orange pour la retirer.'
}

export function editor(container,{read,apply,say}){
 container.innerHTML=`
 <details open>
 <summary>Patron libre</summary>
 <div class="cou-row"><button data-act="new">+ Pièce</button><button data-act="example">Gilet cousu</button><button data-act="undo">Annuler</button></div>
 <div class="cou-row"><button data-act="sleeves">Manches</button><button data-act="trousers">Pantalon</button></div>
 <div data-box="work">
  <div class="cou-row">
   <select data-box="list" aria-label="Pièce à modifier"></select>
   <select data-box="zone" aria-label="Partie du corps">${Object.entries(zones).map(([v,s])=>'<option value="'+v+'">'+s+'</option>').join('')}</select>
   <select data-box="side" aria-label="Face"><option value="front">Devant</option><option value="back">Dos</option></select>
   <button data-act="wide">Agrandir</button>
  </div>
  <div class="cou-row" data-box="tools">
   <button data-mode="move">Former</button><button data-mode="split">Diviser</button>
   <button data-mode="cut">Couper</button><button data-mode="sew">Coudre</button>
  </div>
  <label data-box="reverse" hidden><input type="checkbox"> Inverser le sens du second bord</label>
  <p data-box="help"></p>
  <svg data-box="stage" viewBox="-35 -35 570 670" aria-label="Patron 500 par 600 mm"></svg>
  <p data-box="scale"></p>
  <p data-box="ruler"></p>
  <div class="cou-row" data-box="draft">
   <button data-act="back">Dernier point</button><button data-act="finish" class="main">Fermer</button><button data-act="cancel">Abandonner</button>
  </div>
  <div data-box="options">
   <div class="cou-row">
    <input data-box="color" aria-label="Couleur du panneau" type="color">
    <select data-box="layer" aria-label="Couche"><option value="0">Couche 1</option><option value="1">Couche 2</option><option value="2">Couche 3</option></select>
    <select data-box="trim" aria-label="Finition"><option value="none">Sans détail</option><option value="buttons">Boutons</option><option value="zip">Fermeture</option><option value="pocket">Poche</option></select>
   </div>
   <div class="cou-row"><button data-act="mirror">Copie miroir</button><button data-act="logo">Motif PNG / JPG</button><button data-act="erase">Ôter motif</button></div>
   <button data-act="ungrade">Effacer les retouches de cette pièce</button>
   <input type="file" data-box="file" accept="image/png,image/jpeg" hidden>
   <div class="cou-row"><button data-act="svg">Patron SVG</button><button data-act="drop">Retirer la pièce</button></div>
  </div>
 </div>
 <p data-box="note" role="status"></p>
 </details>`
 const get=name=>container.querySelector('[data-box="'+name+'"]')
 const button=name=>container.querySelector('[data-act="'+name+'"]')
 const stage=get('stage'),list=get('list')
 const undo=[]
 let id=0,mode='move',pending=null,draft=null,drag=null,internal=false,stamp=JSON.stringify(read())
 function note(message){
  get('note').textContent=message
 }
 function attempt(fn){
  try{fn()}catch(e){note(e.message);say(e.message)}
 }
 function setMode(next='move'){
  mode=next;pending=null;drag=null
 }
 function board(d){
  stage.innerHTML=grid+(draft?'<polyline points="'+draft.points.map(xy).join(' ')+'" fill="none" stroke="#94e6ce" stroke-width="4"/>'+draft.points.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(j?'#e1ecea':'#ffc377')+'"/>').join(''):drawing(d,id,mode,pending))
 }
 function refresh(){
  const d=read(),now=JSON.stringify(d)
  if(!internal&&now!==stamp){undo.length=0;draft=null;setMode();note('')}
  stamp=now
  id=Math.max(0,Math.min(id,(d?.pieces.length??0)-1))
  get('work').hidden=!draft&&!d
  button('undo').disabled=!undo.length||!!draft
  button('new').disabled=!!draft||d?.pieces.length>=maxPanels
  button('example').disabled=!!draft
  button('sleeves').disabled=button('trousers').disabled=!!draft||(d?.pieces.length??0)>maxPanels-4
  if(!d&&!draft){
   container.classList.remove('cou-wide')
   button('wide').textContent='Agrandir'
   note('Dessinez un panneau ou essayez un gilet à deux pièces.')
   return
  }
  const p=draft??d.pieces[id]
  list.hidden=!!draft
  if(!draft){
   list.replaceChildren(...d.pieces.map((piece,i)=>new Option(title(piece,i),i)))
   list.value=String(id)
  }
  get('zone').value=p.zone??'torso'
  for(const key of ['side','color','layer','trim'])get(key).value=p[key]
  get('options').hidden=get('tools').hidden=!!draft
  get('draft').hidden=!draft
  get('reverse').hidden=mode!=='sew'
  button('finish').disabled=p.points.length<3
  button('back').disabled=!p.points.length
  button('erase').hidden=!p.logo
  button('ungrade').hidden=!p.relief?.length
  for(const el of container.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',el.dataset.mode===mode)
  get('help').textContent=draft?'Placez au moins trois sommets sur la grille. Fermez le contour pour essayer la pièce.':
   pending&&mode==='sew'?'Bord retenu sur la pièce '+(pending[0]+1)+'. Sélectionnez une autre pièce puis son bord.':hints[mode]
  get('scale').textContent='1 carreau = 50 mm · '+p.points.length+' points · '+(d?.seams.length??0)+' coutures'
  get('ruler').textContent=draft?'':d.seams.flatMap(([a,i,b,j],k)=>{
   if(a!==id&&b!==id)return []
   const length=(panel,e)=>{
    const pts=d.pieces[panel].points
    let sum=0,u=sample(pts,e,0)
    for(let n=1;n<=16;n++){
     const v=sample(pts,e,n/16)
     sum+=Math.hypot(u[0]-v[0],u[1]-v[1]);u=v
    }
    return Math.round(sum)
   }
   const x=length(a,i),y=length(b,j)
   return ['S'+(k+1)+' · '+x+' / '+y+' mm'+(Math.abs(x-y)>5?' (écart '+Math.abs(x-y)+' mm)':'')]
  }).join('　')
  board(d)
 }
 function commit(d,next=id,remember=true){
  const before=read(),prior=id
  internal=true;id=next
  try{apply(d)}catch(e){id=prior;throw e}finally{internal=false}
  if(remember){
   undo.push([before,prior])
   if(undo.length>24)undo.shift()
  }
  draft=null;pending=null;note('')
  refresh()
 }
 function modify(fn){
  const d=structuredClone(read())
  fn(d.pieces[id],d)
  commit(d)
 }
 function sew(d,j){
  const found=d.seams.findIndex(s=>ends(s,id,j))
  if(found>=0&&pending)throw Error('Ce bord est déjà cousu. Choisissez un bord libre.')
  if(found>=0)d.seams.splice(found,1)
  else if(!pending){pending=[id,j];refresh();return}
  else{
   if(pending[0]===id)throw Error('Sélectionnez une autre pièce.')
   d.seams.push([...pending,id,j,get('reverse').querySelector('input').checked])
  }
  commit(d)
 }
 function at(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM().inverse())
  return [Math.max(0,Math.min(500,Math.round(p.x))),Math.max(0,Math.min(600,Math.round(p.y)))]
 }
 stage.onpointerdown=e=>attempt(()=>{
  if(e.button!==0||drag)return
  note('')
  const d=structuredClone(read())
  if(draft){
   if(draft.points.length>=32)throw Error('Maximum de 32 sommets.')
   draft.points.push(at(e));refresh();return
  }
  const {vertex,control,edge,panel}=e.target.dataset
  if(mode==='move'&&panel){
   stage.setPointerCapture(e.pointerId)
   drag={d,pointer:e.pointerId,from:at(e),points:read().pieces[id].points}
  }
  if(mode==='move'&&(vertex!==undefined||control!==undefined)){
   stage.setPointerCapture(e.pointerId)
   drag={d,pointer:e.pointerId,j:Number(vertex??control),offset:vertex===undefined?2:0}
  }
  if(mode==='split'&&edge!==undefined){subdivide(d,id,+edge);commit(d)}
  if(mode==='sew'&&edge!==undefined)sew(d,+edge)
  if(mode==='cut'&&vertex!==undefined){
   if(pending===null){pending=+vertex;board(d)}
   else{cut(d,id,pending,+vertex);commit(d)}
  }
 })
 stage.onpointermove=e=>{
  if(e.pointerId!==drag?.pointer)return
  const {d,j,offset}=drag
  if(drag.from){
   const delta=at(e).map((x,i)=>x-drag.from[i])
   for(const p of drag.points)for(let k=0;k<p.length;k++){
    const axis=k%2
    delta[axis]=Math.min((axis?600:500)-p[k],Math.max(-p[k],delta[axis]))
   }
   d.pieces[id].points=drag.points.map(p=>p.map((x,k)=>x+delta[k%2]))
  }else d.pieces[id].points[j].splice(offset,2,...at(e))
  drag.changed=true
  board(d)
 }
 stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{
  if(e.pointerId!==drag?.pointer)return
  const {d,changed}=drag
  drag=null
  if(changed&&e.type==='pointerup')attempt(()=>commit(d))
  refresh()
 }
 list.onchange=()=>{
  id=+list.value
  if(mode!=='sew')pending=null
  refresh()
 }
 for(const key of ['zone','side','color','layer','trim'])get(key).onchange=e=>{
  const value=key==='layer'?+e.target.value:e.target.value
  if(draft)draft[key]=value
  else attempt(()=>modify(p=>{p[key]=value}))
  refresh()
 }
 get('file').onchange=async e=>{
  const file=e.target.files[0],guard=stamp,selected=id
  e.target.value=''
  if(!file)return
  try{
   const logo=await pixels(file)
   if(guard!==stamp||selected!==id||draft)throw Error('La pièce a changé. Réessayez.')
   modify(p=>{p.logo=logo})
   note('Motif intégré en 16 × 16 pixels.')
  }catch(error){note(error.message)}
 }
 function addLimbs(kind){
  const d=structuredClone(read()??{pieces:[],seams:[]})
  const offset=d.pieces.length,pair=pairOfLimbs(kind)
  d.pieces.push(...pair.pieces)
  for(const [a,i,b,j,rev] of pair.seams)d.seams.push([a+offset,i,b+offset,j,rev])
  commit(d,offset);setMode()
 }
 const commands={
  sleeves(){addLimbs('arm')},
  trousers(){addLimbs('leg')},
  new(){setMode();draft=blank();note('')},
  cancel(){draft=null},
  finish(){
   const d=structuredClone(read()??{pieces:[],seams:[]})
   d.pieces.push(draft);commit(d,d.pieces.length-1)
  },
  back(){draft.points.pop()},
  undo(){commit(...undo.at(-1),false);undo.pop();setMode()},
  example(){commit(example(),0);setMode()},
  wide(){
   const wide=container.classList.toggle('cou-wide')
   button('wide').textContent=wide?'Réduire':'Agrandir'
   container.scrollIntoView({block:'nearest'})
  },
  drop(){
   const d=structuredClone(read())
   removePiece(d,id)
   commit(d.pieces.length?d:null)
  },
  mirror(){
   const d=structuredClone(read()),p=structuredClone(d.pieces[id])
   if(p.zone&&p.zone!=='torso')p.zone=p.zone.slice(0,-1)+(p.zone.endsWith('l')?'r':'l')
   if(p.relief)p.relief=p.relief.map(([x,y,d])=>[500-x,y,d])
   p.points=p.points.map(pt=>pt.map((n,j)=>j%2?n:500-n))
   d.pieces.push(p);commit(d,d.pieces.length-1)
  },
  logo(){get('file').click()},
  ungrade(){modify(p=>{delete p.relief})},
  erase(){modify(p=>{p.logo=null})},
  svg(){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([patternSVG(read())],{type:'image/svg+xml'}))
   a.download='COUTURA.svg'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
 }
 for(const [name,fn] of Object.entries(commands))button(name).onclick=()=>{attempt(fn);refresh()}
 for(const el of container.querySelectorAll('[data-mode]'))el.onclick=()=>{
  setMode(el.dataset.mode);note('');refresh()
 }
 refresh()
 return refresh
}
