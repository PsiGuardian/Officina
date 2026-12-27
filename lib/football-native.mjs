// Local free-training fixture. The simulation remains in the developer's
// Origins installation; no world generation, population tick or duplicate rules.
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const DT=1/60;
export async function nativeFootball(base){
 const src=name=>import(pathToFileURL(join(base,'src',name+'.js')));
 const [football,viator,layout,collision]=await Promise.all(['football','viator','urban-layout','urban-collision'].map(src));
 const files=['football','viator','urban-layout','urban-collision','football-societas'];
 const sources=Object.fromEntries(await Promise.all(files.map(async n=>[n,createHash('sha256').update(await readFile(join(base,'src',n+'.js'))).digest('hex')])));
 const {PITCH,resetBall,kickFootball,footballStep,footballOptions,footballGround}=football;
 const {URBAN}=layout;
 function create(){
  const a={id:'officina-player',name:'Joueur OFFICINA',age:30,health:100,possessed:true,species:'human',x:URBAN.x-1,z:URBAN.z,angle:Math.PI/2,life:{},events:[],needs:{faim:0,soif:0,sommeil:0,securite:0}};
  const r={kind:'football_pitch',id:'officina-pitch',x:URBAN.x,z:URBAN.z,football:{goals:0,shots:0,outs:0,players:{},last:'Entraînement libre'}};
  const w={controlled:a.id,agents:[a],resources:[r],vehicles:[],time:0,events:[],civ:'medieval',telephony:{calls:[]},ark:{x:0,z:0}};
  resetBall(r);return {a,r,w,ticks:0,commands:[],timings:[]};
 }
 function snapshot(s){
  const {a,r,w}=s,b=r.ball;
  return {ticks:s.ticks,seconds:s.ticks*DT,pitch:PITCH,origin:URBAN,sources,player:{x:a.x-r.x,z:a.z-r.z,angle:a.angle,action:a.action?.stage==='move'?'move':'idle',running:!!a.action?.running,y:footballGround(w,a.x,a.z)-footballGround(w,r.x,r.z)},ball:{...b,x:b.x-r.x,z:b.z-r.z,y:b.h+footballGround(w,b.x,b.z)-footballGround(w,r.x,r.z)},score:r.football,canKick:footballOptions(w,a).includes(r),commands:s.commands,lastCpuMs:s.timings.at(-1)??null};
 }
 function step(s,{input={},steps=1,kick=null,power=1}={}){
  if(!Number.isInteger(steps)||steps<0||steps>6||!Number.isFinite(power)||power<.3||power>1||kick!==null&&!['shot','pass','lob'].includes(kick))throw Error('Commande invalide');
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Entrées invalides');
  const keys=['forward','back','left','right','run'],safe=Object.fromEntries(keys.map(k=>[k,input[k]===true]));
  const {a,r,w}=s,start=performance.now();
  if(kick){const d=Math.hypot(a.x-r.ball.x,a.z-r.ball.z),accepted=kickFootball(w,a,r,kick,{powerScale:power});s.commands.push({tick:s.ticks,kick,power,accepted,actorBallDistanceM:d});if(s.commands.length>100)s.commands.shift();}
  for(let i=0;i<steps;i++){
   const previous={x:a.x,z:a.z};viator.driveStep(w,DT,safe);footballStep(w,DT,a,previous);s.ticks++;w.time=s.ticks*DT;
  }
  s.timings.push(performance.now()-start);if(s.timings.length>600)s.timings.shift();
  return snapshot(s);
 }
 function benchmark(s){
  const sorted=[...s.timings].sort((a,b)=>a-b),quantile=q=>sorted.length?sorted[Math.min(sorted.length-1,Math.floor(q*(sorted.length-1)))]:null;
  return {sample:'driveStep + footballStep per request, including command',count:sorted.length,p50Ms:quantile(.5),p95Ms:quantile(.95),p99Ms:quantile(.99)};
 }
 return {create,step,snapshot,benchmark,sources,PITCH,URBAN,collision};
}
