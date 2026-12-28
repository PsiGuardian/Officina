// One implementation for interactive edits and the independent full test.
// Keep the two fitted GLBs and the native samples. Reset clip, support and
// procedural transforms between variants, including after a failed assertion.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {originsFixture} from './origins-fixture.mjs';
import {sampleBootFrame,writeFootballBoard} from './football-board.mjs';

const cycles=['Idle_Loop','Jog_Fwd_Loop','Sprint_Loop'];
export const caseId=(sex,clip,i,s)=>[sex,clip,i,s.kind,s.leg].join('/');
// GESTUS III, Origins 0f586ead. Preserve these difficult cases after a fix.
// For each clip also run both feet for all five gestures at a control phase.
export function probe(clip,i,{kind,leg}){
 if(i===4)return true;
 if(clip===cycles[1])return kind==='outside'&&i===(leg===1?9:1);
 if(clip!==cycles[2])return false;
 if(kind==='outside')return (leg===1?[8,9,10]:[15,0,1]).includes(i);
 return kind==='rake'&&(leg===1?(i===8||i===9):i===15);
}

export async function footballReplay(root,{sole=false}={}){
 const {T,load,catalog,src,assets}=await originsFixture(root);
 const {fitModel,compatibleClips}=await src('organism-rig');
 const {materialSlot}=await src('humanitas');
 const {fitGarmentShells}=await src('garment-presentation');
 const {rigChains,createBodyProxy}=await src('contact-presentation');
 const {createGaitSupport,gaitTargets}=await src('balance-presentation');
 const collect=fileURLToPath(new URL('./football-contacts.mjs',import.meta.url));
 const samples=JSON.parse(execFileSync(process.execPath,[collect,root,...(sole?['--sole']:[])],{encoding:'utf8'}));
 const dribbles=samples.filter(t=>t.kind!=='shot'),shots=samples.filter(t=>t.kind==='shot');
 assert.equal(dribbles.length,sole?12:10);assert.equal(shots.length,2);
 const bank=await load('animations-ual1-standard');
 // Origins owns clip admission and retargeting. The laboratory must replay
 // the same bank as the live game, not silently revert to the source rig.
 const morphology=existsSync(resolve(root||'../arkhe-origins','src/ual-morphology-presentation.js'))?await src('ual-morphology-presentation'):null;
 const bankModel=catalog.find(m=>m.id==='animations-ual1-standard');
 const p=b=>b.getWorldPosition(new T.Vector3());
 const rigs=[];let nativeSport=!!morphology;
 for(const sex of ['female','male']){
  const model=catalog.find(m=>m.id==='humans-superhero-'+sex+'-fullbody');
  const avatar=await load(model.id),{scene}=avatar;
  const adapted=morphology?morphology.morphologyBank(avatar,bank,model,bankModel,'sport'):bank.animations;
  fitGarmentShells(scene,model);
  fitModel(scene,sex==='female'?1.66:1.76);
  const holder=new T.Group();holder.add(scene);holder.updateMatrixWorld(true);
  const legs=rigChains(holder,['thigh_','calf_','foot_']),body=createBodyProxy(holder);
  let shoes;holder.traverse(o=>{if(o.isSkinnedMesh&&materialSlot(o.material.name)==='shoes')shoes=o});
  const count=shoes.geometry.userData.garment.outerCount;
  const mixer=new T.AnimationMixer(scene),clips=compatibleClips(scene,adapted);
  nativeSport&&=cycles.every(name=>clips.find(c=>(c.naturalitas?.source??c.name)===name)?.naturalitas?.mode==='full');
  const v=new T.Vector3();
  const vertex=i=>shoes.getVertexPosition(i,v).applyMatrix4(shoes.matrixWorld);
  const indices=[[],[]];
  for(let i=0;i<count;i++)indices[vertex(i).x>0?0:1].push(i);
  const saved=new Map(),preserve=b=>{
   if(!saved.has(b))saved.set(b,[b.quaternion.clone(),b.position.clone()]);
  };
  function restore(){
   for(const [b,[q,pos]] of saved){b.quaternion.copy(q);b.position.copy(pos)}
   saved.clear();holder.updateMatrixWorld(true);
  }
  // The same outer vertices determine both distances. Skin each only once.
  const center=new T.Vector3(),point=new T.Vector3(),closest=new T.Vector3();
  function errors(s){
   center.fromArray(s.impact.ball);point.fromArray(s.impact.point);
   let radial=Infinity,near=Infinity;
   for(const i of indices[s.leg>0?0:1]){
    const pos=vertex(i);
    const d=pos.distanceToSquared(center);
    if(d<radial){radial=d;closest.copy(pos)}
    near=Math.min(near,pos.distanceToSquared(point));
   }
   if(s.kind==='outside'){
    // Confirm which side of the projected ankle-to-toe axis touches first.
    const ankle=legs[s.leg>0?0:1][2],origin=p(ankle);
    const forward=p(ankle.getObjectByName(s.leg>0?'ball_l':'ball_r')).sub(origin);
    const rel=closest.sub(origin);
    assert.ok(s.leg*(rel.x*forward.z-rel.z*forward.x)>0,'Exterior touch reached the medial side');
   }
   return {gap:Math.abs(Math.sqrt(radial)-.11),near:Math.sqrt(near)};
  }
  function run(footballBoots,poseFootballGesture,out,quick,board){
   holder.updateMatrixWorld(true);
   const boots=footballBoots(holder,legs);
   assert.ok(boots&&boots.every(b=>b.front>.18&&b.back<0&&b.sole>.07));
   for(const name of cycles){
    const clip=clips.find(c=>(c.naturalitas?.source??c.name)===name);mixer.clipAction(clip).play();
    const gait=createGaitSupport(),feet=legs.map(([,,bone],i)=>({bone,rest:boots[i].sole}));
    // Do not skip intermediate stance samples even for a sparse probe.
    for(let i=0;i<16;i++){
     mixer.setTime(clip.duration*i/16);holder.updateMatrixWorld(true);
     if(name!=='Idle_Loop'){
      const dt=clip.duration/16;
      holder.position.z=i*dt*4;
      gaitTargets(gait,holder,{legs},feet,()=>0,1,clip.name,dt);
      holder.position.z=0;holder.updateMatrixWorld(true);
     }
     for(const {frames:[s]} of dribbles){
      if(quick&&!probe(name,i,s))continue;
      const id=caseId(sex,name,i,s);
      const other=s.leg>0?1:0,support=legs[other][2],before=p(support);
      const res=poseFootballGesture(legs,body,s,0,preserve,boots,gait);
      if(gait.slots[other].stance)assert.ok(before.distanceTo(p(support))<1e-6,id+' moved support');
      holder.updateMatrixWorld(true);
      const row={id,accepted:!!res};
      if(res){
       Object.assign(row,errors(s));
       assert.ok(Math.abs(res.turn)<=.36,id+' turn');
       const j=s.leg>0?0:1;
       assert.ok(boots[j].neutral.angleTo(legs[j][2].quaternion)<1.291,id+' ankle');
      }
      out.rows.push(row);
      restore();
     }
    }
    if(!quick&&name==='Idle_Loop'){
     const pelvis=holder.getObjectByName('pelvis'),spine=holder.getObjectByName('spine_01');
     mixer.setTime(.1);holder.updateMatrixWorld(true);
     for(const {side,frames:sequence,at} of shots){
      const support=legs[side>0?1:0][2],before=p(support),hip=p(pelvis),chest=spine.getWorldQuaternion(new T.Quaternion());
      const frames=[];
      for(const [i,s] of sequence.entries()){
       const res=poseFootballGesture(legs,body,s,0,preserve,boots);holder.updateMatrixWorld(true);
       if(board&&side===(sex==='female'?1:-1)){
        const view=sampleBootFrame({i,at,sequence,legs,indices,position:p,vertex:n=>vertex(n).clone(),side,sex});
        if(view)out.frames.push(view);
       }
       const shift=p(pelvis).sub(hip),drift=p(support).distanceTo(before);
       if(s.phase==='windup'&&s.elapsed>=s.duration*.48){
        const j=s.leg>0?0:1;
        assert.ok(boots[j].neutral.angleTo(legs[j][2].quaternion)<1.001);
       }
       const yaw=res?.balance?.yaw??0;
       const trunk=spine.getWorldQuaternion(new T.Quaternion()).angleTo(chest);
       frames.push({i,yaw,shift:shift.x,drift,trunk,planted:res?.balance?.planted,ok:!!res});
       if(i===at){assert.equal(s.leg,side);assert.ok(errors(s).gap<.005)}
       restore();
       assert.ok(p(pelvis).distanceTo(hip)<1e-6);
      }
      const active=frames.slice(1,-1);
      assert.ok(active.every(f=>f.ok&&f.planted));
      assert.ok(active.every(f=>f.drift<.003));
      assert.ok(active.some(f=>f.yaw*side>.20&&f.trunk>.09&&f.shift*side<-.025));
      assert.ok(active.some(f=>f.yaw*side<-.06));
      assert.ok(active.every((f,i)=>i===0||Math.abs(f.yaw-active[i-1].yaw)<.07));
      out.shots.push({sex,side,frames:frames.length,maxDrift:Math.max(...frames.map(f=>f.drift))});
     }
    }
    mixer.stopAllAction();
   }
  }
  rigs.push((...args)=>{
   try{run(...args)}finally{restore();mixer.stopAllAction();holder.position.z=0;holder.updateMatrixWorld(true)}
  });
 }
 function replay({footballBoots,poseFootballGesture},{quick=false,board}={}){
  assert.ok(!(quick&&board),'A board requires the full replay');
  const out={rows:[],shots:[],frames:[]};
  for(const rig of rigs)rig(footballBoots,poseFootballGesture,out,quick,board);
  assert.equal(out.rows.length,(quick?82:960)+(sole?(quick?12:192):0));
  assert.equal(new Set(out.rows.map(r=>r.id)).size,out.rows.length);
  assert.equal(out.shots.length,quick?0:4);
  if(board)writeFootballBoard(board,out.frames);
  return out;
 }
 return {replay,src,assets,nativeSport};
}

export const passes=r=>r.accepted&&r.gap<.005&&r.near<.025;
export function checkReplay({rows}){
 for(const sex of ['female','male'])for(const name of cycles){
  const group=rows.filter(r=>r.id.startsWith(sex+'/'+name+'/'));
  const accepted=group.filter(r=>r.accepted);
  assert.equal(group.length,160);
  assert.ok(accepted.length>=(name==='Idle_Loop'?160:144));
  for(const r of accepted)assert.ok(passes(r),JSON.stringify(r));
 }
}
