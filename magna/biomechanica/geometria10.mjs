// X · GEOMETRIA. Courbes d'animation candidates, non issues d'une capture 3D.
// Aucune force, aucun apprentissage. Coordonnées monde: X latéral, Y haut, Z avant.
import {trace9} from './perfectio.mjs'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(a,b,t)=>a+(b-a)*t
export const isRound=g=>['bas','circulaire'].includes(g.family)
export const surfaceName=g=>g.arm?'Poing (articulation métacarpienne)':isRound(g)?'Tibia (segment central)':'Talon / appui du pied (estimé)'
export function trace10(target,o,destination,m,side,scale,l,r,V){
 const g=m.g,p=m.strike
 if(g.arm){
  const origin=target.clone()
  trace9(target,o,destination,m,side,scale,l,r)
  if(g.family.startsWith('crochet')){
   // Balayage sur un arc horizontal, avec rayon variable, au lieu d'une
   // interpolation purement rectiligne. Le coude reste libre dans son plan.
   const a=origin.sub(o),b=destination.clone().sub(o)
   const theta=mix(Math.atan2(a.x,a.z),Math.atan2(b.x,b.z),p)+side*(m.returning?.32:.85)*Math.sin(Math.PI*p)
   const radius=mix(Math.hypot(a.x,a.z),Math.hypot(b.x,b.z),p)
   target.set(o.x+radius*Math.sin(theta),target.y,o.z+radius*Math.cos(theta))
  }
  return target
 }
 const b=destination.clone().sub(o)
 const theta=v=>Math.atan2(v.x,v.z),pitch=v=>Math.atan2(v.y,Math.hypot(v.x,v.z))
 const round=isRound(g),lateral=g.family==='latéral',u=Math.sin(Math.PI*p)
 // La flexion et la direction évoluent indépendamment. Le rayon provient
 // exclusivement des deux segments osseux et de la flexion choisie.
 const peakFlex=round?(g.code==='F030'?.54:.40):lateral?.23:.39
 const hPeak=Math.sqrt(l*l+r*r+2*l*r*Math.cos(peakFlex))
 const kPeak=(l*l-r*r+hPeak*hPeak)/(2*hPeak)
 const mid=.37*kPeak+.63*hPeak
 const elbow=Math.sqrt(Math.max(0,l*l-kPeak*kPeak))*.37
 // Sur un circulaire, la cheville dépasse le point d'étude. Placer
 // le centre du tibia près du côté du repère, pas le bout du pied.
 const desiredX=(g.code==='F030'?side:-side)*.11*scale
 const desiredY=destination.y
 const adjustedY=clamp((desiredY-o.y-.13*elbow)/mid,-.87,.87)
 const adjustedX=clamp((desiredX-o.x-side*elbow)/mid,-Math.sqrt(1-adjustedY*adjustedY)*.92,Math.sqrt(1-adjustedY*adjustedY)*.92)
 const endTheta=round?Math.atan2(adjustedX,Math.sqrt(Math.max(.02,1-adjustedX*adjustedX-adjustedY*adjustedY))):lateral?-side*.13:theta(b)
 // Près de la verticale, le lacet est indéterminé: interpoler le vecteur
 // directionnel, pas le lacet arbitraire du pied au sol.
 const endPitch=round?Math.asin(adjustedY):pitch(b)
 const endDir=V(Math.sin(endTheta)*Math.cos(endPitch),Math.sin(endPitch),Math.cos(endTheta)*Math.cos(endPitch))
 // Utiliser les courbes angulaires continues IX uniquement pour le
 // transport entre les poses ; leur destination est remplacée par la
 // géométrie du point d'étude X. Le balayage se fait autour de la hanche.
 const goal=o.clone().addScaledVector(endDir,hPeak)
 trace9(target,o,goal,m,side,scale,l,r)
 if(round){
  const offset=target.clone().sub(o)
  offset.applyAxisAngle(V(0,1,0),side*u*(m.returning?.16:.37))
  target.copy(o).add(offset)
 }
 return target
}
export function effector(g,pose,index){
 const s='_'+g.side,point=n=>pose.pts[index[n+s]]
 if(g.arm)return {center:point('middle_01').clone().lerp(point('middle_02'),.30),radius:.037*pose.scale}
 if(isRound(g))return {center:point('calf').clone().lerp(point('foot'),.63),radius:.052*pose.scale}
 const ankle=point('foot'),toe=point('toe2-1')
 return {center:ankle.clone().addScaledVector(toe.clone().sub(ankle),-.20),radius:.043*pose.scale}
}
export function closest(p,a,b){
 const axis=b.clone().sub(a)
 const t=clamp(p.clone().sub(a).dot(axis)/Math.max(axis.lengthSq(),1e-12),0,1)
 return a.clone().addScaledVector(axis,t)
}
export function surfaceGap(e,seg){
 return e.center.distanceTo(closest(e.center,seg[0],seg[1]))-e.radius-seg[2]
}
// Translation du partenaire le long de Z, sans changement de geste de A.
// Chercher le plus grand écart à contact, ou le minimum résiduel si hors plan.
// Aucun rapprochement latéral/vertical artificiel.
export function fitDepth(e,seg,current,min=.45,max=1.65){
 const evalAt=z=>{
  const translated=seg.slice(0,2).map(p=>p.clone().setZ(p.z+z-current))
  return surfaceGap(e,[...translated,seg[2]])
 }
 let best=min,error=Infinity,hit=null
 for(let k=0;k<=120;k++){
  const z=min+(max-min)*k/120,d=evalAt(z)
  if(Math.abs(d)<error){best=z;error=Math.abs(d)}
  if(d<=0)hit=z
 }
 if(hit!==null){
  let a=hit,b=Math.min(max,hit+.010001)
  for(let i=0;i<18;i++){const m=(a+b)/2;if(evalAt(m)<=0)a=m;else b=m}
  best=(a+b)/2
 }
 return {distance:best,gap:evalAt(best),reachable:hit!==null&&Math.abs(evalAt(best))<.002}
}
