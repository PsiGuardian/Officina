// Run from either repository with the local source GLB parts available.
// node magna/biomechanica/nexus/tests/qualify-transitions.mjs [last-id] [first-id] [last-first-id] [arena]
// Outputs one JSON array per sample. No WebGL, video, training or gameplay mutation.
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {actor} from '../../cinematica/retarget.mjs';
import {NexusPair} from '../solver.mjs';
const assets=new URL('../../../multitudo/',import.meta.url);
const catalog=JSON.parse(readFileSync(new URL('assets.json',assets),'utf8'));
const otherLast=Number(process.argv[2]??8),first=Number(process.argv[3]??1),last=Number(process.argv[4]??otherLast);
const arena=process.argv[5]==='arena',cache=new Map();
function load(i){
 const id='HUM-00'+i,entry=catalog[i===5?'2':id];
 const buf=readFileSync(new URL(entry.parts?.[0]??entry.path,assets));
 const nodes=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12))).nodes;
 const scene=new T.Group(),bones=[];
 function bone(i,p){const n=nodes[i],b=new T.Bone();b.name=n.name;b.position.fromArray(n.translation??[0,0,0]);b.quaternion.fromArray(n.rotation??[0,0,0,1]);b.scale.fromArray(n.scale??[1,1,1]);p.add(b);bones.push(b);for(const child of n.children??[])bone(child,b);}
 bone(nodes.findIndex(n=>n.name==='pelvis'),scene);
 const a=actor({scene,bones,id}),frame=new T.Group();frame.add(scene);return {a,frame};
}
let misses=0;
for(let i=first;i<=last;i++)for(let j=1;j<=otherLast;j++){
 const pair=[i,j].map((id,n)=>{const k=id*2+n;if(!cache.has(k))cache.set(k,load(id));const p=cache.get(k);p.frame.position.z=n?-.34:.34;p.frame.rotation.y=n?0:Math.PI;p.frame.updateMatrixWorld(true);return p;});
 for(const top of [0,1]){
  const solver=new NexusPair(pair);
  for(const mode of ['clinch','closed','open','half','pass','side','mount','escape','reverse','back','closed']){
   if(arena)pair.forEach((p,n)=>{p.frame.position.z=(n?-1:1)*(mode==='clinch'?.24:.18);p.frame.updateMatrixWorld(true);});
   const s={phase:'fight',nexusPreview:mode,clinch:{owner:top},fighters:pair.map(p=>({x:0,z:p.frame.position.z,stance:'left',progress:.5}))};
   const unchanged=JSON.stringify(s);
   for(let k=0;k<6;k++){
    const m=solver.step(s,.05);
    const row=[i,j,top,mode,k,m.transition,m.contactResidual,m.after.penetration,m.after.corePenetration,m.after.visualOffset,m.after.floor];
    if(row.slice(6).some(v=>!Number.isFinite(v))||m.after.floor>1e-6||JSON.stringify(s)!==unchanged)throw Error('Invalid pose '+JSON.stringify(row));
    if(m.contactResidual>.05)misses++;
    console.log(JSON.stringify(row));
   }
  }
 }
}
if(misses){console.error(misses+' frames exceed 50 mm');process.exitCode=1;}
