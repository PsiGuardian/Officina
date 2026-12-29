import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createGLBLoader} from './lib/glb-view.mjs';
import {digest,readGLB} from './lib/actus.mjs';
import {boneReading,stepLandmarks,stepPhase,balanceReading,validateComparisonView} from './lib/speculum-inspection.mjs';
import {readAnatomy,readCyclePose,summarizeCycle,auditSkin} from './lib/speculum-anatomy.mjs';
import {syntheticComparison} from './lib/speculum-fixture.mjs';
import {meshPoints,triangles,nearestSurface,sampledIndices,influence,phaseTime,lowFootTravel} from './lib/speculum-measure.mjs';
const $=id=>document.getElementById(id);
const status=(msg,err=false)=>{$('status').textContent=msg;$('status').dataset.error=err;};
const guard=fn=>async()=>{try{await fn();}catch(e){status(e.message,true);console.error(e);}};
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;$('canvas').append(renderer.domElement);
const camera=new T.PerspectiveCamera(36,1,.005,100);
camera.position.set(3,1.5,4);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.9,0);controls.update();
const loader=createGLBLoader(renderer);
let manifest,adapters,actors=[],phase=0,playing=false,busy=false,measurements={},last=performance.now(),pending=true,currentClip='';
const cache=new Map();
async function resource(id){
 if(!cache.has(id)){
  const model=manifest.models.find(m=>m.id===id);
  const r=await fetch('./speculum-assets/'+id+'.glb');if(!r.ok)throw Error('GLB refusé ou absent : '+id+' · '+((await r.json().catch(()=>({}))).error??r.status));
  const buffer=await r.arrayBuffer(),bytes=new Uint8Array(buffer);if(bytes.length!==model.bytes)throw Error('Taille GLB incorrecte : '+id);readGLB(bytes);
  if(await digest(bytes)!==model.sha256)throw Error('SHA-256 incorrect : '+id);
  cache.set(id,buffer);
 }return loader.parseAsync(cache.get(id).slice(0),'');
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
async function actor(sex,mode,library,bankMode){
 const id='humans-superhero-'+sex+'-fullbody',model=manifest.models.find(m=>m.id===id);
 const glb=await resource(id),root=glb.scene,scene=createScene(),before=new Set(),bankModel=manifest.models.find(m=>m.id==='animations-ual1-standard');
 const bank=bankMode==='native'?adapters.morphologyBank(glb,library,model,bankModel):library.animations;const authoredHeight=new T.Box3().setFromObject(root).getSize(new T.Vector3()).y;if(!Number.isFinite(authoredHeight)||authoredHeight<=0)throw Error('Échelle GLB non mesurable : '+id);
 const originalMaterials=new Map(),materials=new Set();root.traverse(o=>{if(o.geometry)before.add(o.geometry);if(o.isSkinnedMesh&&!Array.isArray(o.material)){const original=o.material.clone();originalMaterials.set(o,original);materials.add(original);}});
 if(mode!=='source'&&!adapters.fitGarmentShells(root,model).length)throw Error('Coques incompatibles avec '+id);
 if(mode==='layers'&&!adapters.prepareGarmentLayer(root,model))throw Error('Surcouche incompatible avec '+id);
 const after=new Set();root.traverse(o=>{if(o.geometry)after.add(o.geometry);});
 const replaced=[...before].filter(g=>!after.has(g));
 scene.add(root);const nominal={species:'human',sex:sex==='female'?'F':'M',age:18,id:'speculum-neutral'},nominalHeight=adapters.humanHeight(nominal)/adapters.statureFactor(nominal);
 const normalized=$('game-scale').checked;if(normalized)adapters.fitModel(root,nominalHeight);else root.position.y-=new T.Box3().setFromObject(root).min.y;
 root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root);const displayHeight=box.getSize(new T.Vector3()).y;if(normalized&&Math.abs(displayHeight-nominalHeight)>1e-5||Math.abs(box.min.y)>1e-5)throw Error('Échelle/sol incompatible : '+id);
 const meshes=[],bones=[];root.traverse(o=>{if(o.isSkinnedMesh){const adapted=o.material;materials.add(adapted);meshes.push({mesh:o,slot:adapters.materialSlot(adapted.name)||'other',adapted,original:originalMaterials.get(o)??null});o.frustumCulled=false;}if(o.isBone)bones.push(o);});
 const skeleton=new T.SkeletonHelper(root);skeleton.visible=false;scene.add(skeleton);
 const marks=new T.Group();scene.add(marks);
 return completeActor({scene,root,meshes,bones,skeleton,marks,mixer:new T.AnimationMixer(root),clips:adapters.compatibleClips(root,[...glb.animations,...bank]),id,model,mode,bankMode,replaced,materials,fixture:false,neutralAnatomy:readAnatomy(root),skinAudit:auditSkin(root),scale:{verifiedSha256:model.sha256,verifiedBytes:model.bytes,authoredHeightM:authoredHeight,nominalGameHeightM:nominalHeight,displayHeightM:displayHeight,fitMode:normalized?'Origins fitModel · adulte nominal':'GLB source',rootScale:root.scale.toArray(),floorAligned:true,floorY:box.min.y}});
}
function completeActor(a){
 const axes=new T.AxesHelper(.13);axes.visible=false;axes.material.depthTest=false;axes.renderOrder=10;a.scene.add(axes);
 const balance=new T.Group();balance.visible=false;a.scene.add(balance);
 const marker=new T.Mesh(new T.SphereGeometry(.025,12,8),new T.MeshBasicMaterial({color:0x9be37d,depthTest:false}));balance.add(marker);
 const line=new T.Line(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(6),3)),new T.LineBasicMaterial({color:0x9be37d,depthTest:false}));balance.add(line);
 const hull=new T.LineLoop(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(24),3)),new T.LineBasicMaterial({color:0x5bddff,depthTest:false}));balance.add(hull);
 a.diagnostics={axes,balance,marker,line,hull};a.landmarks=new Map();
 if(adapters?.createBodyProxy&&adapters?.estimateBalance){
  const body=adapters.createBodyProxy(a.root),legs=adapters.rigChains(a.root,['thigh_','calf_','foot_']),scale=a.root.getWorldScale(new T.Vector3()).y;
  const feet=legs.map(c=>c[2]).filter(Boolean).map(bone=>({bone,rest:bone.getWorldPosition(new T.Vector3()).y/scale}));
  if(body&&feet.length===2&&Number.isFinite(scale)&&scale>0)a.balanceRig={body,rig:{legs},feet,scale};
 }
 return a;
}
async function ensureAdapters(required=true){
 try{
  if(!manifest){const r=await fetch('./speculum-manifest.json');if(!r.ok)throw Error('Démarrer avec OFFICINA_ORIGINS=/chemin/arkhe-origins npm start');manifest=await r.json();}
  if(!adapters)adapters=Object.assign({},...(await Promise.all(['organism-rig','garment-presentation','humanitas','contact-presentation','balance-presentation','ual-morphology-presentation'].map(n=>import('./speculum-adapters/'+n+'.js')))));
  return true;
 }catch(e){if(required)throw e;return false;}
}
function makeFixture(sex){
 const {root,clips,id}=syntheticComparison(sex),scene=createScene(),bones=[];scene.add(root);root.traverse(o=>{if(o.isBone)bones.push(o);});
 const skeleton=new T.SkeletonHelper(root),marks=new T.Group();skeleton.visible=false;scene.add(skeleton,marks);
 return completeActor({scene,root,meshes:[],bones,skeleton,marks,mixer:new T.AnimationMixer(root),clips,id,mode:'fixture',replaced:[],fixture:true,scale:{verifiedSha256:null,authoredHeightM:null,rootScale:root.scale.toArray(),floorAligned:true}});
}
function readyControls(){
 const ready=actors.length===2;
 for(const id of ['clip','play','prev','next','phase','bone','axes','balance','step-align','weights','distance','motion','anatomy','frame','capture','report'])$(id).disabled=!ready;
 if(ready){$('weights').disabled=actors.some(a=>a.fixture);$('anatomy').disabled=actors.some(a=>a.fixture);$('distance').disabled=actors.some(a=>a.fixture);$('balance').disabled=!actors.some(a=>a.balanceRig);}
}
function installPair(next,pair,clips){
 for(const a of actors)dispose(a);actors=next;measurements={};
 options($('clip'),clips);$('clip').value=clips.includes('Walk_Loop')?'Walk_Loop':clips[0];
 options($('bone'),[...new Set(actors.flatMap(a=>a.bones.map(b=>b.name)))]);$('bone').value=actors[0].bones.some(b=>b.name==='foot_l')?'foot_l':$('bone').value;
 actors.forEach((a,i)=>$('head'+i).textContent=(pair[i]==='female'?'Femme':'Homme')+' · '+(a.fixture?'SYNTHÉTIQUE':a.mode==='layers'?'STRATA · veste':a.mode==='shell'?'Coques Origins':'Source'));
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
 const library=await resource('animations-ual1-standard');
 const pair=$('pair').value==='sex'?['female','male']:[$('pair').value,$('pair').value];
 try{
  for(const [i,mode] of [$('leftMode').value,$('rightMode').value].entries())next.push(await actor(pair[i],mode,library,[$('leftBank').value,$('rightBank').value][i]));
 }finally{const gs=new Set(),ms=new Set();library.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);o.skeleton?.dispose();});for(const g of gs)g.dispose();for(const m of ms){for(const v of Object.values(m))if(v?.isTexture){v.dispose();v.source?.data?.close?.();}m.dispose();}}
 const clips=[...new Set(next[0].clips.map(clipKey).filter(n=>next[1].clips.some(c=>clipKey(c)===n)))];if(!clips.length)throw Error('Aucun clip commun');
 installPair(next,pair,clips);status('Origins '+manifest.version+' · trois GLB vérifiés (taille/SHA) · '+($('game-scale').checked?'échelle nominale du jeu':'échelle source')+' · aucune simulation du monde.');
 }catch(e){for(const a of next)if(!actors.includes(a))dispose(a);throw e;}finally{busy=false;$('load').disabled=false;$('fixture').disabled=false;readyControls();}
}
function selectClip(){if(!actors.length)return;$('step-align').checked=false;currentClip=$('clip').value;for(const a of actors){a.mixer.stopAllAction();a.clip=a.clips.find(c=>clipKey(c)===currentClip);a.action=a.mixer.clipAction(a.clip);a.action.setLoop(T.LoopOnce,1);a.action.clampWhenFinished=true;a.action.play();}seek(0);}
function rawPose(a,p){a.action.reset().play();a.mixer.setTime(phaseTime(p,a.clip.duration));a.root.updateMatrixWorld(true);}
function actorPhase(a,p){return $('step-align').checked?stepPhase(p,a.landmarks.get(currentClip)):p;}
function pose(p){for(const a of actors){a.phase=actorPhase(a,p);rawPose(a,a.phase);}}
function alignSteps(){
 pause();if(!$('step-align').checked){seek(phase);return;}
 for(const a of actors){
  if(!a.landmarks.has(currentClip)){
   const left=a.bones.find(b=>b.name==='foot_l'),right=a.bones.find(b=>b.name==='foot_r'),samples=[];
   if(left&&right)for(let i=0;i<60;i++){rawPose(a,i/60);samples.push({phase:i/60,left:left.getWorldPosition(new T.Vector3()).toArray(),right:right.getWorldPosition(new T.Vector3()).toArray()});}
   a.landmarks.set(currentClip,stepLandmarks(samples));
  }
 }
 if(actors.some(a=>!a.landmarks.get(currentClip))){$('step-align').checked=false;seek(phase);status('Repères de pas fiables absents de ce clip : phase normalisée conservée.',true);return;}
 seek(phase);status('Repères de pas visuels synchronisés · aucune mesure de contact physique.');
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
   balance=balanceReading(adapters.estimateBalance(body,rig,feet,()=>0,scale),a.root.position.toArray());
  }
  d.balance.visible=!!balance;
  if(balance){d.marker.position.fromArray(balance.centerM);writePoints(d.line.geometry,[balance.centerM,balance.projectionM]);d.hull.visible=balance.hullM.length>=3;writePoints(d.hull.geometry,balance.hullM.map(p=>[p[0],.003,p[2]]));}
  rows.push({id:a.id,fixture:a.fixture,clipPhase:a.phase,timeS:a.phase*a.clip.duration,landmarks:$('step-align').checked?a.landmarks.get(currentClip):null,scale:a.scale,bone:showAxes?reading:null,balance,layers:layerReadings(a)});
 }
 if(!playing||performance.now()-inspectionAt>=100){inspectionAt=performance.now();$('inspection').textContent=actors.length?JSON.stringify(rows,null,2):'Aucun modèle chargé.';}pending=true;return rows;
}
function clear(){for(const a of actors)for(const o of [...a.marks.children]){o.geometry.dispose();o.material.dispose();o.removeFromParent();}pending=true;}
function seek(p){phase=T.MathUtils.clamp(p,0,1);clear();pose(phase);$('phase').value=phase;$('time').textContent=(phase*100).toFixed(1)+' % · '+actors.map((a,i)=>(i?'D ':'G ')+(a.phase*a.clip.duration).toFixed(3)+' s').join(' / ');updateInspection();pending=true;}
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
function snapshot(){return {origins:manifest?.version,origin:manifest?.origin,assets:actors.some(a=>a.fixture)?[]:manifest?.models,fixture:actors.some(a=>a.fixture),clip:currentClip,phase,phaseMode:$('step-align').checked?'repères visuels':'normalisée',actors:actors.map(a=>({id:a.id,mode:a.mode,bankMode:a.bankMode,actualClip:a.clip.name,naturalitas:a.clip.naturalitas??null,duration:a.clip.duration,clipPhase:a.phase,landmarks:a.landmarks.get(currentClip)??null,scale:a.scale})),comparisonView:comparisonView(),inspection:updateInspection(),camera:{position:camera.position.toArray(),target:controls.target.toArray()},layers:[...document.querySelectorAll('#layers input:checked')].map(e=>e.value),sourceMaterial:$('source-material').checked,skeleton:$('bones').checked,wireframe:$('wire').checked,viewport:{width:renderer.domElement.width,height:renderer.domElement.height},measurements,metrics:latestMetrics};}
let latestMetrics=[];
function render(){const w=$('canvas').clientWidth,h=$('canvas').clientHeight;if(!w||!h)return;if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);camera.aspect=(w/2)/h;camera.updateProjectionMatrix();renderer.setScissorTest(true);
 latestMetrics=actors.map((a,i)=>{const x=Math.floor(w*i/2),width=Math.floor(w*(i+1)/2)-x;renderer.setViewport(x,0,width,h);renderer.setScissor(x,0,width,h);const start=performance.now();renderer.render(a.scene,camera);return {id:a.id,cpuSubmissionMs:+(performance.now()-start).toFixed(2),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls};});renderer.setScissorTest(false);
 $('metrics').textContent=JSON.stringify({views:latestMetrics,sharedRenderer:renderer.info.memory,gpuTimeMs:null,vramBytes:null},null,2);pending=false;}
function tick(now){requestAnimationFrame(tick);if(playing&&actors.length){seek((phase+Math.min(.1,(now-last)/1000)*Number($('speed').value)/actors[0].clip.duration)%1);}last=now;if(pending)render();}
controls.addEventListener('change',()=>pending=true);new ResizeObserver(()=>pending=true).observe($('canvas'));
$('load').onclick=guard(load);$('fixture').onclick=guard(loadFixture);$('step-align').onchange=alignSteps;for(const id of ['axes','balance','bone'])$(id).onchange=updateInspection;for(const id of ['ambient','sun','exposure','tone','camera-lock'])$(id).oninput=applyLighting;$('front').onclick=()=>frame('front');$('side').onclick=()=>frame('side');$('restore-view').onclick=()=> $('view-file').click();$('view-file').onchange=guard(async()=>{const f=$('view-file').files?.[0];$('view-file').value='';if(!f)return;if(f.size>2e6)throw Error('Rapport trop volumineux');const data=JSON.parse(await f.text());restoreComparisonView(data.comparisonView);});$('clip').onchange=()=>{pause();selectClip();};$('phase').oninput=()=>{pause();seek(Number($('phase').value));};$('play').onclick=()=>{if(actors.length){playing=!playing;$('play').textContent=playing?'Pause':'Lecture';}};for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{pause();if(actors.length)seek(phase+d/(30*actors[0].clip.duration));};
for(const el of document.querySelectorAll('#layers input,#bones,#wire,#source-material'))el.onchange=visibility;
$('frame').onclick=()=>frame();$('distance').onclick=guard(distance);$('weights').onclick=guard(weights);$('clear').onclick=clear;$('motion').onclick=guard(motion);$('anatomy').onclick=guard(anatomy);
$('capture').onclick=()=>{pause();render();save('speculum-'+currentClip+'-'+phase.toFixed(3)+'.png',renderer.domElement.toDataURL());};
$('report').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));save('speculum.json',url);setTimeout(()=>URL.revokeObjectURL(url),1000);};
readyControls();applyLighting();requestAnimationFrame(tick);guard(load)();
