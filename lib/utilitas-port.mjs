import {Worker} from 'node:worker_threads'
import {randomUUID} from 'node:crypto'
// Une scène éphémère. Le serveur HTTP reste disponible pendant les pas du jeu.
export function createPort(base,catalog){
 let worker,token,busy=false,idle
 function close(){clearTimeout(idle);worker?.terminate();worker=null;token=null}
 async function send({id,sha256,variant,action,session}){
  if(busy)throw Error('Essai en cours')
  const model=id&&catalog.models.find(m=>m.id===id&&m.sha256===sha256)
  if(id&&!model)throw Error('Identité de modèle inconnue')
  if(!model&&(!worker||session!==token||typeof action!=='string'))throw Error('Session expirée')
  if(model){
   close();token=randomUUID()
   worker=new Worker(new URL('./utilitas-worker.mjs',import.meta.url),{workerData:base})
  }
  clearTimeout(idle);busy=true
  try{
   const result=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>end(Error('Temps de calcul dépassé')),30000)
    const success=value=>end(null,value)
    function end(err,value){
     clearTimeout(timer);worker.off('message',success);worker.off('error',end)
     if(err)reject(err);else resolve(value)
    }
    worker.once('message',success);worker.once('error',end)
    worker.postMessage({model,variant,action})
   })
   idle=setTimeout(close,180000);idle.unref()
   return {...result,session:token}
  }catch(e){close();throw e}finally{busy=false}
 }
 return {send,close}
}
