import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {prepareSignals,serveSignals,signalPorts} from '../lib/urbis-source.mjs';
async function request(source,path){
 const out={};
 const res={writeHead(status,headers){Object.assign(out,{status,headers});return this},end(body){out.body=body}};
 assert.ok(await serveSignals(source,'/signalis-source/'+path,{method:'GET'},res));
 return out;
}
test('CIR-15 · montage sélectif, altération et refus hors liste',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'officina-signalis-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const sums=[];
 for(const file of signalPorts){
  await mkdir(dirname(join(dir,file)),{recursive:true});await writeFile(join(dir,file),file);
  sums.push(createHash('sha256').update(file).digest('hex')+'  '+file);
 }
 await writeFile(join(dir,'SHA256SUMS'),sums.join('\n'));
 const mounted=await prepareSignals(dir);
 assert.equal(mounted.identity.ports.length,9);
 assert.equal((await request(mounted,'src/world.js')).status,404);
 const file=signalPorts.at(-1);
 assert.equal((await request(mounted,file)).headers['Content-Type'],'model/gltf-binary');
 await writeFile(join(dir,file),'tampered');
 assert.equal((await request(mounted,file)).status,409);
 assert.ok((await prepareSignals(dir)).error);
});
test('CIR-15 · vérification des trois GLB et six modules du dépôt Origins',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const base=resolve(process.env.OFFICINA_ORIGINS),source=await prepareSignals(base);
 assert.ok(source.identity,source.error);
 for(const p of signalPorts){
  const res=await request(source,p);assert.equal(res.status,200);
  assert.ok(res.body.equals(await readFile(join(base,p))));
  if(p.endsWith('.glb')){
   assert.equal(res.body.toString('ascii',0,4),'glTF');
   const g=JSON.parse(res.body.toString('utf8',20,20+res.body.readUInt32LE(12)));
   assert.deepEqual(g.nodes.map(n=>n.name),['Rouge','Ambre','Vert','Structure']);
  }
 }
});
