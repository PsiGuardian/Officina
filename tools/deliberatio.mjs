// Exercice sans rendu. Le contrôle continue pendant le calcul, sans sommeil artificiel.
import {createHash} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
export async function measure(w,root,cycles,parallel,load){
 const {possess,driveStep,actor}=await load('viator');
 const {routeFrame}=await load('fragmentatio');
 const {advanceLogicalInterval}=await load('simulation-phases');
 const {validateAnima}=await load('anima');
 const {cityScheduler}=await load('city-scheduler');
 const {createFixedClock}=await load('eventum');
 const clock=createFixedClock();
 const routes=parallel?await load('route-dispatch'):null;
 assert.ok(possess(w,'a34'));
 const a=actor(w),input={forward:true,fluidity:true};
 const drive=()=>driveStep(w,1/60,input);
 drive();drive();
 const human=w.agents.filter(a=>a.species==='human'&&a.health>0);
 const inputMs=[];
 const start=[a.x,a.z],rows=[],used=process.cpuUsage();
 const worker=(route=false)=>new Worker(pathToFileURL(resolve(root,'tests/city-node.mjs')),
  {execArgv:[],workerData:{route}});
 const city=parallel?cityScheduler({cores:4,responsive:true,shared:!process.argv.includes('--transfer'),factory:()=>worker()}):null;
 const warm=performance.now();city?.prime(w);const setupMs=performance.now()-warm;
 let fallbacks=0,lastRoutes=null,restarts=0,rowsPeak=0,sharedSteps=0;
 const conflicts=[];
 try{
  for(let i=0;i<cycles;i++){
   let send=0,apply=0,compute=0,pending=0,drivePeak=0,prepare=0;
   const move=()=>{
    const now=performance.now();drive();const ms=performance.now()-now;inputMs.push(ms);drivePeak=Math.max(drivePeak,ms);
   };
   const before=process.threadCpuUsage(),begin=performance.now();
   clock.collect(.5);
   const elapsed=w.elapsed;
   let sync=0;
   if(city){
    city.sync(w,true);
    const accepted=city.run(w,clock,{queuedAI:16},()=>true,()=>{});
    if(accepted){
     routes.detachRoutes(w);
     send=performance.now()-begin;
     for(let n=0;n<30;n++){move();pending++;}
     while(city.report().pending)await new Promise(done=>setTimeout(done,1));
     // Réémettre une seule fois après conflit, sans répéter les commandes.
     if(w.elapsed===elapsed){
      const state=city.report();
      conflicts.push({step:i+1,reason:state.error??'Autorité locale'});
      prepare=state.preparePeakMs;apply=state.publishMs;
     }
     if(w.elapsed===elapsed&&city.eligible(w)){
      const retry=performance.now();
      restarts++;
      city.run(w,clock,{queuedAI:16},()=>true,()=>{});
      send=Math.max(send,performance.now()-retry);
      while(city.report().pending)await new Promise(done=>setTimeout(done,1));
     }
     const state=city.report();
     if(w.elapsed>elapsed){
      apply=Math.max(apply,state.publishMs);compute=state.workerComputeMs;prepare=Math.max(prepare,state.preparePeakMs);
      lastRoutes=state.routes?.remote??lastRoutes;
      rowsPeak=Math.max(rowsPeak,state.mirrorRows??0);
      if(state.sharedMemory)sharedSteps++;
     }
    }
   }
   if(w.elapsed===elapsed){
    if(city){fallbacks++;routes.attachRoutes(w,()=>worker(true));}
    const t=performance.now();
    routeFrame(w,3);
    clock.advance(0,0,dt=>advanceLogicalInterval(w,dt,{options:{queuedAI:city?4:0}}));
    sync=performance.now()-t;
    if(!pending)for(let n=0;n<30;n++)move();
   }
   const u=process.threadCpuUsage(before);
   assert.equal(w.elapsed,(i+1)*.5);
   validateAnima(w);
   const active=human.filter(a=>a.action).length,thinking=human.filter(a=>!a.action&&(a.thinkingSince!=null||a.routeReviewUntil!=null||a.firstDecisionAt!=null)).length;
   rows.push({sync,prepare,send,apply,compute,drivePeak,pending,active,thinking,thread:(u.user+u.system)/1000,
    block:Math.max(send,prepare,apply,sync),wall:performance.now()-begin});
  }
  const cpu=process.cpuUsage(used),{rss,heapUsed}=process.memoryUsage();
  assert.notDeepEqual([a.x,a.z],start);
  // Sérialisation hors mesures, sans écarter les états individuels.
  const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
  const worldHash=hash(w),actorHash=hash(a);
  inputMs.sort((a,b)=>a-b);
  const control={count:inputMs.length,p95:inputMs[Math.ceil(inputMs.length*.95)-1],
   p99:inputMs[Math.ceil(inputMs.length*.99)-1],max:inputMs.at(-1),over:inputMs.filter(x=>x>1000/60).length};
  // Hors chronométrage. Les sièges et les enfants portés ont leur propre ancrage.
  const walkers=w.agents.filter(p=>p.species==='human'&&p.health>0&&!p.vehicle&&!p.cabin&&!p.family?.carriedBy&&!p.furniturePosture);
  let samePlace=0,overlap=0,memoryBytes=0;
  const {pedestrianRadius}=await load('libertas');
  const {SpatialGrid}=await load('spatium');
  const grid=new SpatialGrid([],1);
  for(const p of walkers){
   for(const q of grid.query(p,.6)){
    if(!!p.bridgeUnder!==!!q.bridgeUnder||(p.citeLevel?.f??0)!==(q.citeLevel?.f??0)||Math.abs(p.footY-q.footY)>.85)continue;
    const d=Math.hypot(p.x-q.x,p.z-q.z);
    if(d<1e-6)samePlace++;
    if(d<pedestrianRadius(p)+pedestrianRadius(q)-1e-6)overlap++;
   }
   grid.update(p);
  }
  for(const p of w.agents)memoryBytes+=Buffer.byteLength(p.souvenirs??'')+Buffer.byteLength(p.echanges??'');
  return {samePlace,overlap,memoryBytes,worldHash,actorHash,control,exchange:{rowsPeak,sharedSteps,capacity:city?.report().capacity??0},humans:human.length,rss,heapUsed,parallel,setupMs,start,end:[a.x,a.z],elapsed:w.elapsed,rows,
   routes:lastRoutes,fallbacks,restarts,conflicts,retries:city?.report().retries,cpuMs:(cpu.user+cpu.system)/1000};
 }finally{city?.cancel();routes?.detachRoutes(w);}
}
