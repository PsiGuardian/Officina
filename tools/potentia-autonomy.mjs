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
const profiles=['continuitas','persistentia','contactus','habitatio','transitus','selectio','eventus','discretio','cohortes','potentia-autonomy'];
const profile=profiles.find(key=>process.argv.includes('--'+key))??profiles.at(-1);
const includesStage=key=>profiles.indexOf(profile)<=profiles.indexOf(key);
const transit=includesStage('transitus'),selectio=includesStage('selectio'),eventus=includesStage('eventus'),cohorts=includesStage('cohortes');
const control=process.argv.includes('--control');
const output=process.argv[3]&&!process.argv[3].startsWith('--')?process.argv[3]:profile+(control?'-control':'')+'.json';
const ref=process.argv.find(s=>s.startsWith('--reference='))?.slice(12);
const reference=ref?JSON.parse(readFileSync(ref,'utf8')):null;
if(transit&&reference&&(reference.warmup!==3||reference.observer?.x!==1800||reference.observer?.z!==1000))throw Error('Profil continu incompatible');
if(selectio&&control===!!reference)throw Error(profile.toUpperCase()+' exige --control ou --reference=chemin');
const report={schema:profile+'/1',steps:transit?27:cohorts?6:3,warmup:transit?3:0,seed:427,dt:.5,observer:{x:1800,z:1000},rows:[]};
const archive=profile==='continuitas'&&reference?.schema==='persistentia/1'||profile==='contactus'&&reference?.schema==='habitatio/1'||profile==='persistentia'&&reference?.schema==='contactus/1';
if(eventus&&reference&&((reference.schema!==report.schema&&!archive)||reference.seed!==report.seed||
 reference.dt!==report.dt||reference.steps!==report.steps))throw Error('Profil témoin incompatible');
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
 const before=reference?reference.rows.find(r=>r.population===population)?.[archive?'after':'before']:run(population,selectio);
 if(!before||before.ticks.length!==report.steps)throw Error('Témoin incomplet');
 const row={population,before};
 if(!control){
  const after=run(population,true);
  const mismatch=before.ticks.findIndex((t,i)=>t.digest!==after.ticks[i].digest);
  if(mismatch>=0)throw Error('Divergence '+population+' au pas '+(mismatch+1));
  if(before.decisions!==after.decisions)throw Error('Décisions divergentes à '+population);
  row.after=after;
 }
 report.rows.push(row);
 if(transit)writeFileSync(output,JSON.stringify(report));
}
if(!transit)writeFileSync(output,JSON.stringify(report));
