// Plan horizontal XZ. Empreinte de chaque semelle autour de la cheville et des orteils.
const clip=x=>Math.max(0,Math.min(1,x))
const cross=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)
export function platform(a){
 const corners=[]
 for(const k of [6,11]){
  let [ankle,toe]=a.seg[k],dx=toe.x-ankle.x,dz=toe.z-ankle.z,L=Math.hypot(dx,dz)||1
  dx/=L;dz/=L
  for(const [p,h,offset,width] of [[ankle,.14,-.058,.047],[toe,.077,.055,.055]]){
   if(p.y>h)continue
   for(let sign of [-1,1])corners.push({x:p.x+dx*offset+sign*width*dz,z:p.z+dz*offset-sign*width*dx})
  }
 }
 corners.sort((a,b)=>a.x-b.x||a.z-b.z)
 function chain(rows){
  let h=[]
  for(let p of rows){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}
  return h.slice(0,-1)
 }
 let hull=chain(corners).concat(chain(corners.reverse())),inside=true,d=Infinity
 for(let i=0;i<hull.length;i++){
  let p=hull[i],q=hull[(i+1)%hull.length],x=q.x-p.x,z=q.z-p.z
  let t=clip(((a.C.x-p.x)*x+(a.C.z-p.z)*z)/(x*x+z*z||1))
  d=Math.min(d,Math.hypot(a.C.x-p.x-x*t,a.C.z-p.z-z*t))
  if(cross(p,q,a.C)<0)inside=false
 }
 return {hull,margin:hull.length<3?null:inside?d:-d}
}
export function transfer(t){
 // Transfert anticipé sur l'appui opposé, pente nulle aux extrémités.
 const a=clip(t/.31)
 return a*a*(3-2*a)
}
// Modèle réduit sagittal. Calcul à pas fixe pour que la recherche image par image soit reproductible.
export function recovery(i,speed,margin=.05){
 let x=0,v=speed,foot=0,mode='stable',age=0,angle=0,lift=0,dt=1/120
 for(let j=0;j<i*8;j++){
  const delta=x-foot,projected=delta+v*.17
  if(mode==='stable'&&Math.abs(projected)>Math.max(.06,margin))mode='pas'
  if(mode==='pas'){
   foot+=Math.sign(projected)*Math.min(.95*dt,Math.abs(projected))
   foot=Math.max(-.24,Math.min(.24,foot))
   lift=.06*Math.sin(Math.PI*Math.min(1,age/.32))
   if(age>.32&&Math.abs(delta)<.05){mode='stabilisé';lift=0}
  }
  v+=(-22*delta-5*v)*dt;x+=v*dt;age+=dt
  if(Math.abs(delta)>.23&&mode==='pas'){mode='chute';age=0;lift=0}
  if(mode==='chute'){angle=1.48*clip(age/.45)**2;if(age>.55){mode='relevé';age=0}}
  if(mode==='relevé'){angle=1.48*(1-Math.sin(clip(age/.9)*Math.PI/2));if(age>.9)mode='stabilisé'}
 }
 return {x,foot,mode,angle,lift,v}
}
