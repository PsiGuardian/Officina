// Fixed itinerary load fixture, separate from the complete ATLAS campaign.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(root,'src',id+'.js')));
const {createWorld,step,serialize,autonomousLandSpeed}=await load('world');
const {potentialSnapshot,forecastNetwork,possibleField}=await load('potentia');
const {metria}=await load('metria');
const cpu=()=>{const t=process.cpuUsage();return (t.user+t.system)/1000};
metria.setClock(cpu);
const digest=x=>createHash('sha256').update(x).digest('hex');
const isolated=process.argv.includes('--isolated');
const sizes=(process.argv[4]??(isolated?'2400':'2400,5000,10000')).split(',').map(Number);
const spacing=isolated?12:3,columns=isolated?50:100;
const report={spacing,columns,schema:'potentia/1',seed:427,dt:.5,steps:6,rows:[]};
function run(population,accelerated){
 const w=createWorld({population,civ:'medieval',seed:report.seed,animals:0,regional:false,habitableHomes:false});
 if(w.agents.length!==population)throw Error('Effectif inattendu');
 // Synthetic lanes on the actual terrain. All adult walkers use the same
 // native action. Neither route selection nor town creation is timed here.
 for(const [i,a] of w.agents.entries()){
  const x=-396+spacing*(i%columns),z=-396+spacing*Math.floor(i/columns);
  Object.assign(a,{x,z,age:30,action:{id:'errer',stage:'move',target:null,remaining:10,way:[{x:x+24,z}]}});
 }
 const camera={observer:{x:1200,z:1000},visibility:new Set()};
 metria.enable(true);metria.reset();
 const ticks=[];
 for(let i=0;i<report.steps;i++){
  const t=cpu();
  step(w,report.dt,null,accelerated?camera:{});
  const ms=cpu()-t;
  ticks.push({ms,field:potentialSnapshot(w),digest:digest(JSON.stringify(w.agents.map(a=>[a.id,a.x,a.z,a.action])))});
  console.error(population,accelerated,i,Math.round(ms));
 }
 const groups=metria.snapshot();metria.enable(false);
 const state=digest(serialize(w));
 const net=forecastNetwork(w.agents);
 const start=cpu();
 let projections=0;
 for(const a of w.agents)projections+=possibleField(net,a,autonomousLandSpeed(a),3).branches.length;
 return {ticks,state,cpuMs:ticks.reduce((n,t)=>n+t.ms,0),collisions:groups.collisionQuery?.count??0,segments:groups.routePlanning?.count??0,
  projections,projectionMs:cpu()-start,edges:net.edges.size};
}
for(const population of sizes){
 if(isolated&&population>2500)throw Error('Zone isolée limitée à 50 × 50 points de départ');
 if(!Number.isSafeInteger(population)||population<2)throw Error('Population invalide');
 const before=run(population,false),after=run(population,true);
 const reverseAfter=run(population,true),reverseBefore=run(population,false);
 for(const side of [reverseAfter,reverseBefore])if(side.state!==before.state||
    before.ticks.some((t,i)=>t.digest!==side.ticks[i].digest))throw Error('Rejeu divergent '+population);
 if(before.state!==after.state||before.ticks.some((t,i)=>t.digest!==after.ticks[i].digest))throw Error('Divergence '+population);
 report.rows.push({population,before,after,reverseAfter,reverseBefore});
 writeFileSync(process.argv[3]??(isolated?'indeterminatio-lanes.json':'potentia.json'),JSON.stringify(report));
}
