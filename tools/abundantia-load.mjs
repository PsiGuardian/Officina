// Isolated retail load. SCALA population, paired homes and controlled checkout
// fixtures. Each basket is an independent trial, not a fictional delivery.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(dir,'src',id+'.js')));
const {createWorld}=await load('world');
const {installMarket,householdDemand,shoppingList,purchase,marketSummary,marketStep}=await load('mercatura');
const {budget}=await load('economia');
const hash=b=>createHash('sha256').update(b).digest('hex');
const digest=readFileSync(resolve(dir,'SHA256SUMS'),'utf8');
for(const f of ['src/mercatura.js','src/economia.js','src/world.js'])assert.ok(digest.includes(hash(readFileSync(resolve(dir,f)))+'  '+f+'\n'));
const cpu=t=>{const c=process.cpuUsage(t);return (c.user+c.system)/1000};
function run(population){
 const w=createWorld({population,civ:'medieval',seed:427,animals:0,regional:false,habitableHomes:false});
 assert.equal(w.agents.length,population);
 w.cite={};w.time=600;w.elapsed=1;
 const m=installMarket(w,()=>true),stall=w.resources.find(r=>r.id===m.stall);
 const people=w.agents;
 for(let i=0;i<population;i++){
  const a=people[i],home='bench-'+Math.floor(i/2);
  Object.assign(a,{age:30,health:100,family:{home},inventory:0,marketCents:500});
  a.needs.faim=45;
  if(!(i%2))w.resources.push({id:'f'+i,kind:'fridge',home,max:8,stock:0});
 }
 // Même sélection de clients sans liquidités. Comparer les recherches
 // individuelles avec le cumul effectué pendant la revue familiale.
 const sample=people.filter((_,i)=>!(i%2)).slice(-128);
 for(const a of sample)a.marketCents=0;
 const direct=[],shared=[];
 for(let round=-1;round<4;round++){
  const answers=[];
  for(const grouped of round%2?[true,false]:[false,true]){
   const start=process.cpuUsage(),funds=grouped?new Map():null;
   const wants=householdDemand(w,funds);
   answers.push(sample.map(a=>wants(a)>0&&(grouped?funds.get(a.family.home):budget(w,a,100))>=100));
   const ms=cpu(start);
   if(round>=0)(grouped?shared:direct).push(ms);
  }
  assert.deepEqual(...answers);assert.ok(answers[0].every(Boolean));
 }
 for(const a of sample)a.marketCents=500;
 const budgets={sample:sample.length,direct,shared};
 const seller=people.at(-1);
 Object.assign(seller,{x:stall.x+2.24,z:stall.z+1.55});
 m.jobs=[{step:'cashier',actor:seller.id,until:1000}];
 const seed=m.fields.map((id,i)=>({id:i+1,batch:i+1,n:1,source:id,at:0,owner:m.stall,place:'shelf',kind:w.resources.find(o=>o.id===id).cultivar}));
 const trials=[],clocks=[];
 let orders=0,units=0,blocked=0;
 for(let round=-1;round<4;round++){
  const before=process.cpuUsage(),start=performance.now(),wants=householdDemand(w);
  for(let i=0;i<population;i+=2){
   const a=people[i];a.x=stall.x+.65;a.z=stall.z+1.55;a.marketCents=500;
   Object.assign(m,{lots:seed.map(o=>({...o})),serial:seed.length,harvested:seed.length,till:0,sold:0});
   m.store.wages=0;
   const list=shoppingList(w,a,1,wants(a));
   assert.equal(list.length,4);
   const ticket=++m.store.ticket;
   m.jobs[1]={actor:a.id,step:'checkout',ticket,lot:1,list};
   const item=purchase(w,a,1,list);
   assert.ok(item&&m.sold===4&&m.till===500-a.marketCents);
   assert.equal(purchase(w,a,1,list),false);
   assert.equal(marketSummary(m).balance,0);
   m.jobs.pop();
   if(round>=0){orders++;units+=m.sold;blocked++;}
  }
  m.lots=[];
  if(round>=0){clocks.push(performance.now()-start);trials.push(cpu(before));}
 }
 // No dispatch is due. Measure the same fast path used in the live world.
 m.jobs=[];m.next=w.elapsed+5;
 const reviews=m.reviews,begin=process.cpuUsage();
 for(let i=0;i<10000;i++)marketStep(w,{});
 const idleCpuMs=cpu(begin);
 assert.equal(m.reviews,reviews);
 return {population,budgets,households:population/2,orders,units,blocked,idleCpuMs,wallMs:clocks,cpuMs:trials,
  cpuUsPerOrder:1000*trials.reduce((a,b)=>a+b)/orders};
}
console.log(JSON.stringify({version:2,source:hash(digest),warmups:1,rounds:4,rows:[2400,5000,10000].map(run)},null,2));
