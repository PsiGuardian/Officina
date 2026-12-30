import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {createHumanumPool} from './instances.mjs'
export async function archive(renderer,shared){
 const url=p=>new URL(p,import.meta.url)
 const index=await (await fetch(url('assets.json'))).json()
 const decoder=shared?null:new KTX2Loader().setTranscoderPath(url('three/examples/jsm/libs/basis/').href).setWorkerLimit(2).detectSupport(renderer)
 const loader=shared??new GLTFLoader().setKTX2Loader(decoder)
 const counts={loads:0,bytes:0}
 const pool=createHumanumPool({async loadAsync(level){
  const row=index[level]
  const bytes=new Uint8Array(row.bytes)
  let offset=0
  for(const part of row.parts){
   const resp=await fetch(url(part))
   if(!resp.ok)throw Error(part+' HTTP '+resp.status)
   const chunk=new Uint8Array(await resp.arrayBuffer())
   bytes.set(chunk,offset);offset+=chunk.length
  }
  if(offset!==bytes.length)throw Error('Modèle incomplet')
  if(globalThis.crypto?.subtle){
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
   if(sha!==row.sha256)throw Error('Intégrité HUM-005 · '+level)
  }
  const g=await loader.parseAsync(bytes.buffer,'')
  counts.loads++;counts.bytes+=offset
  return g
 }})
 return {pool,counts,close(){decoder?.dispose()}}
}
