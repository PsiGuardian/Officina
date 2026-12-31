import {parentPort,workerData} from 'node:worker_threads'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
const {trial}=await import(pathToFileURL(join(workerData,'src/utilitas.js')))
let session,identity
parentPort.on('message',({model,variant,action})=>{
 try{
  const cpu=process.threadCpuUsage?.(),t=performance.now()
  if(model){
   session=null
   session=trial(model,variant)
   identity={id:model.id,sha256:model.sha256}
  }
  if(!session)throw Error('Rouvrir la scène')
  const result=model?{after:session.state()}:session.run(action)
  const wallMs=performance.now()-t,delta=cpu&&process.threadCpuUsage(cpu)
  const before=result.before??result.after
  const timing={...identity,variant:before.variant,action:model?'initialisation':result.id,
   distance:before.distance,wallMs,cpuUs:delta?(delta.user+delta.system)||null:null,
   confirmed:result.confirmed,unfinished:result.unfinished,at:Date.now()}
  parentPort.postMessage({...result,timing})
 }catch(e){parentPort.postMessage({error:e.message})}
})
