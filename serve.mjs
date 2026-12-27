import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,realpath,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';

const root=await realpath(fileURLToPath(new URL('.',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.wasm':'application/wasm'};
// Explicit opt-in; expose only the three inspected assets and their render adapters.
const origins=process.env.OFFICINA_ORIGINS;
const routes=new Map();
let manifest=null;
if(origins){
  const base=await realpath(origins);
  const catalog=JSON.parse(await readFile(resolve(base,'assets/catalog.json'),'utf8'));
  const ids=['humans-superhero-female-fullbody','humans-superhero-male-fullbody','animations-ual1-standard'];
  const models=ids.map(id=>{
    const model=catalog.models.find(m=>m.id===id);
    if(!model || !/^assets\/models\/[a-zA-Z0-9_./ -]+\.glb$/.test(model.file) || model.file.split('/').includes('..'))throw Error('Ressource SPECULUM manquante ou invalide : '+id);
    routes.set('/speculum-assets/'+id+'.glb',resolve(base,model.file));
    return {id,sha256:model.sha256};
  });
  for(const name of ['organism-rig','garment-presentation','humanitas'])routes.set('/speculum-adapters/'+name+'.js',resolve(base,'src',name+'.js'));
  manifest={version:JSON.parse(await readFile(resolve(base,'package.json'),'utf8')).version,models};
}
const port=Number(process.argv[2]??8780);
createServer(async(req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405).end();return;}
    if(path==='/speculum-manifest.json'&&manifest){
      res.writeHead(200,{'Content-Type':types['.json'],'Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:JSON.stringify(manifest));return;
    }
    const allowed=routes.get(path);
    const file=await realpath(allowed??resolve(root,'.'+(path==='/'?'/index.html':path)));
    if ((!allowed&&!file.startsWith(root+sep)) || !(await stat(file)).isFile()) throw Error();
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch {res.writeHead(404).end('Fichier introuvable');}
}).listen(port,'127.0.0.1',()=>console.log('OFFICINA · http://127.0.0.1:'+port));
