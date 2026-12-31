// Offline only. Import simulation code from a trusted checkout, never over HTTP.
import {readFileSync,writeFileSync,renameSync,existsSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {cpus} from 'node:os';
import {execFileSync} from 'node:child_process';
const root=realpathSync(process.argv[2]||process.env.OFFICINA_ORIGINS||'../arkhe-origins');
const output=process.argv[3]||'encounters-local.gz';
const json=name=>JSON.parse(readFileSync(resolve(root,name)));
const load=name=>import(pathToFileURL(resolve(root,'src',name+'.js')));
const {catalogProfile,catalogVariants,catalogStatus,placementCheck,placeCatalog}=await load('catalog-placement');
const {organismPoint}=await load('catalog-organisms'),{base}=await load('glb-index');
const {createWorld,ACTIONS}=await load('world'),{supportSurface,waterDepth,clearPosition}=await load('libertas');
const {manualOptions}=await load('life'),{portableOptions}=await load('catalog-portable');
const {trial}=await load('utilitas');
const catalog=json('assets/catalog.json').models,manifest=json('assets/GLB_MANIFEST.json').models,costs=json('data/glb-cost-index.json').models;
const digest=b=>createHash('sha256').update(b).digest('hex');
const distances=(process.env.DISTANCES||'0,1,3,10,50').split(',').map(Number);
const population=Number(process.env.POPULATION||4);
if(!Number.isSafeInteger(population)||population<2||!distances.length||!distances.every(d=>Number.isFinite(d)&&d>=0))throw Error('Paramètres invalides');
let revision=process.env.ORIGINS_REVISION;
if(!revision)try{revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()}catch{revision='inconnue'}
const config={revision,clock:'process.cpuUsage',isolated:true,trialPopulation:1,utilitasHash:digest(readFileSync(resolve(root,'src/utilitas.js'))),version:json('package.json').version,node:process.version,cpu:cpus()[0]?.model,seed:427,civ:'medieval',population,animals:0,distances,batches:5,repeats:3,worldAxis:'+x',catalogHash:digest(readFileSync(resolve(root,'assets/catalog.json')))};
const clock=()=>{const t=process.cpuUsage();return t.user+t.system};
function sample(fn){
 const result=fn(),times=[];
 for(let i=0;i<config.batches;i++){
  const t=clock();
  for(let j=0;j<config.repeats;j++)fn();
  times.push(Math.round((clock()-t)*10/config.repeats)/10);
 }
 times.sort((a,b)=>a-b);
 return [times[2],times[4],result];
}
const models=[],variants=[],codes=['admis'],pairs=[];
const code=r=>{if(r.ok)return 0;let i=codes.indexOf(r.reason);return i<0?codes.push(r.reason)-1:i};
for(const entry of manifest){
 const {id,path,sha256,bytes,role}=entry;
 const model=catalog.find(m=>m.file===path&&m.id===id&&m.sha256===sha256);
 const ref=base.find(m=>m.id===id&&m.sha256===sha256);
 const cost=costs.find(m=>m.id===id&&m.sha256===sha256);
 const file=resolve(root,path);
 const local=!file.startsWith(root+sep)||!existsSync(file)||realpathSync(file)!==file?'absent':digest(readFileSync(file))===sha256?'vérifié':'divergent';
 const row={id,path,sha256,bytes,role,local,zone:ref?.zone,loc:ref?.loc,act:ref?.act,source:ref?.src,cost,status:model?catalogStatus(model):'Hors catalogue ou identité divergente',lod:model?.distanceLod};
 models.push(row);
 if(!model||local==='divergent')continue;
 for(const variant of catalogVariants(model)){
  const spec=catalogProfile(model,variant);
  if(spec)variants.push({id,variant,spec});
 }
}
const report={schema:'officina-encounters/1',config,models,variants,codes,pairs};
function save(){
 const bytes=gzipSync(JSON.stringify(report),{level:9});
 writeFileSync(output+'.tmp',bytes);renameSync(output+'.tmp',output);
 console.log('Rapport',models.length,variants.length,pairs.length,bytes.length);
}
const world=()=>createWorld({...config,habitableHomes:false});
const byId=new Map(catalog.map(m=>[m.id,m]));
const control=world(),modelOf=v=>byId.get(v.id);
// Only the unmodified witness scene is shared. Each occupied scene and
// every stateful action still runs independently, including timing repeats.
const controls=new Map();
config.witness={measured:0,reused:0};
function witness(subject,p,fn){
 let probes=controls.get(subject);
 if(!probes)controls.set(subject,probes=new Map());
 const key=p.x+','+p.z;
 if(probes.has(key)){config.witness.reused++;return probes.get(key)}
 config.witness.measured++;
 const cell=sample(fn);probes.set(key,cell);return cell;
}
function* positions(w,spec){
 const origin=organismPoint(w,spec);
 if(origin)yield origin;
 for(let i=0;i<100;i++)yield {x:20+i%10*4,z:20+Math.floor(i/10)*4};
 for(let x=-440;x<=440;x+=16)for(let z=-440;z<=440;z+=16)yield {x,z};
}
for(const v of variants){
 const w=world(),m=modelOf(v);let item;
 for(const p of positions(w,v.spec)){
  const result=placeCatalog(w,m,v.variant,p);
  if(result.ok){item=result.item;break}
  v.failure=result.reason;
 }
 if(!item){console.log('Non placé',v.id,v.failure);pairs.push(null);continue}
 delete v.failure;
 const {x,z}=item;v.point={x,z};v.support=supportSurface(control,v.point,false).kind;v.depth=waterDepth(control,v.point);
 v.world=distances.map(d=>{
  const p={x:x+d,z};
  return witness(v,p,()=>code(placementCheck(control,m,v.variant,p)));
 });
 const row=[];
 for(const target of variants){
  const b=modelOf(target);
  row.push(distances.map(d=>{
   const p={x:x+d,z};
   const alone=witness(target,p,()=>code(placementCheck(control,b,target.variant,p)));
   return [...sample(()=>code(placementCheck(w,b,target.variant,p))),alone[2],alone[0]];
  }));
 }
 pairs.push(row);
 if(pairs.length%10===0)console.log('Rencontres',pairs.length);
}
// Test proximity in a separate world so moving the observer cannot bias pairs.
const {vehicleOptions}=await load('viator');
const probes=[...new Set([...distances,.7,1.35,1.85,2.25])].sort((a,b)=>a-b);
for(const v of variants){
 if(!v.point||v.spec.mode==='organism')continue;
 const m=modelOf(v),w=world(),a=w.agents[0];
 const {item}=placeCatalog(w,m,v.variant,v.point);
 if(!item)throw Error('Placement non reproductible '+v.id);
 w.controlled=a.id;a.possessed=true;
 const {x,z}=item;
 const choices=()=> (v.spec.mode==='vehicle'?vehicleOptions(w,a):v.spec.mode==='portable'?portableOptions(w,a,item):manualOptions(w,a,ACTIONS,item.id)).filter(o=>o.target===item.id).map(o=>o.id);
 v.actor=[];
 for(const d of probes){
  const p={x:x+d,z};
  if(!clearPosition(w,p,.26)||waterDepth(w,p)>.08){v.actor.push([d,null]);continue}
  Object.assign(a,p,{angle:-Math.PI/2});
  v.actor.push([d,...sample(choices)]);
 }
 if(v.spec.mode==='vehicle'||v.spec.mode==='static')continue;
 // Replay each branch independently. The timer excludes scene construction.
 v.actions=[];
 try{
  const fresh=()=>trial(m,v.variant,{isolated:true});
  const scene=fresh(),initial=scene.state();
  const queue=initial.choices.map(o=>[o.id]);
  while(queue.length){
   const path=queue.shift(),session=v.actions.length?fresh():scene;
   try{
    for(const id of path.slice(0,-1))session.run(id);
    const t=clock(),r=session.run(path.at(-1)),cpu=clock()-t;
    v.actions.push({path,cpu,distance:r.before.distance,seconds:r.after.elapsed-r.before.elapsed,confirmed:r.confirmed,unfinished:r.unfinished,after:r.after.choices.map(o=>o.id)});
    if(path.length===1&&!r.unfinished)for(const o of r.after.choices)if(o.id!==path[0])queue.push([...path,o.id]);
   }catch(e){v.actions.push({path,error:e.message})}
  }
 }catch(e){v.error=e.message}
 console.log(v.id,v.actions.length);
}
// Occupancy queries use the exact game volumes. Never advance the scene here.
const {pedestrianClear,clearVehiclePosition,landBodyClear}=await load('libertas');
const bodies=variants.filter(v=>v.spec.mode==='vehicle'||v.spec.mode==='organism'&&v.spec.habitat==='land');
for(const v of variants){
 if(!v.point)continue;
 const w=world(),m=modelOf(v);
 if(!placeCatalog(w,m,v.variant,v.point).ok)throw Error('Scène de contact divergente');
 // World construction can omit the vehicle roster until first placement.
 w.vehicles??=[];control.vehicles??=[];
 v.contacts=[];
 const probe=(label,test)=>{
  const cells=distances.map(d=>{
   const p={x:v.point.x+d,z:v.point.z};
   const alone=witness(label,p,()=>test(control,p));
   return [...sample(()=>test(w,p)),alone[2],alone[0]];
  });
  v.contacts.push({label,cells});
 };
 probe('Piéton adulte', (scene,p)=>pedestrianClear(scene,{...scene.agents[0],...p},p));
 for(const b of bodies){
  if(b.spec.mode==='vehicle'){
   for(const angle of [0,Math.PI/2]){
    const vehicle={model:b.id,id:'metria-probe',angle};
    probe(b.id+' · '+(angle?90:0)+'°',(scene,p)=>clearVehiclePosition(scene,vehicle,p));
   }
  }else{
   const animal={species:b.spec.kind,id:'metria-probe',age:18};
   probe(b.id,(scene,p)=>landBodyClear(scene,{...animal,...p},p));
  }
 }
}

save();
