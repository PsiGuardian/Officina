import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [before,after]=process.argv.slice(2);
if(!before||!after)throw Error('Indiquer la référence puis le candidat');
const load=(root,name)=>import(pathToFileURL(resolve(root,name)));
const {bank,human,flex}=await load(after,'tests/repos-mains.mjs');
const {GAIT_SOURCE_SHA256:hashes}=await load(after,'src/gait-calibration.js');
const spec={sha256:hashes['animations/animations-ual1-standard.glb']};
const source=await bank();
const versions=await Promise.all([before,after].map(async r=>({
 bed:(await load(r,'src/contact-presentation.js')).poseBed,
 clips:(await load(r,'src/ual-morphology-presentation.js')).morphologyBank,
 rows:[]
})));
const sample=f=>{
 const t=process.threadCpuUsage();
 f();
 const r=process.threadCpuUsage(t);
 return (r.user+r.system)/1000;
};
for(let i=1;i<=8;i++){
 const {g,root,rig}=await human(i);
 const rest=[];
 root.traverse(b=>{if(b.isBone)rest.push([b,b.quaternion.clone()]);});
 const bed={x:0,z:0,rivageFixture:true};
 const batch=v=>{
  for(let n=0;n<40;n++){
   for(const [b,q] of rest)b.quaternion.copy(q);
   assert.ok(v.bed(root,rig,bed,0));
  }
 };
 const order=i%2?versions:versions.slice().reverse();
 for(const v of order){
  const clipsMs=sample(()=>v.clips(g,source,{humanum:true},spec));
  batch(v);
  v.rows.push({i,clipsMs,angle:Math.max(...rig.legs.map(flex)),times:[]});
 }
 for(let j=0;j<4;j++)for(const v of order.reverse())
  v.rows.at(-1).times.push(sample(()=>batch(v))/40);
}
function median(a){
 a.sort((x,y)=>x-y);
 return (a[a.length/2-1]+a[a.length/2])/2;
}
const summaries=versions.map(({rows})=>({
 angleMin:Math.min(...rows.map(x=>x.angle)),angleMax:Math.max(...rows.map(x=>x.angle)),
 poseMs:median(rows.flatMap(r=>r.times)),banqueMs:median(rows.map(r=>r.clipsMs))
}));
assert.ok(summaries[1].angleMax<1);
console.log(JSON.stringify({avant:summaries[0],apres:summaries[1]},null,2));
