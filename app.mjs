import {gaitLoop,syncStride,isGait} from "./lib/gait-loop.mjs";
import {dress,keyFor,recipe as clothingRecipe,originAdapter} from './lib/vestiarium.mjs'
import {defaultsFor} from './lib/operatio.mjs'
import {suggest} from './lib/naturalitas.mjs'
import {arrangeBucket} from './lib/contactus-motion.mjs'
import {editor} from './lib/corpus-editor.mjs'
import {monitor} from './lib/corpus-session.mjs'
import {dependencies,rigId,attach,spawnNear,placeActor} from './lib/autonomia.mjs'
import {workshop} from './lib/autonomia-ui.mjs'
import {base as registry} from './glb-index.js'
import {panel} from './registrum.js'
import * as meter from './glb-meter.js'
const byHash=new Map(registry.map(m=>[m.sha256,m]))
const assetKey=o=>byHash.get(assets.get(o?.asset)?.sha256)?.id

import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createGLBLoader} from './lib/glb-view.mjs';
import {rotation, snapshot, pose} from './lib/poses.mjs';
import {MAX_ASSET,MAX_SCENE,TYPES,MODES,readGLB,digest,validateActus,readBundle} from './lib/actus.mjs';
import {makeRunner,makeSchedule} from './lib/scenarios.mjs';
import {ACTIONS,PROFILES,PROFILES_LABEL,createAction,pruneInteractionLinks} from './lib/interactions.mjs';
import {createPlay} from './play.mjs';
import {ORIGINS_ACTIONS} from './lib/origins-actions.mjs';

const $=id=>document.getElementById(id);
const uid=()=>crypto.randomUUID();
const v=a=>new T.Vector3(...a);
const status=(message,error=false)=>{ $('status').textContent=message;$('status').dataset.error=error; };
const report=x=>JSON.stringify(x,null,2);
const guard=fn=>async(...args)=>{try{await fn(...args);}catch(e){status(e.message,true);}};

const scene=new T.Scene();
scene.background=new T.Color(0x24313a);
const camera=new T.PerspectiveCamera(45,1,.02,5000);
camera.position.set(5,3.8,6);
let renderer;
try {renderer=new T.WebGLRenderer({antialias:true});}
catch(error){status('WebGL indisponible : '+error.message,true);throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
$('view').append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.y=.55;
controls.update();
scene.add(new T.GridHelper(40,40,0x709a98,0x3f5158),new T.HemisphereLight(0xdce9ff,0xa69b85,2.1));
const sun=new T.DirectionalLight(0xffeed9,2.4);
sun.position.set(4,8,2);
scene.add(sun);
const overlay=new T.Group();
scene.add(overlay);

let assets=new Map(), objects=[], scenarios=[], selected=null, playback=null, loadBusy=false, picking=false, lastReport=[];
const entries=new Map();
const loader=createGLBLoader(renderer);
const current=()=>objects.find(o=>o.id===selected);
const defaults=(name,primitive='box')=>({id:uid(),name,primitive,asset:null,position:[0,0,0],rotation:[0,0,0],scale:1,massKg:10,friction:.5,collider:primitive,size:[1,1,1],center:[0,.5,0],anchors:[]});
function clearHelpers(group){
  for(const item of [...group.children]){
    item.traverse(x=>{x.geometry?.dispose();x.material?.dispose();});
    item.removeFromParent();
  }
}
function disposeModel(root) {
  const materials=new Set(), geometries=new Set(), textures=new Set();
  root.traverse(n=>{
    if(n.geometry)geometries.add(n.geometry);
    for(const m of (Array.isArray(n.material)?n.material:[n.material]))if(m)materials.add(m);
    n.skeleton?.dispose();
  });
  for(const m of materials){for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();}
  for(const g of geometries)g.dispose();
  for(const t of textures){t.dispose();t.source?.data?.close?.();}
}
function transform(o,group){
  group.position.fromArray(o.position);
  group.rotation.copy(rotation(o));
  group.scale.setScalar(o.scale);
  group.updateMatrixWorld(true);
}
function helpers(o,e){
  clearHelpers(e.layers);
  if(o.collider!=='none'&&$('colliders').checked){
    const geometry=o.collider==='sphere'?new T.SphereGeometry(Math.min(...o.size)/2,16,10):new T.BoxGeometry(...o.size);
    const lines=new T.LineSegments(new T.EdgesGeometry(geometry),new T.LineBasicMaterial({color:o.id===selected?0xf9cd7d:0x84e7bf}));
    geometry.dispose();lines.position.fromArray(o.center);e.layers.add(lines);
  }
  if($('anchors').checked)for(const a of o.anchors){
    const dot=new T.Mesh(new T.SphereGeometry(.055/o.scale,10,8),new T.MeshBasicMaterial({color:0xffad6a}));
    dot.position.fromArray(a.position);e.layers.add(dot);
  }
  e.mesh.visible=$('meshes').checked;
  if(e.bones)e.bones.visible=$('bones').checked;
}
function makeMannequin(){
  const group=new T.Group();
  const part=(x,y,z,w,h,d,color)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    mesh.position.set(x,y,z);group.add(mesh);
  };
  part(0,.37,0,.49,.25,.58,0xdfb394);
  part(0,.08,0,.61,.34,.65,0x378c87);
  for(const sign of [-1,1]){
    part(sign*.405,.075,0,.18,.35,.42,0x378c87);
    part(sign*.17,-.295,0,.23,.41,.42,0x394659);
    part(sign*.17,-.46,.16,.24,.08,.54,0x222b37);
  }
  part(0,.385,.30,.255,.045,.02,0x263e47);
  return group;
}
function mount(o,glb=null){
  const mesh=glb?.scene??(o.actor?makeMannequin():new T.Mesh(
    o.primitive==='sphere'?new T.SphereGeometry(.5,24,16):new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({color:o.primitive==='sphere'?0xe2a05d:0x719f9d,roughness:.65})));
  if(!glb){mesh.position.fromArray(o.center);mesh.scale.fromArray(o.size);}
  const group=new T.Group(), layers=new T.Group();
  group.add(mesh,layers);scene.add(group);transform(o,group);
  let skeleton=false;
  mesh.traverse(n=>{if(n.isBone)skeleton=true;});
  const bones=skeleton?new T.SkeletonHelper(mesh):null;
  if(bones){bones.frustumCulled=false;scene.add(bones);}
  const entry={group,layers,mesh,bones,clips:glb?.animations??[],mixer:null};
  if(glb&&assetKey(o))meter.loaded(assetKey(o),glb)
  entries.set(o.id,entry);helpers(o,entry);
}
function remove(o){
  const e=entries.get(o.id);
  e.mixer?.stopAllAction();e.mixer?.uncacheRoot(e.mesh);
  clearHelpers(e.layers);e.wardrobe?.dispose();disposeModel(e.mesh);e.bones?.dispose();
  e.bones?.removeFromParent();e.group.removeFromParent();entries.delete(o.id);
  objects=objects.filter(x=>x!==o);
  pruneInteractionLinks(objects,o.id);
  scenarios=scenarios.filter(s=>s.a!==o.id&&s.b!==o.id);
  if(o.asset&&!objects.some(x=>x.asset===o.asset))assets.delete(o.asset);
}
function parse(bytes){return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');}
function frame(){
  const bounds=new T.Box3();
  for(const e of entries.values())bounds.expandByObject(e.mesh);
  if(bounds.isEmpty())return;
  const center=bounds.getCenter(new T.Vector3());
  const distance=Math.max(2,bounds.getSize(new T.Vector3()).length()*1.25);
  camera.position.copy(center).add(new T.Vector3(.65,.47,.8).normalize().multiplyScalar(distance));
  controls.target.copy(center);controls.update();
}
function reset(){
  playback=null;clearHelpers(overlay);
  for(const o of objects)transform(o,entries.get(o.id).group);
}
function select(id){play.stop();reset();selected=id;refresh();}
function field(parent,name,value,options={}){
  const label=document.createElement('label'), title=document.createElement('span');
  title.textContent=name;label.append(title);
  const el=document.createElement(options.choices?'select':'input');el.setAttribute('aria-label',name);
  if(options.choices){
    for(const [key,text] of options.choices)el.add(new Option(text,key));
  }else if(typeof value==='number'){
    el.type='number';el.step='any';if(options.min!==undefined)el.min=options.min;if(options.max!==undefined)el.max=options.max;
  }
  el.value=value;label.append(el);parent.append(label);
  if(options.change)el.addEventListener('change',guard(()=>{
    const next=typeof value==='number'?el.valueAsNumber:el.value;
    if(!el.checkValidity()||typeof next==='number'&&!Number.isFinite(next)){el.value=value;throw Error('Valeur invalide : '+name);}
    options.change(next);
  }));
  return el;
}
function button(parent,label,fn){
  const el=document.createElement('button');el.textContent=label;el.onclick=guard(fn);parent.append(el);return el;
}
function vectorFields(parent,name,value,change){
  const group=document.createElement('fieldset'),title=document.createElement('legend');title.textContent=name;group.append(title);parent.append(group);
  return value.map((n,i)=>field(group,'XYZ'[i],n,{change:change?x=>{const next=[...value];next[i]=x;change(next);}:null}));
}
function draft(){return {schema:'actus/1',assets:[...assets.values()].map(({data,...a})=>a),objects,scenarios};}
function amend(o,key,val){
  play.stop();reset();const old=o[key];o[key]=val;
  try{validateActus(draft());}catch(e){o[key]=old;refresh();throw e;}
  const entry=entries.get(o.id);transform(o,entry.group);
  if(!o.asset){entry.mesh.position.fromArray(o.center);entry.mesh.scale.fromArray(o.size);}
  refresh();
}
function refreshInspector(){
  $('editor').replaceChildren();$('anchorEditor').replaceChildren();$('detail').replaceChildren();
  const o=current();if(!o){$('editor').textContent='Sélectionnez un objet.';return;}
  const e=entries.get(o.id);
  field($('editor'),'Nom',o.name,{change:n=>amend(o,'name',n)});
  vectorFields($('editor'),'Position · m',o.position,n=>amend(o,'position',n));
  vectorFields($('editor'),'Rotation · °',o.rotation,n=>amend(o,'rotation',n));
  for(const [label,key] of [['Échelle','scale'],['Masse · kg','massKg'],['Frottement','friction']])field($('editor'),label,o[key],{change:n=>amend(o,key,n)});
  field($('editor'),'Collider',o.collider,{choices:[['none','Aucun'],['box','Boîte'],['sphere','Sphère inscrite']],change:n=>amend(o,'collider',n)});
  vectorFields($('editor'),'Dimensions du collider · m',o.size,n=>amend(o,'size',n));
  vectorFields($('editor'),'Centre / masse déclarée · m',o.center,n=>amend(o,'center',n));
  if(!o.actor){
    field($('editor'),'OPERATIO',o.operation?.role??'auto',{choices:[['auto','Automatique'],['source','Réserve'],['receiver','Récipient'],['bucket','Seau'],['shovel','Pelle']],change:r=>amend(o,'operation',r==='auto'?null:defaultsFor(r))})
    if(o.operation){
      const cfg=o.operation
      for(const [key,label,min,max] of [['capacityL','Capacité · L',.1,100],...(cfg.role==='shovel'?[['scoopG','Prélèvement · g',10,5000]]:[['waterL','Eau initiale · L',0,cfg.capacityL],['radius','Rayon ouverture · m',.025,1]])]){
        field($('editor'),label,cfg[key],{min,max,change:v=>amend(o,'operation',{...cfg,[key]:v})})
      }
      const kind=cfg.role==='shovel'?'edge':'opening'
      if(!o.anchors.some(a=>a.kind===kind))button($('editor'),'Placer '+(kind==='edge'?'le tranchant':'l’ouverture'),()=>{
        const position=[...o.center];position[1]+=(kind==='edge'?-.5:.5)*o.size[1]
        amend(o,'anchors',[...o.anchors,{kind,position}]);gizmo.choose(o,o.anchors.length-1)
      })
    }
  }
  button($('editor'),'Retirer de la scène',()=>removeFromScene(o));
  const anchorUI=$('anchorEditor');
  button(anchorUI,'Annuler déplacement',()=>gizmo.undo(true))
  button(anchorUI,'Rétablir',()=>gizmo.undo(false))
  if(o.asset&&!o.actor)button(anchorUI,'Proposer les prises',()=>{
    if(o.anchors.some(a=>a.kind==='grasp'))return status('Retirer les prises existantes pour en proposer de nouvelles.')
    const set=suggest(o,entries.get(o.id),entries.get(objects.find(x=>x.actor)?.id)?.native?.corpus)
    if(!set.length||set.length+o.anchors.length>32)return status('Placer les repères manuellement.')
    amend(o,'anchors',[...o.anchors,...set])
  })
  button(anchorUI,'+ Repère',()=>amend(o,'anchors',[...o.anchors,{kind:'grasp',position:[...o.center]}]));
  o.anchors.forEach((a,i)=>{
    const edit=(key,val)=>amend(o,'anchors',o.anchors.map((p,j)=>i===j?{...p,[key]:val}:p));
    field(anchorUI,'Point '+(i+1),a.kind,{choices:TYPES.map(t=>[t,t]),change:n=>edit('kind',n)});
    button(anchorUI,'Déplacer en 3D · '+(i+1),()=>{picking=false;$('pick').setAttribute('aria-pressed','false');gizmo.choose(o,i)})
    field(anchorUI,'Orientation °',a.yaw??0,{min:-180,max:180,change:n=>edit('yaw',n)})
    if(a.kind==='grasp'||a.kind==='hand'){
      field(anchorUI,'Rotation de paume °',a.roll??0,{min:-75,max:75,change:n=>edit('roll',n)})
      const curl=a.curl??[1,1,1,1,1]
      for(const [j,label] of ['Pouce','Index','Majeur','Annulaire','Auriculaire'].entries())
        field(anchorUI,label+' %',Math.round(curl[j]*100),{min:0,max:100,change:n=>edit('curl',curl.map((v,k)=>k===j?n/100:v))})
    }
    vectorFields(anchorUI,'Coordonnées locales · m',a.position,n=>edit('position',n));
    button(anchorUI,'Retirer le point '+(i+1),()=>amend(o,'anchors',o.anchors.filter((_,j)=>i!==j)));
  });
  let triangles=0,nodes=0,bones=0;const materials=new Set();
  e.mesh.traverse(n=>{nodes++;if(n.isBone)bones++;if(n.isMesh){triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m);}});
  const summary=document.createElement('p');summary.textContent=nodes+' nœuds · '+Math.floor(triangles)+' triangles · '+bones+' os · '+materials.size+' matériaux';
  $('detail').append(summary);
  if(o.asset){const meta=document.createElement('p');meta.textContent=assets.get(o.asset).sha256;$('detail').append(meta);}
  if(e.clips.length)field($('detail'),'Animation',e.clip??'',{choices:[['','Arrêt'],...e.clips.map((c,i)=>[i,c.name||'Clip '+(i+1)])],change:n=>{
    e.mixer??=new T.AnimationMixer(e.mesh);e.mixer.stopAllAction();e.clip=n;if(n!=='')e.mixer.clipAction(gaitLoop(e.clips[Number(n)])).play();
  }});
}
const labels={overlap:'Volumes · intersection',clearance:'Passage / escalier · translation',impact:'Impact de deux sphères',anchor:'Siège / prise / poste · portée',motion:'Porte / fenêtre · pivot',support:'Appui · effort et frottement'};
const recipe={id:uid(),mode:'clearance',a:'',b:'',reach:.65,delta:[0,0,2],angle:90,steps:24,anchorA:0,anchorB:0,gravity:9.81};
function refreshRecipe(){
  const target=$('recipe');target.replaceChildren();$('scenarios').replaceChildren();
  if(!objects.some(o=>o.id===recipe.a))recipe.a=objects[0]?.id??'';
  if(!objects.some(o=>o.id===recipe.b))recipe.b=objects.find(o=>o.id!==recipe.a)?.id??'';
  const controls=[['Mode','mode',Object.entries(labels)],['Objet A','a',objects.map(o=>[o.id,o.name])]];
  if(recipe.mode!=='support')controls.push(['Objet B','b',objects.map(o=>[o.id,o.name])]);
  for(const [name,key,choices] of controls)field(target,name,recipe[key],{choices,change:n=>{reset();recipe[key]=n;refreshRecipe();}});
  const fields={
    clearance:[['Échantillons','steps']],motion:[['Angle · °','angle'],['Index pivot (base 0)','anchorA'],['Échantillons','steps']],
    anchor:[['Index A (base 0)','anchorA'],['Index B (base 0)','anchorB'],['Portée · m','reach']],support:[['Gravité · m/s²','gravity']]
  };
  for(const [name,key] of fields[recipe.mode]??[])field(target,name,recipe[key],{change:n=>{reset();recipe[key]=n;refreshRecipe();}});
  const axisLabel={clearance:'Déplacement · m',impact:'Vitesse initiale de A · m/s',support:'Effort horizontal · N (X/Z)'};
  if(axisLabel[recipe.mode])vectorFields(target,axisLabel[recipe.mode],recipe.delta,n=>{reset();recipe.delta=n;refreshRecipe();});
  for(const s of scenarios){
    const row=document.createElement('div');row.className='row';$('scenarios').append(row);
    button(row,labels[s.mode]+' · '+objects.find(o=>o.id===s.a)?.name,()=>{reset();Object.assign(recipe,structuredClone(s));refreshRecipe();});
    button(row,'Retirer',()=>{scenarios=scenarios.filter(x=>x!==s);refreshRecipe();});
  }
}
function refresh(){
  $('objects').replaceChildren();$('objectsCount').textContent=objects.length;
  for(const o of objects){
    const row=document.createElement('div');row.className='object-row';$('objects').append(row);
    button(row,(o.actor?'Personnage · ':'')+o.name,()=>select(o.id)).setAttribute('aria-pressed',String(o.id===selected));
    const removeButton=button(row,'×',()=>removeFromScene(o));
    removeButton.className='remove-object';removeButton.title='Retirer '+o.name;
    removeButton.setAttribute('aria-label',removeButton.title);
    helpers(o,entries.get(o.id));
  }
  refreshInspector();refreshInteractionEditor();refreshRecipe();
}
function showFrame(item){
  clearHelpers(overlay);
  const {pose:preview,line,arrow}=item.view;
  if(preview){const group=entries.get(preview.id).group;group.position.copy(preview.origin);group.quaternion.copy(preview.q);}
  if(line)overlay.add(new T.Line(new T.BufferGeometry().setFromPoints(line.map(v)),new T.LineBasicMaterial({color:item.ok?0x89e2ae:0xff7d70})));
  if(arrow&&Math.hypot(...arrow[1])>0){
    const dir=v(arrow[1]);overlay.add(new T.ArrowHelper(dir.clone().normalize(),v(arrow[0]),Math.min(3,.25+Math.log1p(dir.length())*.3),0xffbd66));
  }
}
function scenario(){
  const s=structuredClone(recipe);if(s.mode==='support')s.b=null;
  validateActus({...draft(),scenarios:[s]});return s;
}
async function prepare(s){
  if(!Number.isFinite(s.gravity)||s.gravity<0||s.gravity>50)throw Error('Gravité hors domaine : 0 à 50 m/s².');
  const runner=await makeRunner(s,snapshot(objects),{gravity:s.gravity,pose});
  return {runner,schedule:await makeSchedule(runner.count),index:0,receipts:[]};
}
function next(p){
  const event=p.schedule.takeDue(p.index++,1)[0];if(!event)return null;
  const item=p.runner.frame(Number(event.id));p.receipts.push(item);return item;
}
const pause=()=>new Promise(resolve=>requestAnimationFrame(resolve));
async function run(s,show=true){
  reset();
  const p=await prepare(s);playback=p;
  for(let item;playback===p&&(item=next(p));){
    if(show){showFrame(item);$('result').textContent=report(item.report);await pause();}
  }
  if(playback!==p)return null;
  return {scenario:s,passed:p.receipts.every(f=>f.ok),samples:p.receipts.map(f=>({...f.report,ok:f.ok,elapsedMs:f.elapsedMs}))};
}
function download(name,value){
  const url=URL.createObjectURL(new Blob([report(value)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function reportResult(rows){
  lastReport=rows;$('result').textContent=report(rows.map(r=>({scénario:labels[r.scenario.mode],réussi:r.passed,
  échantillons:r.samples.length,échecs:r.samples.filter(f=>!f.ok).length,dernier:r.samples.at(-1),premierRefus:r.samples.find(f=>!f.ok)})));
}
$('run').onclick=guard(async()=>{const r=await run(scenario());if(r)reportResult([r]);});
$('step').onclick=guard(async()=>{
  playback??=await prepare(scenario());const item=next(playback);
  if(!item){status('Fin du scénario.');return;}
  showFrame(item);$('result').textContent=report({ok:item.ok,...item.report});
});
$('reset').onclick=()=>{reset();status('Pose initiale restaurée.');};
$('record').onclick=guard(()=>{const s=scenario();s.id=uid();validateActus({...draft(),scenarios:[...scenarios,s]});scenarios.push(s);refreshRecipe();});
$('all').onclick=guard(async()=>{
  if(!scenarios.length)throw Error('Le recueil est vide.');
  const out=[];
  for(const s of [...scenarios]){try{const r=await run(s,false);if(!r)return;out.push(r);}
    catch(e){out.push({scenario:s,passed:false,samples:[{ok:false,error:e.message}]});}}
  reportResult(out);
});
$('report').onclick=()=>download('officina-rapport.json',lastReport);
$('frame').onclick=frame;
for(const key of ['meshes','colliders','bones','anchors'])$(key).onchange=()=>objects.forEach(o=>helpers(o,entries.get(o.id)));
$('pick').onclick=()=>{gizmo.close();picking=!picking;$('pick').setAttribute('aria-pressed',String(picking));status(picking?'Cliquez sur le maillage de l’objet sélectionné.':'Placement terminé.');};
renderer.domElement.addEventListener('click',guard(event=>{
  const o=current();if(play.state()||!picking||!o)return;
  reset();
  const entry=entries.get(o.id),bounds=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2),camera);
  const hit=ray.intersectObject(entry.mesh,true)[0];if(!hit)return;
  amend(o,'anchors',[...o.anchors,{kind:'grasp',position:entry.group.worldToLocal(hit.point).toArray()}]);
  gizmo.choose(o,o.anchors.length-1)
  picking=false;$('pick').setAttribute('aria-pressed','false');
}));
function addPrimitive(kind){
  if(objects.length>=40)throw Error('40 objets maximum.');
  reset();const o=defaults(kind==='box'?'Boîte':'Sphère',kind);o.position[0]=objects.length*1.1;
  objects.push(o);mount(o);select(o.id);
}
$('box').onclick=guard(()=>addPrimitive('box'));$('sphere').onclick=guard(()=>addPrimitive('sphere'));
$('demo').onclick=guard(()=>{
  if(loadBusy)throw Error('Un import est en cours.');
  if(objects.length&&!confirm('Remplacer la scène ouverte par le recueil d’exemples ?'))return;
  reset();for(const o of [...objects])remove(o);
  const a=defaults('Gabarit du personnage'), b=defaults('Mur'), door=defaults('Porte');
  a.size=[.55,1.7,.45];a.center=[0,.85,0];a.position=[0,0,-1.7];a.anchors=[{kind:'hand',position:[.28,1.12,.1]}];
  b.size=[.35,2.4,1.3];b.center=[0,1.2,0];b.position=[.9,0,0];
  door.size=[.82,2,.07];door.center=[0,1,0];door.anchors=[{kind:'hinge',position:[-.41,0,0]},{kind:'grasp',position:[.32,1.12,-.05]}];
  const c=defaults('Bille A','sphere'), d=defaults('Bille B','sphere');c.position=[2.5,0,0];d.position=[3.5,0,0];
  objects=[a,b,door,c,d];objects.forEach(o=>mount(o));
  const example=(mode,x,y,extra)=>({...recipe,id:uid(),mode,a:x.id,b:y?.id??null,...extra});
  scenarios=[example('clearance',a,b,{delta:[0,0,3.4]}),example('motion',door,b,{angle:100}),example('anchor',a,door,{anchorB:1,reach:.7}),
    example('impact',c,d,{delta:[2,0,0]}),example('support',a,null,{delta:[10,0,0]})];
  Object.assign(recipe,scenarios[0]);select(a.id);frame();status('Cinq scénarios disponibles. Le test de portée inclut un exemple de refus.');
});
async function withImport(callback){
  if(loadBusy)throw Error('Un import est déjà en cours.');
  play.stop();loadBusy=true;try{await callback();}finally{loadBusy=false;}
}
const importFiles=(files,record)=>withImport(async()=>{
  for(const file of files){
    try{
      if(file.size>MAX_ASSET||objects.length>=40||assets.size>=24||
        [...assets.values()].reduce((sum,a)=>sum+a.bytes,0)+file.size>MAX_SCENE)throw Error('Budget d’import dépassé.');
      const data=new Uint8Array(await file.arrayBuffer());readGLB(data);
      const sha256=await digest(data);if(record&&sha256!==record.sha256)throw Error('Empreinte SHA-256 différente')
      const glb=await parse(data);const startGLB=performance.now();glb.scene.updateMatrixWorld(true);
      const bounds=new T.Box3().setFromObject(glb.scene);
      if(bounds.isEmpty()){disposeModel(glb.scene);throw Error('Aucun maillage visible.');}
      const o=defaults(file.name.slice(0,240)),asset={id:uid(),name:o.name,bytes:data.length,sha256,data};
      o.asset=asset.id;o.primitive=null;o.size=bounds.getSize(new T.Vector3()).toArray().map(x=>Math.max(.001,x));
      o.center=bounds.getCenter(new T.Vector3()).toArray();o.position=[objects.length*1.1,-bounds.min.y,0];
      if(record){
       const profile=record.hand?'movable':record.mode==='vehicle'?'vehicle':/bed-twin/.test(record.id)?'bed':/bench|stool/.test(record.id)?'chair':/door-1|window-wide-flat1/.test(record.id)?'door':'scenery'
       o.interactions=PROFILES[profile].map(k=>createAction(k,uid()))
       meter.row(record.id).cpu=+(performance.now()-startGLB).toFixed(3)
      }
      try{validateActus({...draft(),assets:[...draft().assets,asset],objects:[...objects,o]});}catch(e){disposeModel(glb.scene);throw e;}
      assets.set(asset.id,asset);objects.push(o);mount(o,glb);selected=o.id;status(file.name+' importé.');
    }catch(e){if(record)throw e;status(file.name+' · '+e.message,true);}
  }
  reset();refresh();frame();
});
$('add').onclick=()=>$('files').click();
$('files').onchange=guard(async()=>{const files=[...$('files').files];$('files').value='';await importFiles(files);});
for(const event of ['dragover','drop'])window.addEventListener(event,e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});
window.addEventListener('drop',guard(async e=>{if(e.dataTransfer.files.length)await importFiles([...e.dataTransfer.files]);}));
function encode(bytes){
  const pieces=[];for(let i=0;i<bytes.length;i+=16384)pieces.push(String.fromCharCode(...bytes.subarray(i,i+16384)));return btoa(pieces.join(''));
}
function exportActus(){
  const doc=validateActus(draft());
  download('scene.actus.json',{...doc,assets:doc.assets.map(a=>({...a,glb:encode(assets.get(a.id).data)}))});
}
$('save').onclick=guard(exportActus)
$('open').onclick=()=>$('bundle').click();
$('bundle').onchange=guard(async()=>{
  const file=$('bundle').files[0];$('bundle').value='';if(!file)return;
  await withImport(async()=>{
    if(file.size>MAX_SCENE*1.5)throw Error('Scène ACTUS trop volumineuse.');
    if(objects.length&&!confirm('Remplacer la scène ouverte ?'))return;
    const {doc,bytesById}=await readBundle(JSON.parse(await file.text()),s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)));
    const ready=new Map();
    try {for(const o of doc.objects)if(o.asset)ready.set(o.id,await parse(bytesById.get(o.asset)));}
    catch(e){for(const glb of ready.values())disposeModel(glb.scene);throw e;}
    reset();for(const o of [...objects])remove(o);
    assets=new Map(doc.assets.map(({glb,...a})=>[a.id,{...a,data:bytesById.get(a.id)}]));objects=doc.objects;scenarios=doc.scenarios;
    for(const o of objects)mount(o,ready.get(o.id));
    if(scenarios.length)Object.assign(recipe,scenarios[0]);
    select(objects[0]?.id);frame();status('Scène ACTUS restaurée.');
  });
});
new ResizeObserver(()=>{
  const {clientWidth:w,clientHeight:h}=$('view');
  if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
}).observe($('view'));
let prev=0, measuredAt=0, frames=0;
const perf={frames:0,updateMs:0,submitMs:0}
let stageActive=false
renderer.setAnimationLoop(time=>{
  if(stageActive){prev=time;return}
  const dt=Math.min(.05,(time-(prev||time))/1000);prev=time;
  gizmo.draw()
  if(play.paused()){renderer.render(scene,camera);return}
  play.state()?.native?.corpus?.restore()
  const started=performance.now()
  play.tick(dt);
  for(const entry of entries.values())if(entry.mixer){
    const sample=play.state()&&perf.frames%30===0
    const start=sample?performance.now():0
    entry.mixer.update(dt)
    if(sample)entry.mixerMs=performance.now()-start
  }
  if(play.state()&&perf.frames%30===0)meter.request()
  play.syncHand()
  for(const entry of entries.values())if(entry.wardrobe&&entry.mixer&&entry.group.visible)
    entry.wardrobe.tick(dt,entry.native?.motion?.speed??0)
  recording.sample()
  const submit=performance.now()
  meter.draw(scene,camera,()=>renderer.render(scene,camera));
  if(play.state()){perf.frames++;perf.updateMs+=submit-started;perf.submitMs+=performance.now()-submit}
  frames++;
  if(time-measuredAt>=600){
    const info=renderer.info;
    $('metrics').textContent=Math.round(1000*frames/(time-measuredAt))+' i/s · '+info.render.calls+' appels · '+info.render.triangles+' triangles · '+info.memory.textures+' textures';
    measuredAt=time;frames=0;
  }
});
$('recognize').onclick=guard(async()=>{
  const {compareAffordances}=await import('./lib/recognition.mjs');
  $('result').textContent=report(await compareAffordances(objects,selected));
});

function removeFromScene(o){
  play.stop();
  if(loadBusy)throw Error('Attendez la fin de l’import.');
  const dependent=scenarios.filter(s=>s.a===o.id||s.b===o.id).length;
  const links=objects.flatMap(item=>item.interactions??[]).filter(a=>a.target===o.id).length;
  if((dependent||links)&&!confirm('Retirer '+o.name+' ? '+dependent+' scénario(s) seront retirés et '+links+' liaison(s) détachée(s).'))return;
  reset();remove(o);if(selected===o.id)selected=objects[0]?.id??null;refresh();
  status(o.name+' retiré de la scène.');
}

let profileClipboard=null;
function copyProfile(o){
  profileClipboard=structuredClone({source:o.name,actor:!!o.actor,anchors:o.anchors,interactions:o.interactions??[],locomotion:o.locomotion??{}});
  status('Configuration copiée depuis '+o.name+'.');
}
function pasteProfile(o){
  if(!profileClipboard)throw Error('Copiez d’abord la configuration d’un objet.');
  if((o.interactions?.length||o.anchors.length)&&!confirm('Remplacer les interactions et repères de '+o.name+' ?'))return;
  const {actor,anchors,interactions,locomotion}=structuredClone(profileClipboard);
  const next={...o,actor,anchors,locomotion,interactions:interactions.map(a=>({...a,id:uid(),target:''}))};
  // Scenarios refer to anchor indices. Existing tests must be explicitly reassigned.
  const dependent=scenarios.filter(s=>(s.mode==='anchor'&&(s.a===o.id||s.b===o.id))||(s.mode==='motion'&&s.a===o.id));
  if(dependent.length&&!confirm('Retirer les '+dependent.length+' scénario(s) liés aux anciens repères ?'))return;
  const kept=scenarios.filter(s=>!dependent.includes(s));
  validateActus({...draft(),objects:objects.map(item=>item===o?next:item),scenarios:kept});
  Object.assign(o,next);scenarios=kept;reset();refresh();
  status('Configuration appliquée. Vérifiez la position des repères sur le nouveau modèle et rattachez les cibles.');
}
async function duplicateObject(o){
  if(loadBusy)throw Error('Attendez la fin de l’import.');
  if(objects.length>=40)throw Error('40 objets maximum.');
  await withImport(async()=>{
    const copy=structuredClone(o);
    copy.id=uid();
    copy.name=(o.name+' · copie').slice(0,240);
    copy.position[0]+=Math.max(1,o.size[0]*o.scale+.2);
    copy.interactions?.forEach(a=>a.id=uid());
    validateActus({...draft(),objects:[...objects,copy]});
    const glb=copy.asset?await parse(assets.get(copy.asset).data):null;
    objects.push(copy);mount(copy,glb);select(copy.id);
    status('Objet dupliqué. Le GLB est partagé dans l’export ACTUS.');
  });
}

const openCards=new Set();
let pickedPreset='door',pickedAction='hinge';
function refreshInteractionEditor(){
  const target=$('interaction-editor');target.replaceChildren();
  const o=current();if(!o){target.textContent='Sélectionnez un objet.';return;}
  const choices=o.interactions??[];
  field(target,'Rôle',o.actor?'actor':'object',{choices:[['object','Objet'],['actor','Personnage jouable']],change:n=>amend(o,'actor',n==='actor')});
  if(o.actor)for(const mode of ['idle','walk','run','jump','swim']){
    const names=entries.get(o.id).clips.map(c=>c.name).filter(Boolean);
    if(names.length)field(target,{idle:'Repos',walk:'Marche',run:'Course',jump:'Saut',swim:'Nage'}[mode],o.locomotion?.[mode]??'',{
      choices:[['','Détection par nom'],...[...new Set(names)].map(n=>[n,n])],change:n=>amend(o,'locomotion',{...o.locomotion,[mode]:n})
    });
  }
  const transfer=document.createElement('div');transfer.className='row';target.append(transfer);
  button(transfer,'Copier la configuration',()=>copyProfile(o));
  button(transfer,'Appliquer la copie',()=>pasteProfile(o));
  button(transfer,'Dupliquer',()=>duplicateObject(o));
  field(target,'Profil rapide',pickedPreset,{choices:Object.entries(PROFILES_LABEL),change:n=>{pickedPreset=n;}});
  button(target,'Appliquer le profil',()=>{
    const missing=PROFILES[pickedPreset].filter(kind=>!choices.some(a=>a.kind===kind)).map(kind=>createAction(kind,uid()));
    if(!missing.length){status('Ce profil est déjà présent.');return;}
    missing.forEach(a=>openCards.add(a.id));
    amend(o,'interactions',[...choices,...missing]);
  });
  field(target,'Action',pickedAction,{choices:Object.entries(ACTIONS).map(([k,a])=>[k,a.label]),change:n=>{pickedAction=n;}});
  button(target,'Ajouter l’action',()=>{
    const action=createAction(pickedAction,uid());openCards.add(action.id);amend(o,'interactions',[...choices,action]);
  });
  for(const a of choices){
    const card=document.createElement('details');card.className='action-editor';card.open=openCards.has(a.id);
    card.ontoggle=()=>{if(card.open)openCards.add(a.id);else openCards.delete(a.id);};
    const alerts=[];
    if(['hinge','sit','lie','board','climb'].includes(a.kind)&&!o.anchors.some(p=>p.kind===a.anchor))alerts.push('Ajoutez un repère '+a.anchor+'. Le mode jeu utilise le centre en attendant.');
    if(a.kind==='animate'&&!a.clip)alerts.push('Sélectionnez un clip.');
    if(a.kind==='origin')alerts.push(a.origin?'Exécution native à vérifier dans Origins.':'Choisissez une action du catalogue Origins.');
    if(a.kind==='toggleTarget'&&!a.target)alerts.push('Sélectionnez la cible.');
    const summary=document.createElement('summary');summary.textContent=a.label+(alerts.length?' · À régler':'');card.append(summary);target.append(card);
    for(const text of alerts){const p=document.createElement('p');p.className='author-warning';p.textContent=text;card.append(p);}
    const change=(key,value)=>amend(o,'interactions',choices.map(x=>x===a?{...a,[key]:value}:x));
    field(card,'Libellé',a.label,{change:n=>change('label',n)});
    field(card,'Portée · m',a.range,{min:.1,max:20,change:n=>change('range',n)});
    const possible=new Set([a.anchor,...o.anchors.map(x=>x.kind)]);
    field(card,'Repère',a.anchor,{choices:[...possible].map(k=>[k,o.anchors.some(x=>x.kind===k)?k:k+' · centre par défaut']),change:n=>change('anchor',n)});
    const measure={hinge:'Angle · °',slide:'Course · m',push:'Distance · m',pull:'Distance · m',climb:'Hauteur · m',collect:'Quantité',use:'Quantité'};
    if(measure[a.kind])field(card,measure[a.kind],a.amount,{change:n=>change('amount',n)});
    if(['hinge','slide'].includes(a.kind))field(card,'Axe local',a.axis,{choices:['x','y','z'].map(k=>[k,k.toUpperCase()]),change:n=>change('axis',n)});
    if(['collect','use'].includes(a.kind))field(card,'Code objet',a.item,{change:n=>change('item',n)});
    if(a.kind==='origin')field(card,'Action Origins',a.origin??'',{
      choices:[['','Choisir…'],...Object.entries(ORIGINS_ACTIONS).map(([id,row])=>[id,row.label+' · '+id])],
      change:id=>amend(o,'interactions',choices.map(x=>x===a?{...a,origin:id,label:ORIGINS_ACTIONS[id]?.label??ACTIONS.origin.label}:x))
    });
    if(a.kind==='toggleTarget')field(card,'Cible',a.target,{choices:[['','Choisir…'],...objects.filter(x=>x!==o).map(x=>[x.id,x.name])],change:n=>change('target',n)});
    if(['animate','toggle','sit','lie','board'].includes(a.kind)){
      const names=new Set(entries.get(o.id).clips.map(c=>c.name).filter(Boolean));
      if(['sit','lie','board'].includes(a.kind))for(const actor of objects.filter(x=>x.actor))for(const clip of entries.get(actor.id).clips)if(clip.name)names.add(clip.name);
      if(a.clip)names.add(a.clip);
      field(card,'Animation',a.clip,{choices:[['','Sans clip'],...[...names].map(k=>[k,k])],change:n=>change('clip',n)});
    }
    button(card,'Retirer l’action',()=>{openCards.delete(a.id);amend(o,'interactions',choices.filter(x=>x!==a));});
  }
}

function updateClip(o,request,hint=false,loop=false){
  const e=entries.get(o.id);if(!e)return;
  const aliases={walk:/walk|marche/i,run:/run|jog|sprint|course/i,idle:/idle|repos/i,jump:/jump|saut/i,swim:/swim|nage/i};
  const binding=o.locomotion?.[request];
  const native=e.native?.runtime;const clip=hint?(binding?e.clips.find(c=>c.name===binding):native?.clip(e.clips,request)??e.clips.find(c=>aliases[request]?.test(c.name))):e.clips.find(c=>c.name===request)??e.clips[Number(request)];
  const next=request&&clip?(hint&&['walk','run'].includes(request)?gaitLoop(clip,true):clip):null;
  const cadence=next&&native&&hint&&['walk','run'].includes(request)?native.rate(next.name,e.native.motion?.speed,e.native.motion?.backward):1
  if(e.playClip===next&&e.playManaged){if(next){
      const active=e.mixer.clipAction(next);
      active.timeScale=cadence;
      if(e.strideFade){
        if(e.mixer.time>=e.strideFade.until){e.strideFade.action.stop();delete e.strideFade;}
        else syncStride(e.strideFade.action,active,cadence);
      }
    }
    return;}
  const previous=next&&e.playManaged&&e.playClip&&(native||isGait(next)&&isGait(e.playClip))?e.mixer.clipAction(e.playClip):null;
  if(e.strideFade){e.strideFade.action.stop();delete e.strideFade;}
  e.playManaged=true;e.playClip=next;
  if(!previous)e.mixer?.stopAllAction();
  if(next){
    if(assetKey(o))meter.row(assetKey(o)).clip=next.name;
    e.mixer??=new T.AnimationMixer(e.mesh);
    const action=e.mixer.clipAction(next).reset();
    action.timeScale=cadence;if(cadence<0)action.time=next.duration;
    action.setLoop(hint||loop?T.LoopRepeat:T.LoopOnce,hint||loop?Infinity:1);
    action.clampWhenFinished=!(hint||loop);action.play();
    if(previous){
      if(isGait(next)&&isGait(previous.getClip())&&previous.getClip().duration>0){
        action.time=previous.time/previous.getClip().duration*next.duration;
        if(syncStride(previous,action,cadence))e.strideFade={action:previous,until:e.mixer.time+.17};
      }
      action.crossFadeFrom(previous,.17,false);
    }
  }
}

let playLog=[],hudSignature='';
const play=createPlay({
  beforeStop:()=>recording.end(),
  onSuccess:(o,a)=>meter.event(assetKey(o),a.label||a.kind,'tests'),
  camera,controls,objects:()=>objects,entry:id=>entries.get(id),animate:updateClip,
  onMode(active){
    if(active)gizmo.close()
    document.body.classList.toggle('playing',active);$('play-hud').hidden=!active;$('play').textContent=active?'■ Quitter le mode jeu':'▶ Tester en jeu';
    for(const id of ['add','open','save','run','step','record','all','reset'])$(id).disabled=active;
    hudSignature='';
    if(!active){
      playback=null;
      for(const o of objects){
        const e=entries.get(o.id),clip=e.clip;e.playManaged=false;
        e.mixer?.stopAllAction();delete e.strideFade;
        if(clip!==undefined&&clip!=='')e.mixer?.clipAction(gaitLoop(e.clips[Number(clip)])).reset().setLoop(T.LoopRepeat,Infinity).play();
        helpers(o,e);
      }
      status('Mode création · la scène a retrouvé son état initial.');
    }
  },
  onHUD(s){
    $('play-state').textContent=[s.actor.name,s.flow?.phase,s.seat?.o.name,s.belt?'Ceinture attachée':'',s.carry?'Porte '+s.carry.name:'',s.water?'Eau':'',
      s.inventory.size?[...s.inventory].map(([k,n])=>k+' ×'+n).join(', '):'',s.firstPerson?'Vue subjective':'Vue externe'].filter(Boolean).join(' · ');
    const signature=s.options.map(({a})=>a.id).join()+':'+s.candidate;
    if(signature===hudSignature)return;
    hudSignature=signature;
    $('play-options').replaceChildren();
    s.options.slice(0,30).forEach(({o,a},i)=>{
      const b=button($('play-options'),o.name+' · '+a.label,()=>play.trigger(a.id));
      b.classList.toggle('active',i===s.candidate);
    });
  },
  onLog(rows){
    playLog=rows.map(r=>({...r}));$('play-log').replaceChildren();
    for(const r of rows.slice(-26).reverse()){
      const li=document.createElement('li');li.dataset.ok=r.success;li.textContent=r.t.toFixed(2)+' s · '+r.message;$('play-log').append(li);
    }
    const last=rows.at(-1);if(last)status(last.message,!last.success);
  }
});
const gizmo=editor({scene,camera,canvas:renderer.domElement,controls,current,entry:id=>entries.get(id),commit:(o,anchors)=>amend(o,'anchors',anchors),active:()=>!!play.state()||!!playback||loadBusy,status,reset})
const recording=monitor({play,objects:()=>objects,entry:id=>entries.get(id),scene,download,
 correct(o,index){
  play.stop();select(o.id);frame();gizmo.choose(o,index)
  $('anchorEditor').closest('details')?.setAttribute('open','')
  status('Repère retrouvé. Déplacez-le puis relancez le contrôle pour vérifier la correction.')
 }
})
$('play').onclick=guard(()=>{
  if(play.state()){play.stop();return;}
  if(loadBusy)throw Error('Attendez la fin de l’import.');
  const actor=current()?.actor?current():objects.find(o=>o.actor);
  if(!actor)throw Error('Dans l’inspecteur, choisissez le rôle « Personnage jouable » ou chargez le parcours jouable.');
  const model=assetKey(actor)
  if(!entries.get(actor.id).native&&[rigId('F'),rigId('M')].includes(model))return launch(model===rigId('F')?'F':'M',null,actor)
  reset();play.start(actor);$('play-action').focus();
});
$('play-action').onclick=()=>play.trigger();
$('play-exit').onclick=()=>play.stop();
$('play-camera').onclick=()=>play.firstPerson();
$('export-play').onclick=()=>download('officina-journal.json',playLog);
for(const button of document.querySelectorAll('[data-move]')){
  const key=button.dataset.move;
  button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);play.touch(key,true);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>play.touch(key,false));
}
$('playDemo').onclick=guard(()=>{
  if(loadBusy)throw Error('Attendez la fin de l’import.');
  play.stop();
  if(objects.length&&!confirm('Remplacer la scène ouverte par le parcours jouable ?'))return;
  reset();for(const o of [...objects])remove(o);
  function fixture(name,position,size,profile,anchors=[],actor=false){
    const o={...defaults(name),position,size,actor,center:[0,size[1]/2,0],anchors,
      interactions:(PROFILES[profile]??[]).map(kind=>createAction(kind,uid()))};
    objects.push(o);mount(o);return o;
  }
  const actor=fixture('Personnage',[0,0,-2],[.52,1.72,.37],null,[],true);
  const door=fixture('Porte',[0,0,0],[1.04,2,.12],'door',[{kind:'hinge',position:[-.52,0,0]},{kind:'grasp',position:[.4,1,-.08]}]);
  fixture('Mur gauche',[-1.85,0,0],[2.5,2.4,.2]);
  fixture('Mur droit',[1.85,0,0],[2.5,2.4,.2]);
  fixture('Banc',[-2,0,2],[1.5,.48,.65],'chair',[{kind:'seat',position:[0,.48,-.17]}]);
  fixture('Lit',[-2,0,4],[1.25,.48,2],'bed',[{kind:'lie',position:[0,.48,0]}]);
  fixture('Marche',[.35,0,2.6],[.98,.2,.9],'steps');
  fixture('Plateforme',[.35,0,3.55],[.98,.4,1],'steps');
  fixture('Caisse',[2,0,-1.7],[.52,.55,.5],'movable',[{kind:'grasp',position:[-.26,.4,0]},{kind:'grasp',position:[.26,.4,0]}]);
  fixture('Jeton',[1.55,0,2.6],[.24,.24,.24],'item');
  fixture('Établi',[2.6,0,3.2],[1,.85,.58],'station');
  fixture('Véhicule proxy',[4,0,-.8],[1.55,1,2.65],'vehicle',[{kind:'driver',position:[.23,.7,.25]}]);
  const lever=fixture('Commande de porte',[-1.4,0,-1.6],[.18,.85,.18],'lever');
  lever.interactions.find(a=>a.kind==='toggleTarget').target=door.id;
  select(actor.id);frame();status('Parcours prêt · sélectionnez « Tester en jeu ».');
});
refresh();

async function chooseAsset(m,file){
 const existing=objects.find(o=>assetKey(o)===m.id)
 if(existing){select(existing.id);frame();return existing}
 if(!file){const res=await fetch('/registrum-assets/'+encodeURIComponent(m.id)+'.glb');if(!res.ok)throw Error('GLB inaccessible. Vérifiez OFFICINA_ORIGINS ou reliez le dossier contenant '+m.file);file=new File([await res.blob()],m.file.split('/').pop());meter.row(m.id).url=true}
 await importFiles([file],m)
 return current()
}
panel(document.querySelector('header nav'),registry,chooseAsset,true,()=>{
 for(const m of registry){const r=meter.row(m.id);r.load=false;r.collision=null}
 for(const o of objects){
  const id=assetKey(o);if(!id)continue
  const r=meter.row(id);r.load=true;r.collision=o.collider
 }
},null,active=>{stageActive=active;if(active)play.stop()},async(sex,m,file)=>{
 if(m.id===rigId('F')||m.id===rigId('M'))return launch(m.id===rigId('F')?'F':'M')
 if(m.id==='animations-ual1-standard')return launch(sex)
 const target=await chooseAsset(m,file)
 await launch(sex,target)
},sha=>{
 const matches=objects.filter(o=>assets.get(o.asset)?.sha256===sha)
 const source=matches.includes(current())?current():matches.length===1?matches[0]:null
 if(matches.length>1&&!source)throw Error('Sélectionnez une instance du GLB pour transférer ses repères.')
 if(!source)return
 const contacts=(source.interactions??[]).filter(a=>['grab','hinge','slide','sit','lie','board'].includes(a.kind))
  .map(({kind,anchor,range,amount,axis})=>({kind,anchor,range,amount,axis}))
 return {anchors:source.anchors,contacts}
})

async function launch(sex,target=null,restore=null){
 await withImport(async()=>{
  reset()
  const previous=restore??objects.find(o=>o.actor&&assetKey(o)===rigId(sex))
  const existing=previous&&entries.get(previous.id)
  const loaded=existing?.native?null:await dependencies(sex,parse,disposeModel)
  let mounted=false,wardrobe
  try{
   if(previous&&!objects.includes(previous)||target&&!objects.includes(target))throw Error('Scène modifiée pendant le chargement.')
   const o=previous??defaults('Origins · '+(sex==='F'?'Femme':'Homme'))
   const next=structuredClone(o)
   let asset
   if(!previous){
    const bounds=new T.Box3().setFromObject(loaded.glb.scene)
    const size=bounds.getSize(new T.Vector3())
    if(!Number.isFinite(size.y)||size.y<=0)throw Error('Hauteur du corps invalide.')
    next.size=size.toArray().map(n=>Math.max(n,.001));next.center=bounds.getCenter(new T.Vector3()).toArray()
    next.scale=loaded.runtime.height/size.y
    next.actor=true;next.primitive=null
    const {m,data}=loaded.avatar
    asset={id:uid(),name:next.name,bytes:data.length,sha256:m.sha256,data}
    next.asset=asset.id
   }
   if(!restore){
    const spawn=spawnNear(target,objects.filter(x=>x!==previous),id=>entries.get(id),next.size[1]*next.scale)
    placeActor(next,spawn)
   }
   const doc=draft()
   if(asset){doc.assets.push(asset);doc.objects=[...objects,next]}
   else doc.objects=objects.map(x=>x===previous?next:x)
   validateActus(doc)
   if(loaded){
    let look
    try{
     const raw=localStorage.getItem(keyFor(sex))
     if(raw)look=clothingRecipe(JSON.parse(raw))
    }catch{status('Tenue locale indisponible. Chargement du personnage standard.')}
    if(look)wardrobe=dress(loaded.glb.scene,loaded.avatar.m,await originAdapter(),look)
   }
   Object.assign(o,next)
   if(asset){assets.set(asset.id,asset);objects.push(o);mount(o,loaded.glb);mounted=true}
   const e=entries.get(o.id)
   if(loaded){attach(e,loaded);e.wardrobe=wardrobe;e.clip='';e.playManaged=false}
   if(assetKey(target)==='props-bucket-wooden-1'&&!target.anchors.some(a=>a.kind==='grasp')&&target.anchors.length<32){
    const grip=e.native.toolGrip('Bucket_Wooden_1',entries.get(target.id).mesh)
    if(grip)target.anchors.push({kind:'grasp',position:grip.toArray()})
   }
   if(target?.interactions?.some(a=>a.kind==='grab')&&!target.anchors.some(a=>a.kind==='grasp')){
    const points=suggest(target,entries.get(target.id),e.native.corpus)
    if(points.length+target.anchors.length<=32)target.anchors.push(...points)
   }
   select(o.id)
   Object.assign(perf,{frames:0,updateMs:0,submitMs:0})
   for(const e of entries.values())delete e.mixerMs
   play.start(o)
   $('play-action').focus()
  }finally{if(loaded&&!mounted){wardrobe?.dispose();disposeModel(loaded.glb.scene)}}
 })
}
workshop({
 async demo(sex,shovel=false,water=false,channel=false,dam=false){
  if(loadBusy||objects.length)throw Error('Ouvrez une scène vide pour cette démonstration.')
  const added=[]
  try{
   if(shovel||channel){
    const tool=await chooseAsset(registry.find(m=>m.id==='inventory-shovel'))
    added.push(tool)
    tool.scale=1;tool.position=[0,tool.size[1]/2-tool.center[1],.9]
    tool.massKg=2;tool.collider='box'
    tool.anchors=[{kind:'grasp',position:[0,.763,-.018]}]
    tool.interactions=[createAction('grab',uid())]
    transform(tool,entries.get(tool.id).group)
    if(channel){
     tool.position[0]=-.91
     tool.position[2]=1.31
     transform(tool,entries.get(tool.id).group)
     const bucket=await chooseAsset(registry.find(m=>m.id==='props-bucket-wooden-1'))
     added.push(bucket)
     bucket.scale=.32/bucket.size[1]
     bucket.position=[0,(bucket.size[1]/2-bucket.center[1])*bucket.scale,.9]
     bucket.massKg=1;bucket.collider='box';bucket.operation={...defaultsFor('bucket'),radius:.16}
     bucket.interactions=[createAction('grab',uid())]
     transform(bucket,entries.get(bucket.id).group)
     validateActus(draft())
     await launch(sex,bucket)
     if(dam){
      play.state().site.experiment('entaille')
      status('Quatre litres en amont. Ouvrir EROSIO et lancer le courant ou avancer par pas de 0,1 s.')
      return
     }
     play.state().site.domain.channel()
     status('E puis U pour verser. R pour poser le seau. Approcher la pelle pour modifier la rigole.')
     return
    }
    validateActus(draft())
    await launch(sex,tool)
    status('E pour saisir la pelle, U pour creuser, avancer puis U pour décharger.')
    return
   }
   for(const id of water?['props-bucket-wooden-1','props-pot-1','props-barrel']:['props-bucket-wooden-1','props-table-large']){
    const object=await chooseAsset(registry.find(m=>m.id===id))
    added.push(object)
   }
   const [bucket,table]=added
   arrangeBucket(bucket,table)
   if(water){
    bucket.operation={...defaultsFor('bucket'),waterL:0,radius:.16}
    bucket.massKg=1
    for(const [o,role,x,z,scale,radius] of [[table,'receiver',0,1.57,1.55,.34],[added[2],'source',-.8,.57,.65,.16]]){
     o.scale=scale;o.position=[x,(o.size[1]/2-o.center[1])*scale,z]
     o.collider='box';o.interactions=[];o.operation={...defaultsFor(role),radius}
    }
   }
   for(const o of added)transform(o,entries.get(o.id).group)
   validateActus(draft())
   await launch(sex,bucket)
   status(water?'E pour prendre le seau, B pour remplir, avancer jusqu’au bac puis U pour verser.':'E pour saisir, U pour verser, avancer vers la table, R pour déposer.')
  }catch(e){
   for(const item of added)if(objects.includes(item))remove(item)
   select(null);throw e
  }
 },
 objects:()=>objects,entry:id=>entries.get(id),play,launch,download,exportActus,beforeOpen:()=>recording.back(),
 activeActor:()=>current()?.actor&&entries.get(current().id)?.native?current():null,
 sample(o){
  const id=assetKey(o),r=id&&meter.row(id)
  return {model:id,sha256:assets.get(o.asset)?.sha256,mixerMs:entries.get(o.id).mixerMs,catalogCalls:r?.calls,catalogTriangles:r?.tris}
 },
 measure:()=>({...perf,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures}),
 live(o,patch){
  const next={...o,...patch}
  validateActus({...draft(),objects:objects.map(x=>x===o?next:x)})
  play.edit(o,g=>transform(next,g))
  Object.assign(o,patch);helpers(o,entries.get(o.id))
 }
})
