import * as T from 'three';
import {studio,ids,dispose} from '../incarnatio.mjs';
import {actor,compile,pose} from './retarget.mjs';
const $=n=>document.getElementById(n),V=(...x)=>new T.Vector3(...x), pos=b=>b.getWorldPosition(V());
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,30),renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=T.SRGBColorSpace;
scene.add(new T.GridHelper(12,60,0x597c86,0x294453),new T.HemisphereLight(0xfff9ef,0x9caab5,2.4));
const light=new T.DirectionalLight(0xffebdc,2.5);light.position.set(-2,4,3);scene.add(light);
const back=new T.DirectionalLight(0xbde5ff,1.1);back.position.set(3,3,-4);scene.add(back);
const line=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x79efd1,transparent:true,opacity:.9}));
const marker=new T.Mesh(new T.SphereGeometry(.018,16,12),new T.MeshBasicMaterial({color:0x7fffe4})), targetBall=new T.Mesh(new T.SphereGeometry(.10,24,16),new T.MeshBasicMaterial({color:0xffcb70,wireframe:true,transparent:true,opacity:.39}));
scene.add(line,marker,targetBall);
const dataUrl=name=>new URL(name+'.json',location.href);
async function get(name){const r=await fetch(dataUrl(name));if(!r.ok)throw Error('Capture introuvable '+name);return r.json();}
const [rig]=window.bioData, loader=studio(renderer,rig);
let dirty=true;let captures=[],clip,cache=new Map(),A,B,bind,ready=false,playing=false,queue=false,loading=0,controller,angle=0.98,elev=.17,distance=4.8,center=V(0,.95,.55),path=[],headPoint,impactTime=0,targetDistance=null,last=null,previous=performance.now();
function size(){let rect=$('view').getBoundingClientRect();renderer.setSize(rect.width,rect.height,false);camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();dirty=true;}
new ResizeObserver(size).observe($('view'));
function view(){camera.position.copy(center).add(V(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(distance));camera.lookAt(center);}
function render(){view();renderer.render(scene,camera);}
let drag=null;
$('view').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('view').setPointerCapture(e.pointerId)};
$('view').onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag[0])*.009;elev=T.MathUtils.clamp(elev+(e.clientY-drag[1])*.007,-.15,1.25);dirty=true;drag=[e.clientX,e.clientY];};
$('view').onpointerup=$('view').onpointercancel=()=>drag=null;
$('view').addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance+e.deltaY*.004,2.3,12);dirty=true},{passive:false});
$('front').onclick=()=>{angle=0;dirty=true;};$('profile').onclick=()=>{angle=Math.PI/2;dirty=true;};$('three').onclick=()=>{angle=.98;dirty=true;};
function choice(el,items,value){el.replaceChildren(...items.map(([v,label])=>new Option(label,v)));el.value=value;}
async function loadClip(code){if(!cache.has(code))cache.set(code,await get(code));return cache.get(code);}
const fmt=(x,n=2)=>Number.isFinite(x)?x.toFixed(n).replace('.',','):'—';
function pause(){playing=false;$('play').textContent='Lire';}
function status(s){$('status').textContent=s;}
function saveTime(t){$('time').value=T.MathUtils.clamp(t,0,clip.meta.duration);}
function positionTarget(contact){
 if(!B||!contact)return;
 // Head center is geometric from the passive witness itself; no vertical teleport or body scaling.
 B.scene.position.set(0,B.scene.position.y,0);B.scene.quaternion.identity();B.scene.rotation.y=Math.PI;B.scene.updateMatrixWorld(true);
 let h=pos(B.B.head).add(V(0,.075,0));
 let horiz=contact.clone().sub(V(0,contact.y,0));if(horiz.lengthSq()<.001)horiz.set(0,0,1);horiz.normalize();
 let desired=contact.clone().addScaledVector(horiz,.10);
 B.scene.position.x=desired.x-h.x;B.scene.position.z=desired.z-h.z;B.scene.updateMatrixWorld(true);
 headPoint=pos(B.B.head).add(V(0,.075,0));targetBall.position.copy(headPoint);
 targetDistance=Math.max(0,contact.distanceTo(headPoint)-.10);
}
function prepare(){
 const m=clip.meta;bind=compile(A,clip);path=[];let apexPose=null;impactTime=m.apex||0;
 // Precompute trajectory and locate the closest recorded head-height position near the raw high point.
 // No changes to the striking clip, no forced stretching of the target or actor.
 let candidates=[],lo=m.apex==null?0:Math.max(0,m.apex-.20),hi=m.apex==null?0:Math.min(m.duration,m.apex+.20);
 for(let i=0;m.side&&i<clip.meta.n;i++){
  const t=i*m.dt, r=pose(A,clip,t,bind,$('hands').checked);
  if(r.contact){path.push(r.contact.clone());if(t>=lo&&t<=hi)candidates.push(r);}
  if(m.apex!=null&&(!apexPose||Math.abs(t-m.apex)<Math.abs(apexPose.time-m.apex)))apexPose=r;
 }
 line.geometry.dispose();line.geometry=new T.BufferGeometry().setFromPoints(path);
 if(B){
  // Passive witness: first pose of high kick, then hold. No automatic reaction/deformation.
  let guard=cache.get('guard')||clip;pose(B,guard,.20,compile(B,guard),true);
  // Preserve actual grounded pose when turning: orientation of scene only, no artificial elevation.
  const y=B.scene.position.y;B.scene.rotation.y=Math.PI;B.scene.position.set(0,y,0);B.scene.updateMatrixWorld(true);
  if(apexPose?.contact){
    const hy=pos(B.B.head).y+.075;
    // Near apex, prefer nearest measured head-height, tie-break near the original apex.
    let chosen=candidates.sort((a,b)=>Math.abs(a.contact.y-hy)-Math.abs(b.contact.y-hy)+.02*(Math.abs(a.time-m.apex)-Math.abs(b.time-m.apex)))[0]||apexPose;
    impactTime=chosen.time;positionTarget(chosen.contact);
  }else{headPoint=null;targetDistance=null;B.scene.position.set(0,0,3);}
 }
 // fit visual field using original trajectory range, not a constant center.
 const box=new T.Box3();path.forEach(p=>box.expandByPoint(p));const base=V(0,.95,.5);
 if(path.length){const c=box.getCenter(V());base.x=c.x*.30;base.z=c.z*.60;}
 if(!path.length){let k=clip.posnames.indexOf('Hips')*3;for(const p of clip.points)box.expandByPoint(V().fromArray(p,k).multiplyScalar(A.length));const c=box.getCenter(V());base.x=c.x;base.z=c.z;distance=Math.max(4.8,box.getSize(V()).length()*1.7+3);}else distance=4.8;center.copy(base);
 $('apex').disabled=m.apex==null;$('rawApex').disabled=m.apex==null;$('apex').textContent='Repère haut';
 $('time').max=m.duration;$('time').step=m.dt/4;
 $('cliplabel').textContent=m.label;$('source').textContent='CMU '+m.source+' · '+m.sourceHz+' Hz → 60 Hz';
 $('details').textContent=fmt(m.duration)+' s · '+m.n+' poses conservées · images originales '+m.first+'–'+m.last+'. Le témoin est une comparaison visuelle, pas un choc simulé.';
 const key=reviewKey();let prev=reviews().filter(x=>x.key===key).at(-1);$('verdict').value=prev?.verdict||'pending';$('comment').value=prev?.comment||'';
}
function draw(t){
 if(!ready)return;dirty=true;
 const m=clip.meta,r=pose(A,clip,t,bind,$('hands').checked);last=r;
 let show=$('target').checked&&!!m.side&&!!B;
 B.scene.visible=show;line.visible=$('trace').checked&&path.length>0;marker.visible=!!r.contact&&$('trace').checked;targetBall.visible=show&&!!headPoint;
 if(r.contact)marker.position.copy(r.contact);
 const gap=r.contact&&show&&headPoint?Math.max(0,r.contact.distanceTo(headPoint)-.10)*100:null;r.gap=gap==null?null:gap/100;
 $('timeLabel').textContent=fmt(t)+' s / '+fmt(m.duration)+' s · image '+(m.first+2*r.frame);
 const fields=[['Hauteur repère',r.contact?fmt(r.contact.y*100,1)+' cm':'—'],['Angle de genou',r.angle==null?'—':fmt(r.angle,0)+'°'],['Appui estimé',r.support],['Écart au témoin',gap==null?'—':fmt(gap,1)+' cm']];
 $('metrics').replaceChildren(...fields.map(([l,v])=>{let e=document.createElement('div');e.className='m';let s=document.createElement('small');s.textContent=l;let b=document.createElement('b');b.textContent=v;e.append(s,b);return e;}));
}
async function setStudy(newActors=false){
 const token=++loading;controller?.abort();controller=new AbortController();const signal=controller.signal;pause();ready=false;
 status('Chargement…');$('play').disabled=true;
 try{
  const c=await loadClip($('clip').value);await loadClip('guard');
  if(newActors||!A||!B){
   const assets=await Promise.all([loader($('fighter').value,Number($('lod').value),signal),loader($('partner').value,Number($('lod').value),signal)]);
   if(token!==loading){assets.forEach(x=>dispose(x.scene));return;}
   if(A)dispose(A.scene);if(B)dispose(B.scene);
   A=actor(assets[0],rig);B=actor(assets[1],rig);scene.add(A.scene,B.scene);
  }
  if(token!==loading)return;
  clip=c;prepare();ready=true;saveTime(0);draw(0);$('play').disabled=false;
  status('Capture prête · témoin passif');if(queue)start();
 }catch(e){if(token===loading){status(e.message);console.error(e);}}
}
function start(){if(!ready)return;if(+ $('time').value >= clip.meta.duration-.002)saveTime(0);playing=true;$('play').textContent='Pause';previous=performance.now();}
$('play').onclick=()=>{queue=false;if(playing)pause();else start()};
$('time').oninput=()=>{queue=false;pause();draw(+$('time').value)};
$('prev').onclick=()=>{queue=false;pause();saveTime(+$('time').value-clip.meta.dt);draw(+$('time').value)};
$('next').onclick=()=>{queue=false;pause();saveTime(+$('time').value+clip.meta.dt);draw(+$('time').value)};
$('apex').onclick=()=>{queue=false;pause();saveTime(impactTime);draw(+$('time').value)};
$('rawApex').onclick=()=>{queue=false;pause();saveTime(clip.meta.apex??0);draw(+$('time').value)};
$('clip').onchange=()=>{queue=false;setStudy()};
for(let id of ['fighter','partner','lod'])$(id).onchange=()=>{queue=false;setStudy(true)};
$('hands').onchange=()=>{if(ready){let t=+$('time').value;prepare();draw(t);}};
$('trace').onchange=$('target').onchange=()=>draw(+$('time').value);
$('gallery').onclick=()=>{queue=true;$('clip').value=captures[0].id;setStudy()};
const storage='arkhe-cinematica11-reviews';
function reviews(){if(window.unsaved)return window.unsaved;try{return JSON.parse(localStorage.getItem(storage)||'[]')}catch{return[]}}
function reviewKey(){return [clip?.meta.id,A?.id,B?.id,$('lod').value].join('|')}
$('save').onclick=()=>{if(!ready)return;const rows=reviews();rows.push({key:reviewKey(),date:new Date().toISOString(),capture:clip.meta.id,source:clip.meta.source,fighter:A.id,partner:B.id,lod:$('lod').value,frame:clip.meta.first+2*last.frame,time:last.time,verdict:$('verdict').value,comment:$('comment').value,height:last.contact?.y??'',angle:last.angle??'',speed:Number($('speed').value),targetGap:last.gap??''});try{localStorage.setItem(storage,JSON.stringify(rows));$('saved').textContent=rows.length+' avis enregistrés dans ce navigateur.'}catch(e){$('saved').textContent='Stockage indisponible : exporter avant de fermer.';window.unsaved=rows;}};
$('csv').onclick=()=>{const rows=window.unsaved||reviews();const cols=['date','capture','source','fighter','partner','lod','frame','time','verdict','comment','height','angle','speed','targetGap'];const enc=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const blob=new Blob(['\ufeff'+cols.join(';')+'\r\n'+rows.map(r=>cols.map(c=>enc(r[c])).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='CINEMATICA-XI-avis.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
window.cinematica={get ready(){return ready},get last(){return last},get actors(){return [A,B]},get clip(){return clip},get impactTime(){return impactTime},get targetDistance(){return targetDistance},draw,seek(t){saveTime(t);draw(t);}};
function loop(now){requestAnimationFrame(loop);if(playing&&ready){const t=+$('time').value+(now-previous)/1000*Number($('speed').value);saveTime(t);draw(+$('time').value);if(t>=clip.meta.duration){pause();if(queue){let n=captures.findIndex(x=>x.id===clip.meta.id)+1;if(n<captures.length){$('clip').value=captures[n].id;setStudy();}else queue=false;}}}previous=now;if(dirty){render();dirty=false;}}
requestAnimationFrame(loop);
try{
 captures=await get('clips');choice($('clip'),captures.map(x=>[x.id,x.label]),'high-r');
 choice($('fighter'),ids.map(id=>[id,id]),'HUM-005');choice($('partner'),ids.map(id=>[id,id]),'HUM-002');await setStudy(true);
}catch(e){status(e.message);console.error(e);}
