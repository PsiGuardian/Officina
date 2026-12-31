import {comparison} from './metria.mjs';
export function readScene(scene){
 const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.abs(p.x)<1e6&&Math.abs(p.z)<1e6;
 const poly=ps=>Array.isArray(ps)&&ps.length>0&&ps.length<=4096&&ps.every(finite);
 const speed=n=>Number.isFinite(n)&&n>=0&&n<=500;
 if(scene?.schema!=='potentia-view/1'||!Array.isArray(scene.rows)||!scene.rows.length||
    scene.rows.length>4096||!Number.isSafeInteger(scene.routes)||!scene.rows.every(r=>
     finite(r.anchor)&&speed(r.speed)&&Number.isFinite(r.seconds)&&r.seconds>0&&r.seconds<=120&&
     Array.isArray(r.branches)&&r.branches.length>0&&r.branches.length<=8&&
     r.branches.every(b=>poly(b.points)&&Number.isFinite(b.weight))&&
     (!r.encounter||speed(r.encounter.speed)&&poly(r.encounter.points))))
  throw Error('Projection POTENTIA invalide');
 return scene;
}
const fmt=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2});
const $=id=>document.getElementById(id);
export function summary(row){
 const all=[row.before,row.after,row.reverseAfter,row.reverseBefore];
 return [row.population,row.before.collisions,row.after.collisions,(row.before.cpuMs+row.reverseBefore.cpuMs)/2,
  (row.after.cpuMs+row.reverseAfter.cpuMs)/2,all.every(r=>r.state===row.before.state&&r.ticks.length===row.before.ticks.length&&
   r.ticks.every((t,i)=>t.digest===row.before.ticks[i].digest))];
}
function draw(row){
 const map=$('map'),t=Number($('horizon').value);
 map.replaceChildren();
 $('time').textContent=fmt(t)+' s';
 function svg(name,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  map.append(el);return el;
 }
 const pts=row.branches.flatMap(b=>b.points).concat(row.encounter?.points??[]);
 const axis=k=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))];
 const [l,r]=axis('x'),[u,d]=axis('z'),scale=Math.min(770/Math.max(1,r-l),290/Math.max(1,d-u));
 const x=p=>425+scale*(p.x-(l+r)/2),z=p=>182+scale*(p.z-(u+d)/2);
 const unit=10**Math.floor(Math.log10(130/scale));
 for(let k=425;k<850;k+=unit*scale)for(const i of [k,850-k])svg('line',{x1:i,x2:i,y1:0,y2:365,stroke:'#193335'});
 for(let k=182;k<365;k+=unit*scale)for(const i of [k,364-k])svg('line',{y1:i,y2:i,x1:0,x2:850,stroke:'#193335'});
 function route(points,color,speed){
  const attrs={points:points.map(p=>x(p)+','+z(p)).join(' '),fill:'none',stroke:color,'stroke-linejoin':'round'};
  svg('polyline',{...attrs,opacity:.35,'stroke-width':2,'stroke-dasharray':'4 6'});
  const length=t*speed*scale;
  const line=svg('polyline',{...attrs,'stroke-width':4,'stroke-dasharray':length+' 100000'});
  const end=line.getPointAtLength(Math.min(length,line.getTotalLength()));
  svg('circle',{cx:end.x,cy:end.y,r:5,fill:color});
 }
 if(row.encounter)route(row.encounter.points,'#aab8ff',row.encounter.speed);
 for(const b of [...row.branches].reverse())route(b.points,b.selected?'#ffda8f':'#8edfc9',row.speed);
 svg('circle',{cx:x(row.anchor),cy:z(row.anchor),r:7,stroke:'white','stroke-width':3,fill:'#091619'});
 const tag=row.cohort&&Number.isFinite(row.cohort.reviewAt)?row.cohort.kind+' · revue à '+fmt(row.cohort.reviewAt)+' s · ':'';
 $('info').textContent=tag+row.action+' · '+fmt(row.speed)+' m/s · portée maximale '+fmt(row.speed*t)+' m · grille '+fmt(unit)+' m';
 const v=row.needsAtReview;
 if(v&&[v.at,v.faim,v.soif].every(Number.isFinite))$('info').textContent+=' · prévision à '+fmt(v.at)+' s · faim '+fmt(v.faim)+' · soif '+fmt(v.soif);
 $('contact').textContent=row.encounter&&row.encounter.seconds<=t?'Proximité prévue avec '+row.encounter.id+' à '+fmt(row.encounter.seconds)+' s sur le scénario affiché.':'Aucune proximité signalée sur cet intervalle.';
 $('detail').textContent='Poids indicatifs à '+row.seconds+' s, sans tirage dans le jeu · '+row.branches.map((b,i)=>(b.selected?'Trajet prévu':'Variante '+i)+' '+fmt(100*b.weight)+' %').join(' · ');
}
export function cohortSummary({population,before,after}){
 const cpu=r=>r.ticks.reduce((n,t)=>n+t.ms,0);
 const delta=k=>before[k]?100*(1-after[k]/before[k]):0;
 const same=before.decisions===after.decisions&&before.ticks.length===after.ticks.length&&
  before.ticks.every((t,i)=>t.digest&&t.digest===after.ticks[i].digest);
 return [population,cpu(before),cpu(after),delta('collisions'),delta('segments'),same];
}
const names={
 activationIndex:'Activation spatiale',calendarDispatch:'Dépilage des échéances',eventGate:'Contrôle des événements',
 eventReview:'Révision déclenchée',eventLinks:'Liens et départs',teachingSearch:'Recherche d’élèves',
 vitalStep:'Besoins, santé et respiration',workClock:'Durées des activités',walkAdmission:'Admission de la marche',
 traversalStep:'Franchissement',agentIndex:'Mise à jour spatiale',actorDecision:'Décisions autonomes',
 collisionQuery:'Requêtes de collision complètes',routePlanning:'Sondes de trajet',pedestrianRecovery:'Récupération des piétons',
 constructionStep:'Chantiers',familyCycle:'Cycle familial',domesticCycle:'Logements et soins',
 thermalCycle:'Thermique, fumée, ustensiles et séchage',fieldProduction:'Cultures et froid alimentaire',
 society:'Société',settlement:'Habitat et production',history:'Historique',rescue:'Secours',resources:'Ressources',
 aquatic:'Écologie',agents:'Phase des agents',deaths:'Décès'
};
export function eventCosts(trial,mode='all',index=0,warmup=1){
 const ticks=mode==='tick'?[trial.ticks[index]]:mode==='warm'?trial.ticks.slice(warmup):mode==='cold'?trial.ticks.slice(0,warmup):trial.ticks;
 const total=ticks.reduce((n,t)=>n+t.ms,0);
 const rows=Object.entries(names).map(([key,title])=>{
  let count=0,ms=0;
  for(const t of ticks){const entry=t.costs[key];if(entry){count+=entry.count;ms+=entry.ms}}
  return {key,title,count,ms};
 }).filter(r=>r.count).sort((a,b)=>b.ms-a.ms);
 return {total,rows};
}
export function selectionSummary(row){
 const [population,before,after,,,same]=cohortSummary(row);
 const decisions=r=>r.ticks.reduce((n,t)=>n+(t.costs.actorDecision?.ms??0),0);
 return [population,before,after,decisions(row.before),decisions(row.after),same];
}
export function continuousSummary(row,warmup,habitatio=false){
 const sum=(trial,key)=>trial.ticks.slice(warmup).reduce((n,t)=>n+(key?t.costs[key]?.ms??0:t.ms),0);
 const pair=key=>[sum(row.before,key),sum(row.after,key)];
 const peaks=[row.before,row.after].map(r=>Math.max(...r.ticks.slice(warmup).map(t=>t.ms)));
 const detail=habitatio?['settlement','familyCycle','fieldProduction']:['collisionQuery','walkAdmission','traversalStep'];
 return [row.population,...pair(),...peaks,...detail.flatMap(pair),cohortSummary(row)[5]];
}
export function settlementPeak(trial,warmup,key='settlement'){
 let index=warmup;
 for(let i=warmup+1;i<trial.ticks.length;i++){
  if(trial.ticks[i].costs[key].ms>trial.ticks[index].costs[key].ms)index=i;
 }
 return {index,ms:trial.ticks[index].costs[key].ms};
}
export function contactSummary(row,warmup){
 const totals=continuousSummary(row,warmup);
 const count=trial=>trial.ticks.slice(warmup).reduce((n,t)=>n+t.costs.collisionQuery.count,0);
 const first=count(row.before),last=count(row.after);
 return [...totals.slice(0,5),first,last,first?100*(1-last/first):0,...totals.slice(5,9),totals.at(-1)];
}
async function start(){
 const [fields,bench,atlas,autonomy,cross,ind,lanes,cohorts]=await Promise.all(['fields','potentia','potentia-atlas','potentia-autonomy','potentia-cross','indeterminatio','indeterminatio-lanes','continuitas'].map(async name=>{
  const response=await fetch('./'+name+'.json');if(!response.ok)throw Error('Rapport indisponible · '+name);
  return response.json();
 }));
 function tableRow(id,values){
  const tr=document.createElement('tr');
  for(const n of values){
   const td=document.createElement('td');td.textContent=typeof n==='boolean'?n?'Oui':'Non':fmt(n);tr.append(td);
  }
  $(id).append(tr);
 }
 cohorts.rows.forEach((row,i)=>{
  tableRow('cohortRows',contactSummary(row,cohorts.warmup));
  $('population').append(new Option(fmt(row.population),i));
 });
 $('population').value=0;$('instant').max=cohorts.steps;$('instant').value=1;
 function showCohorts(){
  const row=cohorts.rows[Number($('population').value)],n=Number($('instant').value);
  const before=settlementPeak(row.before,cohorts.warmup,'collisionQuery'),after=settlementPeak(row.after,cohorts.warmup,'collisionQuery');
  const atPeak=row.after.ticks[before.index].costs.collisionQuery.ms;
  $('peak').textContent='Requêtes complètes au pas '+(before.index+1)+' · '+fmt(before.ms)+' → '+fmt(atPeak)+
   ' ms CPU. Nouveau maximum de la phase au pas '+(after.index+1)+' · '+fmt(after.ms)+' ms.';
  const tick=row.after.ticks[n-1],stats=tick.field.contactus;
  const q=tick.field.continuitas;
  $('continuity').textContent=fmt(q.routes)+' trajets partagés · '+fmt(q.legs)+' segments repris · '+fmt(q.extensions)+' prolongations · '+fmt(q.borrowed)+' emprunts · '+fmt(q.fast)+' consultations directes · '+fmt(q.detours)+' détours dont '+fmt(q.short)+' trop courts et '+fmt(q.optimal)+' arrêtés à l’optimum · '+fmt(q.pruned)+' visites évitées';
  const persistent=tick.field.persistentia;
  $('persistent').textContent=fmt(persistent.retained)+' mailles réutilisées · '+fmt(persistent.changed)+
   ' mises à jour locales · '+fmt(persistent.blocked)+' blocages confirmés · dont '+
   fmt(persistent.sharedBlocks)+' entre habitants et '+fmt(persistent.cores)+' par inclusion géométrique · '+
   fmt(persistent.evicted)+' évictions';
  const initial=row.before.ticks[n-1].costs.collisionQuery.count;
  $('certificates').textContent=fmt(initial)+' → '+fmt(tick.costs.collisionQuery.count)+' requêtes complètes · '+
   fmt(stats.built)+' certificats construits · '+fmt(stats.shared)+' consultations par un autre habitant · '+
   fmt(stats.clear)+' passages libres confirmés · '+fmt(stats.detours)+' détours sans seconde tentative directe · '+
   fmt(stats.invalidated)+' invalidations du décor';
  const c=tick.field.cohorts;
  const tr=row.after.ticks[n-1].field.transitus;
  $('corridors').textContent=fmt(tr.built)+' corridors construits · '+fmt(tr.hits)+' réutilisations · '+
   fmt(tr.collisions)+' consultations pour les collisions · '+fmt(tr.crossings)+' pour les franchissements';
  const selection=row.after.ticks[n-1].field.selection;
  $('selection').textContent=fmt(selection.compiled)+' plans construits · '+fmt(selection.shared)+' réutilisations · '+
   fmt(selection.excluded)+' actions exclues par profil · '+fmt(selection.empty)+' sans destination · '+
   fmt(selection.privateSkipped)+' ressources privées écartées · '+fmt(selection.rejected)+' autres refus · '+
   fmt(selection.ranked)+' ressources classées · '+fmt(selection.reservationQueries)+' consultations des réservations';
  $('events').textContent=fmt(c.due)+' échéances · '+fmt(c.interrupts)+' interruptions · '+
   fmt(c.arrivals)+' inscriptions · '+fmt(c.departures)+' départs · '+fmt(c.repairs)+' vérifications complètes du registre · '+fmt(row.after.ticks[n-1].field.lessonPruned)+' recherches d’élèves évitées';
  const mode=$('windowCPU').value;
  const {total,rows}=eventCosts(row.after,mode,n-1,cohorts.warmup);
  const ref=eventCosts(row.before,mode,n-1,cohorts.warmup);
  const control=new Map(ref.rows.map(r=>[r.key,r.ms]));
  $('cpuTotal').textContent='CPU PERSISTENTIA '+fmt(ref.total)+' ms · CONTINUITAS '+fmt(total)+' ms';
  $('cpuRows').replaceChildren();
  for(const r of rows){
   const tr=document.createElement('tr');
   for(const v of [r.title,fmt(r.count),control.has(r.key)?fmt(control.get(r.key)):"—",fmt(r.ms),fmt(1000*r.ms/r.count),fmt(total?100*r.ms/total:0)]){
    const cell=document.createElement('td');cell.textContent=v;tr.append(cell);
   }
   $('cpuRows').append(tr);
  }
  $('priority').textContent=
   fmt(c.urgent+c.observed+c.active)+' sous CONTINUITAS · '+fmt(c.urgent)+' urgences · '+fmt(c.observed)+' observés · '+
   fmt(c.active)+' activités sensibles · '+fmt(c.proximity)+' voisins seuls';
  $('groups').replaceChildren();
  for(const [name,count] of Object.entries(c.groups)){
   const label=document.createElement('label'),bar=document.createElement('meter');
   label.textContent=name+' · '+fmt(count);bar.max=row.population;bar.value=count;
   label.append(bar);$('groups').append(label);
  }
  $('agenda').textContent=fmt(n*cohorts.dt)+' s · '+fmt(c.reviews)+' révisions · '+fmt(c.reused)+' reconductions · '+
   fmt(c.due)+' échéances atteintes · '+fmt(c.analytic)+' activités analytiques · '+fmt(c.sharedWalks)+' zones partagées · '+
   fmt(c.ruleHits)+' réutilisations de règles · prochaine revue '+(c.next==null?'—':fmt(c.next)+' s');
 }
 $('peakStep').onclick=()=>{
  const row=cohorts.rows[Number($('population').value)];
  $('instant').value=settlementPeak(row.before,cohorts.warmup,'collisionQuery').index+1;
  $('windowCPU').value='tick';showCohorts();
 };
 $('windowCPU').onchange=$('population').onchange=$('instant').oninput=showCohorts;showCohorts();
 for(const row of bench.rows)tableRow('results',summary(row));
 for(const {population,before,after} of autonomy.rows){
  const same=before.decisions===after.decisions&&before.ticks.every((t,i)=>t.digest===after.ticks[i].digest);
  tableRow('autonomy',[population,before.decisions,before.collisions,after.collisions,before.segments,after.segments,same]);
 }
 const lane=lanes.rows[0],values=summary(lane);
 const deferred=lane.after.ticks.reduce((n,t)=>n+t.field.deferred,0);
 $('lanes').textContent='Marche contrôlée à '+fmt(lanes.spacing)+' m d’écart initial · '+fmt(lane.population)+' personnes sur '+
  fmt(lanes.dt*lanes.steps)+' s · '+fmt(deferred)+' pas différés · collisions '+fmt(values[1])+' → '+fmt(values[2])+
  ' · CPU moyen '+fmt(values[3])+' → '+fmt(values[4])+' ms · '+(values[5]?'traces identiques':'divergence');
 const [control,trial]=ind.reports;
 const cmp=comparison(control,trial);
 const sum=k=>trial.trace.reduce((n,t)=>n+t.potential[k],0);
 $('ind').textContent=fmt(trial.settings.population)+' fondateurs · '+fmt(trial.simSeconds)+' s simulées · '+
  fmt(sum('deferred'))+' pas différés dont '+fmt(sum('continued'))+' prolongés · '+fmt(sum('recoveryReused'))+' contrôles réutilisés.';
 $('economies').textContent=cmp?.same?
  'Traces et sauvegarde identiques. Variation des collisions '+fmt(-cmp.collision)+' %, des segments '+fmt(-cmp.route)+' %, du temps CPU instrumenté '+fmt(-cmp.cpu)+' %.':
  'Comparaison non validée. Vérifier les traces.';
 $('tick').max=trial.trace.length;
 $('tick').oninput=()=>{
  const i=Number($('tick').value)-1,t=trial.trace[i],p=t.potential;
  $('pose').textContent=fmt(t.elapsed)+' s · '+fmt(p.deferred)+' pas différés · '+fmt(p.continued)+' prolongés · '+
   fmt(p.recoveryReused)+' contrôles réutilisés · collisions '+fmt(control.trace[i].counts.collisionQuery)+' → '+fmt(t.counts.collisionQuery);
 };
 $('tick').value=1;$('tick').oninput();
 const ticks=cross.reports[0].ticks;
 const total=k=>fmt(ticks.reduce((n,t)=>n+t[k],0)/1000);
 $('cross').textContent='Rejeu croisé après reprise · '+ticks.length+' pas · '+total('before')+' s CPU en contrôle natif et '+total('after')+' s CPU avec POTENTIA. Ordre alterné à chaque pas, sans chronométrage individuel des requêtes.';
 const b=atlas.reports[1];
 $('atlas').textContent='Ville complète · '+fmt(b.settings.population)+' fondateurs · '+fmt(b.simSeconds)+' s simulées · '+fmt(b.trace.reduce((s,t)=>s+t.potential.reused,0))+' réutilisations de zones libres.';
 const scenes={fixture:fields.fixture,live:fields,atlas:b.forecast};
 $('import').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   if(file.size>16*1024*1024)throw Error('Projection trop volumineuse');
   const scene=readScene(JSON.parse(await file.text()));
   if(!scenes.custom)$('source').append(new Option('Session importée','custom'));
   scenes.custom=scene;$('source').value='custom';load();
  }catch(err){$('message').textContent=err.message}
 };
 function load(){
  const scene=scenes[$('source').value];
  $('horizon').max=scene.rows[0].seconds;
  $('horizon').value=Math.min(Number($('horizon').value),scene.rows[0].seconds);
  $('message').textContent=scene===scenes.custom?'Session importée · '+scene.rows.length+' sujets':scene!==fields.fixture?'Extrait de '+scene.rows.length+' sujets sur '+fmt(scene.routes)+' itinéraires. Graine 427.':'Cas contrôlé de deux chemins vers la même place.';
  $('who').replaceChildren();
  scene.rows.forEach((row,i)=>$('who').append(new Option(row.name+' · '+row.action,i)));
  $('horizon').oninput=$('who').onchange=()=>draw(scene.rows[Number($('who').value)]);
  $('who').onchange();
 }
 $('source').onchange=load;load();
}
if(typeof document!=='undefined')start().catch(e=>{$('message').textContent=e.message});
