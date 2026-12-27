// Isolated moving-contact experiment. Movement belongs to Origins, collision
// time and impulse to HYDROS. The ball is never attached to the actor.
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readGLB} from './actus.mjs';
import {triangles,nearestSurface} from './speculum-measure.mjs';
import {linearRadiusEntry} from '../vendor/frameworks/hydros/d8cdf8dbf3ebf515c4a0b7b5d5861eedf5b8d362/linear-distance.js';
export const CONTACTUS_HYDROS_PIN='d8cdf8dbf3ebf515c4a0b7b5d5861eedf5b8d362';
const DT=1/120,R=.11,F=.026;
const hash=b=>createHash('sha256').update(b).digest('hex');
const smooth=x=>x*x*(3-2*x);
export async function nativeContactus(base){
 const url=p=>pathToFileURL(join(base,p));
 const T=await import(url('node_modules/three/build/three.module.js'));
 const {GLTFLoader}=await import(url('node_modules/three/examples/jsm/loaders/GLTFLoader.js'));
 const [{solveContact,rigChains},{fitModel,compatibleClips},{materialSlot},{driveStep}]=await Promise.all(['contact-presentation','organism-rig','humanitas','viator'].map(n=>import(url('src/'+n+'.js'))));
 const {nativeFootball}=await import('./football-native.mjs');
 const native=await nativeFootball(base);
 const {rigidImpact,rigidInertia,createRigidWorld,stepRigidWorld}=await import(url('vendor/frameworks/hydros/926ba5d2c12518f64e595267e7e0965c494c19ef/rigid-contact.js'));
 const catalog=JSON.parse(await readFile(join(base,'assets/catalog.json'),'utf8')).models,loader=new GLTFLoader().register(()=>({name:'OFFICINA_GEOMETRY',loadTexture:async()=>new T.Texture()})),cache=new Map();
 async function load(id){
  if(!cache.has(id)){const m=catalog.find(x=>x.id===id);if(!m)throw Error('GLB absent : '+id);const b=await readFile(join(base,m.file));readGLB(b);if(hash(b)!==m.sha256)throw Error('Empreinte invalide : '+id);cache.set(id,b);}
  const b=cache.get(id);return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 }
 const library=await load('animations-ual1-standard');
 const body=(id,positionM,shape,massKg,fixed=false)=>({id,positionM,shape,massKg,fixed,friction:.5,restitution:.28,velocityMps:[0,0,0],angularMomentum:[0,0,0],orientation:[1,0,0,0]});
 async function trial({sex='male',duration=1.2,ballOffset=1.0,commands=[{time:.08,side:'r'},{time:.65,side:'l'}],run=false}={}){
  if(!['male','female'].includes(sex)||!Number.isFinite(duration)||duration<.4||duration>2||!Number.isFinite(ballOffset)||ballOffset<.3||ballOffset>3||typeof run!=='boolean'||!Array.isArray(commands)||commands.length>6||commands.some((c,i)=>!c||!['l','r'].includes(c.side)||!Number.isFinite(c.time)||c.time<0||c.time>=duration||i&&c.time-commands[i-1].time<.36))throw Error('Paramètres CONTACTUS invalides');
  const start=performance.now(),s=native.create(),origin={x:s.a.x,z:s.a.z},initialAngle=s.a.angle;
  const {scene:root}=await load('humans-superhero-'+sex+'-fullbody');fitModel(root,1.75);
  const clip=compatibleClips(root,library.animations).find(c=>c.name===(run?'Jog_Fwd_Loop':'Walk_Loop'))||compatibleClips(root,library.animations).find(c=>c.name==='Walk_Loop');
  if(!clip)throw Error('Clip de locomotion absent');
  const idle=compatibleClips(root,library.animations).find(c=>c.name==='Idle_Loop');if(!idle)throw Error('Pose de référence absente');
  const mixer=new T.AnimationMixer(root);mixer.clipAction(idle).play();mixer.setTime(0);root.updateMatrixWorld(true);
  const chains=rigChains(root,['thigh_','calf_','foot_']),pelvis=root.getObjectByName('pelvis');
  if(!pelvis||chains.some(c=>!c.every(Boolean)))throw Error('Rig incomplet');
  const initialPosition=root.position.clone(),shoes=[];root.traverse(o=>{if(o.isSkinnedMesh&&materialSlot(o.material.name)==='shoes')shoes.push(o);});
  const vertex=(m,i)=>{m.skeleton.update();return m.getVertexPosition(i,new T.Vector3()).applyMatrix4(m.matrixWorld);};
  const toes=chains.map(c=>{
   const ankle=c[2].getWorldPosition(new T.Vector3());let best=null;
   for(const m of shoes)for(const i of new Set(m.geometry.index.array)){
    const p=vertex(m,i);if(Math.abs(p.x-ankle.x)>.16||p.y>.18||p.y<.015||p.distanceTo(ankle)>.32)continue;
    if(!best||p.z>best.p.z)best={m,i,p};
   }
   if(!best)throw Error('Chaussure non calibrée');
   const q=c[2].getWorldQuaternion(new T.Quaternion());
   const offset=best.p.clone().sub(ankle).add(new T.Vector3(0,0,-F)).applyQuaternion(q.clone().invert());
   return {...best,offset};
  });
  mixer.stopAllAction();mixer.clipAction(clip).reset().play();mixer.setTime(0);root.updateMatrixWorld(true);
  const point=()=>{const p=new T.Vector3();return p;};
  const proxy=i=>chains[i][2].getWorldPosition(point()).add(toes[i].offset.clone().applyQuaternion(chains[i][2].getWorldQuaternion(new T.Quaternion())));
  let ball=body('ball',[Math.sin(initialAngle)*ballOffset,R,Math.cos(initialAngle)*ballOffset],{kind:'sphere',radiusM:R},.43);
  const ground=body('ground',[0,-.25,0],{kind:'box',halfM:[50,.25,50]},100,true);
  let world=createRigidWorld({gravityMps2:[0,-9.81,0],bodies:[ball,ground]});
  const frames=[],events=[],attempts=commands.map(c=>({...c,hit:false}));let previous=null,maxReachError=0;
  const total=Math.ceil(duration/DT);
  for(let tick=0;tick<=total;tick++){
   const t=tick*DT;
   if(tick)driveStep(s.w,DT,{forward:true,run});
   const x=s.a.x-origin.x,z=s.a.z-origin.z;
   mixer.setTime(t*(run?1.12:1));root.position.copy(initialPosition).add(new T.Vector3(x,0,z));root.rotation.y=s.a.angle;root.updateMatrixWorld(true);
   const active=attempts.find(c=>t>=c.time&&t<=c.time+.38);
   if(active){
    const i=active.side==='l'?0:1,c=chains[i],p=t-active.time,phase=Math.min(1,p/.38),weight=smooth(Math.min(1,phase/.27))*smooth(Math.min(1,(1-phase)/.30));
    const b=new T.Vector3(...ball.positionM),forward=new T.Vector3(Math.sin(s.a.angle),0,Math.cos(s.a.angle));
    if(b.distanceTo(new T.Vector3(x,b.y,z))<1.1){
     const current=proxy(i),target=b.clone().addScaledVector(forward,-(R+F-.001)).setY(R);
     const desired=current.clone().lerp(target,weight);
     const saved=c.map(b=>b.quaternion.clone());
     const ankleTarget=desired.sub(toes[i].offset.clone().applyQuaternion(c[2].getWorldQuaternion(new T.Quaternion())));
     const solve=solveContact(c,ankleTarget,new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),s.a.angle),()=>{},{maxFlex:2.55,minFlex:.025});
     maxReachError=Math.max(maxReachError,solve?.error??0);
     if(!solve?.reachable||solve.error>.015)c.forEach((b,j)=>b.quaternion.copy(saved[j]));root.updateMatrixWorld(true);
    }
   }
   const feet=[proxy(0),proxy(1)];
   let remaining=DT;
   if(tick&&active&&!active.hit&&previous){
    const i=active.side==='l'?0:1,velocity=feet[i].clone().sub(previous[i]).multiplyScalar(1/DT);
    const p=ball.positionM.map((v,k)=>v-previous[i].getComponent(k)),v=ball.velocityMps.map((v,k)=>v-velocity.getComponent(k));
    const toi=velocity.length()<=12?linearRadiusEntry(p,v,R+F,0,DT):null;
    if(toi!==null){
     const foot={...body('foot',previous[i].clone().addScaledVector(velocity,toi).toArray(),{kind:'sphere',radiusM:F},2.5),velocityMps:velocity.toArray()};
     const atBall={...ball,positionM:ball.positionM.map((v,k)=>v+ball.velocityMps[k]*toi)};
     const impact=rigidImpact(foot,atBall,{restitution:.45,friction:.55,maxDepthM:.002});
     if(impact.accepted){
      const shoeGap=nearestSurface(new T.Vector3(...atBall.positionM),shoes.flatMap(m=>triangles(m)));
      if(shoeGap&&Math.abs(shoeGap.distance-R)<.025){
       ball={...impact.bodies[1],friction:.5,restitution:.28};remaining=DT-toi;active.hit=true;
       events.push({timeS:t-DT+toi,side:active.side,impulseNs:impact.impulseNs,normalImpulseNs:impact.normalImpulseNs,shoeGapM:shoeGap.distance-R,spin:rigidInertia(ball).angularRadps});
       world={...world,bodies:world.bodies.map(b=>b.id==='ball'?ball:b)};
      }
     }
    }
   }
   if(tick&&remaining>1e-8){
    const speed=Math.hypot(...ball.velocityMps),omega=Math.hypot(...rigidInertia(ball).angularRadps),substeps=Math.max(2,Math.ceil(remaining*(speed+omega*R+.1)/.007),Math.ceil(remaining*omega/.04));
    world={...world,bodies:world.bodies.map(b=>b.id==='ball'?ball:b)};
    world=stepRigidWorld(world,{durationS:remaining,substeps,iterations:12,maxDepthFraction:.1}).state;
    ball=world.bodies.find(b=>b.id==='ball');
   }
   if(tick%4===0||tick===total){
    const joints=[];root.traverse(o=>{if(o.isBone)joints.push({name:o.name,p:o.position.toArray(),q:o.quaternion.toArray()});});
    frames.push({t,rootP:root.position.toArray(),rootQ:root.quaternion.toArray(),joints,ball:ball.positionM,orientation:ball.orientation});
   }
   previous=feet;
  }
  mixer.stopAllAction();root.traverse(o=>{o.geometry?.dispose();o.skeleton?.dispose();for(const m of [o.material].flat().filter(Boolean)){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});
  return {sex,run,duration,clip:clip.name,attempts,events,frames,metrics:{maxReachErrorM:maxReachError,travelM:Math.hypot(s.a.x-origin.x,s.a.z-origin.z),computeMs:performance.now()-start},limits:'Appui issu du clip ; proxy sphérique, contrôle de proximité échantillonné, sol plat. Pas de dynamique corporelle complète.'};
 }
 return {trial};
}
