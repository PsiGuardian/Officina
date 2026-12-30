import {garmentGLB} from './pannea-glb.mjs'

export function gameLink(query){
 const params=new URLSearchParams(query)
 const origin=params.get('origins'),atelier=params.get('atelier'),sex=params.get('sex')
 if(!/^[a-f0-9]{32}$/.test(atelier)||!['F','M'].includes(sex))return null
 try{
  const url=new URL(origin)
  if(url.origin!==origin||!['http:','https:'].includes(url.protocol)||!['localhost','127.0.0.1'].includes(url.hostname))return null
  return {origin,atelier,sex}
 }catch{return null}
}

export function linkPlayer({$,read,say}){
 const session=gameLink(location.search),send=$('sendGame'),status=$('gameInfo')
 const popup=window.opener
 if(!session||!popup)return
 const {origin,atelier,sex}=session
 const next=new URLSearchParams(location.search)
 if(next.get('joueur')==='1')next.delete('joueur')
 else next.set('joueur','1')
 $('mode').href='./vestiarium.html?'+next
 $('sex').value=sex
 $('toGame').hidden=false
 const feedback=text=>{status.textContent=text;say(text)}
 let timer=null
 function done(text){
  clearTimeout(timer);timer=null
  send.disabled=false;feedback(text)
 }
 window.addEventListener('message',e=>{
  if(!timer||e.origin!==origin||e.source!==popup||e.data?.type!=='arkhe/coutura/ack/1'||e.data.atelier!==atelier)return
  done(e.data.ok?'Tenue reçue. '+e.data.message:'Échec de l’essayage. '+e.data.message)
 })
 send.onclick=()=>{
  if(timer)return
  try{
   const {actor}=read()
   if(!actor||actor.sex!==sex)throw Error('Choisissez le mannequin '+sex+' du personnage en jeu.')
   if(popup.closed)throw Error('Jeu fermé. Enregistrez la tenue et rouvrez l’atelier depuis le jeu.')
   // The game animates its own skeleton. No clip is needed for the transfer.
   const bytes=garmentGLB(actor.kit,actor.id,null,'all',true).buffer
   if(bytes.byteLength>8*1024*1024)throw Error('Limite dépassée (8 Mio). Réduisez le nombre de pièces.')
   send.disabled=true;feedback('Transfert vers le jeu…')
   timer=setTimeout(()=>done('Réponse absente. Essayez l’import GLB dans la garde-robe.'),8000)
   popup.postMessage({type:'arkhe/coutura/1',atelier,bytes},origin,[bytes])
  }catch(e){done(e.message)}
 }
}
