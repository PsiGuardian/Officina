import {profileSignals} from './signal-profile.mjs';
import * as T from 'three';
const $=id=>document.getElementById(id);
const reasons={
 opposing:'Véhicule en sens inverse',masked:'Visibilité masquée',junction:'Carrefour sur le trajet',
 moving:'Véhicule en mouvement',pedestrian:'Piéton engagé',visibility:'Distance visible insuffisante'
};

function plot(plan,input,offset){
 const g=$('road').getContext('2d');
 g.setTransform(2,0,0,2,0,0);
 const x=d=>55+14*d,y=125;
 g.fillStyle='#283638';g.fillRect(0,20,720,140);
 g.lineWidth=2;g.fillStyle='#98a6a4';
 for(const z of [21,156])g.fillRect(0,z,720,2);
 for(let i=0;i<720;i+=38)g.fillRect(i,88,21,2);
 function vehicle(pos,lane,color){
  g.fillStyle=color;g.beginPath();g.roundRect(x(pos)-30,lane-13,60,26,6);g.fill();
  g.fillStyle='#152a30';g.fillRect(x(pos)+9,lane-11,7,22);g.fillRect(x(pos)-21,lane-10,6,20);
 }
 if(input.opposing)vehicle(37,54,'#fc9680');
 if(input.pedestrian){g.fillStyle='#fc9680';g.beginPath();g.arc(x(12),74,7,0,Math.PI*2);g.fill();}
 if(input.junction){g.fillStyle='#a1adac';for(let i=30;i<153;i+=15)g.fillRect(x(33),i,34,8);}
 if(!input.clear){g.fillStyle='#172327bb';g.fillRect(x(14),24,720,62);}
 vehicle(0,y,'#b3f4e3');vehicle(input.distance,y,'#f9bb70');
 if(plan.allowed){
  g.strokeStyle='#9eead9';g.lineWidth=4;g.beginPath();
  for(let i=0;i<47;i+=.25)g.lineTo(x(i),y+offset(plan,i)*14);
  g.stroke();
 }
}

async function start(){
 const response=await fetch('./urbis-manifest.json',{cache:'no-store'}),m=await response.json();
 if(!response.ok||m.schema!=='officina-urbis/1')throw Error(m.error||'Raccord Origins indisponible');
 const port=name=>import(m.ports.find(f=>f.path==='src/'+name).url);
 const [lux,atm,skyPort,caelum,profiles,road,lighting,drive]=await Promise.all(
  ['lumen/solar-light.mjs','lumen/atmosphere-sky.mjs','lumen/urbis-sky.mjs','lumen/caelum.mjs','lumen/luminis-profiles.mjs','road-passing.js','urbis-light.js','urbis-drive.js'].map(port)
 );
 function maneuver(){
  const dx=+$('approach').value;
  const yaw=+$('yaw').value,z=+$('lateral').value,out=$('outbound').checked;
  $('yaw').disabled=$('lateral').disabled=out;
  const g={x:0,z:-17.5,direction:1};
  const legs=out?drive.streetPlan({x:0,z:-8,angle:0},g,{x:dx,z:-10.5,direction:1},0):
    drive.garagePlan({x:-dx,z,angle:Math.PI/2+yaw*Math.PI/180},g,0);
  const label=dx+' m'+(out?'':' · '+yaw+'° · '+z+' m');
  $('maneuver').textContent=label+' · '+(legs?legs.map(l=>
    (l.curve?(l.left<0?'Virage en recul':'Virage en avant'):l.left<0?'Recul':'Avance')+' '+Math.abs(l.left).toFixed(1)+' m'
  ).join(' → '):'Approche hors limites');
 }
 for(const id of ['approach','yaw','lateral','outbound'])$(id).oninput=maneuver;
 maneuver();
 const renderer=new T.WebGLRenderer({canvas:$('sky'),antialias:true});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,200);
 const skyUniforms={sunDir:{value:new T.Vector3()},sunVisibility:{value:0},top:{value:new T.Color()},bottom:{value:new T.Color()}};
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyUniforms,
  vertexShader:atm.atmosphereSkyVertex,fragmentShader:atm.atmosphereSkyFragment});
 const dome=new T.Mesh(new T.SphereGeometry(80,48,32),material);
 scene.add(dome);
 const sun=new T.DirectionalLight(),hemisphere=new T.HemisphereLight();
 const solar=lux.createSolarPresentation({sun,hemisphere,skyUniforms,fogColor:new T.Color(),shadowMap:renderer.shadowMap,palette:caelum.createSolarPalette()});
 const sky=skyPort.createUrbisSky(material);
 await sky.ready;
 if(sky.diagnostics().error)throw Error(sky.diagnostics().error);
 for(const [key,name] of Object.entries(profiles.SKY_LABELS))$('weather').add(new Option(name,key));
 $('weather').value='clouds';
 $('source').textContent='Origins · '+m.ports.length+' fichiers vérifiés · SHA-256 '+m.sha256.slice(0,12);
 $('bench').hidden=false;
 let reference=false,now=0,light,traffic;
 function draw(){
  const {clientWidth:w,clientHeight:h}=$('view');
  if(!w||!h)return;
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  const minute=+$('minute').value,angle=T.MathUtils.degToRad(+$('yaw').value);
  camera.lookAt(Math.cos(angle),.47,Math.sin(angle));
  const mode=$('weather').value,quality=$('quality').value;
  const conditions=sky.update({elapsed:minute*2,mode,quality,mobile:matchMedia('(max-width:730px)').matches,reference});
  solar(minute,now+=500,camera.position,{enabled:false},conditions);
  renderer.render(scene,camera);
  const info=sky.diagnostics(),pad=v=>String(v).padStart(2,'0');
  $('clock').textContent=pad(Math.floor(minute/60))+':'+pad(minute%60);
  $('label').textContent=reference?'LUX · référence':'URBIS · '+profiles.SKY_LABELS[mode];
  $('detail').textContent=reference?'Ciel procédural':info.steps?'Panorama · 6 pas volumétriques':'Panorama · couche légère';
  const night=lighting.urbanNight(minute,conditions);
  $('night').textContent='Éclairage urbain : '+Math.round(night*100)+' % · phares '+(lighting.headlightsOn({driver:'pilote'},night)?'actifs':'éteints');
  light={minute,angle,mode,quality,reference,info,sun:sun.intensity,ambient:hemisphere.intensity,night};
 }
 function assess(){
  const key=$('case').value;
  const input={distance:21,lateral:0,halfLength:2.3,halfWidth:1,obstacleLength:4.5,obstacleWidth:2,
   lane:2.55,halfRoad:4.8,remaining:160,visibility:+$('distance').value,clear:key!=='masked',
   junction:key==='junction',opposing:key==='opposing',pedestrian:key==='pedestrian',moving:key==='moving'};
  const plan=road.assessPass(input);
  $('sight').textContent=input.visibility+' m';
  $('verdict').dataset.clear=String(plan.allowed);
  $('verdict').textContent=plan.allowed?'Autorisé · retour à '+plan.end.toFixed(1).replace('.',',')+' m':'Attente · '+(reasons[plan.reason]??plan.reason);
  plot(plan,input,road.passingOffset);
  traffic={input,plan};
 }
 for(const id of ['minute','yaw','weather','quality'])$(id).oninput=draw;
 for(const id of ['case','distance'])$(id).oninput=assess;
 $('compare').onclick=()=>{
  reference=!reference;
  $('compare').setAttribute('aria-pressed',String(reference));
  $('compare').textContent=reference?'Revenir au ciel URBIS':'Afficher l’ancien ciel';
  $('weather').disabled=reference;
  draw();
 };
 $('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({sha256:m.sha256,light,traffic,junction},null,2)],{type:'application/json'}));
  a.download='URBIS.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 const observer=new ResizeObserver(draw);observer.observe($('view'));
 draw();assess();
 addEventListener('pagehide',e=>{
  if(e.persisted)return;
  observer.disconnect();sky.dispose();material.dispose();dome.geometry.dispose();renderer.dispose();
 });
}
start().catch(e=>{$('source').textContent='Vérifiez le dossier Origins raccordé à OFFICINA. '+e.message;});

let junction;
async function signalBench(){
 const m=await (await fetch('./signalis-manifest.json')).json();
 if(m.schema!=='officina-signalis/1')throw Error(m.error||'SIGNALIS indisponible');
 const [signals,network,view,timing]=await Promise.all(['urbis-traffic','road-layout','urbis-presentation','gpu-timer'].map(
  name=>import(m.ports.find(p=>p.path==='src/'+name+'.js').url)));
 const renderer=new T.WebGLRenderer({canvas:$('signalView'),antialias:true});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,720/420,.1,120);
 const hemi=new T.HemisphereLight(0xffffff,0x697175,2);scene.add(hemi);
 const floor=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({color:0x354145}));
 floor.rotation.x=-Math.PI/2;floor.position.x=-95;scene.add(floor);
 let paint,profiling=false,report=null;
 const presentation=view.createUrbanPresentation(T,scene,network.ROAD,network.ROAD_HALF,()=>paint?.());
 const lit={streets:[{a:{x:-95,z:0},b:{x:-75,z:0},region:'bench',width:6.6}]};
 const unlit={streets:[{...lit.streets[0],control:'yield'}]};
 const [primary,downstream]=signals.urbanJunctions({...lit,streets:[...lit.streets,
  {a:{x:-95,z:60},b:{x:-75,z:60},region:'bench',width:6.6}]},'bench',network.ROAD,network.ROAD_HALF);
 function assessJunction(){
  const mode=$('flow').value,plan=mode==='yield'?unlit:lit;
  const j=mode==='yield'?signals.urbanJunctions(plan,'bench',network.ROAD,network.ROAD_HALF)[0]:primary;
  const elapsed=+$('phase').value-j.phase+60,cross=signals.ringCrossings(j)[0];
  const vehicles=mode==='near'?[{driver:'E',x:j.x+20,z:1.55,angle:-Math.PI/2,speed:6,emergencyActive:true}]:
   mode==='yield'?[{driver:'A',x:j.x+2.55,z:-17,angle:0,speed:5}]:mode==='block'?[{x:j.x+2.55,z:10,speed:0,angle:0}]:
   Array.from({length:mode==='queue'?3:mode==='rescue'?1:0},(_,i)=>({
    driver:'D'+i,speed:mode==='rescue'?6:0,x:j.x+(mode==='rescue'?68:13)+6*i,z:1.55,angle:-Math.PI/2,emergencyActive:mode==='rescue'}));
  const w={vehicles,civ:'bench',cite:{},elapsed:76-j.phase,time:$('dark').checked?0:720};
  if($('walkCall').checked)signals.callWalk(w,j);
  if(+$('phase').value>=16)signals.regulate(w,[j]);
  w.elapsed=elapsed;
  if(mode==='fault')signals.setSignalFailure(w,j,true);
  const phase=signals.phaseFor(w,j);
  const v={x:j.x+2.55,z:cross.z-cross.hz-2.25-.65,angle:0,speed:0};
  const viewMode=$('walkView').value;
  const agents=w.agents=$('crossing').checked?[{species:'human',health:100,x:j.x+(viewMode==='away'?7:0),z:cross.z}]:[];
  if(viewMode==='fog')w.weather={visibilityM:2};
  const subject=mode==='yield'?{x:j.x+16,z:1.55,angle:-Math.PI/2,speed:3}:v;
  const scope=signals.trafficScope(w,null,true,{rows:[j],blocked:()=>viewMode==='screen'});
  const seen=signals.occupiedCrossing(j,agents,scope,subject);
  const turn=+$('turn').value;
  const intent=signals.upcomingTurn(v,{x:v.x,z:v.z+6},turn?{x:v.x+turn*5,z:v.z+6}:null);
  const command=mode==='yield'?signals.approach(j,subject,'side',-1,16-signals.stopOffset(j,'side')-2.25,2.25,phase,w,seen,scope):
   signals.junctionSpeed([j],v,{x:v.x,z:35},agents,elapsed,2.25,w,scope);
  $('phaseTime').textContent=$('phase').value+' s';
  const fr={off:'sans feu',red:'rouge',amber:'orange',green:'vert'};
  const reason={priority:'priorité à l’anneau',rescue:'secours',forecast:'orange imminent',blocked:'sortie encombrée',queue:'file',pedestrian:'piéton',failure:'panne',signal:'signal'};
  $('intersection').textContent='Anneau '+fr[phase.ring]+' · Rue '+fr[phase.side]+' · Piétons '+(phase.walk?'autorisés':'en attente')+' · '+(command?(command.waiting?'Arrêt pour ':'Ralentissement pour ')+reason[command.reason]:'Passage autorisé')+
   (agents.length?(seen?' · Piéton détecté':' · Aucun signal visuel'):'');
  const state=w.cite.signals?.[j.id];
  const seconds=Math.abs(downstream.z-j.z)/signals.WAVE_SPEED;
  const next=signals.junctionPhase(downstream,elapsed+seconds);
  $('wave').textContent='À 18 km/h, feu suivant à 60 m dans 12 s · '+fr[next.ring]+
   ' · File secondaire '+(state?.queue?.side??0)+' · Priorité '+(state?.priority==='side'?'secours':'ordinaire');
  const range=+$('range').value,post=signals.posts(primary)[0];
  camera.position.set(post.x+range*.32,2.45,post.z-range);
  camera.lookAt(post.x,2,post.z);camera.fov=range===6?35:range===26?9:3.5;camera.updateProjectionMatrix();
  hemi.intensity=w.time?2:.22;scene.background.set(w.time?0xabc7da:0x101c32);
  paint=()=>{if(profiling)return;presentation.update({w,plan,camera,ground:()=>0,quality:'high',mobile:false,now:performance.now()});renderer.render(scene,camera);};
  paint();
  const g=$('junction').getContext('2d');g.fillStyle='#748375';g.fillRect(0,0,720,320);g.fillStyle='#394448';g.fillRect(300,0,120,320);g.fillRect(360,120,360,80);
  const c={off:'#394448',red:'#f5574b',amber:'#ffbb44',green:'#56d987'};g.fillStyle=c[phase.ring];g.fillRect(426,75,18,28);g.fillStyle=c[phase.side];g.fillRect(448,210,18,28);
  g.fillStyle='#e7e4dc';for(const y of [92,211])for(let x=306;x<420;x+=15)g.fillRect(x,y,8,17);
  g.fillStyle='#b3f4e3';if(j.unlit)g.fillRect(480,165,44,22);else g.fillRect(378,30,22,44);if(agents.length){
   const px=viewMode==='away'?450:353;
   g.strokeStyle=seen?'#85ffb8':'#ffc480';g.lineWidth=2;g.setLineDash([6,4]);
   g.beginPath();g.moveTo(j.unlit?480:389,j.unlit?176:73);g.lineTo(px,101);g.stroke();g.setLineDash([]);
   if(viewMode==='screen'){g.fillStyle='#1f2c38';g.fillRect(j.unlit?400:350,j.unlit?127:82,40,9);}
   g.fillStyle='#ffae70';g.beginPath();g.arc(px,101,8,0,2*Math.PI);g.fill();
  }
  if(intent){
   g.fillStyle='#ffae35';g.fillRect(intent>0?396:378,67,5,7);
   g.beginPath();g.moveTo(389,58);g.lineTo(389+intent*30,58);g.lineTo(389+intent*24,51);
   g.strokeStyle='#ffae35';g.lineWidth=3;g.stroke();
  }
  junction={intent,report,source:m.sha256,mode,range,phase,command,elapsed,pedestrian:!!agents.length,viewMode,seen};
 }
 $('profile').onclick=async()=>{
  if(profiling)return;
  profiling=true;$('profile').disabled=true;$('cost').textContent='Mesure en cours…';
  try{
   report=await profileSignals({...signals,...timing},renderer,+$('cars').value,$('signalView'));
   junction.report=report;
   $('cost').textContent=report.count+' véhicules · p95 contrôleur '+report.controllerP95.toFixed(2)+' ms · GPU repères '+
    (report.gpuP95===null?'indisponible':report.gpuP95.toFixed(2)+' ms')+' · matrices '+report.matrixBytes+' octets'+
    (report.counters.hits?' · '+report.counters.hits+' voisinages réutilisés · '+report.counters.skipped+' contrôles de cycle évités':'')+
    (report.counters.files?' · '+report.counters.files+' lectures de file · '+report.counters.held+' attentes confirmées':'')+
    (report.counters.projected?' · '+report.counters.projected+' projections · '+report.counters.sleeping+' attentes suspendues':'');
  }catch(error){$('cost').textContent=error.message;}
  finally{profiling=false;$('profile').disabled=false;paint?.();}
 };
 for(const id of ['phase','turn','walkCall','crossing','walkView','flow','range','dark'])$(id).oninput=assessJunction;
 assessJunction();

 addEventListener('pagehide',e=>{
  if(e.persisted)return;
  paint=null;presentation.dispose();floor.geometry.dispose();floor.material.dispose();renderer.dispose();
 });
}
signalBench().catch(e=>{$('intersection').textContent=e.message;});
