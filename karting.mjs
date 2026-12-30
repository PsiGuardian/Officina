const host=document.getElementById('studio'),back=host.firstElementChild;
let app,handle,worker;
function stop(){
 cancelAnimationFrame(handle);worker?.terminate();app?.dispose();app=null;
}
function fail(error){
 stop();host.replaceChildren(back);
 document.getElementById('status').textContent=error.message+' · Raccorder le dossier Origins à l’accueil puis rouvrir le banc.';
}
function measure(config){
 return new Promise((resolve,reject)=>{
  worker=new Worker(new URL('./lib/kart-worker.mjs',import.meta.url),{type:'module'});
  const done=()=>{worker.terminate();worker=null;};
  worker.onmessage=({data})=>{done();if(data.error)reject(Error(data.error));else resolve(data.result);};
  worker.onerror=()=>{done();reject(Error('Échec du banc mécanique'));};
  worker.postMessage(config);
 });
}
try{
 const response=await fetch('./karting-manifest.json'),identity=await response.json();
 if(!response.ok||identity.schema!=='officina-karting/1')throw Error(identity.error||'Port VELOCITAS incompatible');
 const {mountKarting}=await import('./karting-source/src/karting/chapter.js');
 // Test fixtures only, never create or persist a simulated Origins resident.
 const drivers=Array.from({length:24},(_,i)=>{
  const humanum='HUM-00'+(i%8+1);
  return {id:'bench-'+i,name:humanum+' · '+(i+1),sex:i%2?'F':'M',family:{humanum}};
 });
 host.replaceChildren();
 app=mountKarting({host,close:()=>{stop();location.href='./';},workshop:{identity,drivers,measure}});
 function frame(now){
  try{app.frame(now);handle=requestAnimationFrame(frame);}catch(error){fail(error);}
 }
 handle=requestAnimationFrame(frame);
 window.addEventListener('pagehide',e=>{if(!e.persisted)stop();});
}catch(error){fail(error);}
