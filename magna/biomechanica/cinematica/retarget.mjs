// Adaptation de poses observées, sans IK de frappe ni changement de longueur.
import * as T from 'three';
const V=(...x)=>new T.Vector3(...x), Q=()=>new T.Quaternion(), pos=b=>b.getWorldPosition(V());
const clamp=T.MathUtils.clamp;
const map=[
 ['pelvis','Hips'],['spine_01','LowerBack'],['spine_02','Spine'],['spine_03','Spine'],['spine_04','Spine1'],['spine_05','Spine1'],
 ['neck_01','Neck'],['neck_02','Neck1'],['neck_03','Neck1'],['head','Head']
];
for(const [s,k] of [['_l','Left'],['_r','Right']]){
 map.push(['thigh'+s,k+'UpLeg','calf'+s,k+'Leg'],['calf'+s,k+'Leg','foot'+s,k+'Foot'],['foot'+s,k+'Foot','toe2-1'+s,k+'ToeBase'],
 ['clavicle'+s,k+'Shoulder','upperarm'+s,k+'Arm'],['upperarm'+s,k+'Arm','lowerarm'+s,k+'ForeArm'],
 ['lowerarm'+s,k+'ForeArm','hand'+s,k+'Hand'],['hand'+s,k+'Hand','middle_01'+s,k+'HandIndex1']);
}
export function actor(asset,rig){
 const scene=asset.scene, B=Object.fromEntries(asset.bones.map(b=>[b.name,b]));
 scene.updateMatrixWorld(true);
 const rest=Object.fromEntries(asset.bones.map(b=>[b.name,{pos:pos(b),q:b.getWorldQuaternion(Q()),local:b.quaternion.clone(),t:b.position.clone()}]));
 const sideLength=s=>rest['thigh'+s].pos.distanceTo(rest['calf'+s].pos)+rest['calf'+s].pos.distanceTo(rest['foot'+s].pos);
 const length=(sideLength('_l')+sideLength('_r'))/2;
 // Samples under the heel / forefoot in bind pose; they are attached to the foot, not the floor.
 const sole=['_l','_r'].map(s=>{
   const bone=B['foot'+s], ankle=rest[bone.name].pos, toe=rest['toe2-1'+s].pos;
   const heel=ankle.clone().lerp(toe,-.28); heel.y=.006;
   const ball=toe.clone();ball.y=.006;
   return [heel,ball].map(v=>bone.worldToLocal(v));
 });
 return {scene,B,rest,sole,length,bones:asset.bones,id:asset.id,rig,ground:0};
}
export function compile(a,clip){
 const byName=new Map(map.map(r=>[r[0],r]));
 const bindings=[];
 for(const bone of a.bones){
  const item=byName.get(bone.name); if(!item)continue;
  const [name,src,child,srcChild]=item, si=clip.bones.indexOf(src);
  if(si<0)throw Error('Articulation source absente: '+src);
  let bind=a.rest[name].q.clone();
  if(child&&a.rest[child]&&clip.rest[srcChild]){
   const u=a.rest[child].pos.clone().sub(a.rest[name].pos).normalize();
   const v=V(...clip.rest[srcChild]).sub(V(...clip.rest[src])).normalize();
   if(u.lengthSq()>.5&&v.lengthSq()>.5) bind.premultiply(Q().setFromUnitVectors(u,v));
  }
  bindings.push({bone,si,bind});
 }
 return bindings;
}
export function pose(a,clip,t,bindings,closeHands=true){
 const f=clamp(t/clip.meta.dt,0,clip.meta.n-1), i=Math.floor(f), j=Math.min(i+1,clip.meta.n-1), u=f-i;
 const a0=clip.poses[i],a1=clip.poses[j],p0=clip.points[i],p1=clip.points[j];
 const P=name=>{
   const k=clip.posnames.indexOf(name)*3;
   return V().fromArray(p0,k).lerp(V().fromArray(p1,k),u).multiplyScalar(a.length);
 };
 a.scene.position.set(0,0,0);a.scene.quaternion.identity();
 for(const b of a.bones){const r=a.rest[b.name];b.quaternion.copy(r.local);b.position.copy(r.t);}
 // parent-first world rotation assignment; helper joints preserve their bind rotation.
 for(const {bone,si,bind} of bindings){
  const k=si*4, src=Q().fromArray(a0,k).normalize().slerp(Q().fromArray(a1,k).normalize(),u);
  const desired=src.multiply(bind);
  const pq=bone.parent.getWorldQuaternion(Q());
  bone.quaternion.copy(pq.invert().multiply(desired)).normalize();bone.updateWorldMatrix(false,false);
 }
 if(closeHands)for(const s of ['_l','_r'])for(const finger of ['index','middle','ring','pinky'])for(let k=1;k<=3;k++){
   a.B[finger+'_0'+k+s]?.rotateX(-[0,1.05,1.25,.78][k]);
 }
 a.scene.updateMatrixWorld(true);
 // Root translation measured; estimate the support change from the original capture.
 const measured=P('Hips');
 a.scene.position.copy(measured);
 a.scene.updateMatrixWorld(true);
 const ls=P('LeftFoot'),rs=P('RightFoot'),lowest=Math.min(ls.y,rs.y);
 const weights=[ls,rs].map(v=>Math.exp(-Math.max(0,v.y-lowest)/(.045*a.length/.84)));
 let correction=V();
 for(let k=0;k<2;k++){
   const m=[ls,rs][k],actual=pos(a.B['foot'+['_l','_r'][k]]);
   correction.addScaledVector(m.clone().sub(actual),weights[k]);
 }
 correction.multiplyScalar(1/(weights[0]+weights[1]));correction.y=0;
 a.scene.position.add(correction);a.scene.updateMatrixWorld(true);
 const solePoints=['_l','_r'].flatMap((s,k)=>a.sole[k].map(p=>a.B['foot'+s].localToWorld(p.clone())));
 const ymin=Math.min(...solePoints.map(p=>p.y));a.scene.position.y-=ymin;
 a.scene.updateMatrixWorld(true);
 const measuredFloor=Math.min(ls.y,rs.y);
 const support=weights[0]>weights[1]?'Gauche':'Droite';
 const active=clip.meta.side==='Left'?'_l':clip.meta.side==='Right'?'_r':null;
 const contact=active?pos(a.B['foot'+active]).lerp(pos(a.B['toe2-1'+active]),.50):null;
 const hip=pos(a.B.pelvis),head=pos(a.B.head), ankle=active?pos(a.B['foot'+active]):null;
 const angle=active?pos(a.B['thigh'+active]).sub(pos(a.B['calf'+active])).angleTo(pos(a.B['foot'+active]).sub(pos(a.B['calf'+active])))*180/Math.PI:null;
 const residual=[ls,rs].map((p,k)=>{const x=pos(a.B['foot'+['_l','_r'][k]]).sub(p);x.y=0;return x.length()});
 return {time:t,frame:i,ground:ymin,hip,head,contact,ankle,angle,support,residual,weights,measuredFloor,root:a.scene.position.clone()};
}
