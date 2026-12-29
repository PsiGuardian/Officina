// Session locale. Les inspections et les chargements ne sont jamais des usages.
const stats=new Map(), owners=new WeakMap()
export function row(id){
 if(!stats.has(id))stats.set(id,{player:0,auto:0,tests:0,events:[]})
 return stats.get(id)
}
export function event(id,action,source){
 if(!id||!['player','auto','tests'].includes(source))return
 const r=row(id);r[source]++;r.last=new Date().toISOString()
 r.events.unshift([r.last,source,action]);r.events.length=Math.min(30,r.events.length)
}
export function loaded(id,g,ms){
 const r=row(id);r.load=true;r.clips=g.animations?.length||0
 if(Number.isFinite(ms))r.cpu=+ms.toFixed(3)
 const arrays=new Set()
 g.scene.traverse(n=>{
  const geo=n.geometry;if(!geo)return
  owners.set(geo,id)
  for(const a of [geo.index,...Object.values(geo.attributes)])if(a?.array)arrays.add(a.array.buffer)
 })
 r.bytes=[...arrays].reduce((s,a)=>s+a.byteLength,0)
}
let pending=false
export function request(){pending=true}
export function draw(scene,camera,render,cache){
 if(!pending)return render()
 pending=false
 const cleanup=[]
 for(const [id,r] of stats){
  if(cache)r.load=!!cache.get(id)?.value
  r.meshes=0;r.calls=0;r.tris=0
 }
 try{
  scene.traverse(n=>{
   if(!n.isMesh)return
   const id=owners.get(n.geometry);if(!id)return
   const r=row(id),old=n.onAfterRender
   r.meshes+=n.isInstancedMesh?n.count:1
   n.onAfterRender=function(...args){
    old?.apply(this,args)
    if(args[2]!==camera)return
    if(!r.calls)r.seen=(r.seen||0)+1
    r.calls++
    const g=args[3],group=args[5]
    r.tris+=Math.floor(Math.min(group?.count??Infinity,g.drawRange.count,g.index?.count??g.attributes.position?.count??0)/3)*(n.isInstancedMesh?n.count:1)
   }
   cleanup.push(()=>{n.onAfterRender=old})
  })
  return render()
 }finally{for(const restore of cleanup)restore()}
}
