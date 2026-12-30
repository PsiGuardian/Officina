import * as T from 'three';
import {compile,pose} from '../cinematica/retarget.mjs';
import {feature} from '../transitio/matcher.mjs';
import {ContinuityController} from './matcher.mjs';
import {twoLink,hermite,point,smooth,clamp} from './geometry.mjs';
const V=(...x)=>new T.Vector3(...x),Q=()=>new T.Quaternion(),Y=V(0,1,0),pos=b=>b.getWorldPosition(V());
const sides=['_l','_r'],horiz=v=>{v.y=0;return v},worldQ=b=>b.getWorldQuaternion(Q());
const yaw=A=>{const v=pos(A.B.thigh_l).sub(pos(A.B.thigh_r));return Math.atan2(-v.z,v.x);};
const log=q=>{const a=q.clone().normalize();if(a.w<0)a.set(-a.x,-a.y,-a.z,-a.w);const s=Math.hypot(a.x,a.y,a.z);return s<1e-10?V():V(a.x,a.y,a.z).multiplyScalar(2*Math.atan2(s,a.w)/s);};
const exp=v=>v.length()<1e-10?Q():Q().setFromAxisAngle(v.clone().normalize(),v.length());
const vel=(a,b,dt)=>log(a.clone().invert().multiply(b)).multiplyScalar(1/Math.max(dt,1e-4));
const applyWorld=(bone,q)=>{bone.quaternion.copy(worldQ(bone.parent).invert().multiply(q)).normalize();bone.updateWorldMatrix(false,true);};
function aim(bone,from,to,amount,maxAngle){
 const a=from.clone().normalize(),b=to.clone().normalize();
 if(a.lengthSq()<.5||b.lengthSq()<.5)return;
 const q=Q().setFromUnitVectors(a,b),angle=q.angleTo(Q());
 const fraction=Math.min(amount,maxAngle/Math.max(1e-6,angle));
 applyWorld(bone,Q().slerp(q,fraction).multiply(worldQ(bone)));
}
export function floorSamples(A,ground=false){
 const samples=sides.flatMap((s,i)=>A.sole[i].map(p=>A.B['foot'+s].localToWorld(p.clone())));
 if(ground){
  const marks=[['pelvis',.10],['spine_03',.085],['spine_05',.085],['head',.085]];
  for(const s of sides){marks.push(['calf'+s,.045],['hand'+s,.026],['lowerarm'+s,.034],['upperarm'+s,.044]);for(const f of ['index','middle','ring','pinky'])marks.push([f+'_03'+s,.009]);}
  for(const [name,r] of marks)if(A.B[name]){const v=pos(A.B[name]);v.y-=r*A.length/.84;samples.push(v);}
 }
 return samples;
}
function floor(A,ground,onlyPenetration=false){
 let y=Math.min(...floorSamples(A,ground).map(p=>p.y));if(onlyPenetration)y=Math.min(0,y);
 A.scene.position.y-=y;A.scene.updateMatrixWorld(true);return y;
}
export function solveFoot(A,s,target,weight=1){
 const hip=A.B['thigh'+s],knee=A.B['calf'+s],ankle=A.B['foot'+s],toe=A.B['toe2-1'+s];
 const h=pos(hip),k=pos(knee),a=pos(ankle),q=worldQ(ankle),toeOffset=pos(toe).sub(a);
 const desired=target.clone().sub(toeOffset),r=twoLink(h.toArray(),k.toArray(),a.toArray(),desired.toArray(),{min:.15,max:Math.PI-.025});
 if(!r)return {residual:Infinity,unreachable:Infinity};
 // Reposition only a planted limb; preserve its measured foot orientation and all bone translations.
 aim(hip,k.clone().sub(h),V(...r.knee).sub(h),weight,.85);
 const newK=pos(knee),newA=pos(ankle);
 aim(knee,newA.clone().sub(newK),V(...r.ankle).sub(newK),weight,1.05);
 applyWorld(ankle,q);A.scene.updateMatrixWorld(true);
 return {residual:pos(toe).distanceTo(target),unreachable:r.unreachable};
}
function rootSupport(A,anchors,source){
 // Geometry-based center-of-mass proxy, not measured force or mass distribution.
 const weights=[['pelvis',.35],['spine_03',.26],['head',.08],['thigh_l',.09],['thigh_r',.09],['calf_l',.035],['calf_r',.035],['upperarm_l',.025],['upperarm_r',.025]];
 const center=V();let sum=0;for(const [k,w] of weights)if(A.B[k]){center.addScaledVector(pos(A.B[k]),w);sum+=w;}center.multiplyScalar(1/sum);
 const points=anchors.map((a,i)=>a?.target||pos(A.B['toe2-1'+sides[i]]));
 let ratio=.5;if(source[0]&&!source[1])ratio=1;else if(source[1]&&!source[0])ratio=0;
 else if(source.every(Boolean)){const d=horiz(points[1].clone().sub(points[0])),l=d.lengthSq();if(l>1e-7)ratio=1-clamp(horiz(center.clone().sub(points[0])).dot(d)/l,0,1);}
 const projected=points[0].clone().lerp(points[1],1-ratio);
 return {weight:[ratio,1-ratio],margin:horiz(center.sub(projected)).length()};
}
export class ContinuityPlayer{
 constructor(actor,matcher,profile='kickboxing',makeController=(m,p)=>new ContinuityController(m,p)){this.a=actor;this.matcher=matcher;this.makeController=makeController;this.bindings=new Map();this.reset(profile);}
 reset(profile=this.controller?.profile||'kickboxing'){
  this.controller=this.makeController(this.matcher,profile);this.gen=-1;this.yaw=0;this.offset=V();this.bias=V();this.inertia=null;this.last=null;this.history=null;this.anchor=[null,null];this.metrics={};this.update(0,false);
 }
 binding(c){if(!this.bindings.has(c.meta.id))this.bindings.set(c.meta.id,compile(this.a,c));return this.bindings.get(c.meta.id);}
 command(a){return this.controller.command(a);}
 sample(c,t){
  const A=this.a;pose(A,c,t,this.binding(c),c.meta.kind==='strike'||c.meta.kind==='locomotion'||c.meta.kind==='defense'||c.meta.kind==='sequence');
  if(c.meta.ground){
   // A foot-only floor correction would raise a body that should be on the mat.
   const h=point(c,t,'Hips');A.scene.position.y+=(h[1]-c.meta.floor)*A.length-pos(A.B.pelvis).y;A.scene.updateMatrixWorld(true);
   floor(A,true,true);
  }
  return A;
 }
 raw(c,t){this.last=null;this.history=null;this.gen=-1;this.anchor=[null,null];return this.sample(c,t);}
 update(dt,advance=true){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const A=this.a,C=this.controller,previous=this.last;
  if(advance)C.tick(dt);
  const {clip:c,t}=C.current,changed=this.gen!==C.generation, f=feature(c,Math.round(t/c.meta.dt));
  let old=null;
  if(changed&&previous)old={q:A.bones.map(b=>b.quaternion.clone()),root:pos(A.B.pelvis),heading:yaw(A),rootQ:worldQ(A.B.pelvis),velocity:this.history?.velocity||A.bones.map(()=>V()),rootVelocity:this.history?.rootVelocity||V()};
  this.sample(c,t);
  if(changed){
   this.yaw=old?old.heading-yaw(A):0;this.offset.set(0,0,0);this.bias.set(0,0,0);this.gen=C.generation;this.inertia=null;
   if(old){
    // Sample derivative of the incoming capture. Keep root pose and velocity at the switch.
    const raw=A.bones.map(b=>b.quaternion.clone()),rp=pos(A.B.pelvis),next=Math.min(c.meta.duration,t+1/60);
    this.sample(c,next);const rawNext=A.bones.map(b=>b.quaternion.clone()),nextP=pos(A.B.pelvis);
    this.sample(c,t);
    const interval=Math.max(1e-4,next-t),incomingVelocity=nextP.sub(rp).divideScalar(interval).applyAxisAngle(Y,this.yaw);
    A.scene.position.applyAxisAngle(Y,this.yaw);A.scene.rotateY(this.yaw);A.scene.updateMatrixWorld(true);
    const root=pos(A.B.pelvis),d=old.root.clone().sub(root);
    this.offset.copy(horiz(d.clone()));A.scene.position.add(this.offset);A.scene.updateMatrixWorld(true);
    old.q[A.bones.indexOf(A.B.pelvis)]=worldQ(A.B.pelvis.parent).invert().multiply(old.rootQ);
    const rot=A.bones.map((b,i)=>({offset:log(raw[i].clone().invert().multiply(old.q[i])),velocity:old.velocity[i].clone().sub(vel(raw[i],rawNext[i],interval)).clampLength(0,18)}));
    this.inertia={rot,elapsed:0,duration:c.meta.ground?.34:.24,rootOffset:V(0,d.y,0),rootVel:old.rootVelocity.clone().sub(incomingVelocity).clampLength(0,2.4)};
   }else{A.scene.position.applyAxisAngle(Y,this.yaw);A.scene.rotateY(this.yaw);}
  }else{A.scene.position.applyAxisAngle(Y,this.yaw);A.scene.rotateY(this.yaw);A.scene.position.add(this.offset);}
  A.scene.updateMatrixWorld(true);
  let alpha=1;
  if(this.inertia){
   const q=this.inertia;q.elapsed+=changed?0:dt;const u=q.elapsed/q.duration;alpha=smooth(u);
   A.bones.forEach((b,i)=>{const r=q.rot[i],v=V(...hermite(r.offset.toArray(),r.velocity.toArray(),q.elapsed,q.duration));b.quaternion.multiply(exp(v)).normalize();});
   A.scene.position.add(V(...hermite(q.rootOffset.toArray(),q.rootVel.toArray(),q.elapsed,q.duration)));
   if(u>=1)this.inertia=null;A.scene.updateMatrixWorld(true);
  }
  // Acquire planted contacts only once grounded; preserve the contact point through permitted pivots.
  let correction=V(),sum=0;const actualPlant=[false,false],residual=[0,0];
  sides.forEach((s,i)=>{
   const foot=pos(A.B['toe2-1'+s]),eligible=f.plant[i]&&!c.meta.ground&&foot.y<.115;
   let a=this.anchor[i];
   if(eligible&&!a&&alpha>.55){a=this.anchor[i]={target:foot.clone(),weight:0,age:0};}
   if(a){
    a.weight=clamp(a.weight+(eligible?dt/.05:-dt/.10),0,1);a.age+=dt;
    if(!eligible&&a.weight<=1e-6){this.anchor[i]=null;return;}
    actualPlant[i]=eligible;
    const d=horiz(a.target.clone().sub(foot));correction.addScaledVector(d,a.weight);sum+=a.weight;
   }
  });
  // Small root correction amortizes reachable IK without teleportation.
  if(sum&&dt>0&&!changed){
   correction.multiplyScalar(.48/sum).clampLength(0,dt*.47);
   const next=this.bias.clone().add(correction).clampLength(0,.15),delta=next.clone().sub(this.bias);this.bias.copy(next);this.offset.add(delta);A.scene.position.add(delta);A.scene.updateMatrixWorld(true);
  }
  // Do not impose a foot constraint at the exact transition entry: preserve the old pose.
  if(!changed){
   sides.forEach((s,i)=>{const a=this.anchor[i];if(a?.weight>0){const target=pos(A.B['toe2-1'+s]).lerp(a.target,smooth(a.weight));residual[i]=solveFoot(A,s,target,1).residual;}});
   floor(A,!!c.meta.ground,true);
  }
  const root=pos(A.B.pelvis),feet=sides.map(s=>pos(A.B['toe2-1'+s])),quats=A.bones.map(b=>b.quaternion.clone());
  const velocity=previous&&dt>0?quats.map((q,i)=>vel(previous.q[i],q,dt)):this.history?.velocity||quats.map(()=>V());
  const rootVelocity=previous&&dt>0?root.clone().sub(previous.root).divideScalar(dt):this.history?.rootVelocity||V();
  this.history={velocity,rootVelocity};
  const drift=feet.map((p,i)=>this.anchor[i]&&actualPlant[i]?horiz(p.clone().sub(this.anchor[i].target)).length():0);
  const support=rootSupport(A,this.anchor,actualPlant);
  this.metrics={rootStep:previous?horiz(root.clone().sub(previous.root)).length():0,footDrift:Math.max(...drift),feet:f.plant,actualPlant,blend:alpha,transition:changed,
   constrainedFeet:actualPlant.filter(Boolean).length,ikResidual:Math.max(...residual),maxAngularSpeed:Math.max(...velocity.map(v=>v.length())),supportWeight:support.weight,supportMargin:support.margin,
   floorPenetration:Math.max(0,-Math.min(...floorSamples(A,!!c.meta.ground).map(v=>v.y))),posture:C.posture||'standing'};
  this.last={root,feet,q:quats};return this.metrics;
 }
}
