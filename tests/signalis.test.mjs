import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {prepareSignals,serveSignals,signalPorts} from '../lib/urbis-source.mjs';
async function request(source,path){
 const out={};
 const res={writeHead(status,headers){Object.assign(out,{status,headers});return this},end(body){out.body=body}};
 assert.ok(await serveSignals(source,'/signalis-source/'+path,{method:'GET'},res));
 return out;
}
test('CIR-15 · montage sélectif, altération et refus hors liste',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'officina-signalis-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const sums=[];
 for(const file of signalPorts){
  await mkdir(dirname(join(dir,file)),{recursive:true});await writeFile(join(dir,file),file);
  sums.push(createHash('sha256').update(file).digest('hex')+'  '+file);
 }
 await writeFile(join(dir,'SHA256SUMS'),sums.join('\n'));
 const mounted=await prepareSignals(dir);
 assert.equal(mounted.identity.ports.length,12);
 assert.equal((await request(mounted,'src/world.js')).status,404);
 const file=signalPorts.at(-1);
 assert.equal((await request(mounted,file)).headers['Content-Type'],'model/gltf-binary');
 await writeFile(join(dir,file),'tampered');
 assert.equal((await request(mounted,file)).status,409);
 assert.ok((await prepareSignals(dir)).error);
});
test('CIR-15 · vérification des trois GLB et neuf modules du dépôt Origins',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const base=resolve(process.env.OFFICINA_ORIGINS),source=await prepareSignals(base);
 assert.ok(source.identity,source.error);
 for(const p of signalPorts){
  const res=await request(source,p);assert.equal(res.status,200);
  assert.ok(res.body.equals(await readFile(join(base,p))));
  if(p.endsWith('.glb')){
   assert.equal(res.body.toString('ascii',0,4),'glTF');
   const g=JSON.parse(res.body.toString('utf8',20,20+res.body.readUInt32LE(12)));
   assert.deepEqual(g.nodes.map(n=>n.name),['Rouge','Ambre','Vert','Structure']);
  }
 }
});

test('SIG-08 · profil de 180 images sans extension GPU, pas de durée inventée',{skip:!process.env.OFFICINA_ORIGINS},async t=>{
 const {pathToFileURL}=await import('node:url');
 const {profileSignals}=await import('../signal-profile.mjs');
 const modules=await Promise.all(['urbis-traffic','gpu-timer'].map(n=>
  import(pathToFileURL(resolve(process.env.OFFICINA_ORIGINS,'src/'+n+'.js')))));
 const old=globalThis.requestAnimationFrame;
 t.after(()=>globalThis.requestAnimationFrame=old);
 let frames=0;
 globalThis.requestAnimationFrame=fn=>fn(performance.now());
 const renderer={getContext:()=>({isContextLost:()=>false}),render(scene){
  assert.equal(scene.children[0].count,100);frames++;
 }};
 const out=await profileSignals(Object.assign({},...modules),renderer,100,{isConnected:true});
 assert.equal(frames,180);assert.equal(out.gpuP95,null);assert.equal(out.status,'unsupported');
 assert.equal(out.matrixBytes,6400);assert.equal(out.stats.violations,0);
});

test('CON-09 · parité complète par pas, index partagé et référence',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const {pathToFileURL}=await import('node:url');
 const {makeLoad}=await import('../signal-load.mjs');
 const api=Object.assign({},...await Promise.all(['urbis-traffic','spatium'].map(n=>
  import(pathToFileURL(resolve(process.env.OFFICINA_ORIGINS,'src/'+n+'.js'))))));
 const ref=makeLoad(api,600,'reference'),live=makeLoad(api,600);
 for(let i=0;i<180;i++){
  ref.tick();live.tick();
  assert.deepEqual(live.vehicles,ref.vehicles);
  assert.deepEqual(live.stats,ref.stats);
 }
 assert.ok(live.counters.hits>live.counters.builds&&live.counters.skipped>0);
});

test('PAR-10/11 · intrusion, reprise, référence intégrale et montage courant',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const {pathToFileURL}=await import('node:url');
 const {makeLoad}=await import('../signal-load.mjs');
 const api=await import(pathToFileURL(resolve(process.env.OFFICINA_ORIGINS,'src/urbis-traffic.js')));
 const ref=makeLoad(api,600,false),live=makeLoad(api,600);
 for(let i=0;i<32;i++){
  for(const load of [ref,live]){
   const [first,,,,intruder]=load.vehicles;
   if(i===5)Object.assign(intruder,{x:first.x+15,z:0,angle:-Math.PI/2,emergencyActive:true});
   if(i===10)Object.assign(intruder,{x:first.x+128,z:-10,angle:0,emergencyActive:false});
  }
  ref.tick();live.tick();
  assert.deepEqual(live.vehicles,ref.vehicles);
  assert.deepEqual(live.stats,ref.stats);
 }
 assert.equal(live.counters.invalidations,2);
 assert.ok(live.counters.files>0);
});

test('SIN-06..11 · réveil, lecture différée, sauvegarde et intervention',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const {pathToFileURL}=await import('node:url');
 const {makeLoad}=await import('../signal-load.mjs');
 const api=await import(pathToFileURL(resolve(process.env.OFFICINA_ORIGINS,'src/urbis-traffic.js')));
 const ref=makeLoad(api,600),cold=makeLoad(api,600,true,{intervals:true,observe:false});
 for(let i=0;i<165;i++){ref.tick();cold.tick();}
 assert.ok(cold.counters.sleeping&&cold.counters.projected);
 const snapshot=JSON.parse(JSON.stringify(cold.save()));
 assert.deepEqual(snapshot,ref.save());
 const loaded=makeLoad(api,600,true,{intervals:true,observe:false,snapshot});
 for(let i=0;i<77;i++){ref.tick();cold.tick();loaded.tick();}
 assert.deepEqual(loaded.save(),ref.save());assert.deepEqual(cold.save(),ref.save());
 for(const sim of [ref,cold,loaded]){
  const list=sim.interrupt();
  Object.assign(list[4],{x:list[0].x+12,z:0,angle:-Math.PI/2,emergencyActive:true});
 }
 for(let i=0;i<24;i++){ref.tick();cold.tick();loaded.tick();}
 assert.deepEqual(loaded.save(),ref.save());assert.deepEqual(cold.save(),ref.save());
});

test('X · le montage URBIS distribue une présence unique aux conducteurs selon leur vue',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const {pathToFileURL}=await import('node:url');
 const base=resolve(process.env.OFFICINA_ORIGINS),mounted=await prepareSignals(base);
 assert.ok(mounted.identity,mounted.error);
 const api=await import(pathToFileURL(resolve(base,'src/urbis-traffic.js')));
 const rows=api.urbanJunctions({streets:[{region:'r',width:6.6,a:{x:0,z:0},b:{x:50,z:0}}]},
  'r',[{x:0,z:-60},{x:0,z:60}],4.8);
 const [j]=rows,walker={species:'human',health:100,x:0,z:-j.offset};
 const cars=Array.from({length:50},(_,i)=>({id:i,x:2.55,z:-17,angle:i%2?Math.PI:0,speed:5}));
 const w={vehicles:cars,agents:[walker],elapsed:0},stats={};
 const scope=api.trafficScope(w,stats,true,{rows,blocked:(_,v)=>v.id===0});
 assert.equal(cars.filter(v=>scope.sees(j,v)).length,24);
 assert.equal(stats.crossingEvents,1);
 walker.x=12;scope.invalidatePedestrians();
 assert.equal(cars.some(v=>scope.sees(j,v)),false);
});
