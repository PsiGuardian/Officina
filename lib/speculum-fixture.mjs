import * as T from '../three/build/three.module.js';
export function syntheticComparison(sex='female'){
 const root=new T.Group(),bones=new Map(),length=sex==='female'?1:1.04,mat=new T.MeshStandardMaterial({color:sex==='female'?0x7dc7cf:0xd9a773,roughness:.65});
 function bone(name,parent,p){const b=new T.Bone();b.name=name;b.position.fromArray(p.map(x=>x*length));parent.add(b);bones.set(name,b);return b;}
 function visual(b,r,h){const m=new T.Mesh(new T.CapsuleGeometry(r,h,4,8),mat);m.position.y=-h*.45;b.add(m);}
 const pelvis=bone('pelvis',root,[0,.86,0]),spine=bone('spine_03',pelvis,[0,.28,0]),neck=bone('neck_01',spine,[0,.21,0]);const head=bone('Head',neck,[0,.14,0]);
 visual(pelvis,.13,.24);visual(spine,.12,.17);visual(head,.09,.08);
 for(const [side,x] of [['l',-.13],['r',.13]]){
  const upper=bone('upperarm_'+side,spine,[2*x,.12,0]),fore=bone('lowerarm_'+side,upper,[x,-.27,0]),hand=bone('hand_'+side,fore,[0,-.25,0]);bone('middle_01_'+side,hand,[0,-.09,0]);visual(upper,.045,.22);visual(fore,.038,.19);
  const thigh=bone('thigh_'+side,pelvis,[x,0,0]),calf=bone('calf_'+side,thigh,[0,-.39,0]),foot=bone('foot_'+side,calf,[0,-.39,0]);bone('ball_'+side,foot,[0,0,.14]);visual(thigh,.065,.30);visual(calf,.048,.29);
  const shoe=new T.Mesh(new T.BoxGeometry(.105,.08,.23),mat);shoe.position.set(0,-.04,.07);foot.add(shoe);
 }
 root.updateMatrixWorld(true);const duration=sex==='female'?1:1.4,tracks=[];
 // Authored synthetic oscillation with deliberately different cycle offsets.
 for(const [side,sign] of [['l',1],['r',-1]]){
  const values=[];for(let i=0;i<=24;i++){const p=i/24+(sex==='female'?0:.18),angle=sign*.42*Math.sin(2*Math.PI*p);values.push(...new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle).toArray());}
  tracks.push(new T.QuaternionKeyframeTrack('thigh_'+side+'.quaternion',Array.from({length:25},(_,i)=>duration*i/24),values));
 }
 return {root,clips:[new T.AnimationClip('Walk_Fixture',duration,tracks)],fixture:true,id:'synthetic-'+sex};
}
