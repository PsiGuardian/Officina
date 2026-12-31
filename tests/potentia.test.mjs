import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {summary} from '../potentia.mjs';
import {comparison} from '../metria.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)));
test('POT-14 · exemples explicites et projections natives à portée bornée',()=>{
 const data=read('fields');
 assert.equal(data.fixture.rows[0].branches.length,2);
 assert.ok(data.fixture.rows[0].encounter);
 assert.equal(data.rows.length,120);
 for(const row of [...data.rows,...data.fixture.rows,...read('potentia-atlas').reports[1].forecast.rows]){
  assert.ok(row.branches[0].selected);
  if(row.encounter)assert.ok(Number.isFinite(row.encounter.speed));
  assert.ok(Math.abs(row.branches.reduce((s,b)=>s+b.weight,0)-1)<1e-8);
  for(const branch of row.branches){
   assert.deepEqual(branch.points[0],row.anchor);
   assert.ok(branch.metres<=row.speed*row.seconds+1e-7);
  }
 }
});
test('POT-15 · les deux ordres conservent les positions et le monde',()=>{
 const {rows}=read('potentia');
 assert.deepEqual(rows.map(r=>r.population),[2400,5000,10000]);
 for(const row of rows){
  assert.ok(summary(row).at(-1));
  assert.ok(row.after.collisions<row.before.collisions);
  assert.equal(row.after.collisions,row.reverseAfter.collisions);
  assert.equal(row.before.collisions,row.reverseBefore.collisions);
  assert.equal(row.after.ticks.length,6);
 }
});
test('POT-15 · monde de départ, chaque choix et chaque sauvegarde sont comparés',()=>{
 const {rows}=read('potentia-autonomy');
 assert.deepEqual(rows.map(r=>r.population),[2400,5000,10000]);
 for(const {before,after} of rows){
  assert.ok(before.decisions>0);
  assert.equal(before.decisions,after.decisions);
  assert.equal(after.ticks.length,3);
  before.ticks.forEach((t,i)=>{
   assert.equal(t.digest,after.ticks[i].digest);
   assert.deepEqual(t.actions,after.ticks[i].actions);
  });
 }
});
test('POT-15 · ATLAS, toutes les fenêtres et la sauvegarde correspondent',()=>{
 const [a,b]=read('potentia-atlas').reports;
 const c=comparison(a,b);
 assert.ok(c.same&&c.collision>0&&c.route>0);
 assert.equal(b.agents,2476);
 assert.equal(b.warmup,3);assert.equal(b.steps,24);
 const ref=[...a.startup,...a.trace];
 for(const [i,t] of [...b.startup,...b.trace].entries()){
  assert.equal(t.counts.actorDecision,ref[i].counts.actorDecision);
  assert.deepEqual(t.actions,ref[i].actions);
  const p=t.potential;
  assert.equal(p.eligible,p.native+p.certified+p.reused);
  assert.equal(Object.values(p.levels).reduce((a,b)=>a+b),b.agents);
 }
});
import {readScene} from '../potentia.mjs';
test('POT-14 · contrôle des trajectoires importées sans substitution du monde',()=>{
 const scene={...read('potentia-atlas').reports[1].forecast,schema:'potentia-view/1'};
 assert.equal(readScene(scene),scene);
 assert.throws(()=>readScene({...scene,rows:[]}));
 scene.rows[0].branches[0].points[0].x=NaN;
 assert.throws(()=>readScene(scene));
});
test('POT-15 · rejeu croisé sans instrumentation par requête',()=>{
 const [run]=read('potentia-cross').reports;
 assert.equal(run.agents,2476);
 assert.equal(run.ticks.length,24);
 run.ticks.forEach((t,i)=>{
  assert.equal(t.elapsed,2+i*.5);
  assert.match(t.digest,/^[0-9a-f]{64}$/);
  assert.ok(t.before>0&&t.after>0);
 });
});
test('IND · conservation des traces, décisions, contrôles et sauvegarde ATLAS',()=>{
 const [ref,r]=read('indeterminatio').reports;
 const diff=comparison(ref,r);
 assert.ok(diff.same&&diff.collision>0&&diff.route>0);
 assert.equal(r.steps,24);assert.equal(r.settings.population,2400);
 const total=k=>r.trace.reduce((n,t)=>n+t.potential[k],0);
 assert.ok(total('deferred')>0&&total('continued')>0&&total('recoveryReused')>0);
 const control=[...ref.startup,...ref.trace];
 for(const [i,t] of [...r.startup,...r.trace].entries()){
  const p=t.potential;
  assert.equal(t.counts.actorDecision,control[i].counts.actorDecision);
  assert.deepEqual(t.actions,control[i].actions);
  assert.ok(p.continued<=p.deferred&&p.materialized<=p.deferred);
  assert.ok(p.deferred<=p.certified+p.reused);
 }
});
test('IND · marche espacée, deux ordres de passage et positions identiques',()=>{
 const {spacing,rows:[lane]}=read('indeterminatio-lanes');
 assert.equal(spacing,12);assert.equal(lane.population,2400);
 assert.ok(summary(lane)[5]);
 assert.ok(lane.after.collisions<lane.before.collisions);
 assert.ok(lane.after.ticks.some(t=>t.field.continued>0));
});
import {cohortSummary} from '../potentia.mjs';
test('COH-14/15 · toutes les populations et toutes les échéances',()=>{
 const data=read('cohortes');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 assert.equal(data.steps,6);
 for(const row of data.rows){
  assert.ok(cohortSummary(row)[5]);
  assert.equal(row.after.ticks.length,data.steps);
  assert.ok(row.after.ticks.some(t=>t.field.cohorts.reused>0));
  for(const [i,t] of row.after.ticks.entries()){
   assert.deepEqual(t.actions,row.before.ticks[i].actions);
   const c=t.field.cohorts;
   assert.equal(Object.values(c.groups).reduce((a,b)=>a+b),row.population);
   assert.equal(c.reviews+c.reused,row.population);
   assert.ok(c.sharedWalks<=t.field.reused);
   assert.ok(c.next===null||c.next>(i+1)*data.dt);
  }
  const divergent=structuredClone(row);divergent.after.ticks[1].digest='changed';
  assert.equal(cohortSummary(divergent)[5],false);
 }
});
test('DISCRETIO · mêmes mondes, voisinage distinct et progression analytique',()=>{
 const data=read('discretio'),prior=read('cohortes');
 assert.equal(data.schema,'discretio/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 for(const [i,row] of data.rows.entries()){
  assert.ok(cohortSummary(row)[5]);
  assert.equal(row.after.ticks.length,6);
  for(const [j,t] of row.after.ticks.entries()){
   const old=prior.rows[i].after.ticks[j];
   assert.equal(t.digest,old.digest);
   assert.deepEqual(t.actions,row.before.ticks[j].actions);
   const c=t.field.cohorts;
   assert.equal(c.reviews+c.reused,row.population);
   assert.equal(c.urgent,c.groups.PERICULUM);
   assert.equal(c.observed,c.groups.OBSERVATUS);
   if(j===0){assert.equal(c.proximity,0);assert.ok(c.active>0);assert.equal(c.urgent,0)}
   else assert.ok(c.proximity>0&&c.urgent+c.observed+c.active<old.field.cohorts.urgent);
   assert.ok(c.completed<=c.analytic&&c.anchors<=c.analytic);
  }
  assert.ok(row.after.ticks.some(t=>t.field.cohorts.analytic>0));
 }
});
import {eventCosts} from '../potentia.mjs';
test('EVENTUS · CPU par mécanisme et empreintes à chaque échéance',()=>{
 const data=read('eventus'),previous=read('discretio');
 assert.equal(data.schema,'eventus/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 for(const [i,row] of data.rows.entries()){
  assert.ok(cohortSummary(row)[5]);
  const all=eventCosts(row.after),warm=eventCosts(row.after,'warm'),cold=eventCosts(row.after,'cold');
  assert.ok(Math.abs(all.total-warm.total-cold.total)<1e-6);
  for(const key of ['actorDecision','calendarDispatch','eventGate','eventReview','eventLinks','activationIndex','agentIndex','vitalStep','walkAdmission','traversalStep','teachingSearch','workClock','collisionQuery','routePlanning']){
   const info=all.rows.find(r=>r.key===key);
   assert.ok(info&&info.count>0&&info.ms>=0,key);
  }
  for(const [j,t] of row.after.ticks.entries()){
   assert.equal(t.digest,previous.rows[i].after.ticks[j].digest);
   assert.deepEqual(t.actions,row.before.ticks[j].actions);
   const c=t.field.cohorts;
   assert.equal(c.repairs,0);
   assert.equal(c.reviews,t.costs.eventReview?.count??0);
   assert.equal(eventCosts(row.after,'tick',j).total,t.ms);
  }
 }
});
import {selectionSummary} from '../potentia.mjs';
test('SELECTIO · choix, réservations et CPU comparés à EVENTUS',()=>{
 const data=read('selectio'),prior=read('eventus');
 assert.equal(data.schema,'selectio/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 for(const [i,row] of data.rows.entries()){
  const [population,before,after,oldCost,newCost,same]=selectionSummary(row);
  assert.ok(same&&before>=oldCost&&after>=newCost&&oldCost>0&&newCost>0);
  assert.equal(row.after.ticks.length,6);
  assert.equal(row.after.decisions,population);
  for(const [j,t] of row.after.ticks.entries()){
   assert.equal(t.digest,prior.rows[i].after.ticks[j].digest);
   assert.deepEqual(t.actions,row.before.ticks[j].actions);
   const s=t.field.selection;
   assert.ok(s.compiled<=3);
   if(j===0){
    assert.equal(s.shared+s.compiled,population);
    assert.ok(s.shared>0&&s.privateSkipped>0&&s.reservationQueries>0);
   }
  }
 }
});

import {continuousSummary} from '../potentia.mjs';
test('TRANSITUS · fenêtres continues, traces, sauvegardes et mesures physiques',()=>{
 const data=read('transitus');
 assert.equal(data.schema,'transitus/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 assert.equal(data.warmup,3);
 for(const row of data.rows){
  const summary=continuousSummary(row,data.warmup);
  assert.equal(summary.at(-1),true);
  assert.ok(summary.slice(1,-1).every(v=>Number.isFinite(v)&&v>0));
  for(const [i,trial] of [row.before,row.after].entries()){
   assert.equal(trial.ticks.length,27);
   const cold=eventCosts(trial,'cold',0,data.warmup).total;
   const warm=eventCosts(trial,'warm',0,data.warmup).total;
   assert.equal(summary[i+1],warm);
   assert.ok(Math.abs(cold+warm-eventCosts(trial).total)<1e-6);
  }
  assert.equal(row.before.collisions,row.after.collisions);
  for(const tick of row.after.ticks.slice(data.warmup)){
   const t=tick.field.transitus;
   assert.ok(t.built>0&&t.hits>0&&t.crossings>0&&t.collisions>0);
  }
 }
});

import {settlementPeak} from '../potentia.mjs';
test('SCALA X · même simulation TRANSITUS et coût maximal de la phase habitat',()=>{
 const data=read('habitatio'),original=read('transitus');
 assert.equal(data.schema,'habitatio/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 assert.equal(data.steps,27);assert.equal(data.warmup,3);
 for(const [i,row] of data.rows.entries()){
  assert.equal(continuousSummary(row,data.warmup,true).at(-1),true);
  assert.deepEqual(row.before.ticks.map(t=>t.digest),original.rows[i].after.ticks.map(t=>t.digest));
  assert.equal(row.before.collisions,row.after.collisions);
  assert.equal(row.before.segments,row.after.segments);
  const a=settlementPeak(row.before,data.warmup),b=settlementPeak(row.after,data.warmup);
  assert.equal(a.index,19);
  assert.ok(b.ms<a.ms);
  for(const trial of [row.before,row.after]){
   for(const t of trial.ticks){
    for(const k of ['constructionStep','familyCycle','domesticCycle','thermalCycle','fieldProduction']){
     assert.equal(t.costs[k].count,1);
     assert.ok(t.costs[k].ms>=0);
    }
   }
  }
 }
});

import {contactSummary} from '../potentia.mjs';
test('SCALA XI · attestations partagées, trajectoires et volumes de requêtes',()=>{
 const data=read('contactus'),prior=read('habitatio');
 assert.equal(data.schema,'contactus/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 assert.equal(data.steps,27);assert.equal(data.warmup,3);
 for(const [i,row] of data.rows.entries()){
  const summary=contactSummary(row,data.warmup);
  assert.equal(summary.at(-1),true);
  assert.equal(row.after.ticks.length,data.steps);
  assert.deepEqual(row.before.ticks.map(t=>t.digest),prior.rows[i].after.ticks.map(t=>t.digest));
  assert.equal(row.before.segments,row.after.segments);
  assert.ok(summary[5]>summary[6]&&summary[7]>0);
  let savings=0;
  for(const [j,t] of row.after.ticks.entries()){
   const c=t.field.contactus;
   assert.ok(c.built>0&&c.shared>0&&c.hits>=c.shared&&c.clear>0);
   const difference=row.before.ticks[j].costs.collisionQuery.count-t.costs.collisionQuery.count;
   assert.ok(difference>=c.clear);
   savings+=difference;
  }
  assert.equal(savings,row.before.collisions-row.after.collisions);
 }
});

test('PERSISTENTIA · le bilan des blocages explique les requêtes économisées',()=>{
 const data=read('persistentia'),prior=read('contactus');
 assert.equal(data.schema,'persistentia/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 assert.equal(data.steps,27);assert.equal(data.warmup,3);
 for(const [i,row] of data.rows.entries()){
  assert.equal(contactSummary(row,data.warmup).at(-1),true);
  assert.deepEqual(row.before.ticks.map(t=>t.digest),prior.rows[i].after.ticks.map(t=>t.digest));
  assert.equal(row.before.segments,row.after.segments);
  let blocked=0,shared=0,retained=0,cores=0;
  for(const [j,t] of row.after.ticks.entries()){
   const p=t.field.persistentia;
   if(!j)assert.equal(p.retained,0);
   assert.ok(p.blocked>=p.sharedBlocks&&p.blocked>=p.cores);
   blocked+=p.blocked;shared+=p.sharedBlocks;retained+=p.retained;cores+=p.cores;
  }
  assert.ok(shared>0&&retained>0&&cores>0);
  assert.equal(row.before.collisions-row.after.collisions,blocked);
 }
});
test('CONTINUITAS · trajectoires partagées et états conservés',()=>{
 const data=read('continuitas'),prior=read('persistentia');
 assert.equal(data.schema,'continuitas/1');
 assert.deepEqual(data.rows.map(r=>r.population),[2400,5000,10000]);
 assert.equal(data.steps,27);assert.equal(data.warmup,3);
 for(const [i,row] of data.rows.entries()){
  assert.equal(contactSummary(row,data.warmup).at(-1),true);
  assert.deepEqual(row.before.ticks.map(t=>t.digest),prior.rows[i].after.ticks.map(t=>t.digest));
  assert.equal(row.after.ticks.length,27);
  const counters=row.after.ticks.slice(data.warmup).map(t=>t.field.continuitas);
  for(const key of ['routes','extensions','borrowed','fast'])assert.ok(counters.some(c=>c[key]>0));
  for(const c of counters)assert.ok(c.legs>=c.routes&&c.short+c.optimal<=c.detours);
 }
});
