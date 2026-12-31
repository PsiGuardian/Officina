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
const scala=process.argv.includes('--multitudo');
const paired=process.argv.includes('--pair');
const usePotential=paired||process.argv.includes('--potentia');
if(usePotential&&!scala)throw Error('POTENTIA requiert --multitudo');
const {potentialSnapshot}=usePotential?await load('potentia'):{};
const warmup=Number(process.argv.find(arg=>arg.startsWith('--warmup='))?.split('=')[1]??0);
if(!Number.isSafeInteger(warmup)||warmup<0||warmup&&!scala)throw Error('Préchauffage réservé à MULTITUDO');
const cpu=()=>{const t=process.cpuUsage();return (t.user+t.system)/1000};
if(scala)metria.setClock(cpu);
const reports=[];
const sizes=(process.argv[4]||'24,100').split(',').map(Number),steps=Number(process.argv[5]||60);
if(!Number.isSafeInteger(steps)||steps<0||sizes.some(n=>!Number.isSafeInteger(n)||n<2))throw Error('Effectifs ou durée invalides');
for(const population of sizes)for(const potential of paired?[false,true]:[usePotential]){
 console.error('Création',population);
 const start=now(),w=createWorld({civ:'medieval',seed:427,population:population+population%2,animals:40,regional:true,habitableHomes:false,marineAcoustics:true});
 ensureFatum(w,{fresh:true,requested:population});ensureHabitare(w,fatumHouseholds(w));initializeViator(w);ensureCommunicatio(w);ensureMobilitas(w);ensureHabitat(w);ensureFootball(w);installHousehold(w,clearPosition,waterDepth,supportSurface);reconcileHabitare(w);installCite(w);if(!w.construction?.estate)planEstate(w);
 const setupMs=now()-start,humans=w.agents.filter(a=>a.species==='human'),housed=humans.filter(a=>a.habitareAddress).length;
 console.error({setupMs,humans:humans.length,housed,homes:w.habitare.homes.length});
 const trace=[],visits=new Map();
 // Fixed headless camera, conservative 160 m visibility, no simulated possession.
 const observer=potential?{x:0,z:0}:null;
 const targets=scala?new Map(w.resources.map(r=>[r.id,r])):null;
 const meter=scala?{measure:metria.measure,world(){
  const m=metria.world();let actor,started,prior;
  return {...m,beginAgent(a){
   m.beginAgent(a);actor=a;prior=a.action;started=cpu();
  },endAgent(){
   const ms=cpu()-started;
   m.endAgent();
   const action=actor.action??prior,key=action?.id??'—';
   const target=targets.get(action?.target??action?.catalogObject);
   const name=JSON.stringify([actor.species,key,target?.kind??null,target?.catalogPlacement?.model??null]);
   let rec=visits.get(name);
   if(!rec){rec={species:actor.species,action:key,kind:target?.kind,model:target?.catalogPlacement?.model,count:0,cpuMs:0};visits.set(name,rec)}
   rec.count++;rec.cpuMs+=ms;

  }};
 }}:metria;
 function tick(){
  const prior=scala?metria.snapshot():null;
  const visibility=potential?new Set(w.agents.filter(a=>Math.hypot(a.x,a.z)<=160).map(a=>a.id)):null;
  const tCPU=scala?cpu():0;
  const t=now();metria.measure('simulation',()=>advanceLogicalInterval(w,.5,{meter,observer,visibility}));
  const sim=now()-t;
  for(let i=0;i<30;i++)metria.measure('drive',()=>driveStep(w,1/60,{}));
  if(scala){
   const cpuMs=cpu()-tCPU;
   const actions={},digest=createHash('sha256');
   for(const a of w.agents){
    const id=a.action?.id??'—';actions[id]=(actions[id]??0)+1;
    digest.update(JSON.stringify([a.id,a.x,a.z,a.action]));
   }
   const groups=metria.snapshot(),counts={};
   for(const name of ['actorDecision','collisionQuery','routePlanning']){
    counts[name]=(groups[name]?.count??0)-(prior[name]?.count??0);
   }
   trace.push({...(potential?{potential:potentialSnapshot(w)}:{}),elapsed:w.elapsed,cpuMs,counts,actions,digest:digest.digest('hex')});
   console.error('Pas',w.elapsed,cpuMs,trace.at(-1).potential?.reused??'');
  }
  return sim;
 }
 metria.enable(true);for(let i=0;!scala&&i<(steps===1?0:Math.min(steps,6));i++)tick();
 for(let i=0;i<warmup;i++)tick();
 if(process.argv.includes('--cross')){
  if(!scala||paired||sizes.length!==1||!warmup||!steps)throw Error('Rejeu croisé avec une population et un préchauffage MULTITUDO requis');
  const {crossCheck}=await import('./potentia-cross.mjs');
  const trial=crossCheck(w,{serialize,deserialize,advanceLogicalInterval,driveStep,metria},steps);
  reports.push({...trial,population,warmup});continue;
 }
 const startup=trace.splice(0);visits.clear();
 metria.reset();const begin=now(),ticks=Array.from({length:steps},tick);
 const wallMs=now()-begin,measuredMs=scala?trace.reduce((n,t)=>n+t.cpuMs,0):wallMs,groups=metria.snapshot(),ranking=rankMetria(groups,measuredMs);
 const snapshot=serialize(w),state=createHash('sha256').update(snapshot).digest('hex');
 const restored=deserialize(snapshot);
 if(restored.agents.length!==w.agents.length||restored.habitare.homes.length!==w.habitare.homes.length)throw Error('Effectifs modifiés à la reprise');
 console.error('Relecture OK',Buffer.byteLength(snapshot));
 const report={schema:3,...(potential?{observer,visibleRadius:160}:{}),...(scala?{warmup,startup,visits:[...visits.values()].sort((a,b)=>b.cpuMs-a.cpuMs),trace,wallMs,clock:"process.cpuUsage",simSeconds:steps*.5}:{}),steps,homes:w.habitare.homes.length,saveBytes:Buffer.byteLength(snapshot),settings:{mode:'CPU',population,animals:40,seed:427,targetFps:60},agents:w.agents.length,humans:humans.length,housed,setupMs,state,ticks,profile:{measuredMs,binsMs:TIME_BINS,groups,ranking},samples:[]};
 if(potential){
  const {forecastScene}=await load('potentia-view');
  report.forecast=forecastScene(w);
 }
 if(paired){
  report.label=potential?'INDETERMINATIO · hors champ':'Témoin · contrôle natif';
  if(potential){
   const ref=reports.at(-1);
   const other=[...ref.startup,...ref.trace];
   if(ref.state!==state||[...startup,...trace].some((t,i)=>t.digest!==other[i].digest||t.counts.actorDecision!==other[i].counts.actorDecision))
    throw Error('Divergence causale '+population);
  }
 }
 reports.push(report);
 const sorted=ticks.slice().sort((a,b)=>a-b);
 if(steps)console.log(population,w.agents.length,setupMs,measuredMs,sorted[Math.ceil(steps*.5)-1],sorted[Math.ceil(steps*.95)-1],sorted.at(-1),state);
 if(steps)console.log(Object.entries(groups).sort((a,b)=>b[1].totalMs-a[1].totalMs).slice(0,14).map(([k,v])=>[k,v.count,Math.round(v.totalMs)]));
}
writeFileSync(process.argv[3]||'atlas-cost.json',JSON.stringify({reports}));
