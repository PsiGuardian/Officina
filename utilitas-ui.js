// Contributions manuelles distinctes des transactions confirmées.
export function nativeBox(parent,m,r,make,button){
 const box=make(parent,'fieldset')
 make(box,'legend','Origins · scène logique indépendante')
 const output=make(box,'div'),actions=make(box,'div')
 output.style.whiteSpace='pre-wrap'
 const label=s=>['Appui '+s.surface,'distance '+s.distance+' m',s.present?(s.held?'en main':'en scène'):'consommé / retiré','stock '+s.stock,'inventaire '+s.inventory].join(' · ')
 let session
 async function send(command){
  box.disabled=true;output.textContent='Calcul dans Origins…'
  try{
   const res=await fetch('/utilitas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)})
   const x=await res.json()
   if(!res.ok||x.error)throw Error(x.error||'Banc indisponible')
   session=x.session
   const s=x.after
   actions.replaceChildren()
   output.textContent=(x.before?'Avant • '+label(x.before)+'\n'+(x.confirmed?'Confirmé':x.unfinished?'Temps dépassé':'Non confirmé')+' • '+x.id+'\n':'')+label(s)+'\n'+s.attempts+' positions admissibles examinées'
   if(x.before){
    r.native??=[]
    r.native.unshift({time:new Date().toISOString(),...x,session:undefined})
    r.native.length=Math.min(20,r.native.length)
   }
   for(const o of s.choices)button(actions,o.label||o.id,()=>send({session,action:o.id}))
   if(!s.choices.length)make(actions,'p','Aucune action disponible dans cet état.')
   for(const variant of s.variants)button(actions,'Recommencer · '+variant,()=>start(variant))
  }catch(e){output.textContent=e.message}finally{box.disabled=false}
 }
 const start=variant=>send({id:m.id,sha256:m.sha256,variant})
 button(box,'Ouvrir le banc natif',()=>start())
}
const key='arkhe.utilitas.3'
export function history(){
 try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a))return a.slice(-12)}catch{}
 return []
}
export function archive(rows,session,source){
 const snapshots=history().filter(x=>x.session!==session)
 snapshots.push({session,source,time:new Date().toISOString(),rows:rows.map(r=>({sha:r.sha256,count:r.player+r.auto,tests:r.tests,native:r.native?.filter(x=>x.confirmed).length||0,calls:r.calls}))})
 localStorage.setItem(key,JSON.stringify(snapshots.slice(-12)))
}
// Une empreinte par primitive, limitée aux positions et indices contigus.
// Écarter les formats comprimés, entrelacés ou clairsemés.
export async function shape(file){
 const view=async(i,n)=>new DataView(await file.slice(i,i+n).arrayBuffer())
 const h=await view(0,20),u=(v,i)=>v.getUint32(i,true),n=u(h,12)
 if(u(h,0)!==0x46546c67||n>8388608||u(h,16)!==0x4e4f534a)throw Error()
 const doc=JSON.parse(await file.slice(20,20+n).text())
 const start=28+n,bin=await view(start-8,8)
 if(u(bin,4)!==0x004e4942||start+u(bin,0)>file.size)throw Error()
 const out=[]
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  if(p.extensions?.KHR_draco_mesh_compression)throw Error()
  out.push(p.mode??4)
  for(const id of [p.attributes.POSITION,p.indices]){
   if(id==null){out.push(null);continue}
   const a=doc.accessors[id],v=doc.bufferViews[a.bufferView]
   const width=({5120:1,5121:1,5122:2,5123:2,5125:4,5126:4})[a.componentType]*({VEC3:3,SCALAR:1})[a.type]
   const size=a.count*width,offset=(v.byteOffset??0)+(a.byteOffset??0)
   if(!size||size>67108864||v.buffer!==0||v.extensions||a.sparse||v.byteStride&&v.byteStride!==width||offset<0||offset+size>u(bin,0))throw Error()
   const bytes=await file.slice(start+offset,start+offset+size).arrayBuffer()
   out.push([a.type,a.componentType,a.normalized??false,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))])
  }
 }
 if(!out.length)throw Error()
 return JSON.stringify(out)
}
