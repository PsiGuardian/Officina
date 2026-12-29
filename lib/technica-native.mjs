// Scenario-specific motion authoring. Origins supplies its existing two-link
// pose adapter and HYDROS supplies both the impact and ball/ground integration.
// No gameplay state from Pediludium is mutated by these trials.
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readGLB} from './actus.mjs';
import {triangles,nearestSurface} from './speculum-measure.mjs';
const url=(base,p)=>pathToFileURL(join(base,p));
const hash=b=>createHash('sha256').update(b).digest('hex');
export const GESTURES=Object.freeze({
 shot:{label:'Tir',duration:.46,normal:[0,0,1],travel:[0,0,1]},
 pass:{label:'Passe',duration:.68,normal:[0,0,1],travel:[0,0,1]},
 lob:{label:'Lob',duration:.53,normal:[0,.48,1],travel:[0,.45,1]},
 curve:{label:'Enroulé',duration:.55,normal:[.16,0,1],travel:[.95,0,1]},
 inside:{label:'Crochet intérieur',duration:.62,normal:[.85,0,.7],travel:[1,0,.72]},
 outside:{label:'Crochet extérieur',duration:.62,normal:[-.85,0,.7],travel:[-1,0,.72]},
 stepover:{label:'Passement de jambes',duration:.62,normal:[0,0,1],travel:[0,0,1]}
});
export const AERO_PIN='d8cdf8dbf3ebf515c4a0b7b5d5861eedf5b8d362';
const DT=1/120,R=.11,FOOT_R=.026,MASS=.43,footMass=2.5;
const baseBody=(id,positionM,shape,massKg,fixed=false)=>({id,positionM,shape,massKg,fixed,velocityMps:[0,0,0],angularMomentum:[0,0,0],orientation:[1,0,0,0],friction:.5,restitution:.28});
export async function nativeTechnica(base){
 const T=await import(url(base,'node_modules/three/build/three.module.js'));
 const {GLTFLoader}=await import(url(base,'node_modules/three/examples/jsm/loaders/GLTFLoader.js'));
 const [{solveContact,rigChains},{fitModel,compatibleClips},{materialSlot}]=await Promise.all(['contact-presentation','organism-rig','humanitas'].map(n=>import(url(base,'src/'+n+'.js'))));
 const hydrosPath='vendor/frameworks/hydros/926ba5d2c12518f64e595267e7e0965c494c19ef/rigid-contact.js';
 const {rigidGeometry,rigidImpact,createRigidWorld,stepRigidWorld,rigidInertia}=await import(url(base,hydrosPath));
 const {evaluateSphereAerodynamics}=await import(new URL('../vendor/frameworks/hydros/'+AERO_PIN+'/aerodynamic-sphere.js',import.meta.url));
 const catalog=JSON.parse(await readFile(join(base,'assets/catalog.json'),'utf8')).models,assets=new Map(),buffers=new Map();
 const loader=new GLTFLoader().register(()=>({name:'OFFICINA_GEOMETRY',loadTexture:async()=>new T.Texture()}));
 async function load(id){
  if(!buffers.has(id)){
   const m=catalog.find(x=>x.id===id);if(!m)throw Error('GLB absent : '+id);
   const b=await readFile(join(base,m.file));readGLB(b);if(hash(b)!==m.sha256)throw Error('Empreinte invalide : '+id);
   assets.set(id,m.sha256);buffers.set(id,b);
  }const b=buffers.get(id);return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 }
 const library=await load('animations-ual1-standard');
 const sources=Object.fromEntries(await Promise.all(['src/contact-presentation.js','src/organism-rig.js',hydrosPath].map(async p=>[p,hash(await readFile(join(base,p)))])));
 function bodyPose(root){const b=[];root.traverse(o=>{if(o.isBone)b.push({name:o.name,p:o.position.toArray(),q:o.quaternion.toArray()});});return b;}
 function shoePoint(mesh,index){mesh.skeleton.update();return mesh.getVertexPosition(index,new T.Vector3()).applyMatrix4(mesh.matrixWorld);}
 async function trial({gesture='shot',sex='male',side='r',power=1,aim=0,distance=0,dynamic=false,wind=0}={}){
  if(typeof dynamic!=='boolean'||!Number.isFinite(wind)||Math.abs(wind)>15||!Object.hasOwn(GESTURES,gesture)||!['female','male'].includes(sex)||!['r','l'].includes(side)||!Number.isFinite(power)||power<.3||power>1||!Number.isFinite(aim)||Math.abs(aim)>.65||!Number.isFinite(distance)||distance<0||distance>.5)throw Error('Paramètres TECHNICA invalides');
  const start=performance.now(),profile=GESTURES[gesture],id='humans-superhero-'+sex+'-fullbody',{scene:root}=await load(id);
  fitModel(root,1.75);
  const clip=compatibleClips(root,library.animations).find(c=>c.name==='Idle_Loop');if(!clip)throw Error('Pose de référence absente');
  const mixer=new T.AnimationMixer(root);mixer.clipAction(clip).play();mixer.setTime(0);root.updateMatrixWorld(true);
  const chains=rigChains(root,['thigh_','calf_','foot_']),chain=chains[side==='l'?0:1],support=chains[side==='l'?1:0];
  if(chain.some(x=>!x)||support.some(x=>!x))throw Error('Chaîne de jambe absente');
  const allBones=bodyPose(root),[upper,lower,ankle]=chain,worldQ=ankle.getWorldQuaternion(new T.Quaternion());
  const normal=new T.Vector3(...profile.normal),travel=new T.Vector3(...profile.travel),mirror=side==='l'?-1:1;
  normal.x*=mirror;travel.x*=mirror;normal.applyAxisAngle(new T.Vector3(0,1,0),aim).normalize();travel.applyAxisAngle(new T.Vector3(0,1,0),aim).normalize();
  const supportDirection=normal.clone().setY(0).normalize(),proxyOffset=supportDirection.clone().multiplyScalar(-FOOT_R);
  const shoeMeshes=[];root.traverse(o=>{if(o.isSkinnedMesh&&materialSlot(o.material.name)==='shoes')shoeMeshes.push(o);});
  // Select an actual referenced toe vertex belonging to the active shoe.
  let toe=null;const ankleP=ankle.getWorldPosition(new T.Vector3());
  for(const mesh of shoeMeshes){for(const i of new Set(mesh.geometry.index.array)){
    const p=shoePoint(mesh,i);if(Math.abs(p.x-ankleP.x)>.16||p.y>.18||p.y<.015||p.distanceTo(ankleP)>.32)continue;
    if(!toe||p.dot(supportDirection)>toe.p.dot(supportDirection))toe={mesh,index:i,p};
  }}
  if(!toe)throw Error('Aucun sommet de chaussure calibré');
  const anchor=toe.p.clone().add(proxyOffset),offset=anchor.clone().sub(ankleP),base=anchor.clone(),supportStart=support[2].getWorldPosition(new T.Vector3());
  const ballStart=new T.Vector3(base.x,R,base.z+.20+distance);
  const hit=ballStart.clone().addScaledVector(normal,-(R+FOOT_R-.002));
  const windup=base.clone().add(new T.Vector3(0,.09,-.13)),pre=hit.clone().addScaledVector(travel,-.11),post=hit.clone().addScaledVector(travel,.14);
  const duration=profile.duration/(.65+.35*power),samples=Math.ceil(duration/DT),frames=[],events=[];
  const smooth=t=>t*t*(3-2*t);
  function target(t){
   if(gesture==='stepover'){
    // A feint above/around the ball, intentionally with no impact.
    const lifted=base.clone().setY(.34),top=ballStart.clone().add(new T.Vector3(-.14*mirror,.25,.02)),end=ballStart.clone().add(new T.Vector3(.18*mirror,.25,.02)),back=lifted.clone().add(new T.Vector3(.07*mirror,0,0));
    if(t<.20)return base.clone().lerp(lifted,smooth(t/.20));
    if(t<.4)return lifted.lerp(top,smooth((t-.20)/.20));
    if(t<.62)return top.lerp(end,smooth((t-.40)/.22));
    if(t<.80)return end.lerp(back,smooth((t-.62)/.18));
    return back.lerp(base,smooth((t-.80)/.20));
   }
   if(t<.28)return base.clone().lerp(windup,smooth(t/.28));
   if(t<.50)return windup.clone().lerp(pre,smooth((t-.28)/.22));
   if(t<.68)return pre.clone().lerp(post,(t-.50)/.18);
   return post.clone().lerp(base,smooth((t-.68)/.32));
  }
  const bind=chain.map(b=>b.quaternion.clone());
  const pelvis=root.getObjectByName('pelvis'),affected=[pelvis,...chain,...support];
  const saved=affected.map(b=>({p:b.position.clone(),q:b.quaternion.clone()}));
  const supportTarget=support[2].getWorldPosition(new T.Vector3()),supportQ=support[2].getWorldQuaternion(new T.Quaternion());
  const pelvisWorld=pelvis.getWorldPosition(new T.Vector3());
  let maxSupportError=0,maxPelvisShift=0,maxYaw=0;
  const footAt=t=>{
   affected.forEach((b,i)=>{b.position.copy(saved[i].p);b.quaternion.copy(saved[i].q);});root.updateMatrixWorld(true);
   if(dynamic){
    const effort=Math.sin(Math.PI*t),shift=new T.Vector3((side==='r'?.028:-.028)*effort,-.018*effort,.042*effort);
    const targetHip=pelvisWorld.clone().add(shift);
    pelvis.position.copy(pelvis.parent.worldToLocal(targetHip));
    const yaw=(side==='r'?1:-1)*.20*effort;
    const parentQ=pelvis.parent.getWorldQuaternion(new T.Quaternion());
    const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
    pelvis.quaternion.copy(parentQ.clone().invert().multiply(turn).multiply(parentQ).multiply(saved[0].q));
    root.updateMatrixWorld(true);
    solveContact(support,supportTarget,new T.Vector3(0,0,1),()=>{},{maxFlex:2.55,minFlex:.025});
    support[2].quaternion.copy(support[2].parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(supportQ));
    root.updateMatrixWorld(true);
    maxSupportError=Math.max(maxSupportError,support[2].getWorldPosition(new T.Vector3()).distanceTo(supportTarget));
    maxPelvisShift=Math.max(maxPelvisShift,shift.length());maxYaw=Math.max(maxYaw,Math.abs(yaw));
   }
   const desired=target(t),solved=solveContact(chain,desired.clone().sub(offset),new T.Vector3(0,0,1),()=>{},{maxFlex:2.55,minFlex:.025});
   ankle.quaternion.copy(ankle.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldQ));root.updateMatrixWorld(true);
   // Derive the proxy centre from the deformed source vertex, not the requested target.
   return {p:shoePoint(toe.mesh,toe.index).add(proxyOffset),error:solved?.error??Infinity};
  };
  let ball=baseBody('ball',ballStart.toArray(),{kind:'sphere',radiusM:R},MASS),foot=baseBody('shoe',base.toArray(),{kind:'sphere',radiusM:FOOT_R},footMass),prev=footAt(0).p,contact=null,maxIK=0,world=null;
  const ground=baseBody('ground',[0,-.25,12],{kind:'box',halfM:[25,.25,40]},100,true);
  for(let i=0;i<=samples+Math.ceil(1.25/DT);i++){
   const progress=Math.min(1,i/samples),pose=footAt(progress),p=pose.p;maxIK=Math.max(maxIK,pose.error);
   const velocity=i?p.clone().sub(prev).multiplyScalar(1/DT):new T.Vector3();
   let travelDt=DT,forceSample=null;
   if(i<=samples&&!contact&&i>0){
    // Local sampled contact refinement. HYDROS decides collision and impulse.
    for(let sub=1;sub<=12;sub++){
     const position=prev.clone().lerp(p,sub/12),candidate={...foot,positionM:position.toArray(),velocityMps:velocity.toArray()};
     const geometry=rigidGeometry(candidate,ball);if(!geometry)continue;
     const impact=rigidImpact(candidate,ball,{restitution:.45,friction:.55,maxDepthM:.015});
     if(!impact.accepted)continue;
     const exactPose=footAt(Math.min(1,(i-1+sub/12)/samples));
     const shoeSurface=shoeMeshes.flatMap(m=>triangles(m)),gap=nearestSurface(new T.Vector3(...ball.positionM),shoeSurface);
     footAt(progress);
     if(!gap||Math.abs(gap.distance-R)>.008)continue;
     travelDt=(1-sub/12)*DT;
     ball={...impact.bodies[1],friction:.5,restitution:.28};contact={timeS:(i-1+sub/12)*DT,actualShoeGapM:gap?gap.distance-R:null,proxyInterpolationResidualM:exactPose.p.distanceTo(position),proxyCenterM:candidate.positionM,pointM:impact.contact.pointM,normal:impact.contact.normal,depthM:impact.contact.depthM,velocityFootMps:candidate.velocityMps,impulseNs:impact.impulseNs,normalImpulseNs:impact.normalImpulseNs,tangentialImpulseNs:impact.tangentialImpulseNs,kineticLossJ:impact.kineticLossJ,ballVelocityMps:ball.velocityMps,ballAngularRadps:rigidInertia(ball).angularRadps};
     events.push(contact);world=createRigidWorld({gravityMps2:[0,-9.81,0],bodies:[ball,ground]});break;
    }
   }
   if(world&&i>0&&travelDt>1e-6){forceSample={timeS:i*DT-travelDt,durationS:travelDt,pointM:ball.positionM.slice(),gravityN:[0,-9.81*MASS,0],aeroN:null};const omega=Math.hypot(...rigidInertia(ball).angularRadps),speed=Math.hypot(...ball.velocityMps),substeps=Math.max(2,Math.ceil(travelDt*(speed+omega*R+.1)/.009),Math.ceil(travelDt*omega/.04));if(dynamic){
    const aero=evaluateSphereAerodynamics({velocityMps:ball.velocityMps,windMps:[wind,0,0],angularRadps:rigidInertia(ball).angularRadps,radiusM:R,densityKgM3:1.225,dragCoefficient:.25,liftSlope:1,maxLiftCoefficient:.4});
    forceSample.aeroN=aero.forceN.slice();
    ball={...ball,velocityMps:ball.velocityMps.map((v,k)=>v+aero.forceN[k]*travelDt/MASS)};
    world={...world,bodies:world.bodies.map(b=>b.id==='ball'?ball:b)};
   }
   const next=stepRigidWorld(world,{durationS:travelDt,substeps,iterations:16,maxDepthFraction:.1});world=next.state;ball=world.bodies.find(b=>b.id==='ball');}
   if(i%2===0||i===samples)frames.push({t:i*DT,foot:p.toArray(),q:chain.map(b=>b.quaternion.toArray()),...(dynamic?{joints:affected.map(b=>({name:b.name,p:b.position.toArray(),q:b.quaternion.toArray()}))}:{}),ball:ball.positionM,orientation:ball.orientation,forceSample});
   prev=p;
  }
  const supportDrift=supportStart.distanceTo(support[2].getWorldPosition(new T.Vector3()));
  const report={gesture,sex,side,power,aim,distance,dynamic,wind,assets:{[id]:assets.get(id),'animations-ual1-standard':assets.get('animations-ual1-standard')},sources,rig:{heightM:1.75,limits:{minFlexRad:.025,maxFlexRad:2.55,source:'solveContact · limite du banc IK, pas anatomique'},toeVertex:toe.index,toeMesh:toe.mesh.name,bones:chain.map(b=>b.name),supportDriftM:supportDrift,maxSupportErrorM:maxSupportError,maxPelvisShiftM:maxPelvisShift,maxPelvisYawRad:maxYaw,maxIKResidualM:maxIK},calibration:{ballMassKg:MASS,footEffectiveMassKg:footMass,proxyRadiusM:FOOT_R,ballRadiusM:R,dt:DT,aerodynamics:dynamic?{densityKgM3:1.225,dragCoefficient:.25,liftSlope:1,maxLiftCoefficient:.4}:null,source:'directional shoe vertex with spherical contact proxy',maxActualGapM:.008},basePose:allBones,frames,events,contactAccepted:!!contact,finalBallM:ball.positionM,computeMs:performance.now()-start};
  mixer.stopAllAction();root.traverse(o=>{o.geometry?.dispose();o.skeleton?.dispose();for(const m of [o.material].flat().filter(Boolean)){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});
  return report;
 }
 return {trial,sources};
}
