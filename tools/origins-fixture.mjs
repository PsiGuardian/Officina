// Shared geometry-only Node harness; never loads the world or app.
import {registerHooks} from 'node:module';
import {resolve,join} from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readGLB,digest} from '../lib/actus.mjs';
registerHooks({resolve(id,ctx,next){
 if(id==='three')return {shortCircuit:true,url:new URL('../three/build/three.module.js',import.meta.url).href};
 if(id.startsWith('three/addons/'))return {shortCircuit:true,url:new URL('../three/examples/jsm/'+id.slice(13),import.meta.url).href};
 if(/\/(world|app|render3d)\.js$/.test(id))throw Error('World dependency: '+id);
 return next(id,ctx);
}});
export async function originsFixture(directory){
 const root=resolve(directory||'../arkhe-origins'),read=p=>readFileSync(join(root,p)),pkg=JSON.parse(read('package.json'));
 assert.equal(pkg.name,'arkhe-vivens');
 const catalog=JSON.parse(read('assets/catalog.json')).models;
 const T=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const src=name=>import(pathToFileURL(join(root,'src',name+'.js')));
 const loader=new GLTFLoader().register(()=>({name:'OFFICINA_GEOMETRY',loadTexture:async()=>new T.Texture()}));
 const assets=[],documents=new Map();
 async function load(id){
  const m=catalog.find(m=>m.id===id),b=new Uint8Array(read(m.file));
  const doc=readGLB(b);assert.equal(await digest(b),m.sha256);
  if(!assets.some(a=>a.id===id))assets.push({id,sha256:m.sha256,bytes:b.length,meshes:doc.meshes?.length,clips:doc.animations?.length||0});
  documents.set(id,doc);
  return loader.parseAsync(b.buffer,'');
 }
 return {T,src,catalog,version:pkg.version,assets,load,document:id=>documents.get(id)};
}
