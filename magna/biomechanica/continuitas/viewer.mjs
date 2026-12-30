import * as T from 'three';
import {studio,ids,dispose} from '../incarnatio.mjs';
import {actor} from '../cinematica/retarget.mjs';
import {MotionMatcher,MotionController,feature} from '../transitio/matcher.mjs';
import {MotionPlayer} from '../transitio/player.mjs';
import {loadContinuitas,ContinuityMatcher} from './matcher.mjs';
import {ContinuityPlayer} from './player.mjs';
import {PairedContactMeasure} from './measure.mjs';
const $=id=>document.getElementById(id),V=(...x)=>new T.Vector3(...x),fmt=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'—';
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
const scenes=[0,1].map(()=>{const s=new T.Scene();s.background=new T.Color(0x10202c);s.add(new T.HemisphereLight(0xfff9ef,0x9caab5,2.4));const grid=new T.GridHelper(12,60,0x597c86,0x294453);s.add(grid);for(const [p,c,k] of [[[-2,4,3],0xffebdc,2.5],[[3,3,-4],0xbde5ff,1.1]]){const l=new T.DirectionalLight(c,k);l.position.set(...p);s.add(l);}const markers=[0,1].map(()=>{const m=new T.Mesh(new T.SphereGeometry(.027,12,8),new T.MeshBasicMaterial({color:0x79efd1}));s.add(m);return m;});const target=new T.Mesh(new T.SphereGeometry(.09,16,12),new T.MeshBasicMaterial({color:0xe6c982,wireframe:true}));s.add(target);target.visible=false;return {scene:s,grid,markers,target,camera:new T.PerspectiveCamera(36,1,.02,100)};});
const [rig]=window.bioData,load=studio(renderer,rig);
let baseMatcher,enhancedMatcher,actors=[],before,after,ready=false,playing=false,raw,rawT=0,token=0,abort,angle=.95,elev=.16,dist=4.2,dirty=true,last=performance.now(),drag=null,auto=false,stage=0,measure=new PairedContactMeasure(),mode='compare',virtualTarget=null;
const cur=()=>mode==='raw'?{clip:raw,t:rawT}:after.controller.current;
function choices(el,items,value){el.replaceChildren(...items.map(([v,l])=>new Option(l,v)));if(items.some(x=>x[0]===value))el.value=value;}
function pause(){playing=false;$('play').textContent='Lire';}
function play(){if(ready){playing=true;$('play').textContent='Pause';}}
function size(){const r=$('view').getBoundingClientRect();renderer.setSize(r.width,r.height,false);dirty=true;}new ResizeObserver(size).observe($('view'));
$('view').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('view').setPointerCapture(e.pointerId)};
$('view').onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag[0])*.009;elev=T.MathUtils.clamp(elev+(e.clientY-drag[1])*.007,-.15,1.25);drag=[e.clientX,e.clientY];dirty=true;};$('view').onpointerup=$('view').onpointercancel=()=>drag=null;
$('view').addEventListener('wheel',e=>{e.preventDefault();dist=T.MathUtils.clamp(dist+e.deltaY*.004,2.3,9);dirty=true},{passive:false});
$('front').onclick=()=>{angle=0;dirty=true;};$('side').onclick=()=>{angle=Math.PI/2;dirty=true;};$('three').onclick=()=>{angle=.95;dirty=true;};
function selectActions(){
 mode=$('mode').value;const profile=$('profile').value,cs=baseMatcher.clips.filter(c=>c.meta.profiles.includes(profile)),old=$('action').value;
 const list=mode==='raw'?cs.map(c=>[c.meta.id,c.meta.label]):[...new Map(cs.filter(c=>c.meta.kind!=='locomotion'&&(mode==='advanced'||!c.meta.ground)).map(c=>[c.meta.action,c.meta.label])).entries()];
 choices($('action'),list,old);$('move').classList.toggle('hidden',mode==='raw');$('rangePanel').classList.toggle('hidden',mode!=='advanced');
 $('time').disabled=mode!=='raw';$('prev').disabled=$('next').disabled=mode!=='raw';
}
function reset(){
 if(!ready)return;pause();auto=false;stage=0;measure.reset();virtualTarget=null;
 const p=$('profile').value;before=new MotionPlayer(actors[0],baseMatcher,p);
 after=mode==='compare'?new ContinuityPlayer(actors[1],baseMatcher,p,(m,p)=>new MotionController(m,p)):new ContinuityPlayer(actors[1],enhancedMatcher,p);
 if(mode==='raw'){raw=baseMatcher.byId.get($('action').value)||baseMatcher.clips[0];rawT=0;before.raw(raw,0);after.raw(raw,0);}
 draw();
}
function command(a,run=true){
 if(!ready||mode==='raw')return false;
 const ok=after.command(a);if(mode==='compare')before.command(a);
 if(ok){after.update(0,false);if(mode==='compare')before.update(0,false);if(run)play();draw();}
 else $('status').textContent='Action incompatible avec la posture ou la discipline.';
 return ok;
}
function rawSeek(t){rawT=Math.max(0,Math.min(t,raw.meta.duration));before.raw(raw,rawT);after.raw(raw,rawT);draw();}
const script=[[0,'forward'],[1,'jab-l'],[1.2,'cross-r'],[2.2,'back'],[5.4,'roundhousebody-r'],[5.6,'left'],[8.9,'idle']];
function step(dt,redraw=true){
 if(mode==='raw'){rawSeek(rawT+dt);if(rawT>=raw.meta.duration)pause();return;}
 while(dt>1e-7){
  const n=Math.min(dt,1/60);
  if(auto)while(stage<script.length&&after.controller.elapsed>=script[stage][0]){let a=script[stage++][1];if($('profile').value==='boxe'&&a==='roundhousebody-r')a='hook-l';command(a,false);}
  if(mode==='compare')before.update(n);after.update(n);
  if(mode==='compare'){const f=feature(before.controller.current.clip,Math.round(before.controller.current.t/before.controller.current.clip.meta.dt));measure.update(f.plant,before.last.feet,after.last.feet);}
  if(mode==='advanced'&&virtualTarget&&after.controller.pendingRange){const p=after.last.root,delta=Math.hypot(p.x-virtualTarget.x,p.z-virtualTarget.z);const r=after.controller.followRange(delta,actors[1].length);if(r?.accepted&&r.move==='idle')$('rangeStatus').textContent='Distance visuelle admise · geste mis en lecture';}
  dt-=n;
 }
 if(auto&&after.controller.elapsed>12){auto=false;pause();}
 if(redraw)draw();
}
function draw(){
 if(!ready)return;dirty=true;const c=cur(),m=c.clip.meta,C=after.controller,met=after.metrics;
 $('labelBefore').textContent=mode==='advanced'?'Repère XII · non piloté':mode==='raw'?m.label:before.controller.current.clip.meta.label+' · '+fmt(before.controller.current.t)+' s';
 $('labelAfter').textContent=m.label+' · '+fmt(c.t)+' s';$('time').max=m.duration;$('time').value=c.t;$('timeLabel').textContent=fmt(c.t)+' / '+fmt(m.duration)+' s · image '+Math.round(c.t/m.dt)+' / '+(m.n-1);
 $('beforeDrift').textContent=mode==='compare'?fmt(measure.max[0]*100,1)+' cm max':'—';$('afterDrift').textContent=mode==='compare'?fmt(measure.max[1]*100,1)+' cm max':'—';
 $('queue').textContent=mode==='raw'?m.source+' · '+m.sourceHz+' Hz · '+m.license:'Posture : '+(C.posture||'standing')+' · File : '+(C.queue.join(' · ')||'vide');
 const info=mode==='raw'?[['Cadence',m.sourceHz+' Hz'],['Frames',m.n],['Durée',fmt(m.duration)+' s'],['Provenance',m.sourceGroup.toUpperCase()]]:[['Appuis verrouillés',met.constrainedFeet??0],['Résidu IK',fmt((met.ikResidual??0)*100,1)+' cm'],['Appui G / D (proxy)',(met.supportWeight||[]).map(x=>fmt(x*100,0)+'%').join(' / ')],['Raccord',fmt((met.blend??1)*100,0)+' %']];
 $('metrics').replaceChildren(...info.map(([k,v])=>{const e=document.createElement('div'),s=document.createElement('small'),b=document.createElement('b');e.className='m';s.textContent=k;b.textContent=v;e.append(s,b);return e;}));
 $('log').textContent=mode==='raw'?'Capture brute adaptée · pas de raccord calculé.':C.events.slice(-5).reverse().map(e=>fmt(e.at)+' s · '+e.id+' #'+e.frame+' · '+e.eligible+' candidats').join('\n');
}
function render(){
 const rect=$('view').getBoundingClientRect(),width=Math.floor(rect.width),height=Math.floor(rect.height);if(!width||!height)return;
 renderer.setScissorTest(true);
 for(let i=0;i<2;i++){
  const S=scenes[i],A=actors[i],root=A?A.B.pelvis.getWorldPosition(V()):V(0,.95,0);
  const common=mode!=='advanced'&&actors.length===2?actors[0].B.pelvis.getWorldPosition(V()).lerp(actors[1].B.pelvis.getWorldPosition(V()),.5):root;
  const center=V(common.x,mode==='raw'&&raw?.meta.ground?.42:.86,common.z);
  // Identical world framing; grid never follows individual fighters.
  S.grid.position.set(Math.round(common.x/10)*10,0,Math.round(common.z/10)*10);
  const w=i?width-Math.floor(width/2):Math.floor(width/2),x=i?Math.floor(width/2):0;
  S.camera.aspect=w/height;S.camera.updateProjectionMatrix();S.camera.position.copy(center).add(V(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(dist));S.camera.lookAt(center);
  const P=i?after:before;
  for(let k=0;k<2;k++){const a=P?.anchor[k],point=a?.target||a;S.markers[k].visible=mode!=='raw'&&$('anchors').checked&&!!point;if(point){S.markers[k].position.copy(point);S.markers[k].position.y=.019;}}
  S.target.visible=i===1&&mode==='advanced'&&!!virtualTarget;if(S.target.visible)S.target.position.copy(virtualTarget);
  renderer.setViewport(x,0,w,height);renderer.setScissor(x,0,w,height);renderer.render(S.scene,S.camera);
 }
 renderer.setScissorTest(false);
}
async function setActor(){
 const mine=++token;abort?.abort();abort=new AbortController();pause();ready=false;$('status').textContent='Chargement des deux instances du rig…';
 try{
  const loaded=await Promise.all([load($('fighter').value,Number($('lod').value),abort.signal),load($('fighter').value,Number($('lod').value),abort.signal)]);
  if(mine!==token){loaded.forEach(a=>dispose(a.scene));return;}
  actors.forEach(a=>dispose(a.scene));actors=loaded.map(a=>actor(a,rig));actors.forEach((a,i)=>scenes[i].scene.add(a.scene));
  selectActions();ready=true;reset();$('status').textContent='Prêt · aucun apprentissage';
 }catch(e){if(mine===token)$('status').textContent=String(e);}
}
$('mode').onchange=$('profile').onchange=()=>{selectActions();reset();};
$('fighter').onchange=$('lod').onchange=setActor;$('action').onchange=()=>{if(mode==='raw')reset();};
$('play').onclick=()=>playing?pause():play();$('reset').onclick=reset;$('prev').onclick=()=>{if(ready&&mode==='raw'){pause();rawSeek(rawT-raw.meta.dt);}};$('next').onclick=()=>{if(ready&&mode==='raw'){pause();rawSeek(rawT+raw.meta.dt);}};
$('time').oninput=()=>{if(ready&&mode==='raw'){pause();rawSeek(Number($('time').value));}};
$('trigger').onclick=()=>{if(mode==='raw'){reset();play();}else command($('action').value);};
$('demo').onclick=()=>{$('mode').value='compare';selectActions();reset();auto=true;stage=0;play();};
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{auto=false;command(b.dataset.move);});
$('rangeRequest').onclick=()=>{if(!ready||mode!=='advanced')return;const d=Number($('range').value),p=after.last.root,lateral=actors[1].B.thigh_l.getWorldPosition(V()).sub(actors[1].B.thigh_r.getWorldPosition(V())),heading=V(-lateral.z,0,lateral.x).normalize();virtualTarget=p.clone().addScaledVector(heading,d);virtualTarget.y=1.0;const r=after.controller.requestRange($('action').value,d,actors[1].length);$('rangeStatus').textContent=r.interval?'Intervalle visuel '+fmt(r.interval.lower)+'–'+fmt(r.interval.upper)+' m · '+(r.move||r.reason):'Capture sans enveloppe de frappe';if(r.accepted)play();draw();};
const key='officina-continuitas-reviews-v1';let notes=[];try{notes=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(notes))notes=[];}catch{}
$('save').onclick=()=>{if(!ready)return;const {clip,t}=cur(),r={utc:new Date().toISOString(),fighter:actors[1].id,profile:$('profile').value,mode,clip:clip.meta.id,frame:Math.round(t/clip.meta.dt),time_s:fmt(t,3),verdict:$('verdict').value,comment:$('comment').value};notes.push(r);try{localStorage.setItem(key,JSON.stringify(notes));}catch{}$('saved').textContent=notes.length+' avis enregistrés';};
$('csv').onclick=()=>{const cols=['utc','fighter','profile','mode','clip','frame','time_s','verdict','comment'];const escape=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv='\ufeff'+cols.join(',')+'\r\n'+notes.map(r=>cols.map(k=>escape(r[k])).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='CONTINUITAS-XIII-Avis.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('anchors').onchange=()=>dirty=true;
window.continuitas={get ready(){return ready},get before(){return before},get after(){return after},get actors(){return actors},get matcher(){return baseMatcher},get enhancedMatcher(){return enhancedMatcher},get measured(){return measure},get mode(){return mode},pause,reset,step,command,seek:rawSeek,render,draw,setAuto(v){auto=v;stage=0;}};
async function init(){try{const {clips}=await loadContinuitas();baseMatcher=new MotionMatcher(clips);enhancedMatcher=new ContinuityMatcher(clips);choices($('fighter'),ids.map(id=>[id,id]),'HUM-005');$('count').textContent=clips.length+' extraits · '+clips.reduce((n,c)=>n+c.meta.n,0)+' poses · '+enhancedMatcher.index.length+' entrées.';await setActor();}catch(e){$('status').textContent=String(e);console.error(e);}}
function animate(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(playing&&ready)step(dt*Number($('speed').value));if(dirty){render();dirty=false;}requestAnimationFrame(animate);}
init();requestAnimationFrame(animate);
