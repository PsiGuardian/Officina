// Exécuter avec les deux répertoires Origins, sans dépendance de rendu.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

async function scene(root){
 const load=file=>import(pathToFileURL(resolve(root,'src',file+'.js')));
 const {createWorld}=await load('world');
 const {ensureFatum}=await load('fatum-model');
 const {initializeViator,possess,release}=await load('viator');
 const {enableAnima,disturb,advanceAnima,validateAnima}=await load('anima');
 const {communityStep}=await load('anima-society');
 const w=createWorld({population:240,animals:0,seed:427});
 ensureFatum(w,{fresh:true,requested:240});initializeViator(w);enableAnima(w);
 assert.equal(w.agents.length,240);
 for(const [i,a] of w.agents.entries()){
  Object.assign(a,{x:-44+10*(i>>2),z:10+(i%4)*.7,angle:Math.PI});
  a.needs.stress=0;
 }
 for(let i=0;i<240;i+=4){
  const a=w.agents[i];assert.ok(possess(w,a.id));disturb(w,a,1,'geste');release(w);
 }
 for(let k=0;k<8;k++){w.elapsed+=.5;advanceAnima(w,.5,()=>true);}
 communityStep(w);
 // Rejouer la surveillance pendant la fenêtre visible. La déduplication
 // doit conserver chaque observation une seule fois.
 const state=structuredClone(w.agents.map(a=>a.anima)),log=structuredClone(w.anima);
 let witnesses=0;
 for(const m of state)if(m?.inquiry)witnesses++;
 assert.ok(witnesses>0);
 return ()=>{
  w.anima=structuredClone(log);w.elapsed=4;
  const minds=structuredClone(state);
  for(const [i,a] of w.agents.entries())a.anima=minds[i];
  const start=process.threadCpuUsage(),clock=performance.now();
  for(let i=0;i<4;i++){w.elapsed+=.5;communityStep(w);}
  const duration=performance.now()-clock,cpu=process.threadCpuUsage(start);
  validateAnima(w);
  const hash=createHash('sha256').update(JSON.stringify([w.anima,w.agents.map(a=>a.anima)])).digest('hex');
  return {duration,ms:(cpu.user+cpu.system)/1000,hash,witnesses};
 };
}
const run=[await scene(process.argv[2]),await scene(process.argv[3])];
const samples=[[],[]],durations=[[],[]];
let witnesses;
for(let i=0;i<24;i++){
 const pair=[];
 for(const j of i%2?[1,0]:[0,1]){
  const r=pair[j]=run[j]();witnesses=r.witnesses;
  if(i>=4){samples[j].push(r.ms);durations[j].push(+r.duration.toFixed(3));}
 }
 assert.equal(pair[0].hash,pair[1].hash);
}
console.log(JSON.stringify({witnesses,threadMs:samples,durations}));
