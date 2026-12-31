import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const root=resolve(process.argv[2]||process.env.OFFICINA_ORIGINS||'../arkhe-origins');
const load=name=>import(pathToFileURL(resolve(root,'src',name+'.js')));
const {createWorld,serialize,deserialize}=await load('world'),{ensureFatum,fatumHouseholds}=await load('fatum-model'),{ensureHabitare}=await load('habitare-model'),
 {initializeViator,driveStep}=await load('viator'),{ensureCommunicatio}=await load('communicatio-ui'),{ensureMobilitas}=await load('mobilitas'),
 {ensureHabitat}=await load('habitat'),{ensureFootball}=await load('football'),{installHousehold}=await load('household'),
 {clearPosition,waterDepth,supportSurface}=await load('libertas'),{reconcileHabitare}=await load('habitare-world'),{installCite}=await load('cite-lots'),
 {planEstate}=await load('cite-construction'),{advanceLogicalInterval}=await load('simulation-phases'),{metria,rankMetria,TIME_BINS}=await load('metria');
const now=()=>performance.now();
const reports=[];
const sizes=(process.argv[4]||'24,100').split(',').map(Number),steps=Number(process.argv[5]||60);
if(!Number.isSafeInteger(steps)||steps<0||sizes.some(n=>!Number.isSafeInteger(n)||n<2))throw Error('Effectifs ou durée invalides');
for(const population of sizes){
 console.error('Création',population);
 const start=now(),w=createWorld({civ:'medieval',seed:427,population:population+population%2,animals:40,regional:true,habitableHomes:false,marineAcoustics:true});
 ensureFatum(w,{fresh:true,requested:population});ensureHabitare(w,fatumHouseholds(w));initializeViator(w);ensureCommunicatio(w);ensureMobilitas(w);ensureHabitat(w);ensureFootball(w);installHousehold(w,clearPosition,waterDepth,supportSurface);reconcileHabitare(w);installCite(w);if(!w.construction?.estate)planEstate(w);
 const setupMs=now()-start,humans=w.agents.filter(a=>a.species==='human'),housed=humans.filter(a=>a.habitareAddress).length;
 console.error({setupMs,humans:humans.length,housed,homes:w.habitare.homes.length});
 function tick(){
  const t=now();metria.measure('simulation',()=>advanceLogicalInterval(w,.5,{meter:metria}));
  const sim=now()-t;
  for(let i=0;i<30;i++)metria.measure('drive',()=>driveStep(w,1/60,{}));
  return sim;
 }
 metria.enable(true);for(let i=0;i<(steps===1?0:Math.min(steps,6));i++)tick();
 metria.reset();const begin=now(),ticks=Array.from({length:steps},tick);
 const measuredMs=now()-begin,groups=metria.snapshot(),ranking=rankMetria(groups,measuredMs);
 const snapshot=serialize(w),state=createHash('sha256').update(snapshot).digest('hex');
 const restored=deserialize(snapshot);
 if(restored.agents.length!==w.agents.length||restored.habitare.homes.length!==w.habitare.homes.length)throw Error('Effectifs modifiés à la reprise');
 console.error('Relecture OK',Buffer.byteLength(snapshot));
 const report={schema:3,steps,homes:w.habitare.homes.length,saveBytes:Buffer.byteLength(snapshot),settings:{mode:'CPU',population,animals:40,seed:427,targetFps:60},agents:w.agents.length,humans:humans.length,housed,setupMs,state,ticks,profile:{measuredMs,binsMs:TIME_BINS,groups,ranking},samples:[]};
 reports.push(report);
 const sorted=ticks.slice().sort((a,b)=>a-b);
 if(steps)console.log(population,w.agents.length,setupMs,measuredMs,sorted[Math.ceil(steps*.5)-1],sorted[Math.ceil(steps*.95)-1],sorted.at(-1),state);
 if(steps)console.log(Object.entries(groups).sort((a,b)=>b[1].totalMs-a[1].totalMs).slice(0,14).map(([k,v])=>[k,v.count,Math.round(v.totalMs)]));
}
writeFileSync(process.argv[3]||'atlas-cost.json',JSON.stringify({reports}));
