import {start,step} from './pugilatus/ground.mjs'
const el=id=>document.getElementById(id)
let s
function reset(){s=start(el('position').value);draw()}
function send(event){s=step(s,event);draw()}
function draw(){
 const ended=!['SOL-03','SOL-19'].includes(s.position)
 el('hands').replaceChildren()
 for(const actor of ['A','B'])for(const side of ['L','R']){
   const key=actor==='A'?side:side==='L'?'R':'L'
   const button=document.createElement('button')
   const held=s[key]===actor
   button.textContent=actor+(side==='L'?' gauche':' droite')+(held?' · relâcher':'')
   button.disabled=ended||!s.contact||Boolean(s[key]&&!held)
   button.setAttribute('aria-pressed',held)
   button.onclick=()=>send({actor,side,action:held?'release':'take'})
   el('hands').append(button)
 }
 for(const action of ['support','contact','begin','finish','cancel']){
   const b=el(action)
   const event={action,side:s.L==='A'?'L':'R'}
   b.disabled=ended||step(s,event)===s||(action==='cancel'&&!s.pending)
   if(['support','contact'].includes(action))b.setAttribute('aria-pressed',s[action])
   b.onclick=()=>send(event)
 }
 el('state').textContent=ended?(s.position==='SOL-33'?'Sortie vers la tortue':'Sortie vers le dogfight'):
 [s.support?'Appui stable':'Appui perdu',s.contact?'Contact établi':'Contact perdu',s.pending?'Sortie engagée':'En contrôle'].join(' · ')
}
el('position').onchange=el('reset').onclick=reset
reset()
const normalize=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
try{
 const {techniques}=await (await fetch('./pugilatus/Pugilatus-Registre.json')).json()
 const search=el('query')
 search.oninput=()=>{
  const results=techniques.filter(t=>normalize([t.name,t.nameFr,t.id,...t.aliases,t.category].join(' ')).includes(normalize(search.value)))
  el('count').textContent=results.length+' fiches · qualification en cours'
  document.querySelector('ul').replaceChildren(...results.map(t=>{
   const row=document.createElement('li')
   row.textContent=[t.name,t.category,t.validationStatus,t.id].join(' · ')
   return row
  }))
 }
 search.oninput()
}catch{el('count').textContent='Répertoire indisponible'}
