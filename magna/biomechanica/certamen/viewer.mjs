import * as T from 'three';
import {createHumanRuntime,ids,ArenaAnimator} from './runtime.mjs';
import {dispose} from '../incarnatio.mjs';
const $=id=>document.getElementById(id),r=new T.WebGLRenderer({canvas:$('view'),antialias:true});
r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene();scene.background=new T.Color(0x10202c);scene.add(new T.GridHelper(12,60,0x597c86,0x294453),new T.HemisphereLight(0xfff9ef,0x9caab5,2.4));
for(const [p,c,k] of [[[-2,4,3],0xffebdc,2.5],[[3,3,-4],0xbde5ff,1.1]]){const l=new T.DirectionalLight(c,k);l.position.set(...p);scene.add(l);}
const camera=new T.PerspectiveCamera(42,1,.02,100),target=new T.Vector3(0,.82,0);camera.position.set(3.2,2.2,3.8);camera.lookAt(target);let drag=null;const look=()=>camera.lookAt(target);
r.domElement.onpointerdown=e=>{drag=[e.clientX,e.clientY];r.domElement.setPointerCapture(e.pointerId)};r.domElement.onpointerup=r.domElement.onpointercancel=()=>drag=null;r.domElement.onpointermove=e=>{if(!drag)return;const s=new T.Spherical().setFromVector3(camera.position.clone().sub(target));s.theta-=(e.clientX-drag[0])*.009;s.phi=T.MathUtils.clamp(s.phi+(e.clientY-drag[1])*.007,.15,1.52);camera.position.setFromSpherical(s).add(target);drag=[e.clientX,e.clientY];look()};
const moves={jab:.39,cross:.52,hook:.55,uppercut:.55,body:.48,lowkick:.63,kick:.71,highkick:.87,frontkick:.63,sidekick:.76,knee:.5,elbow:.43,feint:.30,parry:.31,slip:.40,check:.48,clinch:.46,sprawl:.66,catch:.53,throw:.72,sweep:.61,pass:.87,reverse:.92,escape:.79,submit:1.55,switch:.34,footwork:3,ground:4,'cmu-140-01':4,'cmu-140-03':4,'cmu-140-08':4,'cmu-90-34':4};
for(const id of ['a','b'])for(const v of ids)$(id).add(new Option(v,v));$('b').value=ids[1];
for(const k of Object.keys(moves))$('move').add(new Option(k,k));$('move').value='highkick';
let runtime,players=[],actors=[],abort,token=0,playing=false,progress=0,prev=performance.now(),ready=false;
const mk=(x,yaw)=>({x,z:0,yaw,matY:0,vx:0,vz:0,stance:$('stance').value,move:'',progress:0,guard:true});
function state(p){const m=$('move').value,ground=['ground','pass','escape','reverse','submit'].includes(m),d=ground&&p>.22?.38:1.30;
 const a=mk(-d/2,Math.PI/2),b=mk(d/2,-Math.PI/2);
 if(m==='footwork'){a.x+=.6*Math.sin(p*2*Math.PI);a.vx=.6*2*Math.PI/3*Math.cos(p*2*Math.PI);a.guard=false;}
 else if(m!=='ground'){a.move=m;a.progress=p;a.guard=false;}
 return {preview:m.startsWith('cmu-')?m:null,discipline:$('discipline').value,phase:'fight',ground:ground&&p>.22&&p<.78?{top:m==='escape'||m==='reverse'?1:0,position:'closed'}:null,clinch:null,fighters:[a,b]};
}
function draw(){const [a,b]=players.map(p=>p.metrics);if(!a)return;const m=[['Capture A',a.id],['Appuis estimés A',a.plant.map(Boolean).filter(Boolean).length],['Glissement A',(a.driftAfter*100).toFixed(1)+' cm'],['Capture B',b.id]];
 $('metrics').replaceChildren(...m.map(([k,v])=>{const box=document.createElement('div'),s=document.createElement('small'),n=document.createElement('b');s.textContent=k;n.textContent=v;box.append(s,n);return box}));
 $('status').textContent=(a.estimated||b.estimated?'Approximation de posture · ':'Capture source · ')+a.source+' · '+Math.round(progress*100)+' %';$('time').value=progress;
}
function reset(p=0){if(!ready)return;players.forEach(x=>{x.frame.removeFromParent();x.dispose()});players=actors.map((a,i)=>new ArenaAnimator(a,runtime.bank,i,{lock:$('lock').checked}));players.forEach(x=>scene.add(x.frame));progress=0;
 const n=Math.max(1,Math.ceil(p*moves[$('move').value]*60));for(let j=0;j<=n;j++){const v=p*j/n;players.forEach(x=>x.pose(state(v),j?1/60:0))}progress=p;draw();}
async function load(){const k=++token;abort?.abort();abort=new AbortController();ready=false;playing=false;$('play').disabled=true;const next=[];try{
 runtime??=await createHumanRuntime(r);
 for(const id of [$('a').value,$('b').value])next.push(await runtime.actor(id,2,abort.signal));
 if(k!==token){next.forEach(x=>dispose(x.scene));return}
 players.forEach(x=>{x.frame.removeFromParent();x.dispose()});actors.forEach(x=>dispose(x.scene));actors=next;ready=true;reset();$('play').disabled=false;
 }catch(e){next.forEach(x=>dispose(x.scene));if(k===token)$('status').textContent=e.message;}}
for(const id of ['a','b'])$(id).onchange=load;for(const id of ['move','stance','discipline','lock'])$(id).onchange=()=>reset();
$('reset').onclick=()=>reset();$('time').oninput=()=>{playing=false;$('play').textContent='Lecture';reset(+$('time').value)};
$('play').onclick=()=>{if(progress>=1)reset();playing=!playing;$('play').textContent=playing?'Pause':'Lecture';};
for(const [id,p] of [['front',[0,1.65,4.4]],['profile',[4.4,1.65,0]],['three',[3.2,2.2,3.8]]])$(id).onclick=()=>{camera.position.set(...p);look()};
new ResizeObserver(()=>{const w=r.domElement.clientWidth,h=r.domElement.clientHeight;r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}).observe(r.domElement);
function tick(now){let dt=Math.min(.05,(now-prev)/1000);prev=now;if(ready&&playing){dt*=+$('speed').value;progress=Math.min(1,progress+dt/moves[$('move').value]);players.forEach(x=>x.pose(state(progress),dt));draw();if(progress>=1){playing=false;$('play').textContent='Lecture'}}look();r.render(scene,camera);requestAnimationFrame(tick);}requestAnimationFrame(tick);
let reviews=[];try{reviews=JSON.parse(localStorage.getItem('certamen-xiv-reviews')||'[]')}catch{}
$('save').onclick=()=>{if(!ready)return;reviews.push({date:new Date().toISOString(),a:$('a').value,b:$('b').value,discipline:$('discipline').value,stance:$('stance').value,move:$('move').value,phase:progress.toFixed(3),capture:players[0].metrics.id,decision:$('verdict').value,comment:$('comment').value});try{localStorage.setItem('certamen-xiv-reviews',JSON.stringify(reviews));$('saved').textContent=reviews.length+' avis enregistrés'}catch{$('saved').textContent='Stockage indisponible · exportez avant de quitter'}};
$('csv').onclick=()=>{const keys=['date','a','b','discipline','stance','move','phase','capture','decision','comment'],esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv='\ufeff'+keys.join(';')+'\n'+reviews.map(x=>keys.map(k=>esc(x[k])).join(';')).join('\n'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='CERTAMEN-XIV-avis.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
window.certamen={get ready(){return ready},get runtime(){return runtime},get actors(){return actors},get players(){return players},state,reset,scene,moveDurations:moves};load();
