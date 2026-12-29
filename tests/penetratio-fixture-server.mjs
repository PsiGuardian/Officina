// Qualification of the exact SPECULUM mounts without loading unrelated
// game/football services. Uses the same route implementation as serve.mjs.
import {createServer} from 'node:http';
import {realpath,readFile,stat} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSpeculumSource,serveSpeculumSource} from '../lib/speculum-source.mjs';
const root=await realpath(fileURLToPath(new URL('../',import.meta.url))),current=await prepareSpeculumSource(process.env.OFFICINA_ORIGINS),baseline=process.env.OFFICINA_ORIGINS_BASELINE?await prepareSpeculumSource(process.env.OFFICINA_ORIGINS_BASELINE,'speculum-baseline'):null;
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.wasm':'application/wasm','.json':'application/json','.png':'image/png'};
createServer(async(req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(await serveSpeculumSource(current,path,req,res)||await serveSpeculumSource(baseline,path,req,res))return;if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
 const file=await realpath(resolve(root,'.'+path));if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error('forbidden');const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404).end('not found');}}).listen(Number(process.argv[2]??8780),'127.0.0.1',()=>console.log('SPECULUM fixture ready'));
