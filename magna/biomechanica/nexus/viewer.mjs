import * as T from 'three';
import {createHumanRuntime,ArenaAnimator,ids} from '../certamen/runtime.mjs';
import {NexusPair,modes,measurePair} from './solver.mjs';
import {loadPairReferences,PairCapturePlayer} from './pair-captures.mjs';
import {dispose} from '../incarnatio.mjs';
const $=id=>document.getElementById(id),V=(...v)=>new T.Vector3(...v);
const labels={sequence:'Enchaînement au sol',clinch:'Clinch',underhook:'Underhook',overhook:'Overhook',closed:'Garde fermée',open:'Garde ouverte',half:'Demi-garde',side:'Contrôle latéral',mount:'Montée',back:'Contrôle du dos',pass:'Passage',escape:'Dégagement',reverse:'Renversement',throw:'Projection',sweep:'Balayage',sprawl:'Défense de lutte',rise:'Relèvement'};
const sequence=['clinch','closed','open','half','pass','side','mount','escape','reverse','back','rise'];
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.setScissorTest(true);
const views=[0,1].map(()=>{
 const scene=new T.Scene();scene.background=new T.Color(0x10232e);
 scene.add(new T.HemisphereLight(0xe4f1ff,0x6a6770,2.1));
 const light=new T.DirectionalLight(0xffe6d1,2.3);light.position.set(3,5,4);scene.add(light);
 const rim=new T.DirectionalLight(0xc3e6ff,1.3);rim.position.set(-4,3,-4);scene.add(rim);
 const floor=new T.Mesh(new T.PlaneGeometry(10,10),new T.MeshStandardMaterial({color:0x263e48,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.y=-.012;scene.add(floor);
 scene.add(new T.GridHelper(6,24,0x56808c,0x3c5962));const camera=new T.PerspectiveCamera(36,1,.05,30);
 return {scene,camera,players:[],helpers:[]};
});
const [runtime,refs]=await Promise.all([createHumanRuntime(renderer),loadPairReferences()]);
let nx,players,cap,loading=false,time=0,playing=false,angle=.9,height=1.5,last=0,m=null,gen=0;
for(const el of [$('a'),$('b')])for(const id of ids)el.add(new Option(id,id));$('b').selectedIndex=1;
for(const id of ['sequence',...modes])$('mode').add(new Option(labels[id],id));
for(const r of refs.pairs)$('mode').add(new Option('CMU · '+r.label,r.id));$('mode').value='sequence';
const duration=()=>{const p=refs.pairs.find(x=>x.id===$('mode').value);return p?(p.n-1)*p.dt:$('mode').value==='sequence'?sequence.length*1.35:2.5};
function newState(t){
 const chosen=$('mode').value,idx=Math.min(sequence.length-1,Math.floor(t/1.35)),mode=chosen==='sequence'?sequence[idx]:chosen;
 const top=Number($('top').value),phase=chosen==='sequence'?(t%1.35)/1.35:Math.min(1,t/2.5);
 const f=i=>({x:0,z:i===0?.34:-.34,yaw:i===0?Math.PI:0,vx:0,vz:0,matY:0,stance:'left',move:'',progress:phase,guard:true});
 const s={fighters:[f(0),f(1)],phase:'fight',discipline:'mma',ground:null,nexusPreview:mode};
 const position=['closed','open','half','side','mount','back'].includes(mode)?mode:mode==='pass'||mode==='reverse'?'half':mode==='escape'?'open':null;
 if(position)s.ground={position,top};else if(mode!=='rise')s.clinch={owner:top};
 if(['throw','sweep','sprawl','pass'].includes(mode))s.fighters[top].move=mode;
 if(['escape','reverse'].includes(mode))s.fighters[1-top].move=mode;
 if(chosen==='sequence'&&mode==='reverse')s.ground.top=phase>.55?1-top:top;
 return s;
}
function reset(){for(const v of views)for(const p of v.players){p.current=null;p.last=null;p.blend=null;p.anchor=[null,null];p.role='';}nx?.reset();time=0;}
async function load(){
 clearReview();const request=++gen;playing=false;loading=true;$('play').disabled=true;$('status').textContent='Chargement des quatre GLB HUMANUM…';
 try{
  const fresh=await Promise.all(views.map(async v=>Promise.all([$('a').value,$('b').value].map(async (id,i)=>new ArenaAnimator(await runtime.actor(id,2,new AbortController().signal),runtime.bank,i)))));
  if(request!==gen){fresh.flat().forEach(p=>{p.dispose();dispose(p.a.scene)});return;}
  views.forEach((v,i)=>{for(const h of v.helpers){v.scene.remove(h);h.dispose()}for(const p of v.players){v.scene.remove(p.frame);p.dispose();dispose(p.a.scene)}v.players=fresh[i];v.helpers=v.players.map(p=>{v.scene.add(p.frame);const h=new T.SkeletonHelper(p.a.scene);h.visible=$('bones').checked;v.scene.add(h);return h})});
  nx=new NexusPair(views[1].players);cap=views.map(v=>new PairCapturePlayer(v.players,refs));loading=false;$('play').disabled=false;reset();seek(.7);window.nexus.ready=true;
 }catch(e){if(request===gen){loading=false;$('status').textContent=e.message;}throw e;}
}
function step(t,dt){
 const ref=refs.pairs.find(p=>p.id===$('mode').value);
 if(ref){cap.forEach(p=>p.sample(ref.id,t));m={ref:ref.id,scope:ref.scope,frame:Math.round(t/ref.dt)};}
 else{const s=newState(t);for(const v of views)v.players.forEach(p=>p.pose(s,dt));m=nx.step(s,dt);m.baseline=measurePair(views[0].players);}
 time=t;
}
function seek(t){
 if(loading||!nx)return;let target=T.MathUtils.clamp(t,0,duration());reset();const n=Math.max(1,Math.ceil(target/.05));for(let i=0;i<=n;i++)step(target*i/n,.05);render();
}
function render(){
 if(loading||!nx)return;
 const w=$('view').clientWidth,h=$('view').clientHeight;renderer.setSize(w,h,false);
 const ref=!!m?.ref;
 $('leftTitle').textContent=ref?'CMU · Référence synchronisée':'SANS NEXUS';$('rightTitle').textContent=ref?'CMU · Même capture':'AVEC NEXUS · XVI-A / GM3';
 views.forEach((v,i)=>{
  const width=i===0?Math.floor(w/2):w-Math.floor(w/2),x=i===0?0:Math.floor(w/2);
  v.camera.aspect=width/h;const ground=!ref&&m?.position,center=ground?.68:.85;const r=ref?4.7:ground?4.1:3.8;
  v.camera.position.set(Math.sin(angle)*r,height+(ground?-.25:0),Math.cos(angle)*r);v.camera.lookAt(0,center,0);v.camera.updateProjectionMatrix();renderer.setViewport(x,0,width,h);renderer.setScissor(x,0,width,h);renderer.render(v.scene,v.camera);
 });
 $('time').value=time/duration();const mm=x=>Number.isFinite(x)?(x*1000).toFixed(0)+' mm':'—';
 const cells=ref?[['Référence',m.ref],['Image',m.frame],['Synchronisation','30 Hz'],['Nature','Non sportive']]:[['Position',labels[m?.mode]??'Debout'],['Sans NEXUS',mm(m?.baseline?.penetration)],['Avec NEXUS',mm(m?.after?.penetration)],['Écart maximal',mm(m?.contactResidual)]];
 $('metrics').replaceChildren(...cells.map(([k,v])=>{const el=document.createElement('div'),b=document.createElement('b');el.append(k,b);b.textContent=v;return el}));
 $('status').textContent=ref?m.scope:`${m?.transition?'Transition interpolée · ':''}${time.toFixed(2)} s · GrappleMap L${m?.grappleMapLine??"—"} · proches à 50 mm : ${m?.reachableContacts??0}/${m?.contacts?.length??0} · décalage bassin : ${mm(m?.after?.visualOffset)} · sol (proxy) : ${mm(m?.after?.floor)}`;
}
const tick=ms=>{requestAnimationFrame(tick);if(!playing){last=ms;return;}const dt=Math.min(.05,Math.max(0,(ms-last)/1000))*Number($('speed').value);last=ms;if(loading)return;if(time+dt>duration())reset();step(time+dt,dt);render()};
window.nexus={ready:false,seek,render,async setMode(mode){$('mode').value=mode;seek(.5);},advance(t){if(t<time)seek(t);else{while(time+1e-6<t){const dt=Math.min(.05,t-time);step(time+dt,dt);}render();}},get metrics(){return m},get duration(){return duration()},load};
$('a').onchange=$('b').onchange=()=>load();function clearReview(){$('verdict').value='pending';$('comment').value='';$('saved').textContent=''}
$('mode').onchange=$('top').onchange=()=>{clearReview();seek(.5)};
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pause':'Lecture';};$('reset').onclick=()=>seek(0);
$('time').oninput=e=>{playing=false;$('play').textContent='Lecture';seek(Number(e.target.value)*duration());};
$('front').onclick=()=>{angle=0;render()};$('profile').onclick=()=>{angle=Math.PI/2;render()};$('three').onclick=()=>{angle=.9;render()};
$('bones').onchange=()=>{views.forEach(v=>v.helpers.forEach(h=>h.visible=$('bones').checked));render()};
let dragging=null;$('view').onpointerdown=e=>{dragging=e.clientX;$('view').setPointerCapture(e.pointerId)};$('view').onpointermove=e=>{if(dragging!==null){angle+=(e.clientX-dragging)*.012;dragging=e.clientX;render()}};$('view').onpointerup=$('view').onpointercancel=()=>{dragging=null};
const key='officina.nexus.reviews.xvi.gm1';let rows=[];try{rows=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
$('save').onclick=()=>{if(loading||!m)return;
 if($('verdict').value==='rejected'&&!$('comment').value.trim()){$('saved').textContent='Décris le défaut avant de rejeter cette phase.';return;}
 const row={release:'XVI-A-GM3',sourceLine:m.grappleMapLine??'',residualM:m.contactResidual??'',offsetM:m.after?.visualOffset??'',near:m.reachableContacts??'',transition:m.transition??'',a:$('a').value,b:$('b').value,mode:$('mode').value,top:$('top').value,time:time.toFixed(3),verdict:$('verdict').value,comment:$('comment').value,penetration:m?.after?.penetration??'',reference:m?.ref??'',date:new Date().toISOString()};rows.push(row);try{localStorage.setItem(key,JSON.stringify(rows));$('saved').textContent=rows.length+' avis enregistrés';}catch{$('saved').textContent='Avis conservés en mémoire uniquement : exportez-les.'}};
$('csv').onclick=()=>{const keys=['release','a','b','mode','top','time','verdict','comment','penetration','reference','date','residualM','offsetM','near','transition','sourceLine'],q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';const blob=new Blob(['\ufeff'+keys.join(';')+'\n'+rows.map(r=>keys.map(k=>q(r[k])).join(';')).join('\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='NEXUS-XVI-validations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
new ResizeObserver(()=>render()).observe($('view'));await load();requestAnimationFrame(tick);
