import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {lumenPorts,prepareLumenSource,serveLumenSource} from '../lib/speculum-lumen-source.mjs';
import {controls,editSurface,inspectSurface,comparePixels,validateLumenConfig,validateLumenReplay} from '../lib/speculum-lumen.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
test('strict LUMEN route list, manifest mismatch, source change and symlink refusal',async()=>{
 const base=await mkdtemp(join(tmpdir(),'officina-lumen-'));let server;
 try{
  const a='src/materia-presentation.js',b='src/lumen/solar-light.mjs',code='export const marker=1;';
  await mkdir(join(base,'src/lumen'),{recursive:true});for(const path of lumenPorts)await writeFile(join(base,path),code);await writeFile(join(base,'SHA256SUMS'),lumenPorts.map(x=>hash(code)+'  '+x).join('\n'));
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
const context={profiles:['pc-eco'],grades:['naturel']};
const variant={profile:'pc-eco',grade:'naturel',tint:'#ffffff',sky:'off',
 ...Object.fromEntries(Object.entries(controls).map(([k,[v]])=>[k,v]))};
const config={surface:'stone',a:'low',b:'high',view:'close',minute:720,exposure:1.22,tone:'aces',
 variants:{a:variant,b:variant},asset:null};
test('locked view, source identity before replay and exact pixel delta',()=>{
 const cfg=validateLumenConfig(config,context);
 const identity={sha256:'abc',ports:[]},report={schema:'officina-lumen-speculum/2',rendererRevision:'170',resolution:[640,450],identity,config:cfg};
 assert.deepEqual(validateLumenReplay(report,identity,'170',context),cfg);
 assert.throws(()=>validateLumenReplay({...report,identity:{sha256:'wrong',ports:[]}},identity,'170',context));
 assert.throws(()=>validateLumenReplay({...report,resolution:[1,1]},identity,'170',context));
 assert.throws(()=>validateLumenConfig({...cfg,minute:1440},context));
 const out=new Uint8ClampedArray(8),a=[1,2,3,255,1,1,1,255],b=[1,2,5,255,1,1,1,255];
 assert.deepEqual(comparePixels(a,b,out),{changed:1,pixels:2,maxChannelDelta:2,meanChannelDelta:1/3});
 assert.equal(out[2],8);
});
test('LUMINIS v2 rejects a different material, GLB or HDR, invalid parameters and unknown profiles',()=>{
 const asset=hash('file.glb'),hdri=hash('file.hdr');
 const c={...config,asset,material:2,hdri,variants:{a:variant,b:{...variant,sky:'hdr'}}};
 const files={...context,asset,hdri,materialCount:3};
 assert.equal(validateLumenConfig(c,files).hdri,hdri);
 for(const partial of [{asset:hash('wrong.glb')},{material:3},{material:1.5},{hdri:hash('wrong.hdr')}])
  assert.throws(()=>validateLumenConfig({...c,...partial},files));
 for(const partial of [{profile:'bad'},{grade:'bad'},{sky:'bad'},{tint:'#0000'},{rough:NaN},{metal:-1.1},{volume:3},{rotation:181}])
  assert.throws(()=>validateLumenConfig({...c,variants:{...c.variants,a:{...variant,...partial}}},files));
});
test('PBR changes are reversible and leave shared texture, colour, shader and normal scale identities intact',async()=>{
 const T=await import('../three/build/three.module.js');
 const m=new T.MeshStandardMaterial({roughness:.7,metalness:.1,normalMap:new T.Texture(),map:new T.Texture()});
 const original=inspectSurface(m),normal=m.normalMap,color=m.color,hook=m.onBeforeCompile,scale=m.normalScale;
 const restore=editSurface(m,'low',{...variant,rough:.4,metal:1,tint:'#fff123',relief:3,emission:.5});
 assert.equal(m.metalness,1);assert.equal(m.normalMap,null);assert.equal(m.normalScale.x,3);assert.ok(m.emissive.r>0);
 restore();assert.deepEqual(inspectSurface(m),original);assert.equal(m.emissive.r,0);
 assert.equal(m.color,color);assert.equal(m.onBeforeCompile,hook);assert.equal(m.normalMap,normal);
 assert.equal(m.normalScale,scale);assert.equal(scale.x,1);
});
