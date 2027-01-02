// Deux copies de confiance, mêmes commandes. Chaque essai lance son propre
// processus afin d'inclure le CPU des workers et d'isoler les caches.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const params=process.argv.slice(2);
const priority=params[0]==='--prioritas';
if(priority)params.shift();
const transferOnly=priority&&params[0]==='--transfer';
if(transferOnly)params.shift();
const [before,after,count='3']=params;
if(!before||!after||!Number.isSafeInteger(+count)||+count<1)throw Error('Référence, candidat et nombre de paires requis');
const tool=fileURLToPath(new URL('./anima-mesure.mjs',import.meta.url));
const run=(root,mode,n,...flags)=>JSON.parse(execFileSync(process.execPath,[tool,resolve(root),mode,'240',String(n),'--parallel',...flags],{encoding:'utf8'}));
const quantile=(arr,q)=>arr.slice().sort((a,b)=>a-b)[Math.ceil(arr.length*q)-1];
const total=xs=>xs.reduce((a,b)=>a+b,0);
const round=v=>Math.round(v*1000)/1000;
const samples={avant:[],apres:[]};
let start,end;
function record(b){
 assert.equal(b.humans,240);assert.equal(b.elapsed,40);
 assert.equal(b.control.count,2400);assert.equal(b.fallbacks,0);
 assert.equal(b.routes.error,null);
 assert.ok(b.rows.every(r=>r.pending===30&&r.active>0));
 assert.deepEqual(b.start,start??=b.start);assert.deepEqual(b.end,end??=b.end);
 const series=k=>b.rows.map(r=>r[k]);
 const blocks=series('block');
 return {echange:b.exchange,superpositions:b.overlap,coincidences:b.samePlace,souvenirsOctets:b.memoryBytes,monde:b.worldHash,joueur:b.actorHash,conflits:b.conflicts,
  pics:{commande:b.rows.findIndex(r=>r.drivePeak===b.control.max)+1,segment:blocks.indexOf(Math.max(...blocks))+1},
  mesures:Object.fromEntries(Object.entries({
   chargement:b.loadMs,initialisation:b.setupMs,commandeP95:b.control.p95,commandeP99:b.control.p99,
   commandeMax:b.control.max,commandesHorsBudget:b.control.over,envoiP95:quantile(series('send'),.95),
   applicationP95:quantile(series('apply'),.95),segmentP95:quantile(blocks,.95),
   segmentMax:Math.max(...blocks),segmentsHorsBudget:blocks.filter(t=>t>1000/60).length,
   calculVilleP95:quantile(series('compute'),.95),calculVilleMax:Math.max(...series('compute')),
   cpuPrincipal:total(series('thread')),cpuProcessus:b.cpuMs,duree:total(series('wall')),
   rssMio:b.rss/1048576,tasMio:b.heapUsed/1048576
  }).map(([k,v])=>[k,round(v)])),routes:b.routes};
}
for(let n=0;n<+count;n++)for(const key of n%2?['apres','avant']:['avant','apres']){
 const row=record(run(key==='avant'?before:after,'deliberatio',80,...(transferOnly?['--transfer']:[])));
 samples[key].push(row);
}
const trace=run(before,'trace',16).checkpoints;
assert.equal(trace.length,16);
assert.deepEqual(run(after,'trace',16).checkpoints.map(x=>x.hash),trace.map(x=>x.hash),'Divergence à ordonnancement commun');
const distinct=key=>new Set(samples[key].map(r=>r.monde)).size;
assert.equal(distinct('apres'),1,'Simulation parallèle non reproductible');
let transfert;
if(priority){
 const reference=samples.avant[0];
 transfert=transferOnly?samples.apres[0]:record(run(after,'deliberatio',80,'--transfer'));
 for(const row of [...samples.avant,...samples.apres,transfert]){
  assert.equal(row.monde,reference.monde,'Monde divergent');
  assert.equal(row.joueur,reference.joueur,'Joueur divergent');
 }
 for(const row of samples.apres)assert.equal(row.echange.sharedSteps,transferOnly?0:80);
 assert.equal(transfert.echange.sharedSteps,0);
}
const median=key=>Object.fromEntries(Object.keys(samples[key][0].mesures).map(k=>
 [k,quantile(samples[key].map(x=>x.mesures[k]),.5)]));
console.log(JSON.stringify({node:process.version,transfert,commande:'npm run levitas:'+(priority?'prioritas':'tempus')+' -- '+(transferOnly?'--transfer ':'')+'../reference ../arkhe-origins '+count,
 protocole:'Graine 427, ANIMA, 240 humains, 80 pas de 0,5 s, 2 400 commandes a34, deux workers, sans rendu. Temps en ms, mémoire finale en Mio. P95 par essai et médianes par version.',
 depart:start,arrivee:end,traceCommune:trace.at(-1).hash,etatsDistincts:[distinct('avant'),distinct('apres')],
 medianes:{avant:median('avant'),apres:median('apres')},essais:samples},null,2));
