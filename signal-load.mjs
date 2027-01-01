// Fixed-step fixture, not a second traffic controller. Each lane presents four
// staggered arrivals to the actual Origins approach and occupancy functions.
export function makeLoad(api,count,indexed=true){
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
 const counters={builds:0,hits:0,skipped:0,phaseHits:0,candidates:0,saturated:0,invalidations:0,files:0,free:0,held:0};
 const stats={trace:0,arrivals:0,stopped:0,approaches:0,violations:0,minClearance:Infinity,brakeEvents:0,restarts:0};
 function tick(){
  const scope=indexed==='reference'?api.spatialScope():indexed?trafficScope(w,counters):null;
  regulate(w,rows,scope);
  for(const {lane,rows:local,target} of lanes){
   let leader;
   for(const car of lane){
    const command=junctionSpeed(local,car,target,w.agents,w.elapsed,2.25,w,scope);
    const old=car.z;
    const previous=car.speed;
    car.speed=api.trafficSpeed(car,car,Math.min(5,command?.speed??5),.1);
    api.reportBrake(car,previous,w.elapsed);
    car.z+=Math.min(.1*car.speed,command?.distance??Infinity);
    if(leader)stats.minClearance=Math.min(stats.minClearance,leader.z-car.z-4.5);
    leader=car;
    if(previous>0&&car.speed===0)stats.brakeEvents++;
    if(previous===0&&car.speed>0)stats.restarts++;
    stats.trace=(Math.imul(stats.trace,31)+Math.round(car.z*1e5)+Math.round(car.speed*1e6))|0;
    stats.approaches++;
    if(command?.waiting)stats.stopped++;
    const line= -api.stopOffset(local[0],'ring')-2.25;
    if(old<=line&&car.z>line&&api.junctionPhase(local[0],w.elapsed,w.cite.signals?.[local[0].id]).ring==='red')stats.violations++;
    if(old<=0&&car.z>0)stats.arrivals++;
    scope?.update('signals',car);
   }
   // Reset only after the rear car clears. No respawn into a queue.
   if(lane[3].z>23)for(let k=0;k<4;k++){
    const car=lane[k];car.z=-11-7*k;car.speed=3;scope?.update('signals',car);
   }
  }
  w.elapsed=Math.round((w.elapsed+.1)*10)/10;
 }
 return {tick,stats,vehicles,counters};
}
export function percentile(values,fraction){
 const sorted=[...values].sort((a,b)=>a-b);
 return sorted[Math.ceil(sorted.length*fraction)-1]??null;
}
