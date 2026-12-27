// Node 22.15+ or 24. No world, renderer, population or game clock.
import {registerHooks} from 'node:module';
import {resolve,join} from 'node:path';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readGLB,digest} from '../lib/actus.mjs';
const root=resolve(process.argv[2]||'../arkhe-origins'),out=resolve(process.argv[3]||'inspection-output');
const read=p=>readFileSync(join(root,p));
assert.equal(JSON.parse(read('package.json')).name,'arkhe-vivens');
const catalog=JSON.parse(read('assets/catalog.json')).models;
registerHooks({resolve(id,ctx,next){
 if(id==='three')return {shortCircuit:true,url:new URL('../three/build/three.module.js',import.meta.url).href};
 if(id.startsWith('three/addons/'))return {shortCircuit:true,url:new URL('../three/examples/jsm/'+id.slice(13),import.meta.url).href};
 if(/\/(world|app|render3d)\.js$/.test(id))throw Error('World dependency: '+id);
 return next(id,ctx);
}});
const T=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const src=name=>import(pathToFileURL(join(root,'src',name+'.js')));
const {compatibleClips}=await src('organism-rig'),{animationFor}=await src('animation-selection');
const {fitGarmentShells}=await src('garment-presentation'),{materialSlot}=await src('humanitas');
const loader=new GLTFLoader().register(()=>({name:'OFFICINA_GEOMETRY',loadTexture:async()=>new T.Texture()}));
const report={origins:JSON.parse(read('package.json')).version,geometryOnly:true,assets:[],actors:[]};
async function load(id){
 const m=catalog.find(m=>m.id===id),b=new Uint8Array(read(m.file));
 const doc=readGLB(b);assert.equal(await digest(b),m.sha256);
 report.assets.push({id,sha256:m.sha256,bytes:b.length,meshes:doc.meshes?.length,clips:doc.animations?.length||0});
 return loader.parseAsync(b.buffer,'');
}
const lib=await load('animations-ual1-standard');
mkdirSync(out,{recursive:true});
for(const sex of ['female','male']){
 const id='humans-superhero-'+sex+'-fullbody',model=catalog.find(m=>m.id===id);
 const {scene,animations}=await load(id),clips=[...animations,...compatibleClips(scene,lib.animations)];
 const clip=animationFor(clips,{species:'human',sex:sex==='female'?'F':'M',age:30,action:{id:'errer',stage:'move'}});
 assert.ok(clip);const actor={sex,clip:clip.name,duration:clip.duration,tracks:clip.tracks.length,meshes:[]};
 report.actors.push(actor);
 const frames=[];
 function sample(side=false){
  scene.updateMatrixWorld(true);const meshes=[],bones=[];
  const xyz=v=>[side?v.z:v.x,v.y,side?-v.x:v.z].map(x=>+x.toFixed(5));
  scene.traverse(o=>{
   if(o.isBone&&o.parent.isBone)bones.push([o.parent,o].map(b=>xyz(b.getWorldPosition(new T.Vector3()))));
   if(!o.isSkinnedMesh)return;
   const g=o.geometry,slot=materialSlot(o.material.name);
   if(!frames.length)actor.meshes.push({name:o.name,material:o.material.name,slot,vertices:g.attributes.position.count});
   const points=Array.from({length:g.attributes.position.count},(_,i)=>xyz(o.localToWorld(o.getVertexPosition(i,new T.Vector3()))));
   meshes.push({slot,points,index:Array.from(g.index.array)});
  });frames.push({bones,meshes});
 }
 sample();
 const raw=frames[0].meshes,skin=raw.find(m=>m.slot==='skin'),used=new Set(skin.index);
 actor.sharedPositions=raw.filter(m=>['top','lower','shoes'].includes(m.slot)).map(m=>({
  slot:m.slot,samePositions:JSON.stringify(m.points)===JSON.stringify(skin.points),
  sharedIndices:[...new Set(m.index)].filter(i=>used.has(i)).length
 }));
 actor.shells=fitGarmentShells(scene,model);assert.equal(actor.shells.length,3);sample();
 const mixer=new T.AnimationMixer(scene);mixer.clipAction(clip).play();
 for(const phase of [0,.25,.5,.75]){mixer.setTime(phase*clip.duration);sample(true);}
 assert.ok(frames.every(f=>f.bones.length&&f.meshes.length));
 writeFileSync(join(out,sex+'.local.json'),JSON.stringify(frames));
}
writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(report);
