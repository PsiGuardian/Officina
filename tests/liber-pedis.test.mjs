import test from 'node:test';
import assert from 'node:assert/strict';
import {originsFixture} from '../tools/origins-fixture.mjs';

const root=process.env.GESTUS_ORIGINS;
test('FTB-018 · garde de la chaussure et appui opposé sur deux GLB',{skip:!root},async()=>{
 const {T,load,src,catalog}=await originsFixture(root);
 const {fitModel,compatibleClips}=await src('organism-rig');
 const {materialSlot}=await src('humanitas');
 const {fitGarmentShells}=await src('garment-presentation');
 const {rigChains,createBodyProxy}=await src('contact-presentation');
 const {footballBoots}=await src('football-boots');
 const {createGesture}=await src('football-gestures');
 const {poseFootballGesture}=await src('football-presentation');
 const bank=await load('animations-ual1-standard');
 for(const sex of ['female','male']){
  const model=catalog.find(m=>m.id==='humans-superhero-'+sex+'-fullbody');
  const {scene}=await load(model.id);
  const clip=compatibleClips(scene,bank.animations).find(c=>c.name==='Idle_Loop');
  assert.ok(clip);
  fitGarmentShells(scene,model);
  fitModel(scene,sex==='female'?1.66:1.76);
  const holder=new T.Group();holder.add(scene);holder.updateMatrixWorld(true);
  const legs=rigChains(holder,['thigh_','calf_','foot_']),body=createBodyProxy(holder);
  const boots=footballBoots(holder,legs);assert.ok(boots);
  const mixer=new T.AnimationMixer(scene);
  mixer.clipAction(clip).play();mixer.setTime(.1);
  scene.updateMatrixWorld(true);
  let shoes;scene.traverse(o=>{if(o.isSkinnedMesh&&materialSlot(o.material.name)==='shoes')shoes=o});
  const count=shoes.geometry.userData.garment.outerCount;
  assert.ok(count>0);
  const v=new T.Vector3();
  let minimum=Infinity,closest=null;
  for(let cm=35;cm<=80;cm+=5)for(const side of [1,-1]){
   const center=new T.Vector3(0,.11,cm/100);
   const s=createGesture({id:'player',angle:0,x:0,z:0},{x:0,h:.11,z:center.z},'stepover',side);
   const moving=legs[side>0?0:1][2],support=legs[side>0?1:0][2];
   const start=support.getWorldPosition(new T.Vector3());
   let sample, gap=Infinity,accepted=0,peak=0,cross=Infinity,finish=-Infinity;
   for(let frame=0;frame<=64;frame++){
    s.elapsed=s.duration*frame/64;
    const saved=new Map();
    const res=poseFootballGesture(legs,body,s,0,b=>saved.set(b,b.quaternion.clone()),boots);
    if(res)accepted++;
    scene.updateMatrixWorld(true);
    assert.ok(support.getWorldPosition(v).distanceTo(start)<1e-6);
    moving.getWorldPosition(v);
    peak=Math.max(peak,v.y);cross=Math.min(cross,side*v.x);finish=Math.max(finish,side*v.x);
    for(let i=0;i<count;i++){
     shoes.getVertexPosition(i,v).applyMatrix4(shoes.matrixWorld);
     const separation=v.distanceTo(center)-.11;
     if(separation<gap){gap=separation;sample=[frame,i]}
    }
    for(const [bone,q] of saved)bone.quaternion.copy(q);
    scene.updateMatrixWorld(true);
   }
   if(gap<minimum){minimum=gap;closest={cm,side,sample}}
   assert.equal(accepted,63,'Toutes les poses intérieures doivent être acceptées');
   assert.ok(peak>.32&&cross<-.09&&finish>.15,'La cheville franchit le ballon');
   assert.ok(Number.isFinite(gap)&&gap>.01,'Marge minimale de 1 cm aux sommets des chaussures');
  }
  console.log({sex,minimum,closest});
 }
});
