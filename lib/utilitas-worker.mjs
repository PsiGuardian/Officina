import {parentPort,workerData} from 'node:worker_threads'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
const {trial}=await import(pathToFileURL(join(workerData,'src/utilitas.js')))
let session
parentPort.on('message',({model,variant,action})=>{
 try{
  if(model){session=null;session=trial(model,variant)}
  if(!session)throw Error('Rouvrir la scène')
  parentPort.postMessage(model?{after:session.state()}:session.run(action))
 }catch(e){parentPort.postMessage({error:e.message})}
})
