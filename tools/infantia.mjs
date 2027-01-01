import {rivageFixture} from './signalis-city.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.env.OFFICINA_ORIGINS??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(dir,'src/'+id+'.js')));
const {w,world,drive,manifestHash}=await rivageFixture(dir,24,true);
const {schoolTrip,childhoodFinish,boosterHeight,independence,cribPoint,readyForCrib}=await load('infantia');
const {domesticPath,refreshRooms,domesticStep}=await load('domus');
const {launchHousehold}=await load('habitare-model');
const {requestBoarding,advanceBoarding}=await load('mobilitas');
const {humanHeight}=await load('humanitas');
const people=new Map(w.agents.map(a=>[a.id,a])),children=w.agents.filter(a=>a.age<18);
const route=(p,q)=>domesticPath(w,p,q,world.path);
const profiles=children.map(a=>({name:a.name,age:a.age,room:a.family.room,independence:independence(a),cm:Math.round(100*humanHeight(a))}));
const pupil=children.find(a=>a.age<12&&schoolTrip(w,a,people,route));
assert.ok(pupil);
const adult=people.get(pupil.action.escort),school=pupil.action.school;
const walk=(a,t)=>{
 let metres=0,steps=0,blocked=0,detours=0;
 const queue=[...t.way];
 while(queue.length){
  assert.ok(++steps<2000,'trajet borné');
  const p=queue[0],distance=world.dist(a,p),k=Math.min(1,.25/Math.max(distance,1e-8));
  const next={x:a.x+(p.x-a.x)*k,z:a.z+(p.z-a.z)*k};
  const exact=drive.walkPedestrian(w,a,next);
  const direct=exact&&world.dist(next,exact)<1e-6;
  const actual=direct?exact:drive.walkPedestrian(w,a,next,true);
  if(actual){metres+=world.dist(a,actual);Object.assign(a,actual);}
  if(direct){blocked=0;if(k===1)queue.shift();}
  else if(++blocked>14){
   const bypass=drive.localPedestrianDetour(w,a,p);
   assert.ok(bypass?.length&&++detours<=3,'Obstacle '+a.id+' '+JSON.stringify(next));
   queue.unshift(...bypass);blocked=0;
  }
 }
 t.stage='work';return metres;
};
const distance=walk(pupil,pupil.action),escorted=walk(adult,adult.action);
const t=pupil.action;
t.remaining=adult.action.remaining=0;
assert.ok(childhoodFinish(w,pupil,t,route));
assert.equal(pupil.family.lessons,1);
assert.ok(t.next&&adult.action.id==='retour_ecole','Retour');
const returning=t.next.way.length;
const homeDistance=walk(pupil,t.next);t.next.remaining=0;childhoodFinish(w,pupil,t.next,route);assert.ok(!pupil.family.returnPending);
const teen=children.find(p=>p.age>=12);
const old=teen.family.home;
teen.age=teen.family.ageExact=18;
assert.ok(launchHousehold(w,teen,people));
assert.notEqual(teen.family.home,old);
assert.ok(!launchHousehold(w,teen,people));
const home=w.habitare.homes.find(h=>h.id===teen.habitareAddress);
assert.deepEqual(home.rights,[teen.id]);
const rider=children.find(p=>p!==pupil&&p.age<12),driver=people.get(rider.family.parents[0]);
const car=w.vehicles.find(v=>v.habitareId===driver.habitareAddress);
assert.ok(car);
Object.assign(driver,{vehicle:car.id,roadSeat:0,x:car.x,z:car.z});car.driver=driver.id;
Object.assign(rider,{x:car.x-1.9*Math.cos(car.angle),z:car.z+1.9*Math.sin(car.angle)});
assert.ok(!requestBoarding(w,rider,car,0));
assert.ok(requestBoarding(w,rider,car,1),'Accès à la portière');
car.door=1;
for(let i=0;i<36&&rider.boarding;i++)advanceBoarding(w,.1);
assert.equal(rider.vehicle,car.id);assert.equal(rider.roadSeat,1);assert.equal(rider.roadBelt,true);
const passenger={seat:rider.roadSeat,belt:rider.roadBelt,raise:boosterHeight(rider)};
const baby=children.find(p=>p!==rider&&p!==pupil&&p!==teen),parent=people.get(baby.family.parents[1]);
baby.age=baby.family.ageExact=1;
refreshRooms(w);
const h=w.domus.homes.find(x=>x.cribOwner===baby.id);
assert.ok(h);
const crib=cribPoint(h);
Object.assign(parent,crib.access);Object.assign(baby,crib.access);
parent.action={id:'soins_enfant',peer:baby.id,stage:'work',remaining:3};
domesticStep(w,.1);assert.equal(baby.family.carriedBy,parent.id);
parent.action=readyForCrib(w,parent,baby,route);
assert.ok(parent.action);walk(parent,parent.action);parent.action.remaining=0;
childhoodFinish(w,parent,parent.action,route);
assert.ok(baby.family.inCrib);assert.equal(baby.family.carriedBy,null);
const modules={};
for(const name of ['infantia','familia','humanitas','generations','world','domus','habitare-model','lectus','render3d','family-panel','vehicle-loans','mobilitas']){
 modules[name]=createHash('sha256').update(readFileSync(resolve(dir,'src/'+name+'.js'))).digest('hex');
}
console.log(JSON.stringify({version:3,source:manifestHash,modules,population:w.agents.length,profiles,school,distance,escorted,returning,homeDistance,passenger,crib:baby.family.inCrib,newHome:home.address},null,2));
