// Fixed-step fixture, not a second traffic controller. Each lane presents four
// staggered arrivals to the actual Origins approach and occupancy functions.
export function makeLoad(api,count,indexed=true,{intervals=false,observe=true,snapshot=null}={}){
 if(!Number.isSafeInteger(count)||count<=0||count%4)throw RangeError('Files de quatre véhicules');
 const dt=.1,limit=5,half=2.25,end=23;
 const {urbanJunctions,junctionSpeed,regulate,trafficScope}=api;
 const vehicles=[],lanes=[],rows=[];
 for(let i=0;i<count/4;i++){
  const x=i*128,z=0;
  const [j]=urbanJunctions({streets:[{region:'bench',a:{x,z},b:{x:x+60,z},width:6.6}]},
   'bench',[{x,z:-70},{x,z:70}],4.8);
  const lane=[];
  for(let k=0;k<4;k++){
   const car={x:x+2.55,z:-10-k*7-(i%8)*.25,speed:3,angle:0,driver:vehicles.length+1};
   vehicles.push(car);lane.push(car);
  }
  rows.push(j);lanes.push({lane,rows:[j],target:{x:x+2.55,z:65}});
 }
 if(indexed===true)Object.freeze(rows);
 const w={vehicles,cite:{},elapsed:0,agents:[]};
 if(snapshot){
  if(snapshot.version!==1||snapshot.vehicles.length!==count)throw Error('SIGNALIS snapshot');
  w.elapsed=snapshot.elapsed;w.cite=structuredClone(snapshot.cite);
  vehicles.forEach((v,i)=>Object.assign(v,snapshot.vehicles[i]));
 }
 const counters={builds:0,hits:0,skipped:0,phaseHits:0,candidates:0,saturated:0,invalidations:0,files:0,free:0,held:0,projected:0,sleeping:0,certificates:0,materialized:0,active:0};
 const stats={trace:0,arrivals:0,stopped:0,approaches:0,violations:0,minClearance:Infinity,brakeEvents:0,restarts:0};
 let scope=null,exclusive=intervals&&indexed===true;
 function settle(group){
  const span=group.span;
  if(!span?.pending)return;
  if(!span.rest)for(const car of group.lane)api.projectCruise(car,limit,dt,span.pending);
  counters.materialized+=group.lane.length;span.pending=0;
 }
 // Borrowed for synchronous observation only. Writable access goes through interrupt.
 function flush(){
  if(!observe)for(const group of lanes)settle(group);
  return vehicles;
 }
 // Stop using exclusive intervals once writable references escape.
 function interrupt(){
  flush();
  for(const group of lanes){group.span=null;group.waiting=false;}
  scope=null;exclusive=false;
  return vehicles;
 }
 function save(){return structuredClone({version:1,elapsed:w.elapsed,cite:w.cite,vehicles:flush()});}
 function tick(){
  let leased=exclusive&&scope?.resumeFiles();
  if(!leased){
   scope=indexed==='reference'?api.spatialScope():indexed?trafficScope(w,counters):null;
   leased=exclusive&&scope?.resumeFiles();
  }
  if(leased&&api.regulationDue(w,rows))flush();
  regulate(w,rows,scope);
  for(const group of lanes){
   const {lane,rows:local,target}=group;
   if(leased&&group.packet===undefined)
    group.packet=api.bindSignalFile(w,scope,lane,local[0],target,half,counters);
   const packet=leased&&group.packet;
   let span=group.span;
   if(packet&&(!span||!span.steps)){
    settle(group);
    span=group.span=api.fileInterval(w,scope,lane,local[0],dt,limit,half,end,group.waiting);
    if(span)counters.certificates++;
   }
   if(span){
    span.steps--;
    if(span.rest)counters.sleeping+=lane.length;
    else counters.projected+=lane.length;
    if(!observe){span.pending++;continue;}
   }else counters.active+=lane.length;
   let leader,waiting=true;
   for(let index=0;index<lane.length;index++){
    const car=lane[index],old=car.z,previous=car.speed;
    let stopped;
    if(span){
     stopped=span.rest;
     if(!stopped)api.projectCruise(car,limit,dt,1);
    }else{
     const command=packet?packet.command(index):junctionSpeed(local,car,target,w.agents,w.elapsed,half,w,scope);
     car.speed=api.trafficSpeed(car,car,Math.min(limit,command?.speed??limit),dt);
     api.reportBrake(car,previous,w.elapsed);
     car.z+=Math.min(dt*car.speed,command?.distance??Infinity);
     stopped=!!command?.waiting;
     if(!leased)scope?.update('signals',car);
    }
    waiting=waiting&&stopped;
    if(!observe)continue;
    if(leader)stats.minClearance=Math.min(stats.minClearance,leader.z-car.z-4.5);
    leader=car;
    if(previous>0&&car.speed===0)stats.brakeEvents++;
    if(previous===0&&car.speed>0)stats.restarts++;
    stats.trace=(Math.imul(stats.trace,31)+Math.round(car.z*1e5)+Math.round(car.speed*1e6))|0;
    stats.approaches++;
    if(stopped)stats.stopped++;
    const line= -api.stopOffset(local[0],'ring')-2.25;
    if(old<=line&&car.z>line&&api.junctionPhase(local[0],w.elapsed,w.cite.signals?.[local[0].id]).ring==='red')stats.violations++;
    if(old<=0&&car.z>0)stats.arrivals++;
   }
   group.waiting=waiting;
   // Reset only after the rear car clears. No respawn into a queue.
   if(lane[3].z>end)for(let k=0;k<4;k++){
    const car=lane[k];car.z=-11-7*k;car.speed=3;if(!leased)scope?.update('signals',car);
   }
  }
  w.elapsed=Math.round((w.elapsed+.1)*10)/10;
 }
 return {tick,stats,counters,save,interrupt,read:flush,get vehicles(){if(intervals)return interrupt();return vehicles;}};
}
export function percentile(values,fraction){
 const sorted=[...values].sort((a,b)=>a-b);
 return sorted[Math.ceil(sorted.length*fraction)-1]??null;
}
