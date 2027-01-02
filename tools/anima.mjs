// Exécuter uniquement sur des copies de confiance. Aucun transfert au réseau externe.
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync,realpathSync} from 'node:fs';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
const [mode,dir,other,rounds='3',size='240',frames='16']=process.argv.slice(2);
const root=realpathSync(dir||'../arkhe-origins');
if(mode==='atelier'){
 const files=new Map([['/',fileURLToPath(new URL('../anima.html',import.meta.url))],['/anima-body.js',resolve(root,'src/anima-body.js')],
  ['/anima-adaptatio.js',resolve(root,'src/anima-adaptatio.js')],
  ['/anima-homeostasis.js',resolve(root,'src/anima-homeostasis.js')]]);
 for(const path of files.values())readFileSync(path);
 createServer((req,res)=>{
  if(req.method!=='GET'||!files.has(req.url)){res.writeHead(404).end();return;}
  res.setHeader('content-type',req.url==='/'?'text/html;charset=utf-8':'text/javascript;charset=utf-8');
  res.setHeader('cache-control','no-store');
  try{res.end(readFileSync(files.get(req.url)));}catch{res.writeHead(503).end();}
 }).listen(8391,'127.0.0.1',()=>console.log('ANIMA · http://127.0.0.1:8391'));
}else if(mode==='tests'){
 execFileSync(process.execPath,['--test','tests/anima.test.mjs','tests/anima.organismus.test.mjs','tests/anima.humanum.test.mjs','tests/anima.homeostasis.test.mjs','tests/anima.adaptatio.test.mjs','tests/anima.dogma.test.mjs','tests/anima.cultus.test.mjs','tests/anima.inquisitio.test.mjs','tests/anima.conspiratio.test.mjs'],{cwd:root,stdio:'inherit'});
}else if(mode==='homeostase'){
 execFileSync(process.execPath,[fileURLToPath(new URL('./anima-homeostasis.mjs',import.meta.url)),root,realpathSync(other),rounds,size,frames],{stdio:'inherit'});
}else if(['comparer','continuite','adaptatio','corps','organismus','crise','circulation','extension'].includes(mode)){
 const candidate=realpathSync(other);
 const same=mode==='circulation',world=mode==='organismus'||mode==='crise';
 if((same?candidate!==root:candidate===root)||![rounds,size,frames].every(n=>Number.isSafeInteger(+n)&&+n>0))throw Error('Deux copies distinctes (la même pour circulation) et paramètres positifs requis');
 const adaptive=mode==='adaptatio';
 const pairs=[],both=mode==='continuite'||adaptive,solver=mode==='corps'||same||mode==='extension';
 let input;
 if(mode==='crise'){
  const core=await import(pathToFileURL(resolve(root,'src/anima-body.js')));
  const seed=core.makeBody();seed.focus.volume=.8;
  core.bodyStep(seed,0,3950,false,{organ:5,angle:120});
  if(seed.topology!==3||seed.overlap<3600)throw Error('Témoin ORGANISMUS généralisé requis');
  input=JSON.stringify(seed);
 }
 const run=(key,profile)=>JSON.parse(execFileSync(process.execPath,[...(solver?['--expose-gc']:[]),fileURLToPath(new URL('./anima-mesure.mjs',import.meta.url)),
  key==='avant'?root:candidate,profile,size,frames],{encoding:'utf8',input,maxBuffer:16777216}));
 let trace;
 if(both){
  trace={avant:run('avant','trace').checkpoints,apres:run('apres','trace').checkpoints};
  const at=trace.avant.findIndex((e,i)=>e.hash!==trace.apres[i]?.hash);
  if(at!==-1)throw Error('Divergence de simulation au cycle '+(at+1));
 }
 for(let i=0;i<+rounds;i++){
  const pair={};
  for(const key of (i%2?['apres','avant']:['avant','apres']))pair[key]=run(key,same?(key==='avant'?'integral':'actif'):world?mode:solver?'corps':adaptive?'adaptatio':both?'apres':key);
  if(solver){
   if(mode!=='extension'&&pair.avant.hash!==pair.apres.hash)throw Error('Écart entre solveurs sur la paire '+(i+1));
   pairs.push(pair);continue;
  }
  if(pair.avant.humans!==+size||pair.apres.humans!==+size||pair.apres.elapsed!==pair.avant.elapsed)throw Error('Population ou durée différente');
  if(adaptive&&Object.values(pair).some(row=>row.active!==+size||!row.observed||Math.abs(row.balance)>1e-6||row.elapsed!==+frames*.5))throw Error('Simulation ADAPTATIO inactive ou déséquilibrée');
  if(world){
   for(const sample of Object.values(pair))if(sample.active!==+size||sample.elapsed!==+frames*.5||Math.abs(sample.balance)>1e-6)throw Error('Monde inactif ou bilan invalide');
   if(mode==='crise'&&[pair.avant,pair.apres].some(x=>x.generalized!==+size))throw Error('Fin de généralisation en cours de mesure');
   if(!pair.avant.functional||pair.avant.functional!==pair.apres.functional)throw Error('Divergence des actions, positions, besoins ou événements sur la paire '+(i+1));
  }
  if(both&&(pair.avant.hash!==pair.apres.hash||pair.apres.hash!==trace.apres.at(-1).hash))throw Error('Divergence sur la paire '+(i+1));
  pairs.push(pair);
 }
 console.log(JSON.stringify({pairs,trace}));
}else throw Error('anima atelier|tests ORIGINS ou anima homeostase|crise|comparer|continuite|adaptatio|corps|organismus|extension|circulation AVANT APRES [paires] [habitants] [cycles]');
