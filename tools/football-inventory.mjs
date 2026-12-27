import {nativeFootball} from '../lib/football-native.mjs';
import {resolve,join} from 'node:path';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'../arkhe-origins');
const native=await nativeFootball(root),{PITCH,URBAN}=native;
const {originsFixture}=await import('./origins-fixture.mjs'),fixture=await originsFixture(root),{T,catalog,load,version}=fixture;
const inventory=[];
for(const id of ['football-district','football-ball','football-stadium']){
 const m=catalog.find(m=>m.id===id),file=join(root,m.file),bytes=readFileSync(file);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 const entry={id,file:m.file,role:m.role,license:m.license,sha256:m.sha256,bytes:statSync(file).size,meshes:j.meshes.length};
 if(id==='football-stadium'){
  entry.nodes=j.nodes.length;entry.status='Catalogue: aperçu de stade, sans contrat PITCH; non chargé dans la scène jouable.';
 }else{
  const {scene}=await load(id);
  if(id==='football-district')scene.position.sub(new T.Vector3(URBAN.originX,URBAN.originY,URBAN.originZ));
  scene.updateMatrixWorld(true);
  entry.bounds=new T.Box3().setFromObject(scene).getSize(new T.Vector3()).toArray();
  entry.parts=[];scene.traverse(o=>{if(o.isMesh){const b=new T.Box3().setFromObject(o);entry.parts.push({name:o.name,material:o.material.name,min:b.min.toArray(),max:b.max.toArray()});o.material.side=T.DoubleSide;}});
  if(id==='football-district'){
   const ray=new T.Raycaster(),grid=[];
   for(const x of [-PITCH.lineX,-10,0,10,PITCH.lineX])for(const z of [-PITCH.lineZ,0,PITCH.lineZ]){
    ray.set(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(scene,true)[0];grid.push({x,z,y:hit?.point.y??null,material:hit?.object.material.name??null});
   }
   entry.surfaceSamples=grid;
   // Horizontal ray probes through the contractual goal plane. Results identify
   // nearby source geometry without treating combined meshes as individual posts.
   entry.goalProbes=[];
   for(const side of [-1,1])for(const z of [-PITCH.goalHalf,0,PITCH.goalHalf])for(const y of [.5,PITCH.goalHeight]){
    const x=side*PITCH.lineX;ray.set(new T.Vector3(x-side*3,y,z),new T.Vector3(side,0,0));ray.far=6;
    const hits=ray.intersectObject(scene,true).slice(0,8).map(hit=>({x:hit.point.x,material:hit.object.material.name}));
    entry.goalProbes.push({side,z,y,hits});
   }
   ray.far=Infinity;
   entry.obstacleSamples=[{x:0,z:0},{x:-22.6,z:0},{x:22.6,z:0},{x:-10,z:-12.5}].map(p=>({...p,blocked:native.collision.someUrbanObstacle({x:0,z:0},p,.35,(b,hx,hz)=>Math.hypot(Math.max(0,Math.abs(b.x-p.x)-hx),Math.max(0,Math.abs(b.z-p.z)-hz))<.35)}));
  }
 }
 inventory.push(entry);
}
const trials=[];
for(const kick of ['shot','pass','lob']){
 const s=native.create(),initial=native.step(s,{steps:0,kick});assert.equal(initial.commands.at(-1).accepted,true);
 let peak=initial.ball.h;for(let i=0;i<120;i++){const state=native.step(s,{steps:3});peak=Math.max(peak,state.ball.h);}
 const final=native.snapshot(s);trials.push({kick,initialVelocity:[initial.ball.vx,initial.ball.vy,initial.ball.vz],peakHeight:peak,score:final.score,benchmark:native.benchmark(s)});
}
const dribble=native.create();for(let i=0;i<15;i++)native.step(dribble,{steps:3,input:{forward:true}});const dribbleState=native.snapshot(dribble);
console.log(JSON.stringify({version,PITCH,URBAN,sources:native.sources,inventory,trials,dribble:{player:dribbleState.player,ball:dribbleState.ball}},null,2));
