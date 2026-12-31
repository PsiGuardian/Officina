import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {prepareUrbisSource,serveUrbisSource,urbisPorts} from '../lib/urbis-source.mjs';

test('URBIS · ne sert que les sources montées, vérifiées et inchangées',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'officina-urbis-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const sums=[];
 for(const file of urbisPorts){
  await mkdir(dirname(join(dir,file)),{recursive:true});
  await writeFile(join(dir,file),file);
  sums.push(createHash('sha256').update(file).digest('hex')+'  '+file);
 }
 await writeFile(join(dir,'SHA256SUMS'),sums.join('\n'));
 const mounted=await prepareUrbisSource(dir);
 assert.equal(mounted.identity.ports.length,12);
 async function read(path,method='GET'){
  const output={};
  const res={writeHead(status,headers){Object.assign(output,{status,headers});return this},end(body){output.body=body}};
  output.served=await serveUrbisSource(mounted,'/urbis-source/'+path,{method},res);
  return output;
 }
 const file='assets/urbis/daylight.hdr';
 const hdr=await read(file);
 assert.equal(hdr.headers['Content-Type'],'application/octet-stream');
 assert.deepEqual(hdr.body,await readFile(join(dir,file)));
 assert.equal((await read('assets/urbis/cumulus.webp')).headers['Content-Type'],'image/webp');
 assert.equal((await read('src/world.js')).status,404);
 assert.equal((await read(file,'HEAD')).body,undefined);
 assert.equal((await read(file,'POST')).served,false);
 await writeFile(join(dir,file),'changement');
 assert.equal((await read(file)).status,409);
 assert.ok((await prepareUrbisSource(dir)).error);
});
