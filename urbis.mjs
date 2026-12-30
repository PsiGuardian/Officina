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
 const [lux,atm,skyPort,caelum,profiles,road]=await Promise.all(
  ['lumen/solar-light.mjs','lumen/atmosphere-sky.mjs','lumen/urbis-sky.mjs','lumen/caelum.mjs','lumen/luminis-profiles.mjs','road-passing.js'].map(port)
 );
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
  light={minute,angle,mode,quality,reference,info,sun:sun.intensity,ambient:hemisphere.intensity};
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
  a.href=URL.createObjectURL(new Blob([JSON.stringify({sha256:m.sha256,light,traffic},null,2)],{type:'application/json'}));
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
