// Même initialisation urbaine que le banc HABITATIO, hors rendu.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,mode,size,frames]=process.argv.slice(2);
const load=name=>import(pathToFileURL(resolve(root,'src',name+'.js')));
if(['corps','integral','actif'].includes(mode)){
 const mixed=mode!=='corps',control=mode==='integral'?{detailed:true}:null;
 const {makeBody,bodyStep}=await load('anima-body');
 const bodies=Array.from({length:+size},(_,i)=>{
  const body=makeBody();
  body.trait=(i%21)/20;if(!mixed||i%12===0){body.focus.angle=i%180;body.focus.volume=mixed ? .4 :(i%9)/10;}
  return body;
 });
 function run(n){
  for(let j=0;j<n;j++)for(let i=0;i<bodies.length;i++)bodyStep(bodies[i],((i+j)%101)/100,.5,j%7===0,control);
 }
 run(40);global.gc?.();
 const start=process.cpuUsage();run(+frames);const cpu=process.cpuUsage(start);
 const hash=createHash('sha256').update(JSON.stringify(bodies)).digest('hex');
 console.log(JSON.stringify({bodies:bodies.length,frames:+frames,cpuMs:(cpu.user+cpu.system)/1000,hash}));
}else{
const {createWorld,installMarket}=await load('world');
const {advanceLogicalInterval}=await load('simulation-phases');
const {initializeViator,driveStep}=await load('viator');
const {ensureFatum,fatumHouseholds}=await load('fatum-model');
const {ensureLibertas,clearPosition,waterDepth,supportSurface}=await load('libertas');
const initializers=[];
for(const [file,fn] of [['communicatio-ui','ensureCommunicatio'],['mobilitas','ensureMobilitas'],['habitat','ensureHabitat'],['football','ensureFootball']])initializers.push((await load(file))[fn]);
const {ensureHabitare}=await load('habitare-model'),{installHousehold}=await load('household');
const {reconcileHabitare}=await load('habitare-world'),{installCite}=await load('cite-lots'),{planEstate}=await load('cite-construction');
const runtime=mode!=='avant'?await load('anima'):null;
const population=Number(size)-36;
if(population<2||population%2||population>10000||!Number.isInteger(+frames)||+frames<1)throw Error('Profil urbain invalide');
const start=performance.now();
const w=createWorld({civ:'medieval',seed:427,population,animals:0,regional:true,habitableHomes:false});
ensureFatum(w,{fresh:true,requested:population});
if(runtime)runtime.enableAnima(w);
ensureHabitare(w,fatumHouseholds(w));
if(Array.isArray(w.vehicles))ensureLibertas(w);else initializeViator(w);
for(const setup of initializers)setup(w);
installHousehold(w,clearPosition,waterDepth,supportSurface);
reconcileHabitare(w);installCite(w);installMarket(w);
if(!w.construction?.estate)planEstate(w);
const loadMs=performance.now()-start;
const humans=w.agents.filter(a=>a.species==='human'&&a.health>0);
if(mode==='deliberatio'){
 const {measure}=await import('./deliberatio.mjs');
 console.log(JSON.stringify({loadMs,...await measure(w,root,+frames,process.argv.includes('--parallel'),load)}));
}else{
// Même cliché initial pour les deux versions. Le débit du sol et le
// trait de chaque individu restent gérés par Origins.
if(mode==='crise'){
 const snapshot=readFileSync(0,'utf8'),core=await load('anima-body');
 for(const a of humans){
  const b=runtime.activateBody(w,a);
  Object.assign(b,core.upgradeBody(JSON.parse(snapshot)),{trait:a.anima.trait});
 }
 runtime.validateAnima(w);
}
// Diagnostic séparé pour que le coût du hachage et du profilage ne pollue pas la comparaison.
const trace=mode==='trace',checkpoints=[],meter=trace?(await load('metria')).metria:null;
// Distinguer le temps du fil de simulation, le processus et le temps
// écoulé. La trace complète est vérifiée dans des processus séparés.
const timing=mode==='adaptatio';
const thread=timing&&typeof process.threadCpuUsage==='function'?process.threadCpuUsage:null;
const cycles=timing?[]:undefined;
const samples=[],since=process.cpuUsage();
const hash=text=>createHash('sha256').update(text).digest('hex');
const top=m=>Object.fromEntries(['actorDecision','routePlanning','collisionQuery','decisionAction:lit','agents'].map(k=>{
 const r=m[k];return [k,r?{calls:r.count,ms:r.totalMs,maxMs:r.maxMs}:null];
}));
for(let i=0;i<+frames;i++){
 if(trace){meter.enable(true);meter.reset();}
 const cpu=timing?process.cpuUsage():null,local=thread?thread():null;
 const t=performance.now();advanceLogicalInterval(w,.5,trace?{meter}:undefined);driveStep(w,.1,{});samples.push(performance.now()-t);
 if(timing){
  const single=thread?thread(local):null,cost=process.cpuUsage(cpu);
  cycles.push({cpuMs:(cost.user+cost.system)/1000,threadMs:single?(single.user+single.system)/1000:null});
 }
 if(trace){
  const metrics=top(meter.snapshot());meter.enable(false);
  runtime.validateAnima(w);
  checkpoints.push({cycle:i+1,hash:hash(JSON.stringify(w)),metrics});
 }
}
const delta=process.cpuUsage(since),mem=process.memoryUsage();
const errors=runtime?runtime.balance(w):null;
if(runtime)runtime.validateAnima(w);
const raw=JSON.stringify(w);
const generalized=mode==='crise'?humans.filter(a=>a.anima?.body?.overlap>=3600).length:undefined;
const functional=mode==='organismus'||mode==='crise'?hash(JSON.stringify(humans.map(a=>
 [a.id,a.x,a.z,a.action,a.needs,a.health,a.anima?.tension,a.anima?.side,a.anima?.problem,a.anima?.shocks]))):undefined;
console.log(JSON.stringify({hash:hash(raw),functional,generalized,...(trace?{checkpoints}:{}),humans:humans.length,active:humans.filter(a=>a.action).length,observed:humans.filter(a=>a.anima).length,
 elapsed:w.elapsed,loadMs,cpuMs:(delta.user+delta.system)/1e3,maxMs:Math.max(...samples),heap:mem.heapUsed,rss:mem.rss,
 bytes:Buffer.byteLength(raw),balance:errors,stats:w.anima?.stats,cycles,samples}));
}
}
