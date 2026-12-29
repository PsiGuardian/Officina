// Local free-training fixture. The simulation remains in the developer's
// Origins installation; no world generation, population tick or duplicate rules.
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {identity,sceneIdentity,normalizeCommand,MAX_INPUTS,MAX_TICKS,exportSession,replaySession} from './session-replay.mjs';
const DT=1/60;
export async function nativeFootball(base){
 const origin=await identity(base);
 const src=name=>import(pathToFileURL(join(base,'src',name+'.js')));
 const [football,viator,layout,collision]=await Promise.all(['football','viator','urban-layout','urban-collision'].map(src));
 const files=['football','viator','urban-layout','urban-collision','football-societas'];
 const sources=Object.fromEntries(await Promise.all(files.map(async n=>[n,createHash('sha256').update(await readFile(join(base,'src',n+'.js'))).digest('hex')])));
 const {PITCH,resetBall,kickFootball,footballStep,footballOptions,footballGround}=football;
 const {URBAN}=layout;
 const checkIdentity=async()=>{if(JSON.stringify(await identity(base))!==JSON.stringify(origin))throw Error('Sources Origins modifiées : redémarrer OFFICINA avant export ou reprise.');};
 function create(){
  const a={id:'officina-player',name:'Joueur OFFICINA',age:30,health:100,possessed:true,species:'human',x:URBAN.x-1,z:URBAN.z,angle:Math.PI/2,life:{},events:[],needs:{faim:0,soif:0,sommeil:0,securite:0}};
  const r={kind:'football_pitch',id:'officina-pitch',x:URBAN.x,z:URBAN.z,football:{goals:0,shots:0,outs:0,players:{},last:'Entraînement libre'}};
  const w={controlled:a.id,agents:[a],resources:[r],vehicles:[],time:0,elapsed:0,events:[],civ:'medieval',telephony:{calls:[]},ark:{x:0,z:0}};
  resetBall(r);return {a,r,w,ticks:0,commands:[],timings:[],history:[],fault:null};
 }
 function snapshot(s){
  const {a,r,w}=s,b=r.ball;
  return {ticks:s.ticks,sequence:s.history.length,fault:s.fault,seconds:s.ticks*DT,pitch:PITCH,origin:URBAN,sources,player:{x:a.x-r.x,z:a.z-r.z,angle:a.angle,action:a.action?.stage==='move'?'move':'idle',running:!!a.action?.running,y:footballGround(w,a.x,a.z)-footballGround(w,r.x,r.z)},ball:{...b,x:b.x-r.x,z:b.z-r.z,y:b.h+footballGround(w,b.x,b.z)-footballGround(w,r.x,r.z)},score:r.football,canKick:footballOptions(w,a).includes(r),commands:s.commands,lastCpuMs:s.timings.at(-1)??null};
 }
 function step(s,request={}){
  const command=normalizeCommand(request),{input:safe,steps,kick,power}=command;
  if(s.fault)throw Error('Session en erreur : exporter le diagnostic ou réinitialiser');
  if(request.expectedSequence!==undefined&&request.expectedSequence!==s.history.length)throw Error('Séquence obsolète : synchronisez la session avant de continuer');
  if(s.history.length>=MAX_INPUTS||s.ticks+steps>MAX_TICKS)throw Error('Limite d’enregistrement atteinte : exporter puis réinitialiser');
  const {a,r,w}=s,start=performance.now(),row={index:s.history.length,tick:s.ticks,command};
  try{
   if(kick){const d=Math.hypot(a.x-r.ball.x,a.z-r.ball.z),accepted=kickFootball(w,a,r,kick,{powerScale:power});s.commands.push({tick:s.ticks,kick,power,accepted,actorBallDistanceM:d});if(s.commands.length>100)s.commands.shift();}
   for(let i=0;i<steps;i++){
    const previous={x:a.x,z:a.z};viator.driveStep(w,DT,safe);footballStep(w,DT,a,previous);s.ticks++;w.time=s.ticks*DT;w.elapsed=w.time;
   }
   s.history.push(row);s.timings.push(performance.now()-start);if(s.timings.length>600)s.timings.shift();
   return snapshot(s);
  }catch(e){s.fault={tick:s.ticks,index:row.index,command,message:String(e.message??e)};throw e;}
 }
 function scene(models,avatar){return sceneIdentity(origin,models,avatar);}
 async function exportRun(s,models,avatar){await checkIdentity();return exportSession(s,scene(models,avatar),snapshot);}
 async function importRun(artifact,models,avatar){await checkIdentity();return replaySession(artifact,scene(models,avatar),create,step,snapshot);}
 function benchmark(s){
  const sorted=[...s.timings].sort((a,b)=>a-b),quantile=q=>sorted.length?sorted[Math.min(sorted.length-1,Math.floor(q*(sorted.length-1)))]:null;
  return {sample:'driveStep + footballStep per request, including command',count:sorted.length,p50Ms:quantile(.5),p95Ms:quantile(.95),p99Ms:quantile(.99)};
 }
 return {create,step,snapshot,benchmark,sources,PITCH,URBAN,collision,scene,exportRun,importRun};
}
