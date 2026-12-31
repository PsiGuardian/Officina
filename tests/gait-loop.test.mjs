import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../three/build/three.module.js';
import {gaitLoop} from '../lib/gait-loop.mjs';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
test('Un raccord périodique sans altération de la source ou des gestes ponctuels',()=>{
 const t=[0,.25,.5,.75,1],p=new T.VectorKeyframeTrack('hip.position',t,[0,0,0,1,1,0,0,2,0,-1,1,0,.01,0,0]);
 const source=new T.AnimationClip('Walk_Loop',1,[p]),loop=gaitLoop(source);
 assert.equal(gaitLoop(source),loop);
 assert.equal(gaitLoop(new T.AnimationClip('Sit',1,[p])).tracks[0],p);
 assert.notEqual(p.values[12],0);
 const sample=loop.tracks[0].createInterpolant(),x=t=>sample.evaluate(t)[0];
 assert.equal(x(0),x(1));assert.ok(Math.abs((x(.001)-x(0))-(x(1)-x(.999)))<1e-5);
 const moving=p.clone();moving.values[12]=2;
 assert.equal(gaitLoop(new T.AnimationClip('Sprint_Loop',1,[moving])).tracks[0],moving);
});
test('UAL · raccord des mains, pieds et bassin sur le squelette animé',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const {GLTFLoader}=await import('../three/examples/jsm/loaders/GLTFLoader.js');
 const bytes=await readFile(join(process.env.OFFICINA_ORIGINS,'assets/models/animations/animations-ual1-standard.glb'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'69591853d817488edaa8fd9bf8fc1d821eaeaf789f8627b3cd23b41c4ed67997');
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 const names=['foot_l','foot_r','pelvis','hand_l','hand_r'];
 for(const name of ['Walk_Loop','Walk_Formal_Loop','Jog_Fwd_Loop','Sprint_Loop']){
  const source=animations.find(c=>c.name===name),loop=gaitLoop(source);
  assert.equal(loop.duration,source.duration);
  function measure(clip){
   const mixer=new T.AnimationMixer(scene),d=clip.duration,h=.0001;
   mixer.clipAction(clip).setLoop(T.LoopOnce,1).play().clampWhenFinished=true;
   const frames=[0,h,d-h,d].map(time=>{
    mixer.setTime(time);scene.updateMatrixWorld(true);
    return names.map(n=>scene.getObjectByName(n).getWorldPosition(new T.Vector3()));
   });
   mixer.stopAllAction();
   return {jump:Math.max(...names.map((_,i)=>frames[0][i].distanceTo(frames[3][i]))),
    delta:Math.max(...names.map((_,i)=>frames[1][i].sub(frames[0][i]).distanceTo(frames[3][i].sub(frames[2][i]))/h))};
  }
  const raw=measure(source),fixed=measure(loop);
  console.log(name,raw,fixed);
  assert.ok(fixed.jump<1e-6&&fixed.delta<raw.delta*.1);
 }
});
test('Le jeu embarque exactement la version qualifiée par OFFICINA',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const local=await readFile(new URL('../lib/gait-loop.mjs',import.meta.url),'utf8');
 const game=await readFile(join(process.env.OFFICINA_ORIGINS,'src/gait-loop.js'),'utf8');
 assert.equal(game,local);
});
