// Mesure les contacts sur les vraies primitives Origins, sans rendu.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
async function measure(root){
 const load=name=>import(pathToFileURL(resolve(root,'src',name+'.js')));
 const {createWorld}=await load('world');
 const {moveVehicle,walkPedestrian,carSpec,carWidth,pedestrianRadius,clearVehiclePosition}=await load('libertas');
 const w=createWorld({civ:'medieval',animals:0,habitableHomes:false});
 const wall={kind:'shop_side',id:'wall',x:19,z:33};
 w.resources=[wall];w.vehicles=[];
 const a={...w.agents[0],age:25,species:'human',z:33};
 a.x=wall.x-pedestrianRadius(a)-.051;
 const foot=walkPedestrian(w,a,{x:a.x+.06,z:33.12});
 const angle=.45,v={id:'v',angle,speed:5,z:33};
 const x=wall.x-.051-carWidth(v)/2*Math.cos(angle)-carSpec(v).length/2*Math.sin(angle);
 w.vehicles=[v];
 function step(){
  v.x=x;v.z=33;v.speed=5;
  if(!moveVehicle(w,v,.15,0))v.speed=0;
 }
 step();assert.ok(clearVehiclePosition(w,v,v));
 const samples=[];
 for(let j=0;j<8;j++){
  const start=process.threadCpuUsage();
  for(let i=0;i<1000;i++)step();
  const t=process.threadCpuUsage(start);
  if(j)samples.push((t.user+t.system)/1000);
 }
 return {piedM:foot?foot.z-33:0,voitureM:v.z-33,vitesseMS:v.speed,cpu1000Ms:samples.sort((a,b)=>a-b)[3]};
}
const [before,after]=process.argv.slice(2);
if(!before||!after)throw Error('Indiquer la référence puis le candidat');
const avant=await measure(before),apres=await measure(after);
assert.ok(apres.voitureM>0&&apres.voitureM<.15&&apres.vitesseMS>0&&apres.vitesseMS<5);
assert.ok(apres.piedM>0&&apres.piedM<.12);
console.log(JSON.stringify({avant,apres},null,2));
