// Geometry-only sampled contact audit. Uses the pinned MORPHOS exact
// triangle predicate; spatial bins and counts serve only the laboratory.
import assert from 'node:assert/strict';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {originsFixture} from './origins-fixture.mjs';

const root=resolve(process.argv[2]||'../arkhe-origins');
const output=resolve(process.argv[3]||'inspection-output/draperia.json');
const selection=process.argv.slice(4);
const quick=process.env.DRAPERIA_QUICK==='1';
assert.ok(!quick||(!selection.length&&!process.env.DRAPERIA_SEX),'Quick mode uses its own paired sample');
import {probes} from './articulatio-probes.mjs';
const detailed=quick||process.env.DRAPERIA_MAP==='1';
const retarget=process.env.DRAPERIA_RETARGET==='1';
const scope=process.env.DRAPERIA_RETARGET_SCOPE||'full';
const selectedSex=process.env.DRAPERIA_SEX;assert.ok(!selectedSex||['female','male'].includes(selectedSex),'DRAPERIA_SEX');
const {T,src,catalog,version,assets,load}=await originsFixture(root);
const lock=JSON.parse(readFileSync(join(root,'vendor/frameworks.lock.json'),'utf8'));
const pin=lock.frameworks.morphos.commit;
const {intersectExactTriangles,orient3dFiltered}=await import(pathToFileURL(join(root,'vendor/frameworks/morphos',pin,'src/geometry/exact-surface-complex.js')));
const {fitGarmentShells}=await src('garment-presentation');
const {materialSlot}=await src('humanitas');
const {compatibleClips}=await src('organism-rig');
const retargetBankClips=retarget?(await src('rig-retarget-presentation')).retargetBankClips:null;
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const report={origins:version,quick,retarget,scope,retargetAdapterSha256:retarget?sha(join(root,'src/rig-retarget-presentation.js')):null,garmentAdapterSha256:sha(join(root,'src/garment-presentation.js')),morphosCommit:pin,assets,geometryOnly:true,method:'Exact MORPHOS surface intersections on sampled poses; source partitions are a body proxy; outer faces only; hems excluded; dimension 1 or 2 counted, point contact counted separately. No closed-volume or continuous-time certification.',rows:[]};
const a=[[0,0,0],[1,0,0],[0,1,0]];
assert.equal(intersectExactTriangles(a,[[.2,.2,-1],[.2,.2,1],[.7,.2,0]]).dimension,1);
assert.equal(intersectExactTriangles(a,[[0,0,2],[1,0,2],[0,1,2]]).dimension,-1);
const mkFace=(points,ids,slot,index)=>{
 const p=ids.map(i=>points[i]),v=new T.Vector3().fromArray(p[1]).sub(new T.Vector3().fromArray(p[0])),w=new T.Vector3().fromArray(p[2]).sub(new T.Vector3().fromArray(p[0])),normal=v.cross(w);
 // Explicitly exclude degenerate/near-degenerate faces. Their count is retained.
 if(normal.lengthSq()<1e-22)return null;
 const lo=[0,1,2].map(j=>Math.min(...p.map(v=>v[j]))),hi=[0,1,2].map(j=>Math.max(...p.map(v=>v[j])));
 return {p,lo,hi,slot,index};
};
function points(mesh){const g=mesh.geometry;return Array.from({length:g.attributes.position.count},(_,i)=>mesh.localToWorld(mesh.getVertexPosition(i,new T.Vector3())).toArray());}
function faces(mesh,slot,count){const p=points(mesh),idx=mesh.geometry.index.array,result=[];let degenerate=0;for(let i=0;i<count;i+=3){const f=mkFace(p,[idx[i],idx[i+1],idx[i+2]],slot,i/3);if(f)result.push(f);else degenerate++;}return {result,degenerate};}
const cellsFor=(f,visit)=>{const a=f.lo.map(v=>Math.floor(v/.055)),b=f.hi.map(v=>Math.floor(v/.055));for(let x=a[0];x<=b[0];x++)for(let y=a[1];y<=b[1];y++)for(let z=a[2];z<=b[2];z++)visit(x+','+y+','+z);};
const overlaps=(a,b)=>a.lo.every((x,j)=>x<=b.hi[j]&&b.lo[j]<=a.hi[j]);
function indexFaces(faces){const cells=new Map();for(const f of faces)cellsFor(f,k=>{let list=cells.get(k);if(!list)cells.set(k,list=[]);list.push(f);});return cells;}
function measure(outer,grid,rest,accept=()=>true){
 let candidates=0,segments=0,areas=0,pointContacts=0;
 const affected=new Set(),bySource={},examples=[],contacts=[],perFace=new Map();
 for(const a of outer){const seen=new Set();cellsFor(a,k=>{for(const b of grid.get(k)??[]){
  if(seen.has(b)||!overlaps(a,b)||!accept(a,b))continue;seen.add(b);
  candidates++;
  // Exact-sign plane rejection, supplied by the same pinned framework.
  const separated=(u,v)=>{const first=orient3dFiltered(...u.p,v.p[0]).sign;return first!==0&&v.p.slice(1).every(p=>orient3dFiltered(...u.p,p).sign===first);};
  if(separated(a,b)||separated(b,a))continue;
  const result=intersectExactTriangles(a.p,b.p);
  if(result.dimension<0)continue;
  if(result.dimension===0){pointContacts++;continue;}
  if(result.dimension===1)segments++;else areas++;
  affected.add(a.index);
  if(detailed){contacts.push([a.index,b.slot,b.index,result.dimension]);perFace.set(a.index,(perFace.get(a.index)||0)+1);}
  bySource[b.slot]=(bySource[b.slot]||0)+1;
  if(examples.length<12)examples.push({outerFace:a.index,bodyPartition:b.slot,bodyFace:b.index,dimension:result.dimension});
 }});}
 const result={candidates,segments,areas,pointContacts,affectedFaces:affected.size,bySource,examples};
 if(detailed){
  const faces=[...perFace].sort((a,b)=>a[0]-b[0]),regions={};
  for(const [id,pairs] of faces){
   const region=rest[id][3],v=regions[region]??={faces:0,pairs:0};v.faces++;v.pairs+=pairs;
  }
  assert.equal(faces.length,affected.size);assert.equal(contacts.length,segments+areas);
  Object.assign(result,{regions,faceCounts:faces,contacts});
 }
 return result;
}
// The regions are labelled on the unanimated stock mesh, not on world axes
// after animation. They are diagnostic bands, not anatomical segmentation.
function region(slot,x,y){
 x=Math.abs(x);
 if(slot==='lower'){
  if(y>.68&&y<.95&&x<.075)return 'entrejambe';
  if(y>=.95)return 'ceinture';
  if(y>.63)return 'cuisse';
  if(y>.40)return 'genou';
  return 'bas-jambe';
 }
 if(slot==='top'){
  if(x>.29)return 'manche';
  if(y>1.46&&x<.13)return 'col';
  if(y>1.33&&x>.15)return 'aisselle';
  return 'torse';
 }
 return slot;
}
function restFaces(g,slot){
 const p=g.attributes.position,result=[],idx=g.index;
 for(let i=0;i<idx.count;i+=3){
  const v=new T.Vector3();for(let j=0;j<3;j++)v.add(new T.Vector3().fromBufferAttribute(p,idx.getX(i+j)));
  v.multiplyScalar(1/3);result.push([...v.toArray(),region(slot,v.x,v.y)]);
 }
 return result;
}
const bank=await load('animations-ual1-standard');
for(const sex of ['female','male'].filter(s=>!selectedSex||s===selectedSex)){
 const id='humans-superhero-'+sex+'-fullbody',model=catalog.find(m=>m.id===id);
 const {scene,animations}=await load(id),clips=[...animations,...(retarget?retargetBankClips(scene,model,bank,catalog.find(m=>m.id==='animations-ual1-standard'),{scope}):compatibleClips(scene,bank.animations))];
 const meshes=[];scene.traverse(o=>{if(o.isSkinnedMesh&&['skin','top','lower','shoes'].includes(materialSlot(o.material.name)))meshes.push({mesh:o,slot:materialSlot(o.material.name),original:o.geometry});});
 if(detailed){report.restFaceMap??={};report.restFaceMap[sex]=Object.fromEntries(meshes.map(r=>[r.slot,restFaces(r.original,r.slot)]));}
 assert.equal(fitGarmentShells(scene,model).length,3);for(const r of meshes)r.shell=r.mesh.geometry;
 const names=quick?probes.map(([name])=>name):selection.length?selection:['A_TPose','Walk_Loop','Sitting_Idle_Loop','Sitting_Enter','Crouch_Idle_Loop'];
 const mixer=new T.AnimationMixer(scene);
 for(const name of names){
  const clip=clips.find(c=>c.name===name);assert.ok(clip||name==='BIND',name);
  mixer.stopAllAction();
  if(clip){const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();}
  for(const phase of quick?[probes.find(([id])=>id===name)[1]]:name==='A_TPose'||name==='BIND'?[0]:[0,.25,.5,.75]){
   if(clip)mixer.setTime(phase*clip.duration);scene.updateMatrixWorld(true);
   const started=performance.now(),source=[];let sourceDegenerate=0;
   for(const r of meshes){r.mesh.geometry=r.original;const f=faces(r.mesh,r.slot,r.original.index.count);source.push(...f.result);sourceDegenerate+=f.degenerate;r.mesh.geometry=r.shell;}
   const grid=indexFaces(source);
   const bone=name=>scene.getObjectByName(name).getWorldPosition(new T.Vector3());
   const row={sex,clip:name,phase,timeS:clip?phase*clip.duration:0,sourceFaces:source.length,sourceDegenerate,slots:{},
    geometry:{hipWidthM:bone('thigh_l').distanceTo(bone('thigh_r')),thighLengthM:bone('thigh_l').distanceTo(bone('calf_l')),shankLengthM:bone('calf_l').distanceTo(bone('foot_l')),upperArmLengthM:bone('upperarm_l').distanceTo(bone('lowerarm_l')),forearmLengthM:bone('lowerarm_l').distanceTo(bone('hand_l'))}};
   for(const r of meshes.filter(r=>r.original!==r.shell)){
    const outer=faces(r.mesh,r.slot,r.original.index.count);
    row.slots[r.slot]={outerFaces:outer.result.length,outerDegenerate:outer.degenerate,...measure(outer.result,grid,detailed?report.restFaceMap[sex][r.slot]:null)};
   }
   // Separate crossings of the two medial source surfaces from cloth
   // crossings. Exclude topologically adjacent triangles and same-side pairs.
   if(detailed){
    const rest=report.restFaceMap[sex].lower;
    const medial=source.filter(f=>f.slot==='lower'&&rest[f.index][3]==='entrejambe');
    const self=measure(medial,indexFaces(medial),rest,(a,b)=>a.index<b.index&&rest[a.index][0]*rest[b.index][0]<0&&!a.p.some(p=>b.p.some(q=>p.every((v,j)=>v===q[j]))));
    row.medialSourceCrossings={segments:self.segments,areas:self.areas,pointContacts:self.pointContacts,contacts:self.contacts};
   }
   row.elapsedMs=Math.round(performance.now()-started);report.rows.push(row);
   console.log(sex,name,phase,Object.fromEntries(Object.entries(row.slots).map(([k,v])=>[k,v.affectedFaces])),row.elapsedMs+'ms');
  }
 }
}
mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2)+'\n');
