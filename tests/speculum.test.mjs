import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
registerHooks({resolve(id,ctx,next){if(id==='three')return {shortCircuit:true,url:new URL('../three/build/three.module.js',import.meta.url).href};return next(id,ctx);}});
const T=await import('three');
const {nearestSurface,triangles,meshPoints,sampledIndices,influence,phaseTime,lowFootTravel}=await import('../lib/speculum-measure.mjs');
test('Distances exactes sur un triangle et signe local',()=>{
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
 const mesh=new T.Mesh(g),surface=triangles(mesh);
 assert.ok(nearestSurface(new T.Vector3(.2,.2,0),surface).distance<1e-12);
 assert.ok(Math.abs(nearestSurface(new T.Vector3(.2,.2,.3),surface).signed-.3)<1e-8);
 assert.ok(Math.abs(nearestSurface(new T.Vector3(.2,.2,-.3),surface).signed+.3)<1e-8);
 assert.equal(nearestSurface(new T.Vector3(),[]),null);
 mesh.position.z=2;assert.equal(meshPoints(mesh)[0].z,2);
});
test('Échantillons limités, uniquement indices utilisés, poids agrégés',()=>{
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(24),3));g.setIndex([1,3,7,3,1,7]);
 g.setAttribute('skinWeight',new T.Float32BufferAttribute([.25,.25,.5,0],4));g.setAttribute('skinIndex',new T.Uint16BufferAttribute([2,2,3,0],4));
 const mesh=new T.Mesh(g);
 assert.deepEqual(sampledIndices(mesh,2),[1,3]);assert.equal(influence(mesh,0,2),.5);assert.equal(influence(mesh,0,3),.5);
 assert.equal(phaseTime(.5,2),1);assert.equal(phaseTime(1.5,2),2);
});
test('Déplacement horizontal près du minimum du pied',()=>{assert.equal(lowFootTravel([[0,0,0],[.1,0,0],[.3,.3,0]]).distance,.1);assert.equal(lowFootTravel([]),null);});
test('Serveur SPECULUM : accès limité aux modèles et adaptateurs autorisés',async()=>{
 const root=await mkdtemp(join(tmpdir(),'officina-test-'));
 const port=39000+Math.floor(Math.random()*10000);
 let child;
 try{
  await mkdir(join(root,'assets','models'),{recursive:true});await mkdir(join(root,'src'));
  const ids=['humans-superhero-female-fullbody','humans-superhero-male-fullbody','animations-ual1-standard'];
  const json=Buffer.from(JSON.stringify({asset:{version:'2.0'}}));const padding=Buffer.alloc((4-json.length%4)%4,32),chunk=Buffer.concat([json,padding]),fixture=Buffer.alloc(20+chunk.length);fixture.writeUInt32LE(0x46546c67,0);fixture.writeUInt32LE(2,4);fixture.writeUInt32LE(fixture.length,8);fixture.writeUInt32LE(chunk.length,12);fixture.writeUInt32LE(0x4e4f534a,16);chunk.copy(fixture,20);const sha256=createHash('sha256').update(fixture).digest('hex');
  const models=ids.map(id=>({id,file:'assets/models/'+id+'.glb',sha256}));
  await writeFile(join(root,'assets/catalog.json'),JSON.stringify({models}));await writeFile(join(root,'assets/GLB_MANIFEST.json'),JSON.stringify({models:models.map(m=>({id:m.id,path:m.file,sha256,bytes:fixture.length}))}));await writeFile(join(root,'package.json'),'{"version":"test"}');
  await writeFile(join(root,'assets/models/'+ids[0]+'.glb'),fixture);await writeFile(join(root,'src/organism-rig.js'),'export {};');await writeFile(join(root,'src/private.js'),'private');
  child=spawn(process.execPath,['serve.mjs',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,OFFICINA_ORIGINS:root},stdio:['ignore','pipe','pipe']});
  await new Promise((ok,no)=>{const timeout=setTimeout(()=>no(Error('server timeout')),5000);child.stdout.once('data',()=>{clearTimeout(timeout);ok();});child.once('exit',()=>{clearTimeout(timeout);no(Error('server exited'));});});
  const get=path=>fetch('http://127.0.0.1:'+port+path);
  assert.equal((await (await get('/speculum-manifest.json')).json()).models.length,3);
  assert.deepEqual(Buffer.from(await (await get('/speculum-assets/'+ids[0]+'.glb')).arrayBuffer()),fixture);
  const changed=Buffer.from(fixture);changed[changed.length-1]^=1;await writeFile(join(root,'assets/models/'+ids[0]+'.glb'),changed);assert.equal((await get('/speculum-assets/'+ids[0]+'.glb')).status,409);
  assert.equal((await get('/speculum-adapters/organism-rig.js')).status,200);
  assert.equal((await get('/speculum-adapters/private.js')).status,404);
  assert.equal((await get('/speculum.html')).status,200);
 }finally{child?.kill();await rm(root,{recursive:true,force:true});}
});
