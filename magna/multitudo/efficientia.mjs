// Projected full body height, in drawing-buffer pixels. -1 = original master.
const boundaries=[2000,980,460,175,65]
export function detail(px,last=null){
 if(!Number.isFinite(px)||px<0)throw RangeError('Hauteur projetée invalide')
 let level=last??-1
 const margin=last===null?0:.1
 while(level<4&&px<boundaries[level+1]*(1-margin))level++
 while(level>-1&&px>=boundaries[level]*(1+margin))level--
 return level
}
// Only cosmetic updates can be skipped. All sampling uses the presentation clock.
export function cadence(){
 let next=-Infinity,last=-Infinity,previous=-2
 return (now,level,{visible=true,critical=false}={})=>{
  if(!visible){previous=-2;return false}
  const fps=critical||level<=1?Infinity:[30,15,8][level-2]
  const interval=1000/fps
  if(now<last||previous!==level||critical)next=now
  previous=level;last=now
  if(now+.001<next)return false
  next=interval?Math.max(now,next+interval)+((now-next)>interval?interval:0):now
  return true
 }
}
export function disposeLab(lab){
 const unique=new Set()
 lab.root.traverse(n=>{
  if(!n.isMesh)return
  unique.add(n.geometry)
  if(n.skeleton)unique.add(n.skeleton)
  for(const m of [n.material].flat()){
   unique.add(m)
   for(const t of Object.values(m))if(t?.isTexture)unique.add(t)
  }
 })
 lab.scene.traverse(n=>n.shadow?.dispose())
 for(const obj of unique){obj.dispose();if(obj.isTexture)obj.image?.close?.()}
 lab.root.removeFromParent()
}
