import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createGLBLoader} from './lib/glb-view.mjs';
import {digest,readGLB} from './lib/actus.mjs';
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
  const r=await fetch('./speculum-assets/'+id+'.glb');if(!r.ok)throw Error('GLB absent : '+id);
  const buffer=await r.arrayBuffer(),bytes=new Uint8Array(buffer);readGLB(bytes);
  if(await digest(bytes)!==model.sha256)throw Error('SHA-256 incorrect : '+id);
  cache.set(id,buffer);
 }return loader.parseAsync(cache.get(id).slice(0),'');
}
function createScene(){
 const scene=new T.Scene();scene.background=new T.Color(0x26323e);
 scene.add(new T.HemisphereLight(0xe6f1ff,0xa69b85,2.1),new T.GridHelper(6,24,0x6c8894,0x415564));
 const sun=new T.DirectionalLight(0xffeed9,2.4);sun.position.set(4,8,2);scene.add(sun);return scene;
}
function dispose(a){
 a.mixer.stopAllAction();a.mixer.uncacheRoot(a.root);
 const geoms=new Set(),mats=new Set(),tex=new Set(),skins=new Set();
 a.scene.traverse(o=>{if(o.geometry)geoms.add(o.geometry);if(o.skeleton)skins.add(o.skeleton);for(const m of [o.material].flat().filter(Boolean)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}});
 for(const g of geoms)g.dispose();for(const m of mats)m.dispose();for(const t of tex){t.dispose();t.source?.data?.close?.();}for(const s of skins)s.dispose();for(const g of a.replaced)g.dispose();
}
async function actor(sex,mode,library){
 const id='humans-superhero-'+sex+'-fullbody',model=manifest.models.find(m=>m.id===id);
 const glb=await resource(id),root=glb.scene,scene=createScene(),before=new Set();
 root.traverse(o=>{if(o.geometry)before.add(o.geometry);});
 if(mode==='shell'&&!adapters.fitGarmentShells(root,model).length)throw Error('Coques incompatibles avec '+id);
 const after=new Set();root.traverse(o=>{if(o.geometry)after.add(o.geometry);});
 const replaced=[...before].filter(g=>!after.has(g));
 scene.add(root);const box=new T.Box3().setFromObject(root);root.position.y-=box.min.y;root.updateMatrixWorld(true);
 const meshes=[],bones=[];root.traverse(o=>{if(o.isSkinnedMesh){meshes.push({mesh:o,slot:adapters.materialSlot(o.material.name)||'other'});o.frustumCulled=false;}if(o.isBone)bones.push(o);});
 const skeleton=new T.SkeletonHelper(root);skeleton.visible=false;scene.add(skeleton);
 const marks=new T.Group();scene.add(marks);
 return {scene,root,meshes,bones,skeleton,marks,mixer:new T.AnimationMixer(root),clips:adapters.compatibleClips(root,[...glb.animations,...library]),id,model,mode,replaced};
}
function options(el,values){const old=el.value;el.replaceChildren(...values.map(v=>new Option(v,v)));if(values.includes(old))el.value=old;}
async function load(){
 if(busy)return;busy=true;playing=false;$('play').textContent='Lecture';$('load').disabled=true;status('Chargement et contrôle des empreintes…');
 const next=[];
 try{
 if(!manifest){const r=await fetch('./speculum-manifest.json');if(!r.ok)throw Error('Démarrer avec OFFICINA_ORIGINS=/chemin/arkhe-origins npm start');manifest=await r.json();adapters=Object.assign({},...(await Promise.all(['organism-rig','garment-presentation','humanitas'].map(n=>import('./speculum-adapters/'+n+'.js')))));}
 const library=await resource('animations-ual1-standard');
 const pair=$('pair').value==='sex'?['female','male']:[$('pair').value,$('pair').value];
 try{
  for(const [i,mode] of [$('leftMode').value,$('rightMode').value].entries())next.push(await actor(pair[i],mode,library.animations));
 }finally{const gs=new Set(),ms=new Set();library.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);o.skeleton?.dispose();});for(const g of gs)g.dispose();for(const m of ms){for(const v of Object.values(m))if(v?.isTexture){v.dispose();v.source?.data?.close?.();}m.dispose();}}
 const clips=next[0].clips.map(c=>c.name).filter(n=>next[1].clips.some(c=>c.name===n));if(!clips.length)throw Error('Aucun clip commun');
 for(const a of actors)dispose(a);actors=next;measurements={};
 options($('clip'),clips);$('clip').value=clips.includes('Walk_Loop')?'Walk_Loop':clips[0];
 options($('bone'),[...new Set(actors.flatMap(a=>a.bones.map(b=>b.name)))]);
 actors.forEach((a,i)=>$('head'+i).textContent=(pair[i]==='female'?'Femme':'Homme')+' · '+(a.mode==='shell'?'Coques Origins':'Source'));
 selectClip();visibility();frame();status('Origins '+manifest.version+' · trois GLB vérifiés · aucune simulation du monde.');
 }catch(e){for(const a of next)if(!actors.includes(a))dispose(a);throw e;}finally{busy=false;$('load').disabled=false;}
}
function selectClip(){currentClip=$('clip').value;for(const a of actors){a.mixer.stopAllAction();a.clip=a.clips.find(c=>c.name===currentClip);a.action=a.mixer.clipAction(a.clip);a.action.setLoop(T.LoopOnce,1);a.action.clampWhenFinished=true;a.action.play();}seek(0);}
function pose(p){for(const a of actors){a.action.reset().play();a.mixer.setTime(phaseTime(p,a.clip.duration));a.root.updateMatrixWorld(true);}}
function clear(){for(const a of actors)for(const o of [...a.marks.children]){o.geometry.dispose();o.material.dispose();o.removeFromParent();}pending=true;}
function seek(p){phase=T.MathUtils.clamp(p,0,1);clear();pose(phase);$('phase').value=phase;$('time').textContent=(phase*100).toFixed(1)+' % · '+(phase*(actors[0]?.clip?.duration??0)).toFixed(3)+' s (gauche)';pending=true;}
function visibility(){const slots=new Set([...document.querySelectorAll('#layers input:checked')].map(e=>e.value));for(const a of actors){a.skeleton.visible=$('bones').checked;for(const {mesh,slot} of a.meshes){mesh.visible=slots.has(slot);mesh.material.wireframe=$('wire').checked;}}pending=true;}
function frame(){if(!actors.length)return;const box=new T.Box3();for(const a of actors)box.union(new T.Box3().setFromObject(a.root));const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());controls.target.copy(center);camera.position.copy(center).add(new T.Vector3(0,size.y*.15,Math.max(size.y,size.x/Math.max(.15,$('canvas').clientWidth/2/Math.max(1,$('canvas').clientHeight)))*1.85));controls.update();pending=true;}
function points(a,positions,colors){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));a.marks.add(new T.Points(g,new T.PointsMaterial({size:.012,vertexColors:true,depthTest:false})));pending=true;}
function display(key,value){measurements[key]={clip:currentClip,phase,value};$('result').textContent=JSON.stringify(value,null,2);}
function pause(){playing=false;$('play').textContent='Lecture';}
function distance(){if(!actors.length)throw Error('Charger les personnages.');pause();clear();const values=actors.map(a=>{
 const surface=a.meshes.filter(m=>m.slot==='skin').flatMap(m=>triangles(m.mesh)),positions=[],colors=[];
 const layers=a.meshes.filter(m=>['top','lower','shoes'].includes(m.slot)&&m.mesh.visible).map(({mesh,slot})=>{
  const vertices=meshPoints(mesh),samples=[];for(const i of sampledIndices(mesh)){const p=vertices[i],hit=nearestSurface(p,surface);if(!hit)continue;samples.push({vertex:i,...hit});positions.push(...p.toArray());colors.push(...new T.Color(hit.signed<-.001?0xf16a7b:hit.distance<.01?0xf3cb5b:0x72d9c0).toArray());}
  return {slot,count:samples.length,minimum:samples.length?Math.min(...samples.map(s=>s.distance)):null,opposed:samples.filter(s=>s.signed<-.001).length,samples};
 });points(a,positions,colors);return {id:a.id,mode:a.mode,layers};
 });measurements.distance={clip:currentClip,phase,value:values};$('result').textContent=JSON.stringify(values.map(a=>({...a,layers:a.layers.map(({samples,...l})=>l)})),null,2);}
function weights(){if(!actors.length)throw Error('Charger les personnages.');pause();clear();const bone=$('bone').value;const values=actors.map(a=>{let count=0,max=0;const pos=[],colors=[];for(const {mesh} of a.meshes){if(!mesh.visible)continue;const i=mesh.skeleton.bones.findIndex(b=>b.name===bone);if(i<0)continue;const p=meshPoints(mesh);for(const v of sampledIndices(mesh,1200)){const w=influence(mesh,v,i);if(w<=0)continue;count++;max=Math.max(max,w);pos.push(...p[v].toArray());colors.push(w,.2,1-w);}}points(a,pos,colors);return {id:a.id,bone,count,max};});display('weights',values);}
function motion(){if(!actors.length)throw Error('Charger les personnages.');pause();clear();const traces=actors.map(a=>({id:a.id,bones:a.bones.filter(b=>/foot|toe|hip|pelvis|shoulder|upperarm/i.test(b.name)).map(b=>({name:b.name,points:[],rotations:[]}))}));
 for(let i=0;i<=30;i++){pose(i/30);actors.forEach((a,k)=>traces[k].bones.forEach(t=>{const b=a.bones.find(b=>b.name===t.name);t.points.push(b.getWorldPosition(new T.Vector3()).toArray());t.rotations.push(b.getWorldQuaternion(new T.Quaternion()).toArray());}));}pose(phase);
 traces.forEach((t,k)=>{for(const b of t.bones.filter(b=>/foot|toe/i.test(b.name))){b.lowFootTravel=lowFootTravel(b.points);const g=new T.BufferGeometry().setFromPoints(b.points.map(p=>new T.Vector3(...p)));actors[k].marks.add(new T.Line(g,new T.LineBasicMaterial({color:0x72d9c0,depthTest:false})));}});pending=true;measurements.motion={clip:currentClip,value:traces};$('result').textContent=JSON.stringify(traces.map(t=>({id:t.id,bones:t.bones.map(b=>({name:b.name,samples:b.points.length,lowFootTravel:b.lowFootTravel}))})),null,2);}
function save(name,url){const a=document.createElement('a');a.href=url;a.download=name;a.click();}
function snapshot(){return {origins:manifest?.version,assets:manifest?.models,clip:currentClip,phase,actors:actors.map(a=>({id:a.id,mode:a.mode,duration:a.clip.duration})),camera:{position:camera.position.toArray(),target:controls.target.toArray()},layers:[...document.querySelectorAll('#layers input:checked')].map(e=>e.value),skeleton:$('bones').checked,wireframe:$('wire').checked,viewport:{width:renderer.domElement.width,height:renderer.domElement.height},measurements,metrics:latestMetrics};}
let latestMetrics=[];
function render(){const w=$('canvas').clientWidth,h=$('canvas').clientHeight;if(!w||!h)return;if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);camera.aspect=(w/2)/h;camera.updateProjectionMatrix();renderer.setScissorTest(true);
 latestMetrics=actors.map((a,i)=>{const x=Math.floor(w*i/2),width=Math.floor(w*(i+1)/2)-x;renderer.setViewport(x,0,width,h);renderer.setScissor(x,0,width,h);const start=performance.now();renderer.render(a.scene,camera);return {id:a.id,cpuSubmissionMs:+(performance.now()-start).toFixed(2),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls};});renderer.setScissorTest(false);
 $('metrics').textContent=JSON.stringify({views:latestMetrics,sharedRenderer:renderer.info.memory,gpuTimeMs:null,vramBytes:null},null,2);pending=false;}
function tick(now){requestAnimationFrame(tick);if(playing&&actors.length){seek((phase+Math.min(.1,(now-last)/1000)*Number($('speed').value)/actors[0].clip.duration)%1);}last=now;if(pending)render();}
controls.addEventListener('change',()=>pending=true);new ResizeObserver(()=>pending=true).observe($('canvas'));
$('load').onclick=guard(load);$('clip').onchange=()=>{pause();selectClip();};$('phase').oninput=()=>{pause();seek(Number($('phase').value));};$('play').onclick=()=>{if(actors.length){playing=!playing;$('play').textContent=playing?'Pause':'Lecture';}};for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{pause();if(actors.length)seek(phase+d/(30*actors[0].clip.duration));};
for(const el of document.querySelectorAll('#layers input,#bones,#wire'))el.onchange=visibility;
$('frame').onclick=frame;$('distance').onclick=guard(distance);$('weights').onclick=guard(weights);$('clear').onclick=clear;$('motion').onclick=guard(motion);
$('capture').onclick=()=>{pause();render();save('speculum-'+currentClip+'-'+phase.toFixed(3)+'.png',renderer.domElement.toDataURL());};
$('report').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));save('speculum.json',url);setTimeout(()=>URL.revokeObjectURL(url),1000);};
requestAnimationFrame(tick);guard(load)();
