import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,rm,symlink} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {kartPorts,prepareKartSource,serveKartSource} from '../lib/kart-source.mjs';

test('IMMERSIO · les patrons et accessoires ne passent que par les ports du banc',()=>{
 for(const id of ['suit-m','suit-f','gloves','boots','helmet']){
  const prefix='assets/models/karting/'+id;
  assert.deepEqual(kartPorts.filter(p=>p.startsWith(prefix)),[prefix+'.glb',prefix+'.lod2.glb']);
 }
 for(const module of ['club','apparel'])assert.ok(kartPorts.includes('src/karting/'+module+'.js'));
 assert.equal(kartPorts.length,new Set(kartPorts).size);
});

test('VELOCITAS · liste fermée, contrôles au montage et à chaque lecture',async t=>{
 const base=await mkdtemp(join(tmpdir(),'officina-kart-'));
 t.after(()=>rm(base,{force:true,recursive:true}));
 const hash=s=>createHash('sha256').update(s).digest('hex');
 const manifest=kartPorts.map(path=>hash(path)+'  '+path).join('\n');
 for(const path of kartPorts){
  await mkdir(dirname(join(base,path)),{recursive:true});
  await writeFile(join(base,path),path);
 }
 await writeFile(join(base,'SHA256SUMS'),manifest);
 const source=await prepareKartSource(base);
 assert.equal(source.identity.ports.length,new Set(kartPorts).size);
 const read=async(url,method='GET')=>{
  let status,type,body;
  const res={writeHead(code,h){status=code;type=h['Content-Type'];return this;},end(v){body=v;}};
  const served=await serveKartSource(source,url,{method},res);
  return {served,status,type,body};
 };
 for(const {url,path} of source.identity.ports){
  const r=await read(url);
  assert.equal(String(r.body),path);
  assert.equal(r.type,path.endsWith('.glb')?'model/gltf-binary':path.endsWith('.webp')?'image/webp':'text/javascript; charset=utf-8');
 }
 assert.equal((await read('/karting-source/src/app.js')).status,404);
 assert.equal((await read('/karting-manifest.json','HEAD')).body,undefined);
 assert.equal((await read('/karting-source/src/app.js','POST')).served,false);
 assert.equal((await read('/karting-source/assets/models/karting/helmet.lod1.glb')).status,404);
 const {path,url}=source.identity.ports.find(p=>p.path.endsWith('/suit-f.lod2.glb'));
 await writeFile(join(base,path),'changed');
 assert.equal((await read(url)).status,409);
 assert.ok((await prepareKartSource(base)).error);
 await rm(join(base,path));await symlink(join(base,kartPorts[1]),join(base,path));
 assert.ok((await prepareKartSource(base)).error);
});
test('VELOCITAS · port réel et empreintes des modules Origins',{skip:!process.env.KART_ORIGINS},async()=>{
 const source=await prepareKartSource(process.env.KART_ORIGINS);
 assert.equal(source.error,undefined);
 assert.match(source.identity.sha256,/^[a-f0-9]{64}$/);
});
