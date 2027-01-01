// Explicit headless integration with the installed game, never served to a browser.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {percentile} from '../signal-load.mjs';
export async function rivageFixture(dir,population=96,generations=false){
 const manifest=await readFile(resolve(dir,'SHA256SUMS'),'utf8');
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const urls=await Promise.all(['world','fatum-model','habitare-model','cite-lots','viator','rivage-plan','urbis-traffic','road-layout','libertas','local-atlas','habitare-world','household'].map(async name=>{
  const relative='src/'+name+'.js',path=resolve(dir,relative);
  assert.ok(manifest.split('\n').includes(digest(await readFile(path))+'  '+relative),relative);
  return pathToFileURL(path);
 }));
 // WORLD initializes LIFE before the optional adapters access the cycle.
 const entry=await import(urls[0]);
 const modules=[entry,...await Promise.all(urls.slice(1).map(url=>import(url)))];
 const [world,fatum,homes,cite,viator,plans,traffic,roads,drive,atlas,residential,household]=modules;
 const w=world.createWorld({civ:'medieval',seed:427,population,animals:0,regional:true});
 fatum.ensureFatum(w,{fresh:true,requested:population,generations});
 homes.ensureHabitare(w,fatum.fatumHouseholds(w));
 viator.initializeViator(w);
 household.installHousehold(w,drive.clearPosition,drive.waterDepth,drive.supportSurface);
 residential.reconcileHabitare(w);cite.installCite(w);
 return {w,world,viator,plans,traffic,roads,drive,atlas,manifestHash:digest(manifest)};
}
export async function cityRun(dir){
 const {w,world,viator,plans,traffic,roads,drive,atlas,manifestHash}=await rivageFixture(dir);
 const driver=w.agents.find(a=>a.species==='human'&&a.age>=18&&!a.vehicle);
 const car=w.vehicles.find(v=>atlas.roadParkingAt(v)?.id==='town-east-parking');car.driver=driver.id;
 Object.assign(driver,{vehicle:car.id,roadSeat:0,x:car.x,z:car.z});
 for(const key in driver.needs)driver.needs[key]=1;
 w.elapsed=15;
 assert.ok(drive.requestRoadDestination(w,car,driver,'town-east'));
 const junctions=traffic.urbanJunctions(plans.rivagePlan(w),w.civ,roads.ROAD,roads.ROAD_HALF);
 assert.ok(junctions.length&&w.vehicles.length);
 const durations=[],driving=[];
 let moving=0;
 for(let i=0;i<120;i++){
  const start=performance.now();
  world.step(w,.1);
  const mid=performance.now();
  viator.driveStep(w,.1);
  const end=performance.now();
  durations.push(end-start);driving.push(end-mid);
  moving=Math.max(moving,w.vehicles.filter(v=>Math.abs(v.speed)>.01).length);
 }
 assert.ok(moving>0);
 assert.ok(w.vehicles.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.z)));
 return {manifest:manifestHash,steps:durations.length,seconds:12,agents:w.agents.length,vehicles:w.vehicles.length,
  movingPeak:moving,junctions:junctions.length,p50:percentile(durations,.5),p95:percentile(durations,.95),
  driveP95:percentile(driving,.95),gpuMs:null};
}
