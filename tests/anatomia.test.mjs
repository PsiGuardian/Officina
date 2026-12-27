import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originsFixture} from '../tools/origins-fixture.mjs';

const root=process.env.ANATOMIA_ORIGINS;
test('ANATOMIA : 43 clips, offsets et dimensions anatomiques, cache et banque intacte',{skip:!root},async()=>{
 const {T,src,catalog,load}=await originsFixture(root);
 const {retargetBankClips}=await src('rig-retarget-presentation');
 const bank=await load('animations-ual1-standard'),spec=catalog.find(m=>m.id==='animations-ual1-standard');
 const digest=()=>{const h=createHash('sha256');for(const c of bank.animations)for(const t of c.tracks){h.update(Buffer.from(t.times.buffer,t.times.byteOffset,t.times.byteLength));h.update(Buffer.from(t.values.buffer,t.values.byteOffset,t.values.byteLength));}return h.digest('hex')};
 const before=digest(),sizes=clips=>clips.flatMap(c=>c.tracks).reduce((s,t)=>s+t.times.byteLength+t.values.byteLength,0);
 assert.equal(bank.animations.length,43);
 for(const sex of ['female','male']){
  const model=catalog.find(m=>m.id==='humans-superhero-'+sex+'-fullbody'),{scene}=await load(model.id);
  const rest=new Map();scene.traverse(o=>{if(o.isBone)rest.set(o.name,{position:o.position.clone(),scale:o.scale.clone()})});
  const span=()=>scene.getObjectByName('thigh_l').getWorldPosition(new T.Vector3()).distanceTo(scene.getObjectByName('thigh_r').getWorldPosition(new T.Vector3()));
  scene.updateMatrixWorld(true);const width=span();
  const clips=retargetBankClips(scene,model,bank,spec);
  assert.equal(clips.length,43);assert.equal(retargetBankClips(scene,model,bank,spec),clips);assert.notEqual(clips,bank.animations);
  assert.ok(sizes(clips)<sizes(bank.animations));
  const mixer=new T.AnimationMixer(scene);
  for(const [i,c] of clips.entries()){
   assert.equal(c.name,bank.animations[i].name);assert.equal(c.duration,bank.animations[i].duration);
   mixer.stopAllAction();const action=mixer.clipAction(c);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
   for(const at of [0,.25,.5,.75,1]){
    mixer.setTime(at*c.duration);scene.updateMatrixWorld(true);
    for(const [name,r] of rest){const bone=scene.getObjectByName(name);if(name!=='pelvis')assert.ok(bone.position.distanceTo(r.position)<1e-6,name);assert.ok(bone.scale.distanceTo(r.scale)<1e-6,name);assert.ok(Number.isFinite(bone.quaternion.lengthSq()));}
    assert.ok(Math.abs(span()-width)<1e-5,sex+' '+c.name);
   }
  }
  mixer.stopAllAction();
  const partial=retargetBankClips(scene,model,bank,spec,{scope:'legs'});assert.equal(partial.length,43);assert.equal(retargetBankClips(scene,model,bank,spec,{scope:'legs'}),partial);
  assert.equal(retargetBankClips(scene,{...model,sha256:'invalid'},bank,spec)[0],bank.animations[0]);
  console.log(sex,'hip m',width,'raw logical key bytes',sizes(bank.animations),'full',sizes(clips),'legs',sizes(partial));
 }
 assert.equal(digest(),before);
});
