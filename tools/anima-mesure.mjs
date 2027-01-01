// Même initialisation urbaine que le banc HABITATIO, hors rendu.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,mode,size,frames]=process.argv.slice(2);
const load=name=>import(pathToFileURL(resolve(root,'src',name+'.js')));
const {createWorld,installMarket}=await load('world');
const {advanceLogicalInterval}=await load('simulation-phases');
const {initializeViator,driveStep}=await load('viator');
const {ensureFatum,fatumHouseholds}=await load('fatum-model');
const {ensureLibertas,clearPosition,waterDepth,supportSurface}=await load('libertas');
const initializers=[];
for(const [file,fn] of [['communicatio-ui','ensureCommunicatio'],['mobilitas','ensureMobilitas'],['habitat','ensureHabitat'],['football','ensureFootball']])initializers.push((await load(file))[fn]);
const {ensureHabitare}=await load('habitare-model'),{installHousehold}=await load('household');
const {reconcileHabitare}=await load('habitare-world'),{installCite}=await load('cite-lots'),{planEstate}=await load('cite-construction');
const runtime=mode==='apres'?await load('anima'):null;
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
const samples=[],since=process.cpuUsage();
for(let i=0;i<+frames;i++){
 const t=performance.now();advanceLogicalInterval(w,.5);driveStep(w,.1,{});samples.push(performance.now()-t);
}
const delta=process.cpuUsage(since),mem=process.memoryUsage();
const errors=runtime?runtime.balance(w):null;
if(runtime)runtime.validateAnima(w);
console.log(JSON.stringify({humans:humans.length,active:humans.filter(a=>a.action).length,observed:humans.filter(a=>a.anima).length,
 elapsed:w.elapsed,loadMs,cpuMs:(delta.user+delta.system)/1e3,maxMs:Math.max(...samples),heap:mem.heapUsed,rss:mem.rss,
 bytes:Buffer.byteLength(JSON.stringify(w)),balance:errors,stats:w.anima?.stats,samples}));
