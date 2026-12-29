import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createGLBLoader} from './lib/glb-view.mjs';
import {contactReading,forceReading} from './lib/speculum-inspection.mjs';
import {readGLB,digest} from './lib/actus.mjs';
const $=id=>document.getElementById(id);
const status=(text,error=false)=>{$('status').textContent=text;$('status').dataset.error=error;};
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));$('field').append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x99aebe);scene.add(new T.HemisphereLight(0xe4eeff,0xa69b85,2.1));const sun=new T.DirectionalLight(0xffeed9,2.2);sun.position.set(4,8,7);scene.add(sun);
const camera=new T.PerspectiveCamera(45,1,.02,160);camera.position.set(2,1.4,2.4);const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.8,.2);controls.update();
const loader=createGLBLoader(renderer),marker=new T.Mesh(new T.SphereGeometry(.026,12,8),new T.MeshBasicMaterial({color:0xffd76d,wireframe:true,depthTest:false}));scene.add(marker);
const path=new T.Group();scene.add(path);
const diagnostic=new T.Group();scene.add(diagnostic);const normalArrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),.22,0xffd76d),impulseArrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),.1,0xea75ff),gravityArrow=new T.ArrowHelper(new T.Vector3(0,-1,0),new T.Vector3(),.1,0x71a4ff),aeroArrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),.1,0x65ecee);diagnostic.add(normalArrow,impulseArrow,gravityArrow,aeroArrow);for(const a of diagnostic.children)a.visible=false;
const contactDot=new T.Mesh(new T.SphereGeometry(.012,10,8),new T.MeshBasicMaterial({color:0xffd76d,depthTest:false}));contactDot.visible=false;diagnostic.add(contactDot);
let manifest,busy=false,ball,field,avatar,sexLoaded,boneMap,trial,playing=false,time=0,last=performance.now(),pending=true,current='shot',adapters;
const cache=new Map();
async function glb(id){
 if(!cache.has(id)){const m=manifest.models.find(m=>m.id===id),r=await fetch((id.startsWith('football-')?'./football-assets/':'./speculum-assets/')+id+'.glb');if(!r.ok)throw Error('GLB absent : '+id);const b=await r.arrayBuffer();readGLB(new Uint8Array(b));if(await digest(new Uint8Array(b))!==m.sha256)throw Error('Empreinte invalide : '+id);cache.set(id,b);}
 return loader.parseAsync(cache.get(id).slice(0),'');
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set(),skins=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.skeleton)skins.add(o.skeleton);for(const m of [o.material].flat().filter(Boolean)){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts){t.dispose();t.source?.data?.close?.();}for(const s of skins)s.dispose();root.removeFromParent();}
async function loadAvatar(sex){
 if(sex===sexLoaded)return;const root=(await glb('humans-superhero-'+sex+'-fullbody')).scene;adapters.fitModel(root,1.75);
 if(avatar)dispose(avatar);avatar=root;scene.add(root);boneMap=new Map();root.traverse(o=>{if(o.isBone)boneMap.set(o.name,o);if(o.isSkinnedMesh)o.frustumCulled=false;});sexLoaded=sex;
}
function setPlaying(value){playing=value;$('play').textContent=value?'Pause':'Lecture';}
function drawPath(){
 for(const o of [...path.children])dispose(o);
 const pts=trial.frames.map(f=>new T.Vector3(...f.ball));path.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x00e5dd})));
 $('contact-jump').disabled=!trial.events.length;
}
function pose(t){
 if(!trial)return;const frames=trial.frames;time=T.MathUtils.clamp(t,0,frames.at(-1).t);
 let j=frames.findIndex(f=>f.t>=time);if(j<0)j=frames.length-1;const a=frames[Math.max(0,j-1)],b=frames[j],f=b.t===a.t?0:(time-a.t)/(b.t-a.t);
 if(a.joints&&b.joints){
  a.joints.forEach((j,i)=>{const bone=boneMap.get(j.name),next=b.joints[i];bone.position.fromArray(j.p).lerp(new T.Vector3(...next.p),f);bone.quaternion.fromArray(j.q).slerp(new T.Quaternion().fromArray(next.q),f);});
 }else trial.rig.bones.forEach((name,i)=>boneMap.get(name).quaternion.fromArray(a.q[i]).slerp(new T.Quaternion().fromArray(b.q[i]),f));
 ball.position.fromArray(a.ball).lerp(new T.Vector3(...b.ball),f);
 const q=x=>new T.Quaternion(x[1],x[2],x[3],x[0]);ball.quaternion.copy(q(a.orientation)).slerp(q(b.orientation),f);
 marker.position.fromArray(a.foot).lerp(new T.Vector3(...b.foot),f);marker.visible=$('markers').checked;
 avatar.updateMatrixWorld(true);$('phase').value=time/frames.at(-1).t;$('clock').textContent=time.toFixed(3)+' s';updateDiagnostics(b);pending=true;
}
function arrow(a,point,vector,scale){const v=new T.Vector3(...vector),length=v.length()*scale;a.visible=length>1e-8;if(!a.visible)return;a.position.fromArray(point);a.setDirection(v.normalize());a.setLength(length,Math.min(.045,length*.28),Math.min(.025,length*.16));}
function updateDiagnostics(frame){
 const contact=contactReading(trial,time),force=forceReading(frame,time),enabled=$('vectors').checked;
 for(const a of diagnostic.children)a.visible=false;
 if(contact&&enabled){contactDot.position.fromArray(contact.pointM);contactDot.visible=true;arrow(normalArrow,contact.pointM,contact.normal,.25);arrow(impulseArrow,contact.pointM,contact.impulseNs,.12);}
 if(force&&enabled){arrow(gravityArrow,force.pointM,force.gravityN,.025);if(force.aeroN)arrow(aeroArrow,force.pointM,force.aeroN,.025);}
 $('contact').textContent=JSON.stringify(contact??{contact:'Aucun impact dans ce voisinage du temps sélectionné',events:trial?.events.length??0},null,2);
 $('force').textContent=JSON.stringify(force??{force:'Évaluation indisponible sur cet échantillon',reaction:'Non fournie'},null,2);
 const limits=trial?.rig.limits,names=trial?.rig.bones??[],bones=names.map(n=>boneMap?.get(n));
 let flex=null;if(limits&&bones.length===3&&bones.every(Boolean)){const [p,q,r]=bones.map(b=>b.getWorldPosition(new T.Vector3()));flex=q.clone().sub(p).angleTo(r.clone().sub(q));}
 $('joint-limit').textContent=JSON.stringify(limits?{...limits,flexRad:flex,within:flex!==null&&flex>=limits.minFlexRad-1e-6&&flex<=limits.maxFlexRad+1e-6}:{limits:null,source:'Aucune limite articulaire fournie pour ce témoin.'},null,2);
}
async function runWitness(){
 if(busy)return;busy=true;setPlaying(false);
 try{
  const r=await fetch('./technica-witness',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const result=await r.json();if(!r.ok)throw Error(result.error||'Témoin indisponible');
  if(avatar)dispose(avatar);if(ball)dispose(ball);if(field)field.visible=false;
  avatar=new T.Group();scene.add(avatar);boneMap=new Map();sexLoaded=null;
  ball=new T.Group();ball.add(new T.Mesh(new T.SphereGeometry(result.calibration.ballRadiusM,24,16),new T.MeshStandardMaterial({color:0xf4eee2})));scene.add(ball);
  const grid=new T.GridHelper(3,12);avatar.add(grid);
  trial=result;current='witness';$('active').textContent='TÉMOIN SYNTHÉTIQUE · deux sphères HYDROS';$('result').textContent='Impact proxy accepté';$('metrics').textContent='Aucun rig ou GLB · chute libre courte, aucune réaction de sol';drawPath();pose(trial.events[0].timeS);
  $('export').disabled=false;for(const b of document.querySelectorAll('[data-gesture]'))b.disabled=true;for(const id of ['sex','side','dynamic','wind'])$(id).disabled=true;
  status('Témoin synthétique · impact HYDROS réel · aucune chaussure ou ville chargée. Recharger la page pour les GLB.');
 }catch(e){status(e.message,true);}finally{busy=false;}
}
function params(){ $('params').textContent=Math.round(Number($('power').value)*100)+' % · '+(Number($('aim').value)*180/Math.PI).toFixed(0)+'° · '+$('distance').value+' m';}
async function run(gesture){
 if(busy||!manifest)return;busy=true;setPlaying(false);status('Calcul des poses et des impacts…');for(const b of document.querySelectorAll('[data-gesture]'))b.disabled=true;
 try{
  const args={gesture,sex:$('sex').value,side:$('side').value,power:Number($('power').value),aim:Number($('aim').value),distance:Number($('distance').value),dynamic:$('dynamic').checked,wind:Number($('wind').value)};
  const r=await fetch('./technica-trial',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)});const result=await r.json();if(!r.ok)throw Error(result.error||'Échec du calcul');
  await loadAvatar(args.sex);trial=result;current=gesture;
  for(const p of trial.basePose){const b=boneMap.get(p.name);if(!b)throw Error('Os absent : '+p.name);b.position.fromArray(p.p);b.quaternion.fromArray(p.q);}
  drawPath();pose(0);$('active').textContent=document.querySelector('[data-gesture="'+gesture+'"]').textContent;
  $('result').textContent=trial.contactAccepted?'Impact accepté':'Aucun impact';updateDiagnostics(trial.frames[0]);$('metrics').textContent=JSON.stringify({supportDriftM:trial.rig.supportDriftM,maxSupportErrorM:trial.rig.maxSupportErrorM,maxPelvisShiftM:trial.rig.maxPelvisShiftM,maxPelvisYawRad:trial.rig.maxPelvisYawRad,maxIKResidualM:trial.rig.maxIKResidualM,frames:trial.frames.length,computeMs:Math.round(trial.computeMs)},null,2);
  $('export').disabled=false;setPlaying(true);status('Essai calculé sur le rig original et le solveur HYDROS.');
 }catch(e){status(e.message,true);}finally{busy=false;for(const b of document.querySelectorAll('[data-gesture]'))b.disabled=false;}
}
async function init(){
 const r=await fetch('./football-manifest.json');if(!r.ok)throw Error('Démarrer OFFICINA avec OFFICINA_ORIGINS.');manifest=await r.json();
 adapters=await import('./speculum-adapters/organism-rig.js');field=(await glb('football-district')).scene;const data=await fetch('./football-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'create'})});if(!data.ok)throw Error('Configuration du terrain indisponible');const {state}=await data.json();
 field.position.sub(new T.Vector3(state.origin.originX,state.origin.originY,state.origin.originZ));scene.add(field);
 const object=(await glb('football-ball')).scene,box=new T.Box3().setFromObject(object),center=box.getCenter(new T.Vector3()),d=box.getSize(new T.Vector3()),f=.22/Math.max(d.x,d.y,d.z);object.scale.multiplyScalar(f);object.position.multiplyScalar(f).addScaledVector(center,-f);ball=new T.Group();ball.add(object);scene.add(ball);
 await run('shot');
}
for(const b of document.querySelectorAll('[data-gesture]'))b.onclick=()=>run(b.dataset.gesture);
for(const id of ['power','aim','distance'])$(id).oninput=params;
for(const id of ['sex','side','dynamic','wind'])$(id).onchange=()=>run(current);
$('phase').oninput=()=>{setPlaying(false);if(trial)pose(Number($('phase').value)*trial.frames.at(-1).t);};
$('play').onclick=()=>{if(!trial)return;if(time>=trial.frames.at(-1).t)pose(0);setPlaying(!playing);};
$('next').onclick=()=>{setPlaying(false);pose(time+1/60);};$('prev').onclick=()=>{setPlaying(false);pose(time-1/60);};
$('frame').onclick=()=>{camera.position.set(2,1.4,2.4);controls.target.set(0,.8,.2);controls.update();pending=true;};
$('markers').onchange=()=>{marker.visible=$('markers').checked;pending=true;};$('vectors').onchange=()=>{if(trial)pose(time);};$('contact-jump').onclick=()=>{if(trial?.events.length){setPlaying(false);pose(trial.events[0].timeS);}};$('witness').onclick=runWitness;
$('export').onclick=()=>{if(!trial)return;const u=URL.createObjectURL(new Blob([JSON.stringify(trial,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='technica-'+current+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
controls.addEventListener('change',()=>pending=true);new ResizeObserver(()=>pending=true).observe($('field'));
function tick(now){requestAnimationFrame(tick);if(playing&&trial){pose(time+Math.min(.1,(now-last)/1000)*Number($('speed').value));if(time>=trial.frames.at(-1).t)setPlaying(false);}last=now;if(pending){const w=$('field').clientWidth,h=$('field').clientHeight;if(w&&h){if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}pending=false;}}
requestAnimationFrame(tick);params();$('witness').disabled=true;init().catch(e=>status(e.message,true)).finally(()=>$('witness').disabled=false);
