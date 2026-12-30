import {runBench} from './kart-bench.mjs';
// Install the listener synchronously: the native drive import awaits the
// selective HYDROS loader, which can finish after the first message arrives.
self.onmessage=async({data})=>{
 try{
  const drive=await import('../karting-source/src/karting/drive.js');
  self.postMessage({result:runBench(drive,data)});
 }catch(error){self.postMessage({error:error.message});}
};
