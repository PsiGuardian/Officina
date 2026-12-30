// Explicit, read-only SPECULUM source mounts. The optional baseline has its
// own root and whitelist; neither model libraries nor arbitrary source files
// become HTTP routes. The render identity fingerprints only admitted ports.
import {realpath,readFile,stat} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {gameAssetDescriptor,verifiedAsset} from './asset-provenance.mjs';
const ids=['humans-superhero-female-fullbody','humans-superhero-male-fullbody','animations-ual1-standard'];
const hydros='vendor/frameworks/hydros/2283dd1ceb0756d182d0f0f01881dfc994455c28/'
const integrity={
 "vendor/frameworks/morphos/b827c1b6b2c75ed6b30f4e6c4a7a229d4c01d6d4/src/geometry/surface-map.js": "44021905c96ba3ee10546d1ffb6f043d2561e3d95d6d3f0fee573f05022985c8",
 "vendor/frameworks/hydros/79ce7251fbf2011cbe9dcbe9ebe7f3ee9e067c1b/textile-dynamics.js": "b3505dffea73ff26a00852c34d503a8f9e115b9a3f436b13517e6545f1402bc0",
 "vendor/frameworks/hydros/79ce7251fbf2011cbe9dcbe9ebe7f3ee9e067c1b/triangle-contacts.js": "21570b133c771de510ea3efb44a6e2a456442fac872f28c35cfc0284b8d9fbad",
 "vendor/frameworks/hydros/5c11da6e0546f7bef481a2a1438a25cd8e92ab8a/textile-dynamics.js": "7086af1824b1bdcc9da22aec6f9dca87893fb9ae7c95e400ce56101d0b17c5d5",
 "vendor/frameworks/hydros/788c14304afb6856d247fddb4338be610d327615/porous-relief.js": "0ce69aba41c1dd62f9c18a02ccb6f9221a79a19c8aacfc583715f6c0b0994068",
 "vendor/frameworks/hydros/c1dc4cf7b29b97619a2dc758883387a9a89a8e32/porous-relief.js": "585c02a539e226af504242d1e365521c16b0232dcbc5fad4a1099bd862cf4f2e",
 "differentiatio.js": "02af5d3b2ad85ab7aeaf5d0b0e7a57e29c0300bd729ca10511f0a87705a891ec",
 "materials.js": "19a3ad194bb66de4cd4f39d39b57caa92e172b0e52afbdd4ab4dd480accd27c1",
 "matter.js": "3a4f93166b8b4f35bc680a090a8f8f1a7b01b5b8b2f47b90e86d0391c09a226d",
 "spatial-matter.js": "9cd8b6ca696212d9f31917f1675ffa46eb55c1bf2e595d5978ea0cddd39676c9",
 "work-budget.js": "c546dd4d4b6ed3db8854eba3d441b884f25b23907f073abade52c8374d694f75"
}
const adapters=['tela-support','tela-presentation','operatio','dexteritas','naturalitas','view-look-presentation','contactus-motion','grip-presentation','domus-kit','corpus-workshop','autonomia','viator-input','fluiditas','organism-rig','garment-presentation','humanitas','garment-dynamics','ornatus-presentation','macula-presentation','body-shape-presentation','respiratio-presentation','respiratio','contact-presentation','balance-presentation','calceus-presentation','human-locomotion','nutrition-condition','vital-contract','quiescentia','eventum','spatium','ual-morphology-presentation','gait-calibration','gressus-presentation'];
const sha=x=>createHash('sha256').update(x).digest('hex');
const types={'.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.glb':'model/gltf-binary','.json':'application/json; charset=utf-8'};
const json=(res,code,value,head=false)=>res.writeHead(code,{'Content-Type':types['.json'],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(head?undefined:JSON.stringify(value));
async function safeFile(base,path){const file=await realpath(path);if(!file.startsWith(base+sep)||!(await stat(file)).isFile())throw Error('Port SPECULUM hors du dépôt autorisé');return file;}
export async function prepareSpeculumSource(directory,label='speculum'){
 if(!['speculum','speculum-baseline'].includes(label))throw Error('Montage SPECULUM invalide');
 const base=await realpath(directory),read=async p=>JSON.parse(await readFile(await safeFile(base,resolve(base,p)),'utf8'));
 const catalog=await read('assets/catalog.json'),distribution=await read('assets/GLB_MANIFEST.json'),pkg=await read('package.json'),models=ids.map(id=>gameAssetDescriptor(catalog,distribution,id)),routes=new Map(),assets=new Map();
 for(const model of models)assets.set('/'+label+'-assets/'+model.id+'.glb',model);
 for(const name of adapters)routes.set('/'+label+'-adapters/'+name+'.js',{file:resolve(base,'src',name+'.js'),name:'src/'+name+'.js'});
 if(label==='speculum')for(const [file,expected] of Object.entries(integrity)){
  const name=file.includes('/')?file:hydros+file
  routes.set('/'+name,{file:resolve(base,name),name,expected})
 }
 const calendar=pkg.imports?.['#coupling-calendar'];if(calendar!==undefined){if(typeof calendar!=='string'||!/^\.\/vendor\/frameworks\/coupling\/[a-f0-9]{40,64}\/src\/event-calendar\.mjs$/.test(calendar))throw Error('Port COUPLING calendrier incompatible');routes.set('/'+label+'-adapters/coupling-calendar.mjs',{file:resolve(base,calendar),name:calendar.slice(2)});}
 const ports=[];for(const row of routes.values()){try{const file=await safeFile(base,row.file),bytes=await readFile(file);if(row.expected&&sha(bytes)!==row.expected)throw Error('Empreinte du module invalide · '+row.name);ports.push({path:row.name,sha256:sha(bytes)});}catch(e){if(e.code!=='ENOENT')throw e;ports.push({path:row.name,sha256:null});}}
 const renderIdentity={schema:'officina-speculum-render/1',version:pkg.version,ports,sha256:sha(JSON.stringify(ports))};
 return {label,base,catalog,distribution,routes,assets,manifest:{version:pkg.version,origin:null,models,renderIdentity}};
}
export async function serveSpeculumSource(source,path,req,res){
 if(!source||!['GET','HEAD'].includes(req.method))return false;
 const head=req.method==='HEAD';
 if(path==='/'+source.label+'-manifest.json'){json(res,200,source.manifest,head);return true;}
 const asset=source.assets.get(path);
 if(asset){try{const bytes=await verifiedAsset(source.base,asset);res.writeHead(200,{'Content-Type':types['.glb'],'Content-Length':bytes.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(head?undefined:bytes);}catch(e){json(res,409,{error:e.message},head);}return true;}
 const row=source.routes.get(path);if(!row)return false;
 try{const file=await safeFile(source.base,row.file),bytes=await readFile(file),expected=source.manifest.renderIdentity.ports.find(p=>p.path===row.name)?.sha256;if(!expected||sha(bytes)!==expected)throw Error('Port modifié depuis montage : '+row.name);res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(head?undefined:bytes);}catch(e){json(res,409,{error:e.message},head);}
 return true;
}
