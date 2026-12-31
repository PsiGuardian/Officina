import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
async function load(root){
 const get=name=>import(pathToFileURL(resolve(root,'src/'+name+'.js')));
 return {...await get('world'),...await get('familia'),...await get('domus'),...await get('life')};
}
// Exercise competing moves, custody, bereavement and changing availability.
// No CPU measurement here. This is a differential fixture, not a world tick.
if(!process.argv[2]||!process.argv[3])throw Error('Indiquer les dossiers Origins témoin et candidat');
const old=await load(process.argv[2]),trial=await load(process.argv[3]);
let unions=0,moves=0;
for(let seed=0;seed<12;seed++){
 const w=old.createWorld({civ:'medieval',seed:427+seed,population:32,animals:0,regional:false,habitableHomes:false});
 const homes=w.resources.filter(r=>r.kind==='shelter');
 for(const [i,p] of w.agents.entries()){
  p.age=p.family.ageExact=i>=26?(i%2?7:2):25;
  p.family.home=homes[(i+seed)%homes.length].id;
  p.family.parents=i>=26?[w.agents[i-26].id,w.agents[i-25].id]:[];
  Object.assign(p,{x:1+i%3,z:2+i%4,relations:{},action:null});
  for(const k in p.needs)p.needs[k]=0;
 }
 const copy=structuredClone(w);
 for(let j=0;j<12;j++){
  const prev=w.agents.map(a=>a.family.home);
  for(const [api,world] of [[old,w],[trial,copy]]){
   for(const [i,p] of world.agents.entries()){
    p.possessed=(i+j)%9===0;
    for(let k=world.agents.length-1;k>=0;k--)if((i+k+j+seed)%7===0)p.relations[world.agents[k].id]=5;
    if(j===5&&i===seed)p.health=0;
   }
   world.elapsed+=10;
   api.familyStep(world,{path:api.path,log:api.log,needs:api.NEEDS});
   api.refreshRooms(world);api.growFields(world,10);
  }
  assert.equal(JSON.stringify(w)===JSON.stringify(copy),true,'seed '+seed+' step '+j);
  moves+=w.agents.filter((a,i)=>a.family.home!==prev[i]).length;
 }
 unions+=w.family.couples;
}
assert.ok(unions>0&&moves>0);
console.log({cycles:144,unions,moves});
