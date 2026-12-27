import {resolve,join} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originsFixture} from './origins-fixture.mjs';
const {T,src,catalog,version,assets,load,document}=await originsFixture(process.argv[2]);
const out=resolve(process.argv[3]||'inspection-output');
const {compatibleClips}=await src('organism-rig'),{animationFor}=await src('animation-selection');
const {fitGarmentShells}=await src('garment-presentation'),{materialSlot}=await src('humanitas');
const report={origins:version,geometryOnly:true,assets,actors:[]};
const bankId='animations-ual1-standard',lib=await load(bankId);
const fingerprints=new WeakMap();
const clipFingerprint=c=>{
 if(fingerprints.has(c))return fingerprints.get(c);
 const h=createHash('sha256');h.update(JSON.stringify([c.name,c.duration]));
 for(const t of c.tracks)h.update(JSON.stringify([t.name,t.getInterpolation(),Array.from(t.times),Array.from(t.values)]));
 const digest=h.digest('hex');fingerprints.set(c,digest);return digest;
};
const structure=id=>{
 const m=catalog.find(x=>x.id===id),d=document(id);
 return {id,file:m.file,source:m.source,license:m.license,sha256:m.sha256,
  skinJoints:(d.skins??[]).map(s=>s.joints.map(i=>d.nodes[i].name)),
  meshes:(d.meshes??[]).map(mesh=>({name:mesh.name,primitives:mesh.primitives.map(p=>({material:d.materials?.[p.material]?.name,positionAccessor:p.attributes.POSITION,indices:p.indices,vertexCount:d.accessors[p.attributes.POSITION].count}))})),
  nodes:(d.nodes??[]).filter(n=>n.mesh!==undefined).map(n=>({name:n.name,mesh:n.mesh,skin:n.skin,extras:n.extras??null})),
  materials:(d.materials??[]).map(m=>({name:m.name,normalTexture:m.normalTexture??null,pbr:m.pbrMetallicRoughness??{},alphaMode:m.alphaMode??'OPAQUE'})),
  embeddedClipCount:d.animations?.length??0};
};
report.inventory=[structure(bankId)];
report.trackBindings=[...new Set(lib.animations.flatMap(c=>c.tracks.map(t=>t.name)))];
const bindingIndex=new Map(report.trackBindings.map((v,i)=>[v,i]));
report.clipBank=lib.animations.map(c=>({name:c.name,durationS:c.duration,tracks:c.tracks.length,sha256:clipFingerprint(c),bindings:c.tracks.map(t=>bindingIndex.get(t.name))}));

mkdirSync(out,{recursive:true});
for(const sex of ['female','male']){
 const id='humans-superhero-'+sex+'-fullbody',model=catalog.find(m=>m.id===id);
 const {scene,animations}=await load(id),clips=[...animations,...compatibleClips(scene,lib.animations)];
 const clip=animationFor(clips,{species:'human',sex:sex==='female'?'F':'M',age:30,action:{id:'errer',stage:'move'}});
 assert.ok(clip);const actor={sex,clip:clip.name,duration:clip.duration,tracks:clip.tracks.length,meshes:[]};
 report.actors.push(actor);report.inventory.push(structure(id));
 actor.compatibleClips=clips.map(c=>({name:c.name,durationS:c.duration,tracks:c.tracks.length,sha256:clipFingerprint(c)}));
 actor.nativeClipCount=animations.length;
 actor.rigNodeNames=[];scene.traverse(o=>{if(o.isBone)actor.rigNodeNames.push(o.name);});
 actor.selectedWalkSha256=clipFingerprint(clip);

 const frames=[];
 function sample(side=false){
  scene.updateMatrixWorld(true);const meshes=[],bones=[];
  const xyz=v=>[side?v.z:v.x,v.y,side?-v.x:v.z].map(x=>+x.toFixed(5));
  scene.traverse(o=>{
   if(o.isBone&&o.parent.isBone)bones.push([o.parent,o].map(b=>xyz(b.getWorldPosition(new T.Vector3()))));
   if(!o.isSkinnedMesh)return;
   const g=o.geometry,slot=materialSlot(o.material.name);
   if(!frames.length)actor.meshes.push({name:o.name,material:o.material.name,slot,vertices:g.attributes.position.count});
   const points=Array.from({length:g.attributes.position.count},(_,i)=>xyz(o.localToWorld(o.getVertexPosition(i,new T.Vector3()))));
   meshes.push({slot,points,index:Array.from(g.index.array)});
  });frames.push({bones,meshes});
 }
 sample();
 const raw=frames[0].meshes,skin=raw.find(m=>m.slot==='skin'),used=new Set(skin.index);
 actor.sharedPositions=raw.filter(m=>['top','lower','shoes'].includes(m.slot)).map(m=>({
  slot:m.slot,samePositions:JSON.stringify(m.points)===JSON.stringify(skin.points),
  sharedIndices:[...new Set(m.index)].filter(i=>used.has(i)).length
 }));
 actor.shells=fitGarmentShells(scene,model);assert.equal(actor.shells.length,3);sample();
 const mixer=new T.AnimationMixer(scene);mixer.clipAction(clip).play();
 for(const phase of [0,.25,.5,.75]){mixer.setTime(phase*clip.duration);sample(true);}
 assert.ok(frames.every(f=>f.bones.length&&f.meshes.length));
 writeFileSync(join(out,sex+'.local.json'),JSON.stringify(frames));
}
assert.equal(report.actors.length,2);
assert.ok(report.inventory.every(i=>i.source&&i.license&&i.sha256));
report.walkComparison={sameSelectedCurves:report.actors[0].selectedWalkSha256===report.actors[1].selectedWalkSha256,sharedClipSource:bankId,selected:report.actors.map(a=>({sex:a.sex,clip:a.clip,sha256:a.selectedWalkSha256})),compatibleClipCounts:report.actors.map(a=>({sex:a.sex,count:a.compatibleClips.length})),note:'Identical source curves do not imply identical world-space poses; no custom retargeting or render layers measured.'};
writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(report);
