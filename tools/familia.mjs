import {rivageFixture} from './signalis-city.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(dir,'src/'+id+'.js')));
const {w,manifestHash,drive}=await rivageFixture(dir,204,true);
const {familyBranch}=await load('parentage');
const {levelWalk,residence,point,foot}=await load('cite-levels');
const {upstairsRest,admitRoomDoor,downstairs}=await load('cite-routes');
const {advanceFurniture,beginFurnitureWork,furnitureProjection}=await load('positura');
const {roomPulse}=await load('somnus');
const {succession}=await load('generations');
const {balance}=await load('economia');
const {founderIssues}=await load('fatum-model');
const people=new Map(w.agents.map(a=>[a.id,a]));
const kids=w.agents.filter(a=>a.age<18);
assert.equal(people.size,240);assert.equal(kids.length,16);assert.deepEqual(founderIssues(w),[]);
const slots=new Set();
for(const a of kids){
 const bed=w.cite.bedrooms[a.family.home][a.family.upperRoom];
 assert.equal(bed.owner,a.id);assert.ok(!slots.has(bed.id));slots.add(bed.id);
 const [p,q]=a.family.parents.map(k=>people.get(k));
 assert.equal(p.family.partner,q.id);assert.equal(p.family.home,a.family.home);
 assert.equal(p.family.parents.length,2);
}
const a=kids[0],b=residence(w,a),sample=familyBranch(w,a.family.parents[0]);
const relatives=[...new Set([a.id,...sample.parents.map(p=>p.id),sample.focus.id,...sample.partner.map(p=>p.id),...sample.children.map(p=>p.id)])].map(id=>{
 const p=people.get(id);
 return {id,name:p.name,surname:p.surname,age:p.age,family:{parents:p.family.parents,partner:p.family.partner,room:p.family.room,nameRule:p.family.nameRule}};
});
const visits=[];
function walk(task){
 for(const dest of task.way){
  let n=Math.max(1,Math.ceil(Math.hypot(a.x-dest.x,a.z-dest.z)/.15));
  for(;n;n--){
   if(task.upstairs)admitRoomDoor(w,a,task);
   const p={x:a.x+(dest.x-a.x)/n,z:a.z+(dest.z-a.z)/n};
   const result=levelWalk(w,a,p,drive.pedestrianRadius(a),q=>drive.clearPosition(w,q,drive.pedestrianRadius(a)),false);
   assert.notEqual(result,null,'obstacle '+JSON.stringify(p));
   if(!result)assert.ok(drive.clearPosition(w,p,drive.pedestrianRadius(a)),'sol');
   Object.assign(a,result??p);
   const stage=a.citeLevel?.flight?'escalier':a.citeLevel?'étage':'sol';
   if(visits.at(-1)!==stage)visits.push(stage);
  }
 }
}
Object.assign(a,point(b,-2,foot));a.needs.sommeil=78;
const t=a.action=upstairsRest(w,a,(_,end)=>[end],46);
assert.ok(t);walk(t);t.stage='work';
beginFurnitureWork(w,a,t);assert.ok(a.furniturePosture);
for(let i=0;i<4;i++)advanceFurniture(w,a,.4);
const view=furnitureProjection(w,a);assert.equal(view.state.progress,1);assert.equal(view.resource.owner,a.id);
w.elapsed+=1;roomPulse(w,w.resources.find(r=>r.kind==='sink'&&r.home===b.house),'noise');
for(let i=0;i<5;i++)advanceFurniture(w,a,.4);
assert.ok(!a.furniturePosture);assert.equal(a.family.lastWake.reason,'bruit');
walk(downstairs(w,a));assert.ok(!a.citeLevel);
const parent=people.get(sample.focus.id),total=()=>w.agents.reduce((n,p)=>n+balance(p),0);
parent.health=0;parent.marketCents=1001;const before=total();
succession(w,parent,people);succession(w,parent,people);
assert.equal(total(),before);
const estate=parent.family.estate;assert.equal(estate.shares.length,3);assert.equal(estate.homes.length,1);
const modules={};
for(const name of ['generations','parentage','family-panel','somnus','cite-routes','positura','lectus','render3d']){
 modules[name]=createHash('sha256').update(readFileSync(resolve(dir,'src/'+name+'.js'))).digest('hex');
}
console.log(JSON.stringify({version:2,source:manifestHash,modules,population:w.agents.length,children:kids.length,rooms:slots.size,visits,relatives,focus:parent.id,estate},null,2));
