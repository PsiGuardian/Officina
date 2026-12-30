// Géométrie en mètres. Les contacts utilisent le segment fini, y compris les capsules sphériques.
const clamp=x=>Math.min(1,Math.max(0,x))
export function closest([a,b,r],[c,d,s]){
 const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c)
 const l=u.dot(u),m=v.dot(v),n=u.dot(v),o=u.dot(w),k=v.dot(w),det=l*m-n*n
 let x=det>1e-14?clamp((n*k-m*o)/det):0
 let y=m?clamp((n*x+k)/m):0
 x=l?clamp((n*y-o)/l):0
 const p=a.clone().addScaledVector(u,x),q=c.clone().addScaledVector(v,y)
 return {p,q,depth:r+s-p.distanceTo(q)}
}
// Avancement conservatif pour deux capsules dont les extrémités suivent des segments.
export function sweep(a0,a1,b0,b1){
 const speed=(a,b)=>Math.max(a[0].distanceTo(b[0]),a[1].distanceTo(b[1]))
 const speedBound=speed(a0,a1)+speed(b0,b1)
 const at=(a,b,t)=>[a[0].clone().lerp(b[0],t),a[1].clone().lerp(b[1],t),a[2]]
 let t=0
 for(let i=0;i<64;i++){
  const gap=-closest(at(a0,a1,t),at(b0,b1,t)).depth
  if(gap<=.00005)return t
  if(!speedBound)return null
  t+=gap/speedBound
  if(t>1)return null
 }
 return -1
}
export function bounds(a,b=a){
 let [p,q,r]=a,[x,y]=b
 return [Math.min(p.x,q.x,x.x,y.x)-r,Math.max(p.x,q.x,x.x,y.x)+r,Math.min(p.y,q.y,x.y,y.y)-r,Math.max(p.y,q.y,x.y,y.y)+r,Math.min(p.z,q.z,x.z,y.z)-r,Math.max(p.z,q.z,x.z,y.z)+r]
}
const overlaps=(a,b)=>a[0]<=b[1]&&a[1]>=b[0]&&a[2]<=b[3]&&a[3]>=b[2]&&a[4]<=b[5]&&a[5]>=b[4]
export function detect(a,b,from=null){
 const A=a.map((x,i)=>bounds(x,from?.[0][i])),B=b.map((x,i)=>bounds(x,from?.[1][i]))
 let hits=[],early=0,uncertain=0
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
  if(!overlaps(A[i],B[j]))continue
  let {p,q,depth}=closest(a[i],b[j])
  if(depth>0)hits.push([i,j,depth,p.lerp(q,.5)])
  else if(from&&closest(from[0][i],from[1][j]).depth<=0){
   const t=sweep(from[0][i],a[i],from[1][j],b[j])
   if(t===-1)uncertain++
   else if(t!==null)early++
  }
 }
 return {hits,early,uncertain}
}
export function grip(mode,gap,inside,blocked){
 if(mode==='free')return 'libre'
 if(gap>.14)return 'hors de portée'
 if(mode==='under'&&!inside)return 'extérieur'
 if(blocked)return 'contesté'
 return gap<.069?'établi':'recherche'
}
export function obstacle(seg,mode,plane){
 if(mode==='open')return {depth:0,bend:0}
 let depth=0
 for(let [a,b,r] of seg){
  if(mode==='wall')depth=Math.max(depth,a.z+r-plane,b.z+r-plane)
  else for(let h of [.48,.87,1.26]){
   let p=a.clone().set(-2,h,plane),q=p.clone().setX(2)
   depth=Math.max(depth,closest([a,b,r],[p,q,.023]).depth)
  }
 }
 return {depth,bend:Math.min(mode==='wall'?.02:.14,depth*(mode==='wall'?.2:.8))}
}
// Ressort amorti sur une rotation de protection. dt fixe, indépendant de la cadence de rendu.
export function spring(i){
 let x=0,v=0
 for(let j=0;j<8*i;j++){
  const a=18*(Math.min(1,j/30)-x)-5*v
  v+=a/120;x+=v/120
 }
 return x
}
