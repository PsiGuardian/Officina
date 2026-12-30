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
 const tab=new URLSearchParams(location.search).get('atelier');
 const page=['club','equipement'].includes(tab)?tab:'piste';
 document.querySelector('[data-tab='+page+']').setAttribute('aria-current','page');
 host.replaceChildren();
 if(page==='club'){
  const {mountClub}=await import('./lib/kart-club.mjs');
  app=mountClub(host,identity);
 }else{
  const {ids}=await import('./karting-source/magna/multitudo/incarnatio/naturalitas.mjs');
  const drivers=Array.from({length:24},(_,i)=>{
   const humanum=ids[i%ids.length];
   return {id:'bench-'+i,name:humanum+' · '+(i+1),sex:i%2?'F':'M',family:{humanum}};
  });
  if(page==='equipement'){
   const {mountInspection}=await import('./lib/kart-inspection.mjs');
   app=mountInspection(host,identity,drivers.slice(0,ids.length));
  }else{
   const {mountKarting}=await import('./karting-source/src/karting/chapter.js');
   app=mountKarting({host,close:()=>{stop();location.href='./';},workshop:{identity,drivers,measure}});
   function frame(now){
    try{app.frame(now);handle=requestAnimationFrame(frame);}catch(error){fail(error);}
   }
   handle=requestAnimationFrame(frame);
  }
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted)stop();});
}catch(error){fail(error);}
