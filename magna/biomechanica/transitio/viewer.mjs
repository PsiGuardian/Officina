import * as T from 'three';
import {studio,ids,dispose} from '../incarnatio.mjs';
import {actor} from '../cinematica/retarget.mjs';
import {loadCorpus} from './loader.mjs';
import {MotionMatcher} from './matcher.mjs';
import {MotionPlayer} from './player.mjs';
const $=id=>document.getElementById(id),V=(...x)=>new T.Vector3(...x),fmt=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'—';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,100),renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
const grid=new T.GridHelper(12,60,0x597c86,0x294453);scene.add(grid,new T.HemisphereLight(0xfff9ef,0x9caab5,2.4));
for(const [p,c,k] of [[[-2,4,3],0xffebdc,2.5],[[3,3,-4],0xbde5ff,1.1]]){const l=new T.DirectionalLight(c,k);l.position.set(...p);scene.add(l);}
const trail=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x79efd1}));scene.add(trail);
const [rig]=window.bioData,load=studio(renderer,rig);
let matcher,player,A,raw,rawT=0,playing=false,ready=false,loading=0,abort,angle=.94,elev=.17,distance=4.5,dirty=true,last=performance.now(),path=[],drag,prevLog=-1,auto=false,autoStage=0;
function choices(el,items,value){el.replaceChildren(...items.map(([v,l])=>new Option(l,v)));if(items.some(x=>x[0]===value))el.value=value;}
function status(s){$('status').textContent=s;}
function pause(){playing=false;$('play').textContent='Lire';}
function play(){if(!ready)return;playing=true;$('play').textContent='Pause';}
function size(){const r=$('view').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();dirty=true;}
new ResizeObserver(size).observe($('view'));
$('view').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('view').setPointerCapture(e.pointerId)};
$('view').onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag[0])*.009;elev=T.MathUtils.clamp(elev+(e.clientY-drag[1])*.007,-.15,1.25);drag=[e.clientX,e.clientY];dirty=true;};
$('view').onpointerup=$('view').onpointercancel=()=>drag=null;
$('view').addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance+e.deltaY*.004,2.4,12);dirty=true},{passive:false});
$('front').onclick=()=>{angle=0;dirty=true;};$('profileView').onclick=()=>{angle=Math.PI/2;dirty=true;};$('three').onclick=()=>{angle=.94;dirty=true;};
const isRaw=()=>$('mode').value==='raw', current=()=>isRaw()?{clip:raw,t:rawT}:player.controller.current;
function selectActions(){
 const profile=$('profile').value,cs=matcher.clips.filter(c=>c.meta.profiles.includes(profile)),old=$('action').value;
 const list=isRaw()?cs.map(c=>[c.meta.id,c.meta.label]):[...new Map(cs.filter(c=>c.meta.kind!=='locomotion').map(c=>[c.meta.action,c.meta.label])).entries()];
 choices($('action'),list,old);$('commands').classList.toggle('hidden',isRaw());$('trigger').textContent=isRaw()?'Lire la capture':'Déclencher / mettre en file';
 $('time').disabled=!isRaw();$('prev').disabled=$('next').disabled=!isRaw();
}
function reset(){
 if(!ready)return;pause();auto=false;path=[];prevLog=-1;
 player.reset($('profile').value);
 if(isRaw()){raw=matcher.byId.get($('action').value)||matcher.clips[0];rawT=0;player.raw(raw,0);}
 $('log').textContent='';draw();
}
function step(dt){
 if(isRaw()){rawT=Math.min(raw.meta.duration,rawT+dt);player.raw(raw,rawT);if(rawT>=raw.meta.duration)pause();}
 else{
  // Fixed small substeps preserve root continuity under large rendering intervals.
  while(dt>.000001){const s=Math.min(dt,1/60);player.update(s);dt-=s;}
  if(auto){
   const t=player.controller.elapsed;
   const script=[[.0,'forward'],[1.2,'jab-l'],[1.4,'cross-r'],[2,'back'],[5,'left'],[6.1,$('profile').value==='boxe'?'hook-l':'roundhousebody-r'],[8,'idle'],[10,'switch']];
   while(autoStage<script.length&&t>=script[autoStage][0])player.command(script[autoStage++][1]);
   if(t>14){auto=false;pause();}
  }
 }
 draw();
}
function draw(){
 if(!ready)return;dirty=true;const c=current(),m=c.clip.meta,C=player.controller,met=player.metrics;
 $('cliplabel').textContent=m.label;$('source').textContent=m.source+' · '+m.sourceHz+' Hz · '+m.license;
 $('time').max=m.duration;$('time').value=c.t;$('timeLabel').textContent=fmt(c.t)+' / '+fmt(m.duration)+' s · image '+Math.round(c.t/m.dt)+' / '+(m.n-1);
 $('queue').textContent=isRaw()?'Lecture de la capture sans raccord.':(C.locked?'Séquence protégée jusqu’à sa fin. ':'')+'File : '+(C.queue.join(' · ')||'vide');
 const info=isRaw()?[['Cadence',m.sourceHz+' Hz'],['Frames',m.n],['Durée',fmt(m.duration)+' s'],['Mode','Brut']]:[['Coût sélection',fmt(C.last.cost,3)],['Candidats',C.last.eligible],['Dérive appui estimée',fmt(met.footDrift*100,1)+' cm'],['Raccord',fmt(met.blend*100,0)+' %']];
 $('metrics').replaceChildren(...info.map(([k,v])=>{const e=document.createElement('div'),s=document.createElement('small'),b=document.createElement('b');e.className='m';s.textContent=k;b.textContent=v;e.append(s,b);return e;}));
 if(!isRaw()&&prevLog!==C.generation){prevLog=C.generation;$('log').textContent=C.events.slice(-10).reverse().map(e=>fmt(e.at)+' s · '+e.id+' #'+e.frame+' · coût '+fmt(e.cost,3)+' (début '+fmt(e.baseline,3)+') · '+e.eligible+' candidats').join('\n');}
 const root=A.B.pelvis.getWorldPosition(V());const point=V(root.x,.016,root.z);
 if(!path.length||path.at(-1).distanceTo(point)>.025){path.push(point);if(path.length>500)path.shift();trail.geometry.dispose();trail.geometry=new T.BufferGeometry().setFromPoints(path);}
 trail.visible=$('trace').checked;
}
function render(){
 const root=A?A.B.pelvis.getWorldPosition(V()):V(0,.95,0),center=V(root.x,.90,root.z);
 grid.position.set(Math.round(root.x*5)/5,0,Math.round(root.z*5)/5);camera.position.copy(center).add(V(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(distance));camera.lookAt(center);renderer.render(scene,camera);
}
async function setActor(){
 const token=++loading;abort?.abort();abort=new AbortController();pause();ready=false;status('Chargement du GLB…');
 try{const asset=await load($('fighter').value,Number($('lod').value),abort.signal);if(token!==loading){dispose(asset.scene);return;}
 if(A)dispose(A.scene);A=actor(asset,rig);scene.add(A.scene);player=new MotionPlayer(A,matcher,$('profile').value);ready=true;selectActions();reset();status('Prêt · aucun apprentissage');}
 catch(e){if(token===loading)status(String(e));}
}
$('mode').onchange=$('profile').onchange=()=>{selectActions();reset();};
$('fighter').onchange=$('lod').onchange=setActor;
$('action').onchange=()=>{if(isRaw())reset();};
$('play').onclick=()=>{playing?pause():play();};
$('reset').onclick=reset;
$('prev').onclick=()=>{if(ready&&isRaw()){pause();rawT=Math.max(0,rawT-raw.meta.dt);player.raw(raw,rawT);draw();}};
$('next').onclick=()=>{if(ready&&isRaw()){pause();step(raw.meta.dt);}};
$('time').oninput=()=>{if(ready&&isRaw()){pause();rawT=Number($('time').value);player.raw(raw,rawT);draw();}};
function command(action){if(!ready||isRaw())return;auto=false;const ok=player.command(action);if(ok){player.update(0,false);play();draw();}else status('Action indisponible ou file pleine');}
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>command(b.dataset.move));
const keys={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'};
addEventListener('keydown',e=>{if(keys[e.key]&&!['SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName)){e.preventDefault();if(!e.repeat)command(keys[e.key]);}});
$('trigger').onclick=()=>{if(isRaw()){reset();play();}else command($('action').value);};
$('demo').onclick=()=>{$('mode').value='match';selectActions();reset();auto=true;autoStage=0;play();};
$('trace').onchange=()=>{trail.visible=$('trace').checked;dirty=true;};
const storage='officina-transitio-reviews-v1';let notes=[];
try{notes=JSON.parse(localStorage.getItem(storage)||'[]');if(!Array.isArray(notes))notes=[];}catch{}
$('save').onclick=()=>{if(!ready)return;const {clip,t}=current(),r={utc:new Date().toISOString(),fighter:A.id,profile:$('profile').value,mode:$('mode').value,clip:clip.meta.id,frame:Math.round(t/clip.meta.dt),time_s:fmt(t,3),verdict:$('verdict').value,comment:$('comment').value};notes.push(r);try{localStorage.setItem(storage,JSON.stringify(notes));}catch{}$('saved').textContent=notes.length+' avis enregistrés';};
$('csv').onclick=()=>{const cols=['utc','fighter','profile','mode','clip','frame','time_s','verdict','comment'];const escape=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv='\ufeff'+cols.join(',')+'\r\n'+notes.map(r=>cols.map(k=>escape(r[k])).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='TRANSITIO-XII-Avis.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
window.transitio={get ready(){return ready},get player(){return player},get actor(){return A},get matcher(){return matcher},get current(){return current()},step,command,reset,pause,seek(t){if(isRaw()){rawT=t;player.raw(raw,t);draw();}}};
async function init(){try{const {clips}=await loadCorpus();matcher=new MotionMatcher(clips);choices($('fighter'),ids.map(id=>[id,id]),'HUM-005');$('count').textContent=clips.length+' extraits · '+matcher.index.length+' entrées indexées · '+clips.reduce((n,c)=>n+c.meta.n,0)+' poses sources.';await setActor();}catch(e){status(String(e));console.error(e);}}
function animate(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(playing&&ready)step(dt*Number($('speed').value));if(dirty){render();dirty=false;}requestAnimationFrame(animate);}
init();requestAnimationFrame(animate);
