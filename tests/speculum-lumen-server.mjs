// Scoped test of the actual production read-only mount. No gameplay/GLB routes.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {prepareLumenSource,serveLumenSource} from '../lib/speculum-lumen-source.mjs';
const source=await prepareLumenSource(process.env.LUMEN_ORIGINS);
if(!source?.identity)throw Error(source?.error);
const types={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm'};
const files=new Set(['speculum-lumen.html','speculum-lumen.mjs','speculum-lumen.css','style.css','lib/speculum-inspection.mjs','lib/speculum-lumen.mjs','three/build/three.module.js',
 'lib/actus.mjs','lib/glb-view.mjs','lib/interactions.mjs','lib/origins-actions.mjs','lib/luminis-glb.mjs',
 ...['loaders/GLTFLoader.js','loaders/KTX2Loader.js','loaders/DRACOLoader.js','utils/BufferGeometryUtils.js',
 'utils/WorkerPool.js','math/ColorSpaces.js','libs/meshopt_decoder.module.js','libs/ktx-parse.module.js',
 'libs/zstddec.module.js','libs/basis/basis_transcoder.js','libs/basis/basis_transcoder.wasm'].map(s=>'three/examples/jsm/'+s)]);
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;if(await serveLumenSource(source,path,req,res))return;
 const f=path.slice(1);if(!files.has(f)){res.writeHead(404).end();return;}
 try{const b=await readFile(new URL('../'+f,import.meta.url));res.writeHead(200,{'Content-Type':types[f.slice(f.lastIndexOf('.'))]}).end(b);}catch{res.writeHead(404).end();}
}).listen(0,'127.0.0.1',function(){console.log('http://127.0.0.1:'+this.address().port);});
