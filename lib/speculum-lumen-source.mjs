// Explicit read-only presentation port; no assets or gameplay modules exposed.
import {realpath,readFile,stat} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
export const lumenPorts=Object.freeze([
 'src/materia-presentation.js','src/architecture-photo.js','src/lumen/solar-light.mjs',
 'src/lumen/caelum.mjs','src/lumen/photorealismus.mjs','src/lumen/luminis-profiles.mjs'
]);
const digest=b=>createHash('sha256').update(b).digest('hex');
async function bytes(base,path){
 const expected=resolve(base,path),file=await realpath(expected),info=await stat(file);
 if(file!==expected||!file.startsWith(base+sep)||!info.isFile()||info.size>1024*1024)throw Error('Port LUMEN hors dépôt ou trop grand');
 const data=await readFile(file);if(data.length!==info.size)throw Error('Port LUMEN modifié');return data;
}
export async function prepareLumenSource(directory,origin=null){
 if(!directory)return null;
 try{
  const base=await realpath(directory),manifest=String(await bytes(base,'SHA256SUMS')).split(/\r?\n/),ports=[];
  for(const path of lumenPorts){
   const hash=digest(await bytes(base,path)),rows=manifest.filter(line=>line.slice(66)===path);
   if(rows.length!==1||rows[0].slice(0,64)!==hash)throw Error('Port non vérifié : '+path);
   ports.push({path,sha256:hash,url:'/speculum-lumen-adapters/'+path.split('/').pop()});
  }
  return {base,identity:{schema:'officina-lumen-render/1',origin,ports,sha256:digest(JSON.stringify(ports))}};
 }catch(e){return {error:e.code?'Port LUMEN ou manifeste indisponible':e.message};}
}
export async function serveLumenSource(source,path,req,res){
 if(!['GET','HEAD'].includes(req.method))return false;
 const head=req.method==='HEAD',send=(status,type,body)=>res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(head?undefined:body);
 if(path==='/speculum-lumen-manifest.json'){
  if(!source?.identity){send(503,'application/json',JSON.stringify({error:source?.error??'Origins non raccordé'}));return true;}
  send(200,'application/json',JSON.stringify(source.identity));return true;
 }
 if(!path.startsWith('/speculum-lumen-adapters/'))return false;
 const entry=source?.identity?.ports.find(p=>p.url===path);
 if(!entry){send(404,'application/json',JSON.stringify({error:'Port LUMEN non autorisé'}));return true;}
 try{
  const data=await bytes(source.base,entry.path);
  if(digest(data)!==entry.sha256)throw Error('Port modifié depuis montage');
  send(200,'text/javascript; charset=utf-8',data);
 }catch(e){send(409,'application/json',JSON.stringify({error:e.code?'Port LUMEN indisponible':e.message}));}
 return true;
}
