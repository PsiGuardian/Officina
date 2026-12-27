import assert from 'node:assert/strict';
import {originsFixture} from './origins-fixture.mjs';
const {T,src,catalog,version,assets,load}=await originsFixture(process.argv[2]);
const {compatibleClips}=await src('organism-rig');
const {fitGarmentShells}=await src('garment-presentation'),{materialSlot}=await src('humanitas');
const {meshPoints,triangles,nearestSurface,sampledIndices}=await import('../lib/speculum-measure.mjs');
const lib=await load('animations-ual1-standard'),report=[];
for(const sex of ['female','male'])for(const mode of ['source','shell']){
 const id='humans-superhero-'+sex+'-fullbody',model=catalog.find(m=>m.id===id),{scene}=await load(id);
 if(mode==='shell')assert.equal(fitGarmentShells(scene,model).length,3);
 const clip=compatibleClips(scene,lib.animations).find(c=>c.name==='Walk_Loop');assert.ok(clip);
 const mixer=new T.AnimationMixer(scene);mixer.clipAction(clip).play();
 const meshes=[];scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push({mesh:o,slot:materialSlot(o.material.name)});});
 for(const phase of [0,.5]){
  mixer.setTime(phase*clip.duration);scene.updateMatrixWorld(true);
  const surface=meshes.filter(m=>m.slot==='skin').flatMap(m=>triangles(m.mesh));
  const layers=meshes.filter(m=>['top','lower','shoes'].includes(m.slot)).map(({mesh,slot})=>{
   const p=meshPoints(mesh),hits=sampledIndices(mesh).map(i=>nearestSurface(p[i],surface));assert.ok(hits.every(h=>h&&Number.isFinite(h.distance)));
   return {slot,count:hits.length,min:Math.min(...hits.map(h=>h.distance)),opposed:hits.filter(h=>h.signed<-.001).length};
  });
  assert.equal(layers.length,3);report.push({id,mode,phase,clip:clip.name,layers});
 }
}
console.log(JSON.stringify({origins:version,geometryOnly:true,assets:assets,report},null,2));
