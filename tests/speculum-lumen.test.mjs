import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {prepareLumenSource,serveLumenSource} from '../lib/speculum-lumen-source.mjs';
import {comparePixels,validateLumenConfig,validateLumenReplay} from '../lib/speculum-lumen.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
test('strict LUMEN route list, manifest mismatch, source change and symlink refusal',async()=>{
 const base=await mkdtemp(join(tmpdir(),'officina-lumen-'));let server;
 try{
  const a='src/materia-presentation.js',b='src/lumen/solar-light.mjs',code='export const marker=1;';
  await mkdir(join(base,'src/lumen'),{recursive:true});await writeFile(join(base,a),code);await writeFile(join(base,b),code);await writeFile(join(base,'SHA256SUMS'),[a,b].map(x=>hash(code)+'  '+x).join('\n'));
  const source=await prepareLumenSource(base);assert.ok(source.identity);
  server=createServer(async(req,res)=>{if(!await serveLumenSource(source,req.url,req,res))res.writeHead(404).end();});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port;
  const response=await fetch(url+source.identity.ports[0].url);assert.equal(await response.text(),code);
  assert.equal((await fetch(url+'/speculum-lumen-adapters/football.js')).status,404);
  assert.equal((await fetch(url+'/speculum-lumen-adapters/materia-presentation.js',{method:'HEAD'})).status,200);
  await writeFile(join(base,a),'tampered');
  assert.equal((await fetch(url+source.identity.ports[0].url)).status,409);
  assert.ok((await prepareLumenSource(base)).error);
  await rm(join(base,a));await symlink(join(base,b),join(base,a));assert.ok((await prepareLumenSource(base)).error);
 }finally{if(server)await new Promise(r=>server.close(r));await rm(base,{recursive:true,force:true});}
});
test('locked view, source identity before replay and exact pixel delta',()=>{
 const cfg=validateLumenConfig({surface:'stone',a:'low',b:'high',view:'close',minute:720,exposure:1.22,tone:'aces'});
 const identity={sha256:'abc',ports:[]},report={schema:'officina-lumen-speculum/1',rendererRevision:'170',resolution:[640,450],identity,config:cfg};
 assert.deepEqual(validateLumenReplay(report,identity),cfg);
 assert.throws(()=>validateLumenReplay({...report,identity:{sha256:'wrong',ports:[]}},identity));
 assert.throws(()=>validateLumenReplay({...report,resolution:[1,1]},identity));
 assert.throws(()=>validateLumenConfig({...cfg,minute:1440}));
 const out=new Uint8ClampedArray(8),a=[1,2,3,255,1,1,1,255],b=[1,2,5,255,1,1,1,255];
 assert.deepEqual(comparePixels(a,b,out),{changed:1,pixels:2,maxChannelDelta:2,meanChannelDelta:1/3});
 assert.equal(out[2],8);
});
