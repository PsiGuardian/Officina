import * as T from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {profiles} from '../karting-source/src/karting/drive.js';
import {kartLibrary,createKartModel} from '../karting-source/src/karting/model.js';
import {cloneEquipment,styleEquipment} from '../karting-source/src/karting/apparel.js';
import {createSkyRadianceTexture} from '../karting-source/src/lumen/caelum.mjs';
import {loadPilotFace} from '../karting-source/src/karting/pilot-appearance.js';
import {createCarryPreview} from '../karting-source/src/karting/carry-preview.js';
import {liftSeconds} from '../karting-source/src/karting/carry-motion.js';
import {saveReport} from './kart-report.mjs';

export function mountInspection(host,identity,drivers){
 host.innerHTML=`
 <div class="imm">
  <section class="viewport" aria-label="Inspection 3D">
   <canvas></canvas>
   <div class="info"><span class="tag">VELOCITAS</span><span id="asset" role="status"></span></div>
   <div class="toolbar">
    <button data-angle="front">Face</button><button data-angle="side">Profil</button>
    <button data-angle="back">Dos</button><button data-angle="top">Dessus</button>
    <button data-angle="iso">Trois quarts</button>
   </div>
  </section>
  <aside>
   <h1>Équipement pilote</h1>
   <p>Glissez pour tourner, utilisez la molette ou pincez pour zoomer.</p>
   <div class="grid">
    <label class="span">Pièce à inspecter<select id="piece">
     <option value="kart">En piste · pilote au volant</option>
     <option value="carry">Portage à deux · contacts</option>
     <option value="suit">Combinaison · debout</option>
     <option value="helmet">Casque et visière</option>
     <option value="gloves">Gants</option>
     <option value="boots">Bottines</option>
    </select></label>
    <label>Gabarit<select id="driver"></select></label>
    <label>Détail<select id="lod"><option value="0">LOD 0 · fin</option><option value="1">LOD 1</option><option value="2">LOD 2</option></select></label>
    <label>Combinaison<input id="suit" type="color" value="#d73631"></label>
    <label>Casque<input id="helmet" type="color" value="#eeae35"></label>
    <label class="span"><input type="checkbox" id="visor"> Visière relevée</label>
   </div>
   <div id="seat">
    <h2>Poste de pilotage</h2>
    <div class="grid">
     <label>Châssis<select id="profile"></select></label>
     <label>Carrosserie<input id="paint" type="color" value="#db382d"></label>
     <label class="span">Braquage<input id="steer" type="range" min="-100" max="100" value="0"></label>
     <label>Frein<input id="brake" type="range" min="0" max="100" value="0"></label>
     <label>Accélérateur<input id="throttle" type="range" min="0" max="100" value="0"></label>
    </div>
    <output id="contacts"></output>
   </div>
   <div id="carry" hidden>
    <h2>Portage à deux</h2>
    <label>Chronologie (5 s)<input id="carryTime" type="range" min="0" max="5" step=".025" value="2"></label>
    <button id="carryPlay">Lire le portage</button>
    <output id="carryContacts" aria-live="polite"></output>
   </div>
   <h2>Inspection</h2>
   <div class="grid">
    <label class="span">Observation<input id="comment" maxlength="400" placeholder="Ajustement, couture, contact…"></label>
    <button id="save" class="primary span" disabled>Exporter le relevé JSON</button>
   </div>
  </aside>
 </div>`;
 const el=id=>host.querySelector('#'+id),view=host.querySelector('.viewport');
 for(const p of Object.values(profiles))el('profile').add(new Option(p.label,p.id));
 drivers.forEach((d,i)=>el('driver').add(new Option((d.sex==='M'?'H':'F')+' · '+d.family.humanum,i)));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.005,60);
 const renderer=new T.WebGLRenderer({canvas:view.querySelector('canvas'),alpha:true,antialias:true});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
 const faceKTX=new KTX2Loader().setTranscoderPath('./three/examples/jsm/libs/basis/').setWorkerLimit(1).detectSupport(renderer);
 const faceLoader=new GLTFLoader().setKTX2Loader(faceKTX);
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.minDistance=.04;controls.maxDistance=14;
 scene.environment=createSkyRadianceTexture({
  skyHorizon:new T.Color(0xf6f7ff),skyTop:new T.Color(0xacc5e2),ground:new T.Color(0x716966)
 },.57);
 const key=new T.DirectionalLight(0xfff4e3,2.1),rim=new T.DirectionalLight(0xceecff,2.35);
 key.position.set(3,5,4);rim.position.set(-2,3,-4);scene.add(key,rim);
 // The carrier study has a neutral receiving floor (not a second city).
 // Show contact shadows only for this mode, leaving the other turntables
 // unchanged. The plane is not included in the camera fit.
 const floor=new T.Mesh(new T.PlaneGeometry(10,13),new T.ShadowMaterial({opacity:.34}));
 floor.rotation.x=-Math.PI/2;floor.position.set(0,0,2);floor.receiveShadow=true;floor.visible=false;scene.add(floor);
 key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-4;key.shadow.camera.right=4;
 key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.normalBias=.018;
 key.target.position.set(0,0,2);scene.add(key.target);
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const library=kartLibrary();
 let ticket=0,item,angle='iso',frame=0,dead=false,playFrame=0;
 const stop=()=>{cancelAnimationFrame(playFrame);playFrame=0;};
 // No animation loop. Orbit gestures, materials and pose edits share one redraw.
 function draw(){
  if(!dead&&!frame)frame=requestAnimationFrame(()=>{
   frame=0;renderer.render(scene,camera);
  });
 }
 controls.addEventListener('change',draw);
 function fit(){
  if(!item)return;
  item.root.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(item.root,true);
  const sphere=bounds.getBoundingSphere(new T.Sphere());
  const half=Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect));
  const axes={front:[0,0,1],side:[1,0,0],back:[0,0,-1],top:[0,1,.0001],iso:[.8,.47,1]};
  controls.target.copy(sphere.center);
  camera.position.set(...axes[angle]).setLength(1.05*sphere.radius/Math.sin(half)).add(sphere.center);
  controls.update();draw();
 }
 const resize=new ResizeObserver(()=>{
  const w=view.clientWidth,h=view.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fit();
 });
 resize.observe(view);
 const style=()=>({suitColor:el('suit').value,helmetColor:el('helmet').value,visorOpen:el('visor').checked});
 const pose=()=>({steer:+el('steer').value*profiles[el('profile').value].maxSteer/100,
  brake:+el('brake').value/100,throttle:+el('throttle').value/100});
 function refresh(){
  if(!item)return;
  item.setEquipment(style());
  if(item.contacts){
   item.update(pose());
   const {hands,feet}=item.contacts;
   const mm=values=>(Math.max(...values)*1000).toFixed(2)+' mm';
   el('contacts').value='Écart maximal · mains '+mm(hands)+' · pieds '+mm(feet);
  }
  if(item.carryContacts){
   const c=item.update(+el('carryTime').value);
   const mm=Math.max(0,...c.carriers.flatMap(r=>r?.hands.map(h=>h.error)??[]))*1000;
   const phase={approach:'Approche',brace:'Prise',lift:'Levée',carry:'Portage',transfer:'Transfert',recover:'Retour',done:'Terminé'};
   el('carryContacts').value=phase[c.phase]+' · '+(+el('carryTime').value).toFixed(2)+' s · '+(c.weight>.99?'Écart maximal des paumes '+mm.toFixed(1)+' mm':'Prise progressive');
  }
  draw();
 }
 function release(){
  if(!item)return;
  item.root.removeFromParent();item.dispose();item=null;
 }
 async function rebuild(){
  const mine=++ticket;
  stop();release();
  el('save').disabled=true;el('asset').textContent='Décodage des GLB…';
  el('contacts').value='';
  const profile=profiles[el('profile').value],driver=drivers[el('driver').value],lod=+el('lod').value;
  const piece=el('piece').value;
  el('seat').hidden=!['kart','carry'].includes(piece);
  el('carry').hidden=piece!=='carry';
  for(const id of ['steer','brake','throttle'])el(id).disabled=piece==='carry';
  el('driver').disabled=!['kart','suit','carry'].includes(piece);
  el('suit').disabled=piece==='helmet';
  el('helmet').disabled=!['kart','helmet','carry'].includes(piece);
  el('visor').disabled=!['kart','helmet','carry'].includes(piece);
  try{
   const [source]=await library.load(profile,[lod]);
   if(mine!==ticket)return;
   const label=piece==='suit'?'suit-'+driver.sex.toLowerCase():piece;
   if(piece==='kart'){
    item=createKartModel(T,{profile,driver,source,lod,color:el('paint').value,...style()});
   }else if(piece==='carry'){
    item=createCarryPreview(T,{profile,driver,partner:drivers.find(d=>d.sex!==driver.sex),source,lod,color:el('paint').value});
   }else{
    const root=cloneEquipment(source.equipment[label]);
    item={root,...styleEquipment(root)};
   }
   if(piece==='kart'||piece==='carry'){
    const selected=item,partner=drivers.find(d=>d.sex!==driver.sex);
    const actors=piece==='carry'?[driver,partner??driver]:[driver];
    const faces=await Promise.all(actors.map(d=>loadPilotFace(d.family.humanum,undefined,faceLoader).catch(()=>null)));
    if(mine!==ticket||item!==selected){for(const f of faces)f?.dispose();return;}
    if(piece==='kart')item.attachFace(faces[0]);else item.attachFaces(faces);
   }
   const portage=piece==='carry';
   renderer.shadowMap.enabled=portage;key.castShadow=portage;floor.visible=portage;
   if(portage)item.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
   scene.add(item.root);refresh();fit();
   const name=item.carryContacts?'Portage · '+profile.label:item.contacts?profile.label+' · '+item.equipment.pattern:label;
   el('asset').textContent=name+' · LOD '+lod+(lod===1?' · tenue allégée LOD 2':'');
   el('save').disabled=false;
  }catch(error){
   if(mine===ticket){release();el('asset').textContent=error.message;draw();}
  }
 }
 for(const id of ['profile','driver','lod','piece','paint'])el(id).onchange=rebuild;
 for(const id of ['suit','helmet','visor','steer','brake','throttle'])el(id).oninput=refresh;
 el('carryTime').oninput=()=>{stop();refresh();};
 el('carryPlay').onclick=()=>{
  stop();if(!item?.carryContacts)return;
  const start=performance.now();
  function next(now){if(dead||!item?.carryContacts)return;el('carryTime').value=Math.min(liftSeconds,(now-start)/1000);refresh();if(now-start<liftSeconds*1000)playFrame=requestAnimationFrame(next);else playFrame=0;}
  playFrame=requestAnimationFrame(next);
 };
 for(const btn of view.querySelectorAll('button'))btn.onclick=()=>{angle=btn.dataset.angle;fit();};
 el('save').onclick=()=>{
  const piece=el('piece').value;
  saveReport(identity,'equipment',{piece,lod:+el('lod').value,...style(),
   humanum:el('driver').disabled?null:drivers[el('driver').value].family.humanum,
   ...(item.contacts?{profile:el('profile').value,color:el('paint').value,pose:pose(),contactsM:item.contacts,nativeFace:item.hasNativeFace}:{}),
   ...(item.carryContacts?{elapsed:+el('carryTime').value,contactsM:item.carryContacts,profile:el('profile').value}:{}),
   camera:{position:camera.position.toArray(),target:controls.target.toArray()},note:el('comment').value});
 };
 rebuild();
 return {dispose(){
  dead=true;++ticket;stop();cancelAnimationFrame(frame);resize.disconnect();controls.dispose();
  release();library.dispose();floor.geometry.dispose();floor.material.dispose();key.shadow.dispose();faceKTX.dispose();scene.environment.dispose();renderer.dispose();
 }};
}
