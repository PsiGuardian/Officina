// Read-only local ports. Each adapter declares every admitted file and route.
import {realpath,readFile,stat} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
const digest=b=>createHash('sha256').update(b).digest('hex');
async function bytes(base,path){
 const expected=resolve(base,path),file=await realpath(expected),info=await stat(file);
 if(file!==expected||!file.startsWith(base+sep)||!info.isFile()||info.size>(path.endsWith('.glb')?6:1)*1024*1024)throw Error('Port hors dépôt ou trop grand');
 const data=await readFile(file);if(data.length!==info.size)throw Error('Port modifié');return data;
}
export function checkedSource({label,schema,paths,manifestURL,prefix,route=path=>path}){
async function prepare(directory,origin=null){
 if(!directory)return null;
 try{
  const base=await realpath(directory),manifest=String(await bytes(base,'SHA256SUMS')).split(/\r?\n/),ports=[];
  for(const path of paths){
   const hash=digest(await bytes(base,path)),rows=manifest.filter(line=>line.slice(66)===path);
   if(rows.length!==1||rows[0].slice(0,64)!==hash)throw Error('Port non vérifié : '+path);
   ports.push({path,sha256:hash,url:prefix+route(path)});
  }
  return {base,identity:{schema,origin,ports,sha256:digest(JSON.stringify(ports))}};
 }catch(e){return {error:e.code?'Port '+label+' ou manifeste indisponible':e.message};}
}
async function serve(source,path,req,res){
 if(!['GET','HEAD'].includes(req.method))return false;
 const head=req.method==='HEAD',send=(status,type,body)=>res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(head?undefined:body);
 if(path===manifestURL){
  if(!source?.identity){send(503,'application/json',JSON.stringify({error:source?.error??'Origins non raccordé'}));return true;}
  send(200,'application/json',JSON.stringify(source.identity));return true;
 }
 if(!path.startsWith(prefix))return false;
 const entry=source?.identity?.ports.find(p=>p.url===path);
 if(!entry){send(404,'application/json',JSON.stringify({error:'Port '+label+' non autorisé'}));return true;}
 try{
  const data=await bytes(source.base,entry.path);
  if(digest(data)!==entry.sha256)throw Error('Port modifié depuis montage');
  send(200,entry.path.endsWith('.glb')?'model/gltf-binary':entry.path.endsWith('.webp')?'image/webp':entry.path.endsWith('.hdr')?'application/octet-stream':'text/javascript; charset=utf-8',data);
 }catch(e){send(409,'application/json',JSON.stringify({error:e.code?'Port '+label+' indisponible':e.message}));}
 return true;
}
return {prepare,serve};
}
