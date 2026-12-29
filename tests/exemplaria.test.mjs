import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFile,mkdtemp,mkdir,writeFile,symlink,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {gameAssetDescriptor,verifiedAsset} from '../lib/asset-provenance.mjs';
import {readAnatomy,readCyclePose,summarizeCycle,auditSkin} from '../lib/speculum-anatomy.mjs';
import {originsFixture} from '../tools/origins-fixture.mjs';
const root=process.env.OFFICINA_ORIGINS;
function glbFixture(){const j=Buffer.from(JSON.stringify({asset:{version:'2.0'}})),chunk=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]),f=Buffer.alloc(20+chunk.length);f.writeUInt32LE(0x46546c67,0);f.writeUInt32LE(2,4);f.writeUInt32LE(f.length,8);f.writeUInt32LE(chunk.length,12);f.writeUInt32LE(0x4e4f534a,16);chunk.copy(f,20);return f;}
test('EXEMPLARIA-01 strict descriptor size/SHA/manifest and symlink refusal, same bytes returned',async t=>{
 const f=glbFixture(),sha256=createHash('sha256').update(f).digest('hex'),id='rig',file='assets/models/rig.glb',catalog={models:[{id,file,sha256}]},manifest={models:[{id,path:file,sha256,bytes:f.length}]};
 const temp=await mkdtemp(join(tmpdir(),'exemplaria-'));t.after(()=>rm(temp,{recursive:true,force:true}));const base=join(temp,'base');await mkdir(join(base,'assets/models'),{recursive:true});await writeFile(join(base,file),f);
 const d=gameAssetDescriptor(catalog,manifest,id);assert.deepEqual(await verifiedAsset(await realpath(base),d),f);
 assert.throws(()=>gameAssetDescriptor(catalog,{models:[{...manifest.models[0],sha256:'a'.repeat(64)}]},id),/incompatible/);
 assert.throws(()=>gameAssetDescriptor(catalog,{models:[manifest.models[0],manifest.models[0]]},id),/ambigu/);
 const broken=Buffer.from(f);broken[broken.length-1]^=1;await writeFile(join(base,file),broken);await assert.rejects(verifiedAsset(base,d),/SHA-256/);await writeFile(join(base,file),f.subarray(0,-1));await assert.rejects(verifiedAsset(base,d),/Taille/);
 await rm(join(base,file));await writeFile(join(temp,'outside.glb'),f);await symlink(join(temp,'outside.glb'),join(base,file));await assert.rejects(verifiedAsset(base,d),/hors du dépôt/);
});
test('EXEMPLARIA-02 real verified male/female exact UAL rigs, nominal game scale, segments, all weights and clip cycle',{skip:!root},async t=>{
 const fixture=await originsFixture(root),{T}=fixture,bank=await fixture.load('animations-ual1-standard'),{fitModel,compatibleClips}=await fixture.src('organism-rig'),{humanHeight,statureFactor}=await fixture.src('humanitas'),{fitGarmentShells}=await fixture.src('garment-presentation');
 const catalogue=JSON.parse(await readFile(join(root,'assets/catalog.json'),'utf8')),manifest=JSON.parse(await readFile(join(root,'assets/GLB_MANIFEST.json'),'utf8'));
 const {morphologyBank}=await fixture.src('ual-morphology-presentation');
 const rows=[];
 for(const sex of ['male','female']){
  const id='humans-superhero-'+sex+'-fullbody',descriptor=gameAssetDescriptor(catalogue,manifest,id),bytes=await verifiedAsset(await realpath(root),descriptor),a={species:'human',sex:sex==='female'?'F':'M',id:'speculum-neutral',age:18},nominal=humanHeight(a)/statureFactor(a);
  const variants=[];
  for(const mode of ['source','shell']){
   const glb=await fixture.load(id),{scene}=glb,authoredHeight=new T.Box3().setFromObject(scene).getSize(new T.Vector3()).y;if(mode==='shell')assert.equal(fitGarmentShells(scene,catalogue.models.find(m=>m.id===id)).length,3);
   fitModel(scene,nominal);scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(scene);assert.ok(Math.abs(box.min.y)<1e-5);assert.ok(Math.abs(box.getSize(new T.Vector3()).y-nominal)<1e-5);
   const neutral=readAnatomy(scene),skin=auditSkin(scene);assert.equal(neutral.missing.length,0);assert.ok(neutral.pelvisM[1]>.6&&neutral.pelvisM[1]<1.2);assert.ok(Object.values(neutral.segmentsM).every(n=>n>0&&n<1));assert.ok(skin.valid,JSON.stringify(skin));
   const native=mode==='shell'?morphologyBank(glb,bank,catalogue.models.find(m=>m.id===id),catalogue.models.find(m=>m.id==='animations-ual1-standard')):bank.animations;
   const clips=compatibleClips(scene,native);assert.ok(clips.some(c=>c.name==='Walk_Loop'));const records={};
   for(const name of ['Walk_Loop','Walk_Formal_Loop','Jog_Fwd_Loop','Sprint_Loop']){
    const clip=clips.find(c=>(c.naturalitas?.source??c.name)===name);assert.ok(clip,name);if(mode==='shell')assert.equal(clip.naturalitas?.source,name);const mixer=new T.AnimationMixer(scene),action=mixer.clipAction(clip).setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();const cycle=[];let maxSegmentDriftM=0;
    for(let i=0;i<=60;i++){action.reset().play();mixer.setTime(i/60*clip.duration);scene.updateMatrixWorld(true);const r=readCyclePose(scene);assert.ok(r);cycle.push(r);const measured=readAnatomy(scene).segmentsM;maxSegmentDriftM=Math.max(maxSegmentDriftM,...Object.entries(measured).map(([k,v])=>Math.abs(v-neutral.segmentsM[k])));}
    const summary=summarizeCycle(cycle);assert.equal(summary.samples,61);assert.ok(Number.isFinite(summary.hipThoraxYawCorrelation));assert.ok(summary.feet.left.usable>0&&summary.feet.left.usable+summary.feet.left.excluded===61);assert.ok(summary.feet.right.usable>0&&summary.feet.right.usable+summary.feet.right.excluded===61);if(mode==='shell')assert.ok(maxSegmentDriftM<1e-5,JSON.stringify({name,id,maxSegmentDriftM}));records[name]={duration:clip.duration,actualClip:clip.name,maxSegmentDriftM,summary,cycle};action.stop();mixer.uncacheRoot(scene);
   }
   variants.push({mode,authoredHeight,nominal,displayHeight:box.getSize(new T.Vector3()).y,neutral,skin,records});
  }
  const [s,f]=variants,comparison={};for(const name of Object.keys(s.records))comparison[name]=Math.max(...s.records[name].cycle.map((r,i)=>Math.hypot(...r.pelvisM.map((v,j)=>v-f.records[name].cycle[i].pelvisM[j]))));
  rows.push({id,sha256:descriptor.sha256,bytes:bytes.length,variants:variants.map(v=>({...v,records:Object.fromEntries(Object.entries(v.records).map(([k,r])=>[k,{duration:r.duration,actualClip:r.actualClip,maxSegmentDriftM:r.maxSegmentDriftM,summary:r.summary}]))})),comparison});
 }
 t.diagnostic(JSON.stringify({rows}));
});
test('EXEMPLARIA-03 incomplete and corrupt rig never fabricates anatomy, skin audit detects a missing joint',async()=>{
 const T=await import('three');const root=new T.Group();assert.equal(readCyclePose(root),null);assert.ok(readAnatomy(root).missing.length>0);assert.equal(auditSkin(root).valid,false);
 const bone=new T.Bone(),outside=new T.Bone();root.add(bone);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0],3));g.setAttribute('skinWeight',new T.Float32BufferAttribute([.4,.4,0,0],4));g.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,1,0,0],4));const mesh=new T.SkinnedMesh(g);mesh.bind(new T.Skeleton([bone,outside]));root.add(mesh);const r=auditSkin(root);assert.equal(r.valid,false);assert.ok(r.rows[0].invalidIndices>0&&r.rows[0].invalidWeights>0);assert.deepEqual(r.rows[0].missingBones,[1]);
});
