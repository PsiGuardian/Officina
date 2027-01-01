// Monde SCALA sans génération régionale. Le marché et les deux véhicules
// utilisent WORLD/VIATOR tels quels. Aucune pose imposée pendant le trajet.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(dir,'src',id+'.js')));
const {createWorld,step,installMarket}=await load('world');
const {initializeViator,driveStep}=await load('viator');
const {marketSummary,validateMarket}=await load('mercatura');
const {metria}=await load('metria');
const hash=p=>createHash('sha256').update(readFileSync(resolve(dir,p))).digest('hex');
const sources=Object.fromEntries(['world','viator','mercatura','economia','household-thermal'].map(f=>[f,hash('src/'+f+'.js')]));
if(process.argv[2]==='--report'){
 const [rival,...runs]=process.argv.slice(3).map(p=>JSON.parse(readFileSync(p,'utf8')));
 assert.equal(rival.source,hash('SHA256SUMS'));
 assert.equal(rival.outlet,'apr-shop-2');
 const rows=[],extensions=[];
 for(const r of runs){
  assert.deepEqual(r.sources,sources);
  assert.equal(r.balance,0);
  assert.equal(r.crates,2);
  assert.equal(r.seconds,r.steps);
  assert.equal(r.substeps,r.steps*10);
  r.routeComplete=r.deliveries===1;
  (r.steps>78?extensions:rows).push(r);
 }
 assert.deepEqual(rows.map(r=>r.population),[2400,5000,10000]);
 console.log(JSON.stringify({version:5,node:process.version,seed:427,rows,extensions,rival},null,2));
}else run();

function run(){
 const population=Number(process.argv[2]);
 assert.ok(Number.isInteger(population)&&population>0);
 const w=createWorld({population,civ:'medieval',seed:427,animals:0,regional:false,habitableHomes:false});
 initializeViator(w);w.cite={};const m=installMarket(w);
 assert.equal(w.agents.length,population);
 const opts={observer:{x:-85,z:70},visibility:new Set()};
 const moved=new Set(),poses=new Float64Array(2*population),clocks=[];
 let distance=0,steps=0,crates=0,loadedSteps=0,substeps=0,peak=0;
 const start=process.cpuUsage();
 metria.reset();metria.enable(true);
 const horizon=Number(process.argv[3]??78);
 assert.ok(Number.isInteger(horizon)&&horizon>0);
 while(steps<horizon&&!m.store.deliveries){
  for(let i=0;i<population;i++){poses[2*i]=w.agents[i].x;poses[2*i+1]=w.agents[i].z;}
  const begin=performance.now();
  step(w,1,null,opts);steps++;
  const v=w.vehicles.find(v=>v.id===m.car);
  const cargo=v?m.lots.filter(l=>l.owner===v.id&&l.place==='boot'):[];
  crates=Math.max(crates,new Set(cargo.map(l=>l.crate)).size);
  for(let i=0;i<10;i++){
   const x=v?.x,z=v?.z;
   driveStep(w,.1);substeps++;
   if(!cargo.length)continue;
   const d=Math.hypot(v.x-x,v.z-z);peak=Math.max(peak,d);assert.ok(d<=.700001);
   if(d){assert.ok(v.driver);loadedSteps++;distance+=d;}
  }
  clocks.push(performance.now()-begin);
  for(let i=0;i<population;i++){
   const a=w.agents[i];if(a.x!==poses[2*i]||a.z!==poses[2*i+1])moved.add(a.id);
  }
  assert.equal(marketSummary(m).balance,0);
  if(!(steps%10))console.error(population,steps,w.elapsed,m.jobs.map(j=>j.step),distance,m.lots.map(l=>l.place));
 }
 const cpu=process.cpuUsage(start),timing=metria.snapshot().mercatura;
 validateMarket(w);
 const coldStart=clocks[0];clocks.sort((a,b)=>a-b);
 const report={sources,population,moved:moved.size,steps,substeps,seconds:w.elapsed,vehicles:w.vehicles.length,
  distance,crates,loadedSteps,peak,deliveries:m.store.deliveries,events:m.events,coldStart,
  medianMs:clocks[Math.floor(steps/2)],p95Ms:clocks[Math.floor(steps*.95)],cpuMs:(cpu.user+cpu.system)/1000,timing,...marketSummary(m)};
 report.routeComplete=m.store.deliveries===1;
 console.log(JSON.stringify(report,null,2));
 assert.ok(moved.size>0&&crates===2&&timing.count===steps);
 if(report.routeComplete)assert.ok(distance>130&&report.totals.reserve===8);
 else assert.equal(m.lots.reduce((n,l)=>n+l.n,0),8);
}
