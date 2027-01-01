// Comparaison appariée dans un même processus. Les deux moteurs reçoivent
// les mêmes états sérialisés d'ORGANISMUS. Aucune attente liée au rendu.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [before,after,...args]=process.argv.slice(2);
const [pairs,count,frames]=args.map(Number);
if(before===after||![pairs,count,frames].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Deux copies distinctes et paramètres positifs requis');
const open=root=>import(pathToFileURL(resolve(root,'src/anima-body.js')));
const base=await open(before),next=await open(after);
const seeds=Array.from({length:5},(_,i)=>{
 const b=base.makeBody();
 assert.equal(b.topology,3);b.trait=.25+i/8;b.focus.volume=.8;
 base.bodyStep(b,0,3950,false,{organ:5,angle:120});
 base.checkBody(b);assert.ok(b.general!==null&&b.overlap>=3600);
 return JSON.stringify(b);
});
const warmup=60,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function setup(core,n){
 return Array.from({length:n},(_,i)=>core.upgradeBody(JSON.parse(seeds[i%seeds.length])));
}
function runner(core,n,options=null){
 const bodies=setup(core,n);
 let tick=0;
 function step(size){
  for(let j=0;j<size;j++,tick++)for(let i=0;i<n;i++)
   core.bodyStep(bodies[i],((i+tick)%101)/100,.5,tick%7===0,options);
 }
 function measure(){
  const start=process.cpuUsage(),at=performance.now();
  step(frames);
  const wallMs=performance.now()-at,d=process.cpuUsage(start);
  return {cpuMs:(d.user+d.system)/1000,wallMs};
 }
 function verify(){
  let error=0,markerError=0;
  for(const b of bodies){
   core.checkBody(b);
   if(b.overlap<3600)throw Error('Fin de généralisation, réduire la fenêtre de mesure');
   const total=b.nodes.reduce((v,t)=>v+t.q,0),marks=b.nodes.reduce((v,t)=>v+t.mark,0);
   error=Math.max(error,Math.abs(total-30));markerError=Math.max(markerError,Math.abs(b.marked-b.dissipated-marks));
  }
  assert.ok(error<1e-8&&markerError<1e-8);
  return {active:n,hash:hash(bodies),error,markerError};
 }
 return {step,measure,verify};
}
const a=runner(base,count),b=runner(next,count),results=[];
a.step(warmup);b.step(warmup);
for(let i=0;i<pairs;i++){
 const row={};
 if(i%2){row.apres=b.measure();row.avant=a.measure();}
 else{row.avant=a.measure();row.apres=b.measure();}
 results.push(row);
}
const avant=a.verify(),apres=b.verify();
// Le témoin sans raccourci de plateau rejoue chaque pas hors chronométrage.
const detailed=runner(next,count,{detailed:true});
detailed.step(warmup+pairs*frames);
const verification=detailed.verify();assert.equal(apres.hash,verification.hash);
console.log(JSON.stringify({pairs:results,frames,count,warmup,initial:hash(seeds),avant,apres,verification}));
