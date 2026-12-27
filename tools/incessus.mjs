import assert from 'node:assert/strict';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import {originsFixture} from './origins-fixture.mjs';

// Compare heel motion to a hypothetical flat belt at the GRESSUS reference speed.
// A low heel is only a candidate stance. Join intervals across the loop boundary.
export function heelWindows(points,seconds,speed,band=.01){
 const n=points.length;
 assert.ok(n>=4&&[seconds,speed,band].every(Number.isFinite)&&seconds>0&&speed>=0&&band>0);
 assert.ok(points.every(p=>p.length===3&&p.every(Number.isFinite)));
 const minY=Math.min(...points.map(p=>p[1])),low=points.map(p=>p[1]<=minY+band);
 const pivot=low.indexOf(false),windows=[];
 if(pivot<0)return {minY,windows};
 let start=null,peak=0;
 for(let k=pivot+1;k<=pivot+n;k++){
  if(!low[k%n]){
   if(start!==null&&k-start>=3)windows.push({first:start%n,last:(k-1)%n,samples:k-start,peakM:peak});
   start=null;peak=0;continue;
  }
  start??=k;
  const [x,,z]=points[k%n],[x0,,z0]=points[start%n];
  peak=Math.max(peak,Math.hypot(x-x0,z-z0+speed*seconds*(k-start)/n));
 }
 return {minY,windows};
}

export async function inspect(root,mode='base'){
 assert.ok(['base','full','legs'].includes(mode));
 const {load,catalog,assets,src,T,version}=await originsFixture(root);
 const {fitModel,compatibleClips}=await src('organism-rig');
 const {gaitProfile}=await src('gressus-presentation');
 const {materialSlot}=await src('humanitas');
 const {fitGarmentShells}=await src('garment-presentation');
 const bank=await load('animations-ual1-standard'),rows=[],samples=240;
 const spec=id=>catalog.find(m=>m.id===id);
 for(const sex of ['female','male']){
  const model=spec('humans-superhero-'+sex+'-fullbody'),profile=gaitProfile(model,catalog);
  assert.ok(profile,'Uncalibrated GLB');
  const {scene}=await load(model.id);
  const clips=mode==='base'?compatibleClips(scene,bank.animations):
   (await src('rig-retarget-presentation')).retargetBankClips(scene,model,bank,spec('animations-ual1-standard'),{scope:mode});
  fitModel(scene,sex==='female'?1.66:1.76);
  fitGarmentShells(scene,model);
  scene.updateMatrixWorld(true);
  const meshes=[];scene.traverse(o=>{if(o.isSkinnedMesh&&materialSlot(o.material.name)==='shoes')meshes.push(o)});
  assert.equal(meshes.length,1);
  const shoe=meshes[0],count=shoe.geometry.userData.garment.outerCount;
  const vertex=i=>shoe.getVertexPosition(i,new T.Vector3()).applyMatrix4(shoe.matrixWorld).toArray();
  const rest=Array.from({length:count},(_,i)=>({i,p:vertex(i)}));
  const heels=['l','r'].map(side=>{
   const ankle=scene.getObjectByName('foot_'+side).getWorldPosition(new T.Vector3());
   const half=rest.filter(({p})=>p[0]*ankle.x>0);
   const floor=Math.min(...half.map(({p})=>p[1]));
   const sole=half.filter(({p})=>p[1]<=floor+.01);
   const back=Math.min(...sole.map(({p})=>p[2]));
   const dist=({p})=>Math.hypot(p[0]-ankle.x,p[1]-floor,p[2]-back);
   const heel=sole.sort((a,b)=>dist(a)-dist(b))[0];assert.ok(heel&&heel.p[2]<ankle.z);
   return {side,index:heel.i};
  });
  const mixer=new T.AnimationMixer(scene);
  for(const [name,ref] of Object.entries(profile)){
   const clip=clips.find(c=>c.name===name);assert.equal(clip.duration,ref.duration);
   mixer.clipAction(clip).play();
   const traces=heels.map(()=>[]);
   for(let i=0;i<samples;i++){
    mixer.setTime(i*clip.duration/samples);scene.updateMatrixWorld(true);
    heels.forEach((h,j)=>traces[j].push(vertex(h.index)));
   }
   mixer.stopAllAction();
   rows.push({sex,name,duration:clip.duration,referenceMps:ref.speed,cycleM:ref.speed*clip.duration,
    cyclesPerMinute:60/clip.duration,heels:heels.map((h,j)=>({...h,...heelWindows(traces[j],clip.duration,ref.speed),trace:traces[j]}))});
  }
 }
 return {version,mode,assets,samples,bandM:.01,geometryOnly:true,rows};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [root='../arkhe-origins',mode='base',file='inspection-output/incessus-'+mode+'.json']=process.argv.slice(2);
 const report=await inspect(root,mode);
 mkdirSync(dirname(file),{recursive:true});writeFileSync(file,JSON.stringify(report)+'\n');
 for(const r of report.rows)console.log(r.sex,r.name,r.cyclesPerMinute.toFixed(1),r.heels.map(h=>h.windows.map(w=>[w.samples,+(w.peakM*100).toFixed(2)])));
}
