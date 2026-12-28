import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {sampleBootFrame,writeFootballBoard} from '../tools/football-board.mjs';
import {originsFixture} from '../tools/origins-fixture.mjs';

const root=process.env.GESTUS_ORIGINS;
test('ARTICULATIO · appui, chaussure déformée et phase de course',{skip:!root},async()=>{
 const {T,load,catalog,src}=await originsFixture(root);
 const {fitModel,compatibleClips}=await src('organism-rig');
 const {materialSlot}=await src('humanitas');
 const {fitGarmentShells}=await src('garment-presentation');
 const {rigChains,createBodyProxy}=await src('contact-presentation');
 const collect=fileURLToPath(new URL('../tools/football-contacts.mjs',import.meta.url));
 const samples=JSON.parse(execFileSync(process.execPath,[collect,root],{encoding:'utf8'}));
 const dribbles=samples.filter(t=>t.kind!=='shot'),shots=samples.filter(t=>t.kind==='shot');
 assert.equal(dribbles.length,10);assert.equal(shots.length,2);
 const {createGaitSupport,gaitTargets}=await src('balance-presentation');
 const {footballBoots}=await src('football-boots');
 const {poseFootballGesture}=await src('football-presentation');
 const bank=await load('animations-ual1-standard');
 const p=b=>b.getWorldPosition(new T.Vector3());
 const board=process.env.GESTUS_SVG,framesForBoard=[];
 for(const sex of ['female','male']){
  const model=catalog.find(m=>m.id==='humans-superhero-'+sex+'-fullbody');
  const {scene}=await load(model.id);
  fitGarmentShells(scene,model);
  fitModel(scene,sex==='female'?1.66:1.76);
  const holder=new T.Group();holder.add(scene);holder.updateMatrixWorld(true);
  const legs=rigChains(holder,['thigh_','calf_','foot_']),body=createBodyProxy(holder);
  let shoes;holder.traverse(o=>{if(o.isSkinnedMesh&&materialSlot(o.material.name)==='shoes')shoes=o});
  const boots=footballBoots(holder,legs);
  assert.ok(boots&&boots.every(b=>b.front>.18&&b.back<0&&b.sole>.07));
  const count=shoes.geometry.userData.garment.outerCount;
  const mixer=new T.AnimationMixer(scene),clips=compatibleClips(scene,bank.animations);
  const vertex=i=>shoes.getVertexPosition(i,new T.Vector3()).applyMatrix4(shoes.matrixWorld);
  const indices=[[],[]];
  for(let i=0;i<count;i++)indices[vertex(i).x>0?0:1].push(i);
  const saved=new Map(),preserve=b=>{
   if(!saved.has(b))saved.set(b,[b.quaternion.clone(),b.position.clone()]);
  };
  function restore(){
   for(const [b,[q,pos]] of saved){b.quaternion.copy(q);b.position.copy(pos)}
   saved.clear();holder.updateMatrixWorld(true);
  }
  const center=new T.Vector3();
  const gap=leg=>Math.min(...indices[leg>0?0:1].map(i=>vertex(i).distanceTo(center)))-.11;
  for(const name of ['Idle_Loop','Jog_Fwd_Loop','Sprint_Loop']){
   const clip=clips.find(c=>c.name===name);mixer.clipAction(clip).play();
   const tally={count:0,ok:0,veto:0,max:0,pointError:0};
   const gait=createGaitSupport(),feet=legs.map(([,,bone],i)=>({bone,rest:boots[i].sole}));
   for(let i=0;i<16;i++){
    mixer.setTime(clip.duration*i/16);holder.updateMatrixWorld(true);
    if(name!=='Idle_Loop'){
     const dt=clip.duration/16;
     holder.position.z=i*dt*4;
     gaitTargets(gait,holder,{legs},feet,()=>0,1,name,dt);
     holder.position.z=0;holder.updateMatrixWorld(true);
    }
    for(const {frames:[s]} of dribbles){
     center.fromArray(s.impact.ball);
     const other=s.leg>0?1:0,support=legs[other][2],before=p(support);
     const res=poseFootballGesture(legs,body,s,0,preserve,boots,gait);
     if(gait.slots[other].stance)assert.ok(before.distanceTo(p(support))<1e-6);
     holder.updateMatrixWorld(true);tally.count++;
     if(!res)tally.veto++;
     else{
      const point=new T.Vector3(...s.impact.point);
      const near=Math.min(...indices[s.leg>0?0:1].map(i=>vertex(i).distanceTo(point)));
      tally.pointError=Math.max(tally.pointError,near);
      const err=Math.abs(gap(s.leg));tally.max=Math.max(tally.max,err);
      if(err<.005&&near<.025)tally.ok++;
      assert.ok(Math.abs(res.turn)<=.36);
      const j=s.leg>0?0:1;
      assert.ok(boots[j].neutral.angleTo(legs[j][2].quaternion)<1.291);
     }
     restore();
    }
   }
   console.log(sex,name,tally);
   assert.equal(tally.count,160);
   assert.ok(tally.ok>=(name==='Idle_Loop'?160:144));
   assert.ok(tally.max<.005&&tally.pointError<.025);
   assert.equal(tally.ok+tally.veto,tally.count);
   if(name==='Idle_Loop'){
    const pelvis=holder.getObjectByName('pelvis'),spine=holder.getObjectByName('spine_01');
    mixer.setTime(.1);holder.updateMatrixWorld(true);
    for(const {side,frames:sequence,at} of shots){
     const support=legs[side>0?1:0][2],before=p(support),hip=p(pelvis),chest=spine.getWorldQuaternion(new T.Quaternion());
     const frames=[];
     for(const [i,s] of sequence.entries()){
      const res=poseFootballGesture(legs,body,s,0,preserve,boots);holder.updateMatrixWorld(true);
      if(board&&side===(sex==='female'?1:-1)){
       const view=sampleBootFrame({i,at,sequence,legs,indices,position:p,vertex,side,sex});
       if(view)framesForBoard.push(view);
      }
      const shift=p(pelvis).sub(hip),drift=p(support).distanceTo(before);
      if(s.phase==='windup'&&s.elapsed>=s.duration*.48){
       const j=s.leg>0?0:1;
       assert.ok(boots[j].neutral.angleTo(legs[j][2].quaternion)<1.001);
      }
      const yaw=res?.balance?.yaw??0;
      const trunk=spine.getWorldQuaternion(new T.Quaternion()).angleTo(chest);
      frames.push({i,yaw,shift:shift.x,drift,trunk,planted:res?.balance?.planted,ok:!!res});
      if(i===at){
       assert.equal(s.leg,side);center.fromArray(s.impact.ball);
       assert.ok(Math.abs(gap(side))<.005);
      }
      restore();
      assert.ok(p(pelvis).distanceTo(hip)<1e-6);
     }
     const active=frames.slice(1,-1);
     assert.ok(active.every(f=>f.ok&&f.planted));
     assert.ok(active.every(f=>f.drift<.003));
     assert.ok(active.some(f=>f.yaw*side>.20&&f.trunk>.09&&f.shift*side<-.025));
     assert.ok(active.some(f=>f.yaw*side<-.06));
     assert.ok(active.every((f,i)=>i===0||Math.abs(f.yaw-active[i-1].yaw)<.07));
     console.log('Appui',sex,side,{frames:frames.length,maxDrift:Math.max(...frames.map(f=>f.drift))});
    }
   }
   mixer.stopAllAction();
  }
 }
 if(board)writeFootballBoard(board,framesForBoard);
});
