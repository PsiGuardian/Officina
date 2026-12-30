import * as T from 'three';
import {compile,pose} from '../cinematica/retarget.mjs';
import {feature,MotionController} from './matcher.mjs';
const V=(...a)=>new T.Vector3(...a), pos=b=>b.getWorldPosition(V()), Q=()=>new T.Quaternion(),Y=V(0,1,0);
const heading=A=>{const v=pos(A.B.thigh_l).sub(pos(A.B.thigh_r));return Math.atan2(-v.z,v.x);};
const horizontal=v=>{v.y=0;return v};
export class MotionPlayer{
 constructor(actor,matcher,profile='kickboxing'){this.a=actor;this.matcher=matcher;this.bindings=new Map();this.reset(profile);}
 reset(profile=this.controller?.profile||'kickboxing'){
  this.controller=new MotionController(this.matcher,profile);this.gen=-1;this.yaw=0;this.offset=V();this.blend=null;this.last=null;this.anchor=[null,null];this.supportBias=V();this.metrics={rootStep:0,footDrift:0,feet:[],blend:1};this.update(0,false);
 }
 binding(c){if(!this.bindings.has(c.meta.id))this.bindings.set(c.meta.id,compile(this.a,c));return this.bindings.get(c.meta.id);}
 command(a){return this.controller.command(a);}
 raw(c,t){this.gen=-1;this.anchor=[null,null];this.last=null;return pose(this.a,c,t,this.binding(c),c.meta.kind!=='transition');}
 update(dt,advance=true){
  const A=this.a,C=this.controller,previous=this.last;
  if(advance)C.tick(dt);
  const {clip:c,t}=C.current, changed=this.gen!==C.generation, f=feature(c,Math.round(t/c.meta.dt));
  let old=null;
  if(changed&&previous)old={q:A.bones.map(b=>b.quaternion.clone()),root:pos(A.B.pelvis),heading:heading(A),worldRoot:A.B.pelvis.getWorldQuaternion(Q())};
  pose(A,c,t,this.binding(c),c.meta.kind!=='transition');
  if(changed){
   this.yaw=old?old.heading-heading(A):0;
   this.offset.set(0,0,0);this.supportBias.set(0,0,0);this.blend=old?{q:old.q,elapsed:0}:null;this.gen=C.generation;
  }
  A.scene.position.applyAxisAngle(Y,this.yaw);A.scene.rotateY(this.yaw);A.scene.position.add(this.offset);A.scene.updateMatrixWorld(true);
  if(changed&&old){this.blend.q[A.bones.indexOf(A.B.pelvis)]=A.B.pelvis.parent.getWorldQuaternion(Q()).invert().multiply(old.worldRoot);const d=horizontal(old.root.sub(pos(A.B.pelvis)));this.offset.add(d);A.scene.position.add(d);A.scene.updateMatrixWorld(true);}
  let alpha=1;
  if(this.blend){
   this.blend.elapsed+=changed?0:dt;const v=Math.min(1,this.blend.elapsed/.20);alpha=v*v*(3-2*v);
   A.bones.forEach((b,i)=>b.quaternion.slerpQuaternions(this.blend.q[i],b.quaternion,alpha));if(v>=1)this.blend=null;A.scene.updateMatrixWorld(true);
  }
  // Stabilize only source-estimated persistent floor contacts; bounded root adjustment,
  // never extend bones or force a strike to connect.
  let correction=V(),n=0;
  ['_l','_r'].forEach((s,i)=>{
   const foot=pos(A.B['toe2-1'+s]);
   if(f.plant[i]&&foot.y<.105){
    if(!this.anchor[i]&&alpha<1)return;
    this.anchor[i]??=foot.clone();
    const d=horizontal(this.anchor[i].clone().sub(foot));correction.add(d);n++;
   }else this.anchor[i]=null;
  });
  if(n&&dt>0){
   correction.multiplyScalar(1/n).clampLength(0,Math.min(.014,dt*.72));
   const next=this.supportBias.clone().add(correction).clampLength(0,.18);
   const delta=next.clone().sub(this.supportBias);this.supportBias.copy(next);
   this.offset.add(delta);A.scene.position.add(delta);A.scene.updateMatrixWorld(true);
  }
  const sole=['_l','_r'].flatMap((s,k)=>A.sole[k].map(p=>A.B['foot'+s].localToWorld(p.clone())));
  A.scene.position.y-=Math.min(...sole.map(v=>v.y));A.scene.updateMatrixWorld(true);
  const root=pos(A.B.pelvis),feet=['_l','_r'].map(s=>pos(A.B['toe2-1'+s]));
  const drift=feet.map((v,i)=>this.anchor[i]?horizontal(v.clone().sub(this.anchor[i])).length():0);
  this.metrics={rootStep:previous?horizontal(root.clone().sub(previous.root)).length():0,footDrift:Math.max(...drift),feet:f.plant,blend:alpha,transition:changed};
  this.last={root,feet};return this.metrics;
 }
}
