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
const discrete=process.argv.includes('--discretio'),cohorts=discrete||process.argv.includes('--cohortes'),control=process.argv.includes('--control');
const ref=process.argv.find(s=>s.startsWith('--reference='))?.slice(12);
const reference=ref?JSON.parse(readFileSync(ref,'utf8')):null;
const report={schema:discrete?'discretio/1':cohorts?'cohortes/1':'potentia-autonomy/1',steps:cohorts?6:3,seed:427,dt:.5,observer:{x:1800,z:1000},rows:[]};
function run(population,potential){
 const w=createWorld({population,civ:'medieval',seed:report.seed,animals:0,regional:false,habitableHomes:false});
 if(w.agents.length!==population)throw Error('Effectif inattendu');
 const ticks=[];
 metria.enable(true);metria.reset();
 for(let i=0;i<report.steps;i++){
  const start=cpu();
  step(w,report.dt,null,potential?{observer:report.observer,visibility:new Set()}:{});
  const ms=cpu()-start;
  const actions={};
  for(const a of w.agents){
   const key=a.action?.id??'—';actions[key]=(actions[key]??0)+1;
  }
  ticks.push({ms,actions,field:potentialSnapshot(w),digest:digest(serialize(w))});
  console.error(population,potential,i,Math.round(ms));
 }
 const groups=metria.snapshot();metria.enable(false);
 return {ticks,decisions:groups.actorDecision?.count??0,collisions:groups.collisionQuery?.count??0,segments:groups.routePlanning?.count??0};
}
for(const population of [2400,5000,10000]){
 const before=reference?reference.rows.find(r=>r.population===population)?.before:run(population,false);
 if(!before||before.ticks.length!==report.steps)throw Error('Témoin incomplet');
 if(control){report.rows.push({population,before});continue}
 const after=run(population,true);
 if(before.decisions!==after.decisions||before.ticks.some((t,i)=>t.digest!==after.ticks[i].digest))throw Error('Divergence '+population);
 report.rows.push({population,before,after});
}
writeFileSync(process.argv[3]??(discrete?'discretio.json':cohorts?'cohortes.json':'potentia-autonomy.json'),JSON.stringify(report));
