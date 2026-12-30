import {createCrowd,population} from './crowd.mjs'
import {profile} from './policy.mjs'
import {square} from './scene.mjs'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
const s=square(canvas,640,360)
const settings=profile({ram:navigator.deviceMemory,cores:navigator.hardwareConcurrency,mobile:matchMedia('(pointer:coarse)').matches})
const status=$('status')
settings.onError=e=>{status.textContent=e.message;console.error(e)}
const crowd=await createCrowd(s.renderer,s.scene,settings)
let paused=false,dirty=true,time=0,previous=0,dist=31,velocity=0,people=[],lastUI=-Infinity
function refresh(){dirty=true}
new ResizeObserver(refresh).observe(canvas)
for(const key of ['count','mode','wall','zoom'])$(key).oninput=refresh
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Reprendre':'Pause';refresh()}
$('all').onclick=()=>{$('zoom').value=0;refresh()}
$('portrait').onclick=()=>{$('zoom').value=100;$('mode').value='auto';refresh()}
async function frame(now){
 const dt=Math.max(0,now-(previous||now))
 previous=now
 if(!document.hidden&&(!paused||dirty)){
  dirty=false
  if(!paused)time+=Math.min(dt,250)
  const dpr=Math.min(settings.dpr,devicePixelRatio)
  const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr)
  if(canvas.width!==w||canvas.height!==h)s.renderer.setSize(w,h,false)
  const n=+$('count').value
  if(n!==people.length){people=population(n);Object.assign(people[0],{x:0,z:3.5,yaw:0})}
  const k=+$('zoom').value/100
  const to=3.5+27.5*Math.pow(.52/27.5,k)
  velocity=Math.max(-20,Math.min(20,(dist-to)*1000/Math.max(1,dt)))
  dist=to
  s.camera.aspect=w/h;s.camera.updateProjectionMatrix()
  s.camera.position.set(0,1.68+6.12*(1-k)**4,dist)
  s.camera.lookAt(0,1+.68*k,3.5-10.5*(1-k)**3)
  s.screen.visible=$('wall').checked
  const mode=$('mode').value
  settings.fadeMs=paused?0:280
  const r=await crowd.update(people,s.camera,h,time,{wall:s.screen.visible?s.wall:null,
   classic:mode==='classic',fixed:mode==='auto'?null:4,focus:k>.92?0:null,velocity,wait:paused})
  s.renderer.render(s.scene,s.camera)
  if(now-lastUI>200||paused){
   const info=s.renderer.info.render
   status.textContent=settings.phases+' phases · '+r.loads+' chargements'
   $('metrics').textContent=r.submitted+' soumis · '+r.occluded+' occultés · '+r.culled+' hors champ · '+info.calls+' appels · '+info.triangles.toLocaleString('fr-FR')+' triangles · '+r.solves+' poses · '+r.resident+' Mio prévus · '+Object.entries(r.totals).map(([k,v])=>(k==='-1'?'Maître':'LOD '+k)+' × '+v).join(' / ')
   lastUI=now
  }
 }
 requestAnimationFrame(loop)
}
function loop(t){frame(t).catch(settings.onError)}
requestAnimationFrame(loop)
