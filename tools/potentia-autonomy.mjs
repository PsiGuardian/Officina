// Actual need selection, without ATLAS regional extensions or scripted trips.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(root,'src',id+'.js')));
const {createWorld,step,serialize}=await load('world');
const {potentialSnapshot}=await load('potentia');
const {metria}=await load('metria');
const digest=text=>createHash('sha256').update(text).digest('hex');
const cpu=()=>{const t=process.cpuUsage();return (t.user+t.system)/1000};
metria.setClock(cpu);
const habitatio=process.argv.includes("--habitatio"),transit=habitatio||process.argv.includes("--transitus"),selectio=transit||process.argv.includes('--selectio'),eventus=selectio||process.argv.includes("--eventus"),discrete=eventus||process.argv.includes('--discretio'),cohorts=discrete||process.argv.includes('--cohortes'),control=process.argv.includes('--control');
const ref=process.argv.find(s=>s.startsWith('--reference='))?.slice(12);
const reference=ref?JSON.parse(readFileSync(ref,'utf8')):null;
if(transit&&reference&&(reference.warmup!==3||reference.observer?.x!==1800||reference.observer?.z!==1000))throw Error('Profil continu incompatible');
if(selectio&&control===!!reference)throw Error(habitatio?'HABITATIO exige un témoin TRANSITUS instrumenté':transit?'TRANSITUS exige un témoin SELECTIO (--control ou --reference=chemin)':'SELECTIO exige un témoin EVENTUS avec --control ou --reference=chemin');
const report={schema:habitatio?'habitatio/1':transit?'transitus/1':selectio?'selectio/1':eventus?'eventus/1':discrete?'discretio/1':cohorts?'cohortes/1':'potentia-autonomy/1',steps:transit?27:cohorts?6:3,warmup:transit?3:0,seed:427,dt:.5,observer:{x:1800,z:1000},rows:[]};
if(eventus&&reference&&(reference.schema!==report.schema||reference.seed!==report.seed||reference.dt!==report.dt||reference.steps!==report.steps))throw Error('Profil témoin incompatible');
function run(population,potential){
 const w=createWorld({population,civ:'medieval',seed:report.seed,animals:0,regional:false,habitableHomes:false});
 if(w.agents.length!==population)throw Error('Effectif inattendu');
 const ticks=[];let prior={};
 metria.enable(true);metria.reset();
 for(let i=0;i<report.steps;i++){
  const start=cpu();
  step(w,report.dt,eventus?metria.world():null,potential?{observer:report.observer,visibility:new Set()}:{});
  const ms=cpu()-start;
  const actions={};
  for(const a of w.agents){
   const key=a.action?.id??'—';actions[key]=(actions[key]??0)+1;
  }
  let costs;
  if(eventus){
   const current=metria.snapshot();costs={};
   for(const [name,v] of Object.entries(current)){
    const count=v.count-(prior[name]?.count??0);
    if(count)costs[name]={count,ms:v.totalMs-(prior[name]?.totalMs??0)};
   }
   prior=current;
  }
  // Keep the live simulation running. Serialization can materialize lazy
  // poses, so sample the horizontal trace and only save on the last tick.
  const snapshot=transit&&i+1<report.steps?JSON.stringify([w.rng,w.elapsed,w.agents.map(a=>[a.id,a.x,a.z,a.action,a.health,a.needs])]):serialize(w);
  ticks.push({ms,actions,costs,field:potentialSnapshot(w),digest:digest(snapshot)});
  console.error(population,potential,i,Math.round(ms));
 }
 const groups=metria.snapshot();metria.enable(false);
 return {ticks,decisions:groups.actorDecision?.count??0,collisions:groups.collisionQuery?.count??0,segments:groups.routePlanning?.count??0};
}
for(const population of [2400,5000,10000]){
 const before=reference?reference.rows.find(r=>r.population===population)?.before:run(population,selectio);
 if(!before||before.ticks.length!==report.steps)throw Error('Témoin incomplet');
 if(control){report.rows.push({population,before});if(transit)writeFileSync(process.argv[3]??(habitatio?'habitatio-control.json':'transitus-control.json'),JSON.stringify(report));continue}
 const after=run(population,true);
 if(before.decisions!==after.decisions||before.ticks.some((t,i)=>t.digest!==after.ticks[i].digest))throw Error('Divergence '+population+' au pas '+(1+before.ticks.findIndex((t,i)=>t.digest!==after.ticks[i].digest)));
 report.rows.push({population,before,after});
 if(transit)writeFileSync(process.argv[3]??(habitatio?'habitatio.json':'transitus.json'),JSON.stringify(report));
}
writeFileSync(process.argv[3]??(habitatio?(control?'habitatio-control.json':'habitatio.json'):transit?(control?'transitus-control.json':'transitus.json'):selectio?'selectio.json':eventus?'eventus.json':discrete?'discretio.json':cohorts?'cohortes.json':'potentia-autonomy.json'),JSON.stringify(report));
