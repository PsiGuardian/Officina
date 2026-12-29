import test from 'node:test';
import assert from 'node:assert/strict';
import {scanPenetrations,stockRegion} from '../lib/penetratio.mjs';
import {createPenetrationArtifact,validatePenetrationImport,validatePenetrationParameters,frameComparison} from '../lib/speculum-penetration.mjs';
const m=(slot,p,id=slot)=>({id,slot,positions:new Float64Array(p.flat()),bind:new Float64Array(p.flat()),indices:new Uint32Array([0,1,2]),rimStart:null}),a=[[0,0,0],[1,0,0],[0,1,0]],pair=(p,q)=>scanPenetrations({model:'fixture',meshes:[m('top',p),m('skin',q)],pairs:['top-skin'],region:'all'});
test('PENETRATIO exact MORPHOS witnesses: segment, coplanar area, shared boundary, point, absence',()=>{
 const x=pair(a,[[.25,0,-1],[.25,0,1],[.25,1,0]]);assert.equal(x.summary[0].segment,1);assert.equal(x.hits[0].dimension,1);assert.equal(x.hits[0].a.triangle,0);assert.equal(x.hits[0].b.triangle,0);assert.ok(Math.abs(x.hits[0].lengthM-.75)<1e-12);assert.equal(x.hits[0].vertices.length,2);
 const area=pair(a,a);assert.equal(area.summary[0].coplanar,1);assert.equal(area.hits[0].dimension,2);assert.ok(Math.abs(area.hits[0].areaM2-.5)<1e-12);
 const shared=pair(a,[[0,0,0],[1,0,0],[0,-1,0]]);assert.equal(shared.summary[0].sharedEdge,1);assert.equal(shared.summary[0].segment,0);assert.equal(shared.hits[0].kind,'shared-edge');
 const point=pair(a,[[0,0,0],[-1,0,1],[0,-1,1]]);assert.equal(point.summary[0].point,1);assert.equal(point.summary[0].segment,0);
 const far=pair(a,[[3,0,0],[4,0,0],[3,1,0]]);assert.equal(far.hitCount,0);assert.equal(far.exactTests,0);
 const absent=scanPenetrations({model:'fixture',meshes:[m('top',a)],pairs:['outer-top'],region:'all'});assert.equal(absent.summary[0].available,false);assert.equal(absent.hitCount,0);
});
test('PENETRATIO regions are stock bind charts; parameters and imported provenance/cadence validated',async()=>{
 assert.equal(stockRegion([[0,1.56,0],[.1,1.6,0],[-.1,1.57,0]],'humans-superhero-male-fullbody'),'collar');assert.equal(stockRegion([[.5,1.4,0],[.55,1.4,0],[.55,1.5,0]],'humans-superhero-male-fullbody'),'cuff');assert.equal(stockRegion([[.5,1.4,0],[.55,1.4,0],[.55,1.5,0]],'unknown'),'other');
 assert.throws(()=>validatePenetrationParameters({pairs:['top-skin'],region:'all',phases:[.7,.3]}));assert.throws(()=>validatePenetrationParameters({pairs:['top-skin','top-skin'],region:'all',phases:[0]}));
 const identity={scene:'SPECULUM/penetration',clip:'test',actors:[{},{}]},params=validatePenetrationParameters({pairs:['top-skin'],region:'all',phases:[.5]});
 const result=pair(a,[[.25,0,-1],[.25,0,1],[.25,1,0]]),frames=[{phase:.5,actors:[{id:'a',clipPhase:.5,timeS:.5,result},{id:'b',clipPhase:.5,timeS:.5,result}]}],artifact=await createPenetrationArtifact(identity,params,frames);
 assert.equal(artifact.evidenceSha256.length,64);assert.deepEqual(validatePenetrationImport({measurements:{penetration:artifact}},identity).parameters,params);assert.throws(()=>validatePenetrationImport(artifact,{...identity,clip:'other'}));assert.equal(frameComparison(frames[0],[{id:'a',assetSha256:'x',topologySha256:'t'},{id:'a',assetSha256:'x',topologySha256:'u'}]).sameTopology,false);
 const altered=structuredClone(frames);altered[0].actors[0].result.hits[0].vertices[0][0]+=.001;assert.notEqual((await createPenetrationArtifact(identity,params,altered)).evidenceSha256,artifact.evidenceSha256);
});

import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {prepareSpeculumSource,serveSpeculumSource} from '../lib/speculum-source.mjs';
test('PENETRATIO baseline/current mounts have distinct fingerprinted adapters, no arbitrary route or modified port',async()=>{
 const root=await mkdtemp(join(tmpdir(),'officina-penetratio-'));
 try{
  const ids=['humans-superhero-female-fullbody','humans-superhero-male-fullbody','animations-ual1-standard'];
  // Minimal valid GLB: header + JSON chunk; route verification checks exact bytes.
  const data=Buffer.from('{"asset":{"version":"2.0"}} '),glb=Buffer.alloc(20+data.length);glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(data.length,12);glb.writeUInt32LE(0x4e4f534a,16);data.copy(glb,20);
  const sha=createHash('sha256').update(glb).digest('hex'),models=ids.map(id=>({id,file:'assets/models/'+id+'.glb',sha256:sha})),manifest=models.map(m=>({id:m.id,path:m.file,sha256:sha,bytes:glb.length}));
  for(const name of ['current','base']){const dir=join(root,name);await mkdir(join(dir,'src'),{recursive:true});await mkdir(join(dir,'assets/models'),{recursive:true});await writeFile(join(dir,'package.json'),JSON.stringify({version:'test'}));await writeFile(join(dir,'assets/catalog.json'),JSON.stringify({models}));await writeFile(join(dir,'assets/GLB_MANIFEST.json'),JSON.stringify({models:manifest}));for(const m of models)await writeFile(join(dir,m.file),glb);await writeFile(join(dir,'src/organism-rig.js'),'export const revision='+JSON.stringify(name)+';');await writeFile(join(dir,'src/unadmitted.js'),'private');}
  const a=await prepareSpeculumSource(join(root,'current')),b=await prepareSpeculumSource(join(root,'base'),'speculum-baseline');assert.notEqual(a.manifest.renderIdentity.sha256,b.manifest.renderIdentity.sha256);assert.deepEqual(a.manifest.models,b.manifest.models);
  const req={method:'GET'},response=()=>({code:null,data:null,writeHead(code){this.code=code;return this;},end(data){this.data=data;return this;}});
  let r=response();assert.equal(await serveSpeculumSource(a,'/speculum-baseline-adapters/organism-rig.js',req,r),false);
  r=response();assert.equal(await serveSpeculumSource(b,'/speculum-baseline-adapters/unadmitted.js',req,r),false);
  r=response();assert.ok(await serveSpeculumSource(b,'/speculum-baseline-adapters/organism-rig.js',req,r));assert.equal(r.code,200);assert.match(r.data.toString(),/base/);
  await writeFile(join(root,'base/src/organism-rig.js'),'changed');r=response();assert.ok(await serveSpeculumSource(b,'/speculum-baseline-adapters/organism-rig.js',req,r));assert.equal(r.code,409);
 }finally{await rm(root,{recursive:true,force:true});}
});
