import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createGLBLoader} from './lib/glb-view.mjs';
import {readGLB,digest} from './lib/actus.mjs';
import {triangles,nearestSurface} from './lib/speculum-measure.mjs';
const $=id=>document.getElementById(id);
const status=(msg,err=false)=>{$('status').textContent=msg;$('status').dataset.error=err;};
const guard=fn=>async(...args)=>{try{return await fn(...args);}catch(e){paused=true;$('pause').textContent='Reprendre';status(e.message,true);console.error(e);}};
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));$('field').append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x9caec2);scene.add(new T.HemisphereLight(0xe4eeff,0xa69b85,2.1));
const sun=new T.DirectionalLight(0xffeed9,2.4);sun.position.set(12,25,7);scene.add(sun);
const camera=new T.PerspectiveCamera(54,1,.05,280);camera.position.set(-6,4,5);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1,0);controls.update();
const loader=createGLBLoader(renderer),cache=new Map();
let manifest,session,state,benchmark,field,ball,avatar,activeAvatar=null,mixer,clips,activeClip,actions={},feet=[],shoes=[],paused=false,busy=false,ready=false,queuedKick=null,last=performance.now(),acc=0,lastContact=null,contactLog=[],pending=true,library,adapters;
const bare=new URLSearchParams(location.search).get('bare')==='1';
const held=new Set(),touch=new Set(),keys={KeyW:'forward',KeyZ:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyQ:'left',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'run',ShiftRight:'run'};
const getInput=()=>Object.fromEntries(['forward','back','left','right','run'].map(k=>[k,[...held].some(code=>keys[code]===k)||touch.has(k)]));
async function api(command){
 const r=await fetch('./football-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)});
 const result=await r.json();if(!r.ok)throw Error(result.error||'Session indisponible');return result;
}
async function glb(id){
 if(!cache.has(id)){
  const model=manifest.models.find(m=>m.id===id),url=id.startsWith('football-')?'./football-assets/':'./speculum-assets/';
  const r=await fetch(url+id+'.glb');if(!r.ok)throw Error('GLB absent : '+id);const b=await r.arrayBuffer();
  const bytes=new Uint8Array(b);readGLB(bytes);if(await digest(bytes)!==model.sha256)throw Error('Empreinte invalide : '+id);
  cache.set(id,b);
 }
 return loader.parseAsync(cache.get(id).slice(0),'');
}
const overlay=new T.Group();scene.add(overlay);overlay.visible=false;
const footMarks=new T.Group();scene.add(footMarks);
const footGeometry=new T.SphereGeometry(.045,10,8),footMaterial=new T.MeshBasicMaterial({color:0xffd76d,depthTest:false});
function setupLines(){
 const p=state.pitch,positions=[[-p.lineX,-p.lineZ],[p.lineX,-p.lineZ],[p.lineX,p.lineZ],[-p.lineX,p.lineZ],[-p.lineX,-p.lineZ]].map(([x,z])=>new T.Vector3(x,.025,z));
 overlay.add(new T.Line(new T.BufferGeometry().setFromPoints(positions),new T.LineBasicMaterial({color:0x00e5ff})));
 for(const sign of [-1,1]){
  const x=sign*p.lineX,points=[new T.Vector3(x,0,-p.goalHalf),new T.Vector3(x,p.goalHeight,-p.goalHalf),new T.Vector3(x,p.goalHeight,p.goalHalf),new T.Vector3(x,0,p.goalHalf)];
  overlay.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xffd76d})));
 }
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set(),sk=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.skeleton)sk.add(o.skeleton);for(const m of [o.material].flat().filter(Boolean)){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts){t.dispose();t.source?.data?.close?.();}for(const s of sk)s.dispose();}
async function loadAvatar(){
 if(bare){const sex=$('sex').value;if(avatar){mixer.stopAllAction();avatar.removeFromParent();dispose(avatar);}avatar=new T.Group();const body=new T.Mesh(new T.CapsuleGeometry(.18,1.3,5,12),new T.MeshStandardMaterial({color:sex==='male'?0x668acb:0xc787b6}));body.position.y=.83;avatar.add(body);const front=new T.Mesh(new T.BoxGeometry(.14,.08,.28),new T.MeshBasicMaterial({color:0xffffff}));front.position.set(0,.35,.15);avatar.add(front);scene.add(avatar);activeAvatar=sex;mixer=new T.AnimationMixer(avatar);clips=['Idle_Loop','Walk_Loop','Sprint_Loop'].map(n=>new T.AnimationClip(n,1,[]));actions={};activeClip=null;feet=[];shoes=[];footMarks.clear();sync(0);return;}
 const sex=$('sex').value,root=(await glb('humans-superhero-'+sex+'-fullbody')).scene;
 adapters.fitGarmentShells(root,manifest.models.find(m=>m.id==='humans-superhero-'+sex+'-fullbody'));
 adapters.fitModel(root,1.75);
 const next=new T.Group();next.add(root);
 const nextClips=adapters.compatibleClips(root,library.animations);
 if(!nextClips.some(c=>c.name==='Idle_Loop')){dispose(next);throw Error('Squelette incompatible');}
 if(avatar){mixer.stopAllAction();mixer.uncacheRoot(avatar.children[0]);avatar.removeFromParent();dispose(avatar);}
 avatar=next;activeAvatar=sex;scene.add(avatar);clips=nextClips;mixer=new T.AnimationMixer(root);actions={};activeClip=null;
 feet=[];shoes=[];root.traverse(o=>{if(o.isSkinnedMesh&&adapters.materialSlot(o.material.name)==='shoes')shoes.push(o);if(o.isBone&&/foot|toe/i.test(o.name))feet.push(o);if(o.isSkinnedMesh)o.frustumCulled=false;});
 footMarks.clear();for(const b of feet){const m=new T.Mesh(footGeometry,footMaterial);footMarks.add(m);}
 sync(0);
}
function chooseClip(){
 const wanted=state.player.action==='move'?(state.player.running?'Sprint_Loop':'Walk_Loop'):'Idle_Loop';
 if(activeClip===wanted)return;
 const clip=clips.find(c=>c.name===wanted);if(!clip)return;
 const a=actions[wanted]??=mixer.clipAction(clip);if(activeClip)actions[activeClip]?.fadeOut(.12);
 a.reset().fadeIn(.12).play();activeClip=wanted;
}
function footProbe(){
 if(!avatar||!ball)return null;
 avatar.updateMatrixWorld(true);const center=ball.position.clone(),positions=feet.map(b=>({name:b.name,distanceM:b.getWorldPosition(new T.Vector3()).distanceTo(center)}));positions.sort((a,b)=>a.distanceM-b.distanceM);
 const surfaces=shoes.map(mesh=>({name:mesh.name,hit:nearestSurface(center,triangles(mesh))})).filter(s=>s.hit).sort((a,b)=>a.hit.distance-b.hit.distance);
 const nearest=surfaces[0];
 return {closestBone:positions[0]??null,closestShoe:nearest?{mesh:nearest.name,triangle:nearest.hit.triangle,distanceToCenterM:nearest.hit.distance,surfaceGapM:nearest.hit.distance-state.pitch.radius}:null};
}
function sync(dt){
 if(!state||!avatar||!ball)return;
 const target=new T.Vector3(state.player.x,state.player.y+1.15,state.player.z);
 if($('follow').checked){camera.position.add(target.clone().sub(controls.target));controls.target.copy(target);}
 avatar.position.set(state.player.x,state.player.y,state.player.z);avatar.rotation.y=state.player.angle;chooseClip();mixer.update(dt);
 ball.position.set(state.ball.x,state.ball.y,state.ball.z);
 const axis=new T.Vector3(state.ball.vz,0,-state.ball.vx);if(axis.lengthSq()>1e-8)ball.quaternion.setFromAxisAngle(axis.normalize(),state.ball.roll);
 avatar.updateMatrixWorld(true);footMarks.children.forEach((m,i)=>feet[i].getWorldPosition(m.position));footMarks.visible=$('feet').checked;
 $('goals').textContent=state.score.goals;$('outs').textContent=state.score.outs;$('shots').textContent=state.score.shots;$('ready').textContent=state.canKick?'Ballon à portée':'Approcher le ballon';
 $('state').textContent=JSON.stringify({t:+state.seconds.toFixed(2),pas:state.ticks,entrées:state.sequence,erreur:state.fault??null,player:state.player,ball:{x:+state.ball.x.toFixed(2),z:+state.ball.z.toFixed(2),height:+state.ball.h.toFixed(2),speed:+Math.hypot(state.ball.vx,state.ball.vy,state.ball.vz).toFixed(2)},last:state.score.last},null,2);
 for(const e of document.querySelectorAll('[data-kick]'))e.disabled=!state.canKick;
 pending=true;
}
async function advance(steps,kick=null){
 if(busy||!ready)return;busy=true;
 try{
  const probe=kick?footProbe():null,prior=state.seconds;
  const r=await api({op:'step',id:session,expectedSequence:state.sequence,steps,input:getInput(),kick,power:Number($('power').value)});state=r.state;benchmark=r.benchmark;
  if(kick){lastContact={...state.commands.at(-1),poseBeforeCommand:probe,ballRadiusM:state.pitch.radius,interpretation:bare?'Banc nu : aucun os/triangle de chaussure disponible ; commande native uniquement':'Distance instantanée chaussure-ballon ; ni contact continu ni impulsion physique'};contactLog.push(lastContact);if(contactLog.length>100)contactLog.shift();$('contact').textContent=JSON.stringify(lastContact,null,2);}
  sync(state.seconds-prior);
 }finally{busy=false;}
}
function bareField(){
 const p=state.pitch,group=new T.Group(),ground=new T.Mesh(new T.PlaneGeometry(2*p.lineX+4,2*p.lineZ+4),new T.MeshStandardMaterial({color:0x427b4b,roughness:.9}));ground.rotation.x=-Math.PI/2;ground.position.y=-.012;group.add(ground);
 const goalMat=new T.MeshBasicMaterial({color:0xffffff}),post=.065;
 const bar=(x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),goalMat);m.position.set(x,y,z);group.add(m);};
 for(const sign of [-1,1]){const x=sign*p.lineX;for(const z of [-p.goalHalf,p.goalHalf])bar(x,p.goalHeight/2,z,post,p.goalHeight,post);bar(x,p.goalHeight,0,post,post,p.goalHalf*2+post);}
 scene.add(group);return group;
}
async function init(){
 const r=await fetch('./football-manifest.json');if(!r.ok)throw Error('Démarrer OFFICINA avec OFFICINA_ORIGINS et le catalogue complet.');
 manifest=await r.json();const data=await api({op:'create',avatar:$('sex').value});session=data.id;state=data.state;
 if(bare){field=bareField();ball=new T.Group();ball.add(new T.Mesh(new T.SphereGeometry(state.pitch.radius,24,16),new T.MeshStandardMaterial({color:0xf6f1e6})));scene.add(ball);await loadAvatar();setupLines();$('lines').checked=true;overlay.visible=true;ready=true;pauseSession();sync(0);$('feet').checked=false;$('feet').disabled=true;$('assets').textContent='BANC NU · terrain, buts et ballon dimensionnés par PITCH natif, silhouette synthétique ; aucun GLB/ville chargé.';status('Origins '+manifest.version+' · moteur natif réel · affichage synthétique, pause.');return;}
 adapters=Object.assign({},...(await Promise.all(['organism-rig','garment-presentation','humanitas'].map(n=>import('./speculum-adapters/'+n+'.js')))));
 field=(await glb('football-district')).scene;field.position.sub(new T.Vector3(state.origin.originX,state.origin.originY,state.origin.originZ));scene.add(field);
 const object=(await glb('football-ball')).scene;const box=new T.Box3().setFromObject(object),center=box.getCenter(new T.Vector3()),d=box.getSize(new T.Vector3()),f=2*state.pitch.radius/Math.max(d.x,d.y,d.z);object.scale.multiplyScalar(f);object.position.multiplyScalar(f).addScaledVector(center,-f);ball=new T.Group();ball.add(object);scene.add(ball);
 library=await glb('animations-ual1-standard');await loadAvatar();setupLines();ready=true;sync(0);
 $('assets').textContent='Quartier GLB + ballon GLB + avatar + bibliothèque de clips. Stade distinct inventorié, non chargé.';
 status('Origins '+manifest.version+' · commandes et simulation natives · terrain GLB original.');
}
function kick(type){if(!ready||busy||queuedKick)return;queuedKick=type;if(paused){queuedKick=null;guard(()=>advance(0,type))();}}
function pauseSession(){paused=true;$('pause').textContent='Reprendre';acc=0;queuedKick=null;}
function setPause(){if(paused){if(state?.fault)return status('Session en erreur : réinitialiser ou exporter.',true);paused=false;$('pause').textContent='Pause';acc=0;}else pauseSession();}
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName))return;if(keys[e.code]){e.preventDefault();held.add(e.code);}if(!e.repeat&&['Digit1','Digit2','Digit3'].includes(e.code))kick(({Digit1:'shot',Digit2:'pass',Digit3:'lob'})[e.code]);});
window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>{held.clear();touch.clear();});document.addEventListener('visibilitychange',()=>{if(document.hidden){held.clear();touch.clear();paused=true;$('pause').textContent='Reprendre';}});
for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);touch.add(k);};for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>touch.delete(k));}
for(const b of document.querySelectorAll('[data-kick]'))b.onclick=()=>kick(b.dataset.kick);
const dribble=$('dribble');dribble.onpointerdown=e=>{dribble.setPointerCapture(e.pointerId);touch.add('forward');};
for(const event of ['pointerup','pointercancel','lostpointercapture'])dribble.addEventListener(event,()=>touch.delete('forward'));
dribble.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();touch.add('forward');}};
dribble.onkeyup=e=>{if(e.code==='Space'||e.code==='Enter')touch.delete('forward');};dribble.onblur=()=>touch.delete('forward');
$('pause').onclick=setPause;$('step').onclick=guard(async()=>{pauseSession();if(busy)return status('Attendre la réponse native en cours.');await advance(1);});
$('reset').onclick=guard(async()=>{if(!ready||busy)return;pauseSession();busy=true;try{state=(await api({op:'reset',id:session})).state;benchmark=null;lastContact=null;contactLog=[];queuedKick=null;$('contact').textContent='Aucune frappe.';sync(0);}finally{busy=false;}});
$('switch').onclick=guard(async()=>{if(!ready||busy)return;pauseSession();busy=true;try{const next=await api({op:'create',avatar:$('sex').value});await loadAvatar();session=next.id;state=next.state;benchmark=null;contactLog=[];lastContact=null;$('contact').textContent='Aucune frappe.';sync(0);status('Nouvel essai : '+activeAvatar);}finally{busy=false;}});
$('overview').onclick=()=>{$('follow').checked=false;camera.position.set(0,40,25);controls.target.set(0,0,0);controls.update();pending=true;};
$('lines').onchange=()=>{overlay.visible=$('lines').checked;pending=true;};$('feet').onchange=()=>{footMarks.visible=$('feet').checked;pending=true;};
function saveJSON(name,value){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function viewState(){return {visualMode:bare?'bare':'glb',camera:camera.position.toArray(),target:controls.target.toArray(),power:Number($('power').value),follow:$('follow').checked,lines:$('lines').checked,feet:$('feet').checked};}
function validateView(v){if(v===undefined)return null;const p=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000);if(!v||!p(v.camera)||!p(v.target)||!Number.isFinite(v.power)||v.power<.3||v.power>1||!['follow','lines','feet'].every(k=>typeof v[k]==='boolean'))throw Error('Paramètres de vue incompatibles');if(v.visualMode!==undefined&&!['bare','glb'].includes(v.visualMode))throw Error('Mode visuel incompatible');return v;}
function restoreView(v){if(!v)return;camera.position.fromArray(v.camera);controls.target.fromArray(v.target);$('power').value=v.power;for(const k of ['follow','lines','feet'])$(k).checked=v[k];overlay.visible=v.lines;controls.update();}
$('sync-session').onclick=guard(async()=>{if(!ready||busy)return;pauseSession();busy=true;try{const r=await api({op:'state',id:session});state=r.state;benchmark=r.benchmark;sync(0);status('État natif synchronisé · '+state.ticks+' pas');}finally{busy=false;}});
$('export-session').onclick=guard(async()=>{if(!ready||busy)return status('Attendre la réponse native en cours.');pauseSession();busy=true;try{const {artifact}=await api({op:'export',id:session});artifact.view=viewState();saveJSON('officina-pediludium-session.json',artifact);$('replay-status').textContent=artifact.inputs.length+' entrées · '+artifact.final.ticks+' pas · SHA '+String(artifact.final.sha256).slice(0,12);status('Session exportée.');}finally{busy=false;}});
$('import-session').onclick=()=>{if(ready&&!busy){pauseSession();$('session-file').click();}};
$('session-file').onchange=guard(async()=>{const file=$('session-file').files?.[0];$('session-file').value='';if(!file||!ready||busy)return;if(file.size>1024*1024)throw Error('Session trop volumineuse');pauseSession();busy=true;try{const artifact=JSON.parse(await file.text()),view=validateView(artifact.view);const r=await api({op:'import',avatar:activeAvatar,artifact});session=r.id;state=r.state;benchmark=r.benchmark;held.clear();touch.clear();contactLog=[];lastContact=null;$('contact').textContent='Journal physique repris ; mesures graphiques de frappe à rééchantillonner.';mixer.stopAllAction();activeClip=null;sync(0);restoreView(view);pending=true;$('replay-status').textContent=state.sequence+' entrées rejouées · '+state.ticks+' pas · état final identique';status('Session reprise et vérifiée · pause.');}finally{busy=false;}});
$('report').onclick=()=>{if(!state)return;const url=URL.createObjectURL(new Blob([JSON.stringify({origins:manifest.version,visualMode:bare?'bare':'glb',loadedAssets:bare?[]:manifest.models,state,benchmark,contacts:contactLog},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='officina-football.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
controls.addEventListener('change',()=>pending=true);new ResizeObserver(()=>pending=true).observe($('field'));
function tick(now){
 requestAnimationFrame(tick);const elapsed=Math.min(.1,(now-last)/1000);last=now;
 if(ready&&!paused){acc=Math.min(.1,acc+elapsed);if(!busy&&acc>=1/30){const steps=Math.min(6,Math.floor(acc*60));acc-=steps/60;const k=queuedKick;queuedKick=null;guard(()=>advance(steps,k))();}}
 if(pending){const w=$('field').clientWidth,h=$('field').clientHeight;if(w&&h){if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h||renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();controls.update();const start=performance.now();renderer.render(scene,camera);$('metrics').textContent=JSON.stringify({native:benchmark,renderCpuMs:+(performance.now()-start).toFixed(2),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,gpuTimeMs:null,vramBytes:null},null,2);}pending=false;}
}
requestAnimationFrame(tick);guard(init)();
