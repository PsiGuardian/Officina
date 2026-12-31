import {gaitLoop} from "./lib/gait-loop.mjs";
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createGLBLoader} from './lib/glb-view.mjs';
import {digest,readGLB} from './lib/actus.mjs';
import {boneReading,stepLandmarks,stepPhase,balanceReading,validateComparisonView} from './lib/speculum-inspection.mjs';
import {readAnatomy,readCyclePose,summarizeCycle,auditSkin} from './lib/speculum-anatomy.mjs';
import {syntheticComparison} from './lib/speculum-fixture.mjs';
import {meshPoints,triangles,nearestSurface,sampledIndices,influence,phaseTime,lowFootTravel} from './lib/speculum-measure.mjs';
import {penetrationIdentity,penetrationMeshes,validatePenetrationParameters,frameComparison,artifactIdentity,createPenetrationArtifact,validatePenetrationImport,PENETRATIO_DETAIL} from './lib/speculum-penetration.mjs';
import {AEQ_SPEEDS,HISTORICAL_SPEEDS,attachMeasuredRig,measuredSoles,sampleMeasuredLandmarks,poseReference,gaitIdentity,gaitArtifact,readGaitArtifact} from './lib/aequilibrium.mjs';
const $=id=>document.getElementById(id);
const status=(msg,err=false)=>{$('status').textContent=msg;$('status').dataset.error=err;};
const guard=fn=>async()=>{try{await fn();}catch(e){status(e.message,true);console.error(e);}};
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;$('canvas').append(renderer.domElement);
const camera=new T.PerspectiveCamera(36,1,.005,100);
camera.position.set(3,1.5,4);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.9,0);controls.update();
const loader=createGLBLoader(renderer);
let manifest,adapters,baselineSource=null,actors=[],phase=0,playing=false,busy=false,measurements={},last=performance.now(),pending=true,currentClip='';
const cache=new Map();
async function resource(id,source={label:'speculum',manifest}){
 const key=source.label+':'+id;
 if(!cache.has(key)){
  const model=source.manifest.models.find(m=>m.id===id);
  const r=await fetch('./'+source.label+'-assets/'+id+'.glb');if(!r.ok)throw Error('GLB refusé ou absent : '+id+' · '+((await r.json().catch(()=>({}))).error??r.status));
  const buffer=await r.arrayBuffer(),bytes=new Uint8Array(buffer);if(bytes.length!==model.bytes)throw Error('Taille GLB incorrecte : '+id);readGLB(bytes);
  if(await digest(bytes)!==model.sha256)throw Error('SHA-256 incorrect : '+id);
  cache.set(key,buffer);
 }return loader.parseAsync(cache.get(key).slice(0),'');
}
function createScene(){
 const scene=new T.Scene();scene.background=new T.Color(0x26323e);
 const ambient=new T.HemisphereLight(0xe6f1ff,0xa69b85,2.1);scene.add(ambient,new T.GridHelper(6,24,0x6c8894,0x415564));
 const sun=new T.DirectionalLight(0xffeed9,2.4);sun.position.set(4,8,2);scene.add(sun);scene.userData.lights={ambient,sun};return scene;
}
function dispose(a){
 a.mixer.stopAllAction();a.mixer.uncacheRoot(a.root);
 const geoms=new Set(),mats=new Set(),tex=new Set(),skins=new Set();
 a.scene.traverse(o=>{if(o.geometry)geoms.add(o.geometry);if(o.skeleton)skins.add(o.skeleton);for(const m of [o.material].flat().filter(Boolean)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}});
 for(const m of a.materials??[]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}
 for(const g of geoms)g.dispose();for(const m of mats)m.dispose();for(const t of tex){t.dispose();t.source?.data?.close?.();}for(const s of skins)s.dispose();for(const g of a.replaced)g.dispose();
}
const clipKey=c=>c.naturalitas?.source??c.name;
async function actor(sex,mode,library,bankMode,source={label:'speculum',manifest,adapters}){
 const {manifest,adapters}=source;
 const id='humans-superhero-'+sex+'-fullbody',model=manifest.models.find(m=>m.id===id);
 const glb=await resource(id,source),scene=createScene(),before=new Set();let root=glb.scene;const measured=$('measured-feet').checked&&mode!=='source',bankModel=manifest.models.find(m=>m.id==='animations-ual1-standard');
 const bank=bankMode==='native'?adapters.morphologyBank(glb,library,model,bankModel):library.animations;const authoredHeight=new T.Box3().setFromObject(root).getSize(new T.Vector3()).y;if(!Number.isFinite(authoredHeight)||authoredHeight<=0)throw Error('Échelle GLB non mesurable : '+id);
 const originalMaterials=new Map(),materials=new Set();root.traverse(o=>{if(o.geometry)before.add(o.geometry);if(o.isSkinnedMesh&&!Array.isArray(o.material)){const original=o.material.clone();originalMaterials.set(o,original);materials.add(original);}});
 if(mode!=='source'&&!adapters.fitGarmentShells(root,model,{footwear:measured}).length)throw Error('Coques incompatibles avec '+id);
 if(mode==='layers'&&!adapters.prepareGarmentLayer(root,model))throw Error('Surcouche incompatible avec '+id);
 const after=new Set();root.traverse(o=>{if(o.geometry)after.add(o.geometry);});
 const replaced=[...before].filter(g=>!after.has(g));
 scene.add(root);const nominal={species:'human',sex:sex==='female'?'F':'M',age:18,id:'speculum-neutral'},nominalHeight=adapters.humanHeight(nominal)/adapters.statureFactor(nominal);
 const normalized=$('game-scale').checked;if(normalized)adapters.fitModel(root,nominalHeight);else root.position.y-=new T.Box3().setFromObject(root).min.y;
 if(measured){const group=new T.Group();scene.add(group);group.add(root);root=group;}root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root);const displayHeight=box.getSize(new T.Vector3()).y;if(normalized&&Math.abs(displayHeight-nominalHeight)>1e-5||Math.abs(box.min.y)>1e-5)throw Error('Échelle/sol incompatible : '+id);
 const meshes=[],bones=[];root.traverse(o=>{if(o.isSkinnedMesh){const adapted=o.material;materials.add(adapted);meshes.push({mesh:o,slot:o.userData.barefootProxy?'barefoot':adapters.materialSlot(adapted.name)||'other',adapted,original:originalMaterials.get(o)??null});o.frustumCulled=false;}if(o.isBone)bones.push(o);});
 const skeleton=new T.SkeletonHelper(root);skeleton.visible=false;scene.add(skeleton);
 const marks=new T.Group();scene.add(marks);
 const actor=completeActor({scene,root,meshes,bones,skeleton,marks,adapters,source:{label:source.label,version:manifest.version,origin:manifest.origin,renderIdentity:manifest.renderIdentity},bankSha256:bankModel.sha256,mixer:new T.AnimationMixer(root),clips:adapters.compatibleClips(root,[...glb.animations,...bank]),id,model,mode,bankMode,replaced,materials,fixture:false,referenceClips:adapters.compatibleClips(root,[...glb.animations,...library.animations]),gaitProfile:adapters.gaitProfile?.(model,manifest.models),measureFeet:measured,neutralAnatomy:readAnatomy(root),skinAudit:auditSkin(root),scale:{verifiedSha256:model.sha256,verifiedBytes:model.bytes,authoredHeightM:authoredHeight,nominalGameHeightM:nominalHeight,displayHeightM:displayHeight,fitMode:normalized?'Origins fitModel · adulte nominal':'GLB source',rootScale:root.scale.toArray(),floorAligned:true,floorY:box.min.y}});if(measured)actor.measuredRig=attachMeasuredRig(actor);actor.penetration=await penetrationIdentity(actor);return actor;
}
function completeActor(a){
 const axes=new T.AxesHelper(.13);axes.visible=false;axes.material.depthTest=false;axes.renderOrder=10;a.scene.add(axes);
 const balance=new T.Group();balance.visible=false;a.scene.add(balance);
 const marker=new T.Mesh(new T.SphereGeometry(.025,12,8),new T.MeshBasicMaterial({color:0x9be37d,depthTest:false}));balance.add(marker);
 const line=new T.Line(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(6),3)),new T.LineBasicMaterial({color:0x9be37d,depthTest:false}));balance.add(line);
 const hull=new T.LineLoop(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(24),3)),new T.LineBasicMaterial({color:0x5bddff,depthTest:false}));balance.add(hull);
 a.diagnostics={axes,balance,marker,line,hull};a.landmarks=new Map();
 const engine=a.adapters??adapters;
 if(engine?.createBodyProxy&&engine?.estimateBalance){
  const body=engine.createBodyProxy(a.root),legs=engine.rigChains(a.root,['thigh_','calf_','foot_']),scale=a.root.getWorldScale(new T.Vector3()).y;
  const feet=legs.map(c=>c[2]).filter(Boolean).map(bone=>({bone,rest:bone.getWorldPosition(new T.Vector3()).y/scale}));
  if(body&&feet.length===2&&Number.isFinite(scale)&&scale>0)a.balanceRig={body,rig:{legs},feet,scale};
 }
 return a;
}
async function importAdapters(label){return Object.assign({},...(await Promise.all(['organism-rig','garment-presentation','humanitas','contact-presentation','balance-presentation','ual-morphology-presentation','calceus-presentation','gressus-presentation','human-locomotion'].map(n=>import('./'+label+'-adapters/'+n+'.js')))));}
async function ensureBaseline(){if(!baselineSource){const r=await fetch('./speculum-baseline-manifest.json');if(!r.ok)throw Error('Base non raccordée : OFFICINA_ORIGINS_BASELINE=/chemin/base');baselineSource={label:'speculum-baseline',manifest:await r.json(),adapters:await importAdapters('speculum-baseline')};}return baselineSource;}
async function ensureAdapters(required=true){
 try{
  if(!manifest){const r=await fetch('./speculum-manifest.json');if(!r.ok)throw Error('Démarrer avec OFFICINA_ORIGINS=/chemin/arkhe-origins npm start');manifest=await r.json();}
  if(!adapters)adapters=await importAdapters('speculum');
  return true;
 }catch(e){if(required)throw e;return false;}
}
function makeFixture(sex){
 const {root,clips,id}=syntheticComparison(sex),scene=createScene(),bones=[];scene.add(root);root.traverse(o=>{if(o.isBone)bones.push(o);});
 const skeleton=new T.SkeletonHelper(root),marks=new T.Group();skeleton.visible=false;scene.add(skeleton,marks);
 return completeActor({scene,root,meshes:[],bones,skeleton,marks,mixer:new T.AnimationMixer(root),clips,id,mode:'fixture',replaced:[],fixture:true,scale:{verifiedSha256:null,authoredHeightM:null,rootScale:root.scale.toArray(),floorAligned:true}});
}
function readyControls(){
 const ready=actors.length===2,measured=ready&&actors.every(a=>a.measuredRig&&a.gaitProfile);$('aeq-rate').disabled=!measured||penBusy;$('aeq-run').disabled=!measured||penBusy;$('aeq-import').disabled=!measured||penBusy;$('aeq-reference').disabled=!ready||actors.some(a=>a.fixture)||penBusy;$('aeq-trial').disabled=!measurements.aequilibrium||penBusy;$('aeq-side').disabled=!measurements.aequilibrium||penBusy;
 $('pen-scan').disabled=!ready||actors.some(a=>a.fixture)||penBusy;$('pen-import').disabled=!ready||actors.some(a=>a.fixture)||penBusy;$('pen-frame').disabled=!measurements.penetration||penBusy;$('pen-hit').disabled=penFrame===null||penBusy;$('pen-focus').disabled=penFrame===null||penBusy;
 for(const id of ['clip','gait-loop','aeq-native-select','play','prev','next','phase','bone','axes','balance','step-align','weights','distance','motion','anatomy','frame','capture','report'])$(id).disabled=!ready;
 if(ready){$('weights').disabled=actors.some(a=>a.fixture);$('anatomy').disabled=actors.some(a=>a.fixture);$('distance').disabled=actors.some(a=>a.fixture);$('balance').disabled=!actors.some(a=>a.balanceRig);}
}
function installPair(next,pair,clips){
 invalidatePenetration();for(const a of actors)dispose(a);actors=next;measurements={};$('aeq-summary').textContent='';drawGaitChart(null);
 options($('clip'),clips);$('clip').value=clips.includes('Walk_Loop')?'Walk_Loop':clips[0];
 options($('bone'),[...new Set(actors.flatMap(a=>a.bones.map(b=>b.name)))]);$('bone').value=actors[0].bones.some(b=>b.name==='foot_l')?'foot_l':$('bone').value;
 actors.forEach((a,i)=>$('head'+i).textContent=(a.source?.label==='speculum-baseline'?'BASE · ':'')+(pair[i]==='female'?'Femme':'Homme')+' · '+(a.fixture?'SYNTHÉTIQUE':a.mode==='layers'?'STRATA · veste':a.mode==='shell'?'Coques Origins':'Source'));
 $('step-align').checked=false;readyControls();selectClip();visibility();frame();applyLighting();updateInspection();
}
async function loadFixture(){
 if(busy)return;busy=true;pause();$('load').disabled=true;$('fixture').disabled=true;
 try{await ensureAdapters(false);const pair=['female','male'];installPair(pair.map(makeFixture),pair,['Walk_Fixture']);status('FIXTURE SYNTHÉTIQUE · géométrie/animation de banc, aucun GLB importé'+(adapters?' · proxy Origins disponible.':' · proxy de masse non disponible.'));}
 finally{busy=false;$('load').disabled=false;$('fixture').disabled=false;}
}
function options(el,values){const old=el.value;el.replaceChildren(...values.map(v=>new Option(v,v)));if(values.includes(old))el.value=old;}
async function load(){
 if(busy)return;busy=true;playing=false;$('play').textContent='Lecture';$('load').disabled=true;$('fixture').disabled=true;status('Chargement et contrôle des empreintes…');
 const next=[];
 try{
 await ensureAdapters();
 const current={label:'speculum',manifest,adapters},sources=[$('baseline').checked?await ensureBaseline():current,current],libraries=new Map();
 const pair=$('pair').value==='sex'?['female','male']:[$('pair').value,$('pair').value];
 try{
  for(const [i,mode] of [$('leftMode').value,$('rightMode').value].entries()){const source=sources[i];if(!libraries.has(source.label))libraries.set(source.label,await resource('animations-ual1-standard',source));next.push(await actor(pair[i],mode,libraries.get(source.label),[$('leftBank').value,$('rightBank').value][i],source));}
 }finally{for(const library of libraries.values()){const gs=new Set(),ms=new Set();library.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);o.skeleton?.dispose();});for(const g of gs)g.dispose();for(const m of ms){for(const v of Object.values(m))if(v?.isTexture){v.dispose();v.source?.data?.close?.();}m.dispose();}}}
 const clips=[...new Set(next[0].clips.map(clipKey).filter(n=>next[1].clips.some(c=>clipKey(c)===n)))];if(!clips.length)throw Error('Aucun clip commun');
 installPair(next,pair,clips);status('Origins '+manifest.version+' · trois GLB vérifiés (taille/SHA) · '+($('game-scale').checked?'échelle nominale du jeu':'échelle source')+' · aucune simulation du monde.');
 }catch(e){for(const a of next)if(!actors.includes(a))dispose(a);throw e;}finally{busy=false;$('load').disabled=false;$('fixture').disabled=false;readyControls();}
}
function selectClip(){if(!actors.length)return;invalidatePenetration();$('step-align').checked=false;currentClip=$('clip').value;for(const a of actors){a.mixer.stopAllAction();a.landmarks.delete(currentClip);a.clip=a.clips.find(c=>clipKey(c)===currentClip);const family=a.adapters?.humanGaitFamily?.(currentClip);if($('aeq-native-select').checked&&a.gaitProfile&&['walk','jog','sprint'].includes(family))a.clip=a.adapters.humanLocomotionClip(a.clips,{species:'human',sex:a.model.role==='human_f'?'F':'M',sharedGaitBank:true},family)??a.clip;if($('gait-loop').checked)a.clip=gaitLoop(a.clip);a.action=a.mixer.clipAction(a.clip);a.action.setLoop(T.LoopOnce,1);a.action.clampWhenFinished=true;a.action.play();}seek(0);}
function rawPose(a,p){a.action.reset().play();a.mixer.setTime(phaseTime(p,a.clip.duration));a.root.updateMatrixWorld(true);}
function actorPhase(a,p){return $('step-align').checked?stepPhase(p,a.landmarks.get(currentClip)):p;}
function pose(p){for(const a of actors){a.phase=actorPhase(a,p);rawPose(a,a.phase);}}
function alignSteps(){
 pause();invalidatePenetration();if(!$('step-align').checked){seek(phase);return;}
 for(const a of actors){
  if(!a.landmarks.has(currentClip)){
   const left=a.bones.find(b=>b.name==='foot_l'),right=a.bones.find(b=>b.name==='foot_r'),samples=[];
   if(!a.measuredRig&&left&&right)for(let i=0;i<60;i++){rawPose(a,i/60);samples.push({phase:i/60,left:left.getWorldPosition(new T.Vector3()).toArray(),right:right.getWorldPosition(new T.Vector3()).toArray()});}
   a.landmarks.set(currentClip,a.measuredRig?sampleMeasuredLandmarks(a,rawPose):stepLandmarks(samples));
  }
 }
 if(actors.some(a=>!a.landmarks.get(currentClip))){$('step-align').checked=false;seek(phase);status('Repères de pas fiables absents de ce clip : phase normalisée conservée.',true);return;}
 seek(phase);status(actors.every(a=>a.measuredRig)?'CALCEUS : début d’appui visuel par semelle et recul osseux synchronisé, pas contact mécanique.':'Repères de pas osseux synchronisés · aucune mesure de contact physique.');
}
function writePoints(g,points){const attr=g.attributes.position;points.forEach((p,i)=>attr.setXYZ(i,...p));attr.needsUpdate=true;g.setDrawRange(0,points.length);g.computeBoundingSphere();}
let inspectionAt=0;
function materialReading(m){if(!m||Array.isArray(m))return null;const tex=t=>t?{name:t.name||null,width:t.image?.width??null,height:t.image?.height??null}:null;return {name:m.name,color:m.color?.toArray()??null,roughness:Number.isFinite(m.roughness)?m.roughness:null,albedo:tex(m.map),normal:tex(m.normalMap),normalScale:m.normalScale?.toArray()??null};}
function layerReadings(a){return a.meshes.map(({mesh,slot,original,adapted})=>({slot,visible:mesh.visible,sourceMaterial:!!original&&mesh.material===original,source:materialReading(original),adapted:materialReading(adapted),current:materialReading(mesh.material),vertices:mesh.geometry.attributes.position.count,hems:mesh.geometry.userData.garment?.hems??null,generatedLayer:mesh.geometry.userData.garment?.layer??null,maxDiscardedWeight:mesh.geometry.userData.strata?.maxDiscardedWeight??null}));}
function updateInspection(){
 const name=$('bone').value,showAxes=$('axes').checked,showBalance=$('balance').checked,rows=[];
 for(const a of actors){
  const d=a.diagnostics,b=a.bones.find(b=>b.name===name),reading=showAxes?boneReading(b,a.fixture?'fixture synthétique':'GLB vérifié'):null;
  d.axes.visible=showAxes&&!!reading;if(reading){d.axes.position.fromArray(reading.positionM);d.axes.quaternion.fromArray(reading.worldQuaternion);}
  let balance=null;
  if(showBalance&&a.balanceRig){
   const {body,rig,feet,scale}=a.balanceRig;
   balance=balanceReading((a.adapters??adapters).estimateBalance(body,rig,feet,()=>0,scale),a.root.position.toArray());
  }
  d.balance.visible=!!balance;
  if(balance){d.marker.position.fromArray(balance.centerM);writePoints(d.line.geometry,[balance.centerM,balance.projectionM]);d.hull.visible=balance.hullM.length>=3;writePoints(d.hull.geometry,balance.hullM.map(p=>[p[0],.003,p[2]]));}
  rows.push({id:a.id,fixture:a.fixture,clipPhase:a.phase,timeS:a.phase*a.clip.duration,landmarks:$('step-align').checked?a.landmarks.get(currentClip):null,scale:a.scale,bone:showAxes?reading:null,balance,layers:layerReadings(a)});
 }
 if(!playing||performance.now()-inspectionAt>=100){inspectionAt=performance.now();$('inspection').textContent=actors.length?JSON.stringify(rows,null,2):'Aucun modèle chargé.';}pending=true;return rows;
}
function clear(){for(const a of actors)for(const o of [...a.marks.children]){o.geometry.dispose();o.material.dispose();o.removeFromParent();}pending=true;}
function seek(p){penFrame=null;$('pen-hit').disabled=true;$('pen-focus').disabled=true;phase=T.MathUtils.clamp(p,0,1);clear();pose(phase);$('pen-overlay-status').textContent=measurements.penetration?'Choisir un instant mesuré pour réafficher les témoins.':'';$('phase').value=phase;$('time').textContent=(phase*100).toFixed(1)+' % · '+actors.map((a,i)=>(i?'D ':'G ')+(a.phase*a.clip.duration).toFixed(3)+' s').join(' / ');updateInspection();pending=true;}
function visibility(){const slots=new Set([...document.querySelectorAll('#layers input:checked')].map(e=>e.value));for(const a of actors){a.skeleton.visible=$('bones').checked;for(const {mesh,slot,original,adapted} of a.meshes){mesh.visible=slots.has(slot);if(adapted)mesh.material=$('source-material').checked&&original?original:adapted;mesh.material.wireframe=$('wire').checked;}}updateInspection();pending=true;}
function frame(direction='diagonal'){if(!actors.length)return;const box=new T.Box3();for(const a of actors)box.union(new T.Box3().setFromObject(a.root));const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());controls.target.copy(center);const depth=Math.max(size.y,size.x/Math.max(.15,$('canvas').clientWidth/2/Math.max(1,$('canvas').clientHeight)))*1.85;camera.position.copy(center).add(direction==='side'?new T.Vector3(depth,0,0):direction==='front'?new T.Vector3(0,0,depth):new T.Vector3(0,size.y*.15,depth));controls.update();pending=true;}
function points(a,positions,colors){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));a.marks.add(new T.Points(g,new T.PointsMaterial({size:.012,vertexColors:true,depthTest:false})));pending=true;}
function display(key,value){measurements[key]={clip:currentClip,phase,value};$('result').textContent=JSON.stringify(value,null,2);}
function pause(){playing=false;$('play').textContent='Lecture';}
function distance(){if(!actors.length)throw Error('Charger les personnages.');pause();clear();const values=actors.map(a=>{
 const surface=a.meshes.filter(m=>m.slot==='skin').flatMap(m=>triangles(m.mesh)),positions=[],colors=[];
 const shirt=a.meshes.filter(m=>m.slot==='top').flatMap(m=>triangles(m.mesh));
 const layers=a.meshes.filter(m=>['top','lower','shoes','outer'].includes(m.slot)&&m.mesh.visible).map(({mesh,slot})=>{
  const reference=slot==='outer'?'top':'skin',target=slot==='outer'?shirt:surface,vertices=meshPoints(mesh),samples=[];for(const i of sampledIndices(mesh)){const p=vertices[i],hit=nearestSurface(p,target);if(!hit)continue;samples.push({vertex:i,...hit});positions.push(...p.toArray());colors.push(...new T.Color(hit.signed<-.001?0xf16a7b:hit.distance<.01?0xf3cb5b:0x72d9c0).toArray());}
  return {slot,reference,count:samples.length,minimum:samples.length?Math.min(...samples.map(s=>s.distance)):null,opposed:samples.filter(s=>s.signed<-.001).length,samples};
 });points(a,positions,colors);return {id:a.id,mode:a.mode,layers};
 });measurements.distance={clip:currentClip,phase,value:values};$('result').textContent=JSON.stringify(values.map(a=>({...a,layers:a.layers.map(({samples,...l})=>l)})),null,2);}
function weights(){if(!actors.length)throw Error('Charger les personnages.');pause();clear();const bone=$('bone').value;const values=actors.map(a=>{let count=0,max=0;const pos=[],colors=[];for(const {mesh} of a.meshes){if(!mesh.visible)continue;const i=mesh.skeleton.bones.findIndex(b=>b.name===bone);if(i<0)continue;const p=meshPoints(mesh);for(const v of sampledIndices(mesh,1200)){const w=influence(mesh,v,i);if(w<=0)continue;count++;max=Math.max(max,w);pos.push(...p[v].toArray());colors.push(w,.2,1-w);}}points(a,pos,colors);return {id:a.id,bone,count,max};});display('weights',values);}
function motion(){if(!actors.length)throw Error('Charger les personnages.');pause();clear();const traces=actors.map(a=>({id:a.id,bones:a.bones.filter(b=>/foot|toe|hip|pelvis|shoulder|upperarm/i.test(b.name)).map(b=>({name:b.name,points:[],rotations:[]}))}));
 for(let i=0;i<=30;i++){pose(i/30);actors.forEach((a,k)=>traces[k].bones.forEach(t=>{const b=a.bones.find(b=>b.name===t.name);t.points.push(b.getWorldPosition(new T.Vector3()).toArray());t.rotations.push(b.getWorldQuaternion(new T.Quaternion()).toArray());}));}pose(phase);
 traces.forEach((t,k)=>{for(const b of t.bones.filter(b=>/foot|toe/i.test(b.name))){b.lowFootTravel=lowFootTravel(b.points);const g=new T.BufferGeometry().setFromPoints(b.points.map(p=>new T.Vector3(...p)));actors[k].marks.add(new T.Line(g,new T.LineBasicMaterial({color:0x72d9c0,depthTest:false})));}});pending=true;measurements.motion={clip:currentClip,value:traces};$('result').textContent=JSON.stringify(traces.map(t=>({id:t.id,bones:t.bones.map(b=>({name:b.name,samples:b.points.length,lowFootTravel:b.lowFootTravel}))})),null,2);}
function anatomy(){if(actors.some(a=>a.fixture)||!actors.length)throw Error('Un GLB réel vérifié est requis.');pause();const old=phase,rows=actors.map(a=>({id:a.id,mode:a.mode,bankMode:a.bankMode,actualClip:a.clip.name,naturalitas:a.clip.naturalitas??null,scale:a.scale,neutral:a.neutralAnatomy,skin:a.skinAudit,cycle:[]}));for(let i=0;i<=60;i++){for(const [k,a] of actors.entries()){rawPose(a,i/60);const reading=readCyclePose(a.root);if(!reading){pose(old);throw Error('Articulations du cycle absentes : '+a.id);}rows[k].cycle.push({phase:i/60,...reading});}}pose(old);updateInspection();for(const r of rows)r.summary=summarizeCycle(r.cycle);const comparison=rows[0].id===rows[1].id?{scope:'Même GLB, deux variantes de géométrie et banque source/morphologie native, même phase brute; avant corrections procédurales de simulation',maxPelvisDeltaM:Math.max(...rows[0].cycle.map((r,i)=>Math.hypot(...r.pelvisM.map((v,j)=>v-rows[1].cycle[i].pelvisM[j]))))}:null;measurements.anatomy={clip:currentClip,phase:old,rows,comparison};$('result').textContent=JSON.stringify({rows:rows.map(({cycle,...r})=>r),comparison},null,2);}
// PENETRATIO runs only on explicit samples; no triangle scan in tick/render.
let penBusy=false,penWorker=null,penPending=null,penSerial=0,penCache=new Map(),penFrame=null;
function invalidatePenetration(){if(penPending)cancelPenetration();penCache.clear();delete measurements.penetration;penFrame=null;$('pen-frame').replaceChildren();$('pen-hit').replaceChildren();$('pen-overlay-status').textContent='';}
function cancelPenetration(){if(penPending){penPending.reject(Error('Analyse annulée'));penPending=null;}penWorker?.terminate();penWorker=null;}
function workerScan(input,transfer){
 if(!penWorker){penWorker=new Worker(new URL('./lib/penetratio-worker.mjs',import.meta.url),{type:'module'});penWorker.onmessage=({data})=>{if(!penPending||data.id!==penPending.id)return;const p=penPending;penPending=null;if(data.error)p.reject(Error(data.error));else p.resolve(data.result);};penWorker.onerror=e=>{if(penPending){penPending.reject(Error(e.message||'Worker MORPHOS indisponible'));penPending=null;}penWorker?.terminate();penWorker=null;};}
 if(penPending)throw Error('Analyse MORPHOS déjà en cours');return new Promise((resolve,reject)=>{const id=++penSerial;penPending={id,resolve,reject};penWorker.postMessage({id,input},transfer);});
}
function penActors(){return actors.map(a=>({id:a.id,assetSha256:a.model?.sha256,bankSha256:a.bankSha256,source:a.source,mode:a.mode,bankMode:a.bankMode,actualClip:a.clip.name,duration:a.clip.duration,scale:a.scale,topologySha256:a.penetration?.topologySha256,geometrySha256:a.penetration?.geometrySha256}));}
function penIdentity(){return artifactIdentity(penActors(),currentClip,($('step-align').checked?'repères visuels':'normalisée')+($('gait-loop').checked?' · raccord v1':''));}
function penParameters(){const n=Number($('pen-cadence').value);return validatePenetrationParameters({pairs:[...document.querySelectorAll('#pen-pairs input:checked')].map(e=>e.value),region:$('pen-region').value,phases:n===1?[phase]:Array.from({length:n},(_,i)=>i/(n-1))});}
function penLock(value){penBusy=value;for(const id of ['load','fixture','clip','gait-loop','aeq-native-select','play','prev','next','phase','step-align','weights','distance','motion','anatomy','report','capture','pen-cadence','pen-region','pen-scan','pen-import','pen-frame','pen-hit','pen-focus','aeq-run','aeq-import','aeq-reference','aeq-trial','aeq-side','aeq-rate'])$(id).disabled=value;for(const el of document.querySelectorAll('#pen-pairs input'))el.disabled=value;$('pen-cancel').disabled=!value;if(!value)readyControls();}
async function penScan(params=penParameters(),expected=null){
 if(penBusy||busy)return;if(actors.length!==2||actors.some(a=>a.fixture||!a.penetration))throw Error('Deux modèles GLB réels vérifiés requis, fixture sans signal.');
 pause();clear();penLock(true);const saved=phase,identity=penIdentity(),frames=[];
 try{
  for(const p of params.phases){
   const key=JSON.stringify([identity,params.region,params.pairs,p]);let frame=penCache.get(key);
   if(frame){frames.push({...frame,cacheHit:true});continue;}
   const captureStart=performance.now();pose(p);
   const packets=actors.map(a=>({id:a.id,clipPhase:a.phase,timeS:a.phase*a.clip.duration,...penetrationMeshes(a)}));pose(saved);
   const captureMs=performance.now()-captureStart,rows=[];
   for(let i=0;i<packets.length;i++){const {id,clipPhase,timeS,meshes,transfer,vertices}=packets[i];status('MORPHOS · '+(frames.length+1)+'/'+params.phases.length+' · '+(i?'D':'G')+' · '+(p*100).toFixed(1)+' %');const result=await workerScan({model:id,meshes,pairs:params.pairs,region:params.region,detailLimit:PENETRATIO_DETAIL},transfer);rows.push({id,clipPhase,timeS,vertices,result});}
   frame={phase:p,captureMs,actors:rows,comparison:frameComparison({actors:rows},penActors()),cacheHit:false};penCache.set(key,frame);if(penCache.size>32)penCache.delete(penCache.keys().next().value);frames.push(frame);
  }
  const artifact=await createPenetrationArtifact(identity,params,frames);if(expected&&artifact.evidenceSha256!==expected)throw Error('Rapport incompatible : témoins recalculés différents ; aucune carte importée.');
  measurements.penetration=artifact;options($('pen-frame'),frames.map((f,i)=>String(i)));for(const [i,f] of frames.entries())$('pen-frame').options[i].textContent=(f.phase*100).toFixed(1)+' % · '+f.actors.map(x=>x.result.summary.reduce((n,r)=>n+r.segment+r.coplanar,0)).join(' / ')+' incidences';
  const i=frames.reduce((best,f,j)=>Math.abs(f.phase-saved)<Math.abs(frames[best].phase-saved)?j:best,0);$('pen-frame').value=String(i);showPenFrame(i);status(expected?'Rapport PENETRATIO recalculé et empreinte confirmée.':'PENETRATIO · '+frames.length+' instant(s) mesurés · pas de détection continue.');
 }catch(err){pose(saved);seek(saved);throw err;}finally{penLock(false);}
}
const penColors={segment:0xff784d,coplanar:0xe663fd,'shared-edge':0x58dbe3,point:0xd9e2a2};
function penOverlay(actor,hits,selected=null){
 const lines=new Map(),pointRows=[],areas=[],push=(kind,p,q)=>{let a=lines.get(kind);if(!a)lines.set(kind,a=[]);a.push(...p,...q);};
 for(const h of hits){if((h.kind==='shared-edge'||h.kind==='point')&&!$('pen-contacts').checked&&h!==selected)continue;const kind=h===selected?'selected':h.kind;
  if(h.kind==='point'){for(const p of h.vertices)pointRows.push(...p);continue;}
  for(const f of [h.a,h.b])for(let i=0;i<3;i++)push(kind,f.vertices[i],f.vertices[(i+1)%3]);
  if(h.dimension===1)push(kind,h.vertices[0],h.vertices[1]);else if(h.dimension===2){for(const t of h.areaTriangles)areas.push(...t[0],...t[1],...t[2]);}
 }
 for(const [kind,values] of lines){const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(values,3)),m=new T.LineBasicMaterial({color:kind==='selected'?0xffff70:penColors[kind],depthTest:false,transparent:true,opacity:kind==='selected'?1:.72}),line=new T.LineSegments(g,m);line.renderOrder=12;actor.marks.add(line);}
 if(pointRows.length){const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pointRows,3));actor.marks.add(new T.Points(g,new T.PointsMaterial({color:penColors.point,size:.008,depthTest:false})));}if(areas.length){const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(areas,3)),m=new T.MeshBasicMaterial({color:penColors.coplanar,side:T.DoubleSide,transparent:true,opacity:.35,depthTest:false});actor.marks.add(new T.Mesh(g,m));}pending=true;
}
function showPenFrame(i){
 const frame=measurements.penetration?.frames[i];if(!frame)return;seek(frame.phase);penFrame=i;$('pen-hit').disabled=false;$('pen-focus').disabled=false;const choices=[];for(const [side,a] of frame.actors.entries())for(const [n,h] of a.result.hits.entries())if($('pen-contacts').checked||h.kind==='segment'||h.kind==='coplanar')choices.push({value:side+':'+n,label:(side?'D':'G')+' · '+h.pair+' · '+h.kind+' · '+h.a.triangle+'/'+h.b.triangle});
 $('pen-hit').replaceChildren(new Option('Tous les témoins',''),...choices.map(x=>new Option(x.label,x.value)));$('pen-hit').value='';for(const [k,a] of frame.actors.entries())penOverlay(actors[k],a.result.hits);
 $('pen-overlay-status').textContent='Instant '+(frame.phase*100).toFixed(1)+' % · '+frame.comparison.scope;
 const view={phase:frame.phase,captureMs:frame.captureMs,cacheHit:frame.cacheHit,comparison:frame.comparison,actors:frame.actors.map(a=>({id:a.id,clipPhase:a.clipPhase,timeS:a.timeS,vertices:a.vertices,candidates:a.result.candidates,exactTests:a.result.exactTests,elapsedMs:a.result.elapsedMs,hitCount:a.result.hitCount,detailTruncated:a.result.detailTruncated,pairs:a.result.summary}))};$('result').textContent=JSON.stringify(view,null,2);pending=true;
}
function selectPenHit(focus=false){
 const frame=measurements.penetration?.frames[penFrame];if(!frame)return;const [k,i]=$('pen-hit').value.split(':').map(Number);if(!$('pen-hit').value){clear();frame.actors.forEach((a,j)=>penOverlay(actors[j],a.result.hits));return;}const h=frame.actors[k]?.result.hits[i];if(!h)return;clear();frame.actors.forEach((a,j)=>penOverlay(actors[j],a.result.hits,j===k?h:null));$('result').textContent=JSON.stringify({phase:frame.phase,actor:k?'droite':'gauche',clipPhase:frame.actors[k].clipPhase,timeS:frame.actors[k].timeS,...h},null,2);
 if(focus){const center=h.vertices.reduce((v,p)=>v.add(new T.Vector3(...p)),new T.Vector3()).multiplyScalar(1/h.vertices.length),dir=camera.position.clone().sub(controls.target).normalize();if(dir.lengthSq()<.5)dir.set(0,0,1);controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,.18);controls.update();pending=true;}
}
function showReference(){
 if(!actors.length||actors.some(a=>a.fixture))return;pause();clear();
 const rows=actors.map(a=>{const r=poseReference(a,rawPose,a.phase);if(!r)return null;const p=new Map(r.source.map(q=>[q.name,q.position])),coords=[];for(const q of r.source){const parent=p.get(q.parent);if(parent)coords.push(...parent,...q.position);}const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords,3));a.marks.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0xf4ca70,depthTest:false,transparent:true,opacity:.8})));return {id:a.id,...r};});
 display('reference',rows);status('Référence UAL réelle, jaune ; pose sélectionnée conservée.');pending=true;
}
function drawGaitChart(trial){
 const canvas=$('aeq-chart'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);if(!trial){$('aeq-legend').textContent='Courbe du talon : échelle mesurée après essai.';return;}
 const frames=trial.frames,maxSlip=Math.max(.001,...frames.flatMap(f=>f.feet.map(q=>q.slipM??0))),colors=['#73ddb6','#ffd272','#f194a1','#7aaafa'];c.font='11px sans-serif';c.fillStyle='#c2d3d9';c.fillText('vitesse / poids / glissement talon',5,13);
 const plots=[f=>f.speedMps/trial.requestedMps,f=>f.weights[0].weight,f=>f.feet[0].slipM==null?null:f.feet[0].slipM/maxSlip,f=>f.feet[1].slipM==null?null:f.feet[1].slipM/maxSlip];
 plots.forEach((value,i)=>{c.strokeStyle=colors[i];c.beginPath();let open=false;frames.forEach((f,j)=>{const v=value(f);if(v==null){open=false;return;}const x=8+(w-16)*j/(frames.length-1),y=h-20-v*(h-43);open?c.lineTo(x,y):c.moveTo(x,y);open=true;});c.stroke();});
 $('aeq-legend').textContent='Vert vitesse · jaune mélange · rose/bleu talon en appui visuel G/D, 0–'+(maxSlip*1000).toFixed(1)+' mm/échantillon ; absent hors paire comparable.';c.fillStyle='#c2d3d9';c.fillText('0 s',8,h-4);c.fillText(frames.at(-1).timeS.toFixed(2)+' s',w-46,h-4);
}
function showGaitChart(){
 const artifact=measurements.aequilibrium;if(!artifact)return;const actor=artifact.rows[Number($('aeq-side').value)],trial=actor?.trials[Number($('aeq-trial').value)];if(!trial)return;drawGaitChart(trial);
 $('aeq-summary').textContent=JSON.stringify({id:actor.id,clip:trial.clip,ratePolicy:artifact.params.ratePolicy,requestedFamily:trial.family,selectedFamily:trial.selectedFamily,clipSource:trial.clipSource,cyclesPerS:trial.cyclesPerS,rate:trial.rate,rateSource:trial.rateSource,...trial.summary},null,2);
}
async function scanGait(imported=null){
 if(penBusy||actors.some(a=>!a.measuredRig||!a.gaitProfile))return;pause();clear();penLock(true);$('pen-cancel').disabled=true;status('AEQUILIBRIUM · banc de présentation, mesure explicite…');
 try{const ratePolicy=$('aeq-rate').value,params=imported?.params??{speeds:[...(ratePolicy==='historical'?HISTORICAL_SPEEDS:AEQ_SPEEDS)],sprint:$('aeq-sprint').checked,dt:1/30,ratePolicy};$('aeq-rate').value=params.ratePolicy;const a=await gaitArtifact(actors,params);if(imported&&a.evidenceSha256!==imported.evidenceSha256)throw Error('Empreinte AEQUILIBRIUM différente après recalcul');
 measurements.aequilibrium=a;const select=$('aeq-trial');select.replaceChildren(...a.rows[0].trials.map((t,i)=>new Option(t.requestedMps+' m/s · '+t.family,String(i))));showGaitChart();status(imported?'AEQUILIBRIUM · empreinte confirmée':'AEQUILIBRIUM · parcours mesurés');}
 finally{penLock(false);seek(phase);}
}
function save(name,url){const a=document.createElement('a');a.href=url;a.download=name;a.click();}
const tones={none:T.NoToneMapping,linear:T.LinearToneMapping,aces:T.ACESFilmicToneMapping};
function applyLighting(){
 for(const a of actors){a.scene.userData.lights.ambient.intensity=Number($('ambient').value);a.scene.userData.lights.sun.intensity=Number($('sun').value);}
 renderer.toneMapping=tones[$('tone').value];renderer.toneMappingExposure=Number($('exposure').value);$('exposure').disabled=$('tone').value==='none';controls.enabled=!$('camera-lock').checked;
 $('light-values').textContent='Amb. '+$('ambient').value+' · Dir. '+$('sun').value+' · Exp. '+$('exposure').value;pending=true;
}
function comparisonView(){return {camera:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,ambient:Number($('ambient').value),sun:Number($('sun').value),exposure:Number($('exposure').value),tone:$('tone').value,locked:$('camera-lock').checked};}
function restoreComparisonView(value){
 const v=validateComparisonView(value);camera.position.fromArray(v.camera);controls.target.fromArray(v.target);camera.fov=v.fov;camera.updateProjectionMatrix();for(const k of ['ambient','sun','exposure','tone'])$(k).value=v[k];$('camera-lock').checked=v.locked;controls.update();applyLighting();status('Cadrage et éclairage restaurés ; aucun modèle ou état physique modifié.');
}
function snapshot(){return {gaitLoopEnabled:$('gait-loop').checked,origins:manifest?.version,origin:manifest?.origin,assets:actors.some(a=>a.fixture)?[]:manifest?.models,fixture:actors.some(a=>a.fixture),clip:currentClip,phase,phaseMode:$('step-align').checked?'repères visuels':'normalisée',actors:actors.map(a=>({id:a.id,source:a.source??null,penetration:a.penetration??null,mode:a.mode,bankMode:a.bankMode,actualClip:a.clip.name,naturalitas:a.clip.naturalitas??null,duration:a.clip.duration,clipPhase:a.phase,landmarks:a.landmarks.get(currentClip)??null,scale:a.scale})),comparisonView:comparisonView(),inspection:updateInspection(),camera:{position:camera.position.toArray(),target:controls.target.toArray()},layers:[...document.querySelectorAll('#layers input:checked')].map(e=>e.value),sourceMaterial:$('source-material').checked,skeleton:$('bones').checked,wireframe:$('wire').checked,viewport:{width:renderer.domElement.width,height:renderer.domElement.height},measurements,metrics:latestMetrics};}
let latestMetrics=[];
function render(){const w=$('canvas').clientWidth,h=$('canvas').clientHeight;if(!w||!h)return;if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);camera.aspect=(w/2)/h;camera.updateProjectionMatrix();renderer.setScissorTest(true);
 latestMetrics=actors.map((a,i)=>{const x=Math.floor(w*i/2),width=Math.floor(w*(i+1)/2)-x;renderer.setViewport(x,0,width,h);renderer.setScissor(x,0,width,h);const start=performance.now();renderer.render(a.scene,camera);return {id:a.id,cpuSubmissionMs:+(performance.now()-start).toFixed(2),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls};});renderer.setScissorTest(false);
 $('metrics').textContent=JSON.stringify({views:latestMetrics,sharedRenderer:renderer.info.memory,gpuTimeMs:null,vramBytes:null},null,2);pending=false;}
function tick(now){requestAnimationFrame(tick);if(playing&&actors.length){seek((phase+Math.min(.1,(now-last)/1000)*Number($('speed').value)/actors[0].clip.duration)%1);}last=now;if(pending)render();}
controls.addEventListener('change',()=>pending=true);new ResizeObserver(()=>pending=true).observe($('canvas'));
$('gait-loop').onchange=()=>{const p=phase;selectClip();seek(p);};
$('load').onclick=guard(load);$('fixture').onclick=guard(loadFixture);$('step-align').onchange=alignSteps;for(const id of ['axes','balance','bone'])$(id).onchange=updateInspection;for(const id of ['ambient','sun','exposure','tone','camera-lock'])$(id).oninput=applyLighting;$('front').onclick=()=>frame('front');$('side').onclick=()=>frame('side');$('restore-view').onclick=()=> $('view-file').click();$('view-file').onchange=guard(async()=>{const f=$('view-file').files?.[0];$('view-file').value='';if(!f)return;if(f.size>2e6)throw Error('Rapport trop volumineux');const data=JSON.parse(await f.text());restoreComparisonView(data.comparisonView);});$('aeq-native-select').onchange=()=>{pause();for(const a of actors)a.landmarks.clear();selectClip();};$('clip').onchange=()=>{pause();selectClip();};$('phase').oninput=()=>{pause();seek(Number($('phase').value));};$('play').onclick=()=>{if(actors.length){playing=!playing;$('play').textContent=playing?'Pause':'Lecture';}};for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{pause();if(actors.length)seek(phase+d/(30*actors[0].clip.duration));};
for(const el of document.querySelectorAll('#layers input,#bones,#wire,#source-material'))el.onchange=visibility;
$('frame').onclick=()=>frame();$('distance').onclick=guard(distance);$('weights').onclick=guard(weights);$('clear').onclick=clear;$('motion').onclick=guard(motion);$('anatomy').onclick=guard(anatomy);
$('aeq-reference').onclick=showReference;$('aeq-run').onclick=guard(()=>scanGait());$('aeq-side').onchange=showGaitChart;$('aeq-trial').onchange=showGaitChart;$('aeq-import').onclick=()=>$('aeq-file').click();$('aeq-file').onchange=guard(async()=>{const f=$('aeq-file').files?.[0];$('aeq-file').value='';if(!f)return;if(f.size>8e6)throw Error('Rapport trop volumineux');const data=JSON.parse(await f.text());await scanGait(readGaitArtifact(data,gaitIdentity(actors)));});
$('pen-scan').onclick=guard(()=>penScan());$('pen-cancel').onclick=cancelPenetration;$('pen-frame').onchange=()=>showPenFrame(Number($('pen-frame').value));$('pen-hit').onchange=()=>selectPenHit(false);$('pen-focus').onclick=()=>selectPenHit(true);$('pen-contacts').onchange=()=>{if(penFrame!==null)showPenFrame(penFrame);};
$('pen-import').onclick=()=>$('pen-file').click();$('pen-file').onchange=guard(async()=>{const f=$('pen-file').files?.[0];$('pen-file').value='';if(!f)return;if(f.size>24*1024*1024)throw Error('Rapport PENETRATIO trop volumineux');const {parameters,evidenceSha256}=validatePenetrationImport(JSON.parse(await f.text()),penIdentity());penCache.clear();await penScan(parameters,evidenceSha256);});
$('capture').onclick=()=>{pause();render();save('speculum-'+currentClip+'-'+phase.toFixed(3)+'.png',renderer.domElement.toDataURL());};
$('report').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));save('speculum.json',url);setTimeout(()=>URL.revokeObjectURL(url),1000);};
readyControls();applyLighting();requestAnimationFrame(tick);guard(load)();
