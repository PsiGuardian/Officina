// District replicas bound the density of each neighbourhood. Native controllers,
// constant flat surface, no renderer. No second implementation of approach policy.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {percentile} from '../signal-load.mjs';
import {cityRun} from './signalis-city.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
async function load(dir,prior){
 const manifest=await readFile(resolve(dir,'SHA256SUMS'),'utf8');
 if(prior)assert.equal(hash(manifest),'47a161198794d99a243c5b1736079f46d008ad4ee13609ff110dfe6ed46edadc');
 const api={manifest:hash(manifest)};
 for(const file of ['urbis-traffic.js','urbis-drive.js','urbis-assist.js','spatium.js','road-layout.js','lumen/season.mjs']){
  const path=resolve(dir,'src',file);
  assert.ok(manifest.split('\n').includes(hash(await readFile(path))+'  src/'+file),file);
  Object.assign(api,await import(pathToFileURL(path)));
 }
 return api;
}
const dt=.1,spec={length:4.5},dry=()=>true;
function move(w,v,d){
 v.x+=Math.sin(v.angle)*d;v.z+=Math.cos(v.angle)*d;return true;
}
function district(api,id){
 const plan={streets:Array.from({length:10},(_,i)=>{
  const z=-126+28*i;
  return {a:{x:-220,z},b:{x:-45,z},width:6.6,region:'r'};
 })};
 const rows=api.urbanJunctions(plan,'r',api.ROAD,api.ROAD_HALF);
 const w={vehicles:[],agents:[],cite:{},elapsed:id%60,civ:'r'};
 const jobs=[];
 function add(x,z,angle,j,side){
  const driver=id*50+w.vehicles.length+1;
  const v={x,z,angle,driver,id:driver,speed:3,roadTrip:{}};
  w.vehicles.push(v);w.agents.push({species:'human',health:1,vehicle:driver,id:driver});
  jobs.push({plan,legs:[{left:72,curve:0}],side,j,target:{x,z:z+90*j.direction}});
 }
 for(const [i,j] of rows.entries()){
  for(const sign of [-1,1])add(j.x-sign*(32+id%5),j.z-sign*1.55,sign*Math.PI/2,j,true);
  if(i%2===0)add(j.x+2.55*j.direction,j.z-19*j.direction,j.direction>0?0:Math.PI,j,false);
 }
 assert.equal(jobs.length,50);
 return {w,jobs,rows,vision:{rows}};
}
function run(api,count){
 const blocks=Array.from({length:count/50},(_,i)=>district(api,i));
 const stats={candidates:0,phaseHits:0,hits:0,builds:0,skipped:0,saturated:0};
 let cpu=0,moving=0,stops=0,restarts=0;
 const times=[];
 function tick(){
  const start=process.cpuUsage(),at=performance.now();
  for(const {w,jobs,rows,vision} of blocks){
   const scope=api.trafficScope(w,stats,true,vision);
   api.regulate(w,rows,scope);
   for(let i=0;i<jobs.length;i++){
    const job=jobs[i],v=w.vehicles[i],old=v.speed;
    if(job.side){
     job.scope=scope;
     api.advanceStreet(w,v,job,dt,move,dry,spec,1.9);
    }else{
     const s=api.tripSignal(rows,v,job.target,w,2.25,scope);
     v.speed=api.trafficSpeed(v,v.roadTrip,Math.min(3,s?.speed??3),dt);
     move(w,v,Math.min(dt*v.speed,s?.distance??Infinity));
    }
    api.reportBrake(v,old,w.elapsed);scope.update('signals',v);
    if(v.speed>0)moving++;
    if(old>0&&!v.speed)stops++;
    if(!old&&v.speed>0)restarts++;
   }
   w.elapsed=Math.round((w.elapsed+dt)*10)/10;
  }
  times.push(performance.now()-at);
  const u=process.cpuUsage(start);cpu+=u.user+u.system;
 }
 const result=()=>({cpuMs:cpu/1000,p50:percentile(times,.5),p95:percentile(times,.95),moving,stops,restarts,stats});
 return {tick,blocks,result};
}
// Separate event stress. Do not mix the intentional perception change
// into the equality test against IX, which had omniscient crossings.
function pedestrianChecks(api,blocks){
 let tested=0,stops=0,clear=0;
 for(const {w,jobs,rows,vision} of blocks){
  // Place every vehicle on its own approach, facing a crossing.
  const walkers=rows.map(j=>({species:'human',health:1,x:j.x,z:j.z-j.offset*j.direction}));
  for(let i=0;i<jobs.length;i++){
   const {j,side}=jobs[i],v=w.vehicles[i];
   if(side)v.x=j.x-Math.sign(v.angle)*16;
   else v.z=j.z-16*j.direction;
   v.speed=7;
  }
  w.agents.push(...walkers);
  for(const masked of [false,true]){
   vision.blocked=()=>masked;
   const scope=api.trafficScope(w,null,true,vision);
   for(let i=0;i<jobs.length;i++){
    const {j,side}=jobs[i],v=w.vehicles[i];
    const seen=api.occupiedCrossing(j,w.agents,scope,v);
    assert.equal(seen,!masked);
    if(masked){clear++;continue;}
    const axis=side?'side':'ring',dir=side?Math.sign(v.angle):j.direction;
    const gap=16-api.stopOffset(j,axis)-2.25;
    const result=api.approach(j,v,axis,dir,gap,2.25,api.phaseFor(w,j),w,seen,scope);
    assert.equal(result.reason,'pedestrian');
    assert.ok(result.speed<v.speed);
    tested++;
    const stop=api.approach(j,v,axis,dir,.1,2.25,api.phaseFor(w,j),w,seen,scope);
    assert.equal(stop.speed,0);stops++;
   }
  }
 }
 return {walkers:blocks.length*20,braking:tested,stopRequests:stops,masked:clear};
}
const base=resolve(process.env.OFFICINA_SIGNALIS_BASE??'../origins-ix');
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const ref=await load(base,true),current=await load(dir,false);
const results=[],steps=200;
for(const api of [ref,current]){
 const warm=run(api,1000);
 for(let i=0;i<80;i++)warm.tick();
}
for(const count of [5000,10000,20000,50000]){
 global.gc?.();
 const a=run(ref,count),b=run(current,count);
 for(let n=0;n<steps;n++){
  if(n%2){b.tick();a.tick();}else{a.tick();b.tick();}
  for(let k=0;k<a.blocks.length;k++){
   const first=a.blocks[k].w.vehicles,second=b.blocks[k].w.vehicles;
   for(let i=0;i<first.length;i++){
    const v=first[i],u=second[i];
    if(!Number.isFinite(v.x+v.z+v.speed)||!Object.is(v.x,u.x)||!Object.is(v.z,u.z)||!Object.is(v.speed,u.speed))
     throw Error(JSON.stringify({n,k,i,v,u}));
   }
  }
  if(n%50===49)console.error(count,n+1);
 }
 for(let k=0;k<a.blocks.length;k++){
  assert.deepEqual(b.blocks[k].w.vehicles,a.blocks[k].w.vehicles);
  assert.deepEqual(b.blocks[k].w.cite,a.blocks[k].w.cite);
 }
 const ix=a.result(),x=b.result();
 assert.ok(x.stats.cruise>0&&x.stats.heldSide>0&&x.restarts>0);
 const gain=1-x.cpuMs/ix.cpuMs;
 results.push({count,steps,verified:steps*count,ix,x,gain,perception:pedestrianChecks(current,b.blocks)});
 console.error(JSON.stringify([count,gain,ix.p50,x.p50,x.p95]));
}
const city=await cityRun(dir);
console.log(JSON.stringify({version:10,node:process.version,base:ref.manifest,source:current.manifest,city,results},null,2));
