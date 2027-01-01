import {prepareSignals,serveSignals,prepareUrbisSource,serveUrbisSource} from './lib/urbis-source.mjs';
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
const nativeContactus=async base=>(await import('./lib/contactus-run.mjs')).nativeContactus(base);
const nativeContactWitness=async base=>(await import('./lib/contact-witness.mjs')).nativeContactWitness(base);
const nativeTechnica=async base=>(await import('./lib/technica-native.mjs')).nativeTechnica(base);
const nativeFootball=async base=>(await import('./lib/football-native.mjs')).nativeFootball(base);
const nativeSensorium=async base=>(await import('./lib/sensorium-native.mjs')).nativeSensorium(base);
import {prepareKartSource,serveKartSource} from './lib/kart-source.mjs';
import {prepareLumenSource,serveLumenSource} from './lib/speculum-lumen-source.mjs';
import {prepareSpeculumSource,serveSpeculumSource} from './lib/speculum-source.mjs';
import {gameAssetDescriptor,verifiedAsset} from './lib/asset-provenance.mjs';
import {avatarId,MAX_SESSION_JSON,identity} from './lib/session-replay.mjs';
import {createReadStream} from 'node:fs';
import {stat,realpath,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';

const root=await realpath(fileURLToPath(new URL('.',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.wasm':'application/wasm'};
// Explicit opt-in; expose only the three inspected assets and their render adapters.
const lite=process.env.OFFICINA_AUTONOMIA==="1";
const origins=process.env.OFFICINA_ORIGINS;
const routes=new Map();let assetChecks=new Map();let speculumSource=null,baselineSource=null,lumenSource=null,kartSource=null,urbisSource=null,signalSource=null;
let manifest=null,footballManifest=null,originsBase=null,nativePromise=null,technicaPromise=null,technicaBusy=false,contactusPromise=null,contactusBusy=false;
const encounterLog=[];
const sessions=new Map(),sensorSessions=new Map();let sensoriumPromise=null;
function installSensorium(session){const id=randomUUID();if(sensorSessions.size>=8)sensorSessions.delete(sensorSessions.keys().next().value);sensorSessions.set(id,session);return id;}
function installSession(session,avatar){avatarId(avatar);session.avatar=avatar;const id=randomUUID();if(sessions.size>=8)sessions.delete(sessions.keys().next().value);sessions.set(id,session);return id;}
let utilitas,connecting=false,problem=''
async function connect(directory,interactive=false){
  const source=await prepareSpeculumSource(directory)
  if(interactive)for(const model of source.manifest.models)await verifiedAsset(source.base,model)
  const staged={speculumSource:source,originsBase:source.base,assetChecks:new Map()}
  const {speculumSource,originsBase,assetChecks}=staged
  let manifest,footballManifest=null,lumenSource=null,baselineSource=null,kartSource=null,urbisSource=null,signalSource=null
  const base=originsBase,{catalog,distribution}=speculumSource,models=speculumSource.manifest.models;
  manifest=speculumSource.manifest;signalSource=await prepareSignals(base);
  if(!lite){manifest.origin=await identity(base);lumenSource=await prepareLumenSource(base,manifest.origin);kartSource=await prepareKartSource(base,manifest.origin);urbisSource=await prepareUrbisSource(base,manifest.origin);}
  if(!lite&&process.env.OFFICINA_ORIGINS_BASELINE){baselineSource=await prepareSpeculumSource(process.env.OFFICINA_ORIGINS_BASELINE,'speculum-baseline');baselineSource.manifest.origin=await identity(baselineSource.base);}
  for(const m of catalog.models){
    if(!/^[a-zA-Z0-9_-]+$/.test(m.id))continue;
    try{assetChecks.set('/registrum-assets/'+m.id+'.glb',gameAssetDescriptor(catalog,distribution,m.id));}
    catch{ /* Non admissible dans ACTUS, conserver les autres fiches. */ }
  }
  const sportIds=['football-district','football-ball','football-stadium'];
  const sports=catalog.models.filter(m=>sportIds.includes(m.id));
  if(!lite&&sports.length===3&&sports.every(m=>/^assets\/models\/[a-zA-Z0-9_./ -]+\.glb$/.test(m.file)&&!m.file.split('/').includes('..'))){
    for(const m of sports.filter(m=>m.id!=='football-stadium'))assetChecks.set('/football-assets/'+m.id+'.glb',gameAssetDescriptor(catalog,distribution,m.id));
    footballManifest={version:manifest.version,models:[...models,...sports.map(({id,role,file,sha256,license})=>({id,role,file,sha256,license}))]};
  }

  return {...staged,manifest,footballManifest,lumenSource,kartSource,urbisSource,signalSource,baselineSource,utilitas:!lite&&createPort(base,catalog)}
}
import {createPort} from './lib/utilitas-port.mjs'
async function mount(path,interactive){
  connecting=true
  try{
    const next=await connect(path,interactive)
    ;({speculumSource,originsBase,assetChecks,manifest,footballManifest,lumenSource,kartSource,urbisSource,signalSource,baselineSource,utilitas}=next)
    problem=''
  }catch(e){problem=e.code==='ENOENT'?'Dossier introuvable ou installation incomplète.':e.message}
  finally{connecting=false}
}
if(origins)await mount(origins,false)
const port=Number(process.argv[2]??8780);
createServer(async(req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const json=(code,value)=>res.writeHead(code,{'Content-Type':types['.json'],'Cache-Control':'no-store'}).end(JSON.stringify(value));
    if(path==='/raccord'){
      const host=req.headers.host
      if(!['127.0.0.1:'+port,'localhost:'+port].includes(host))return json(403,{error:'Accès local requis'})
      if(req.method==='GET')return json(200,{linked:!!originsBase,error:problem})
      if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return json(403,{error:'Origine locale requise'})
      if(originsBase||connecting)return json(409,{error:'Raccordement déjà effectué ou en cours.'})
      let body=''
      req.setEncoding('utf8')
      for await(const part of req){body+=part;if(body.length>4096)return json(413,{error:'Chemin trop long'})}
      let directory
      try{directory=JSON.parse(body).directory}catch{}
      if(typeof directory!=='string'||!directory.trim())return json(400,{error:'Chemin du dépôt requis'})
      if(originsBase||connecting)return json(409,{error:'Raccordement déjà demandé.'})
      await mount(directory.trim(),true)
      return json(originsBase?200:422,{linked:!!originsBase,error:problem})
    }
    if(lite&&(!['GET','HEAD'].includes(req.method)||path==='/sensorium-manifest.json'))return json(503,{error:'Mode local AUTONOMIA'});
    if(path==='/metria-encounters'&&req.method==='GET'){
      if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return json(403,{error:'Accès local requis'})
      return json(200,{version:manifest?.version,events:encounterLog})
    }
    if(path==='/utilitas'&&req.method==='POST'){
      if(!utilitas)return json(503,{error:'Définir OFFICINA_ORIGINS au démarrage'})
      if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host)||req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return json(403,{error:'Origine locale requise'})
      try{
        let body=''
        for await(const part of req){body+=part;if(body.length>2048)return json(413,{error:'Requête trop grande'})}
        const result=await utilitas.send(JSON.parse(body))
        if(result.timing){
          encounterLog.unshift(result.timing)
          if(encounterLog.length>256)encounterLog.pop()
        }
        return json(result.error?409:200,result)
      }catch(e){return json(400,{error:e.message})}
    }
    if(path==='/sensorium-manifest.json'&&req.method==='GET'){
      if(!originsBase)return json(503,{error:'Origins non raccordé : définir OFFICINA_ORIGINS'});
      try{return json(200,(await(sensoriumPromise??=nativeSensorium(originsBase))).available());}
      catch(e){return json(503,{error:e.message});}
    }
    if(path==='/sensorium-session'&&req.method==='POST'){
      if(!originsBase)return json(503,{error:'Origins non raccordé : définir OFFICINA_ORIGINS'});
      if(!/^127\.0\.0\.1(?::[0-9]+)?$|^localhost(?::[0-9]+)?$/.test(req.headers.host||'') ||
         req.headers.origin!=='http://'+req.headers.host || req.headers['content-type']!=='application/json')return json(403,{error:'Origine locale requise'});
      let body='';for await(const chunk of req){body+=chunk;if(body.length>MAX_SESSION_JSON)return json(413,{error:'Requête trop grande'});}
      try{
        const command=JSON.parse(body),engine=await(sensoriumPromise??=nativeSensorium(originsBase));
        if(command.op==='matrix')return json(200,{matrix:engine.matrix()});
        if(command.op==='create'){const session=engine.create(command.config);return json(200,{id:installSensorium(session),state:engine.snapshot(session)});}
        if(command.op==='import'){const session=await engine.importRun(command.artifact);return json(200,{id:installSensorium(session),state:engine.snapshot(session)});}
        let session=sensorSessions.get(command.id);if(!session)return json(404,{error:'Session expirée'});
        if(command.op==='reset'){session=engine.create(session.config);sensorSessions.set(command.id,session);return json(200,{state:engine.snapshot(session)});}
        if(command.op==='export')return json(200,{artifact:await engine.exportRun(session)});
        if(command.op==='state')return json(200,{state:engine.snapshot(session)});
        if(command.op==='step')return json(200,{state:engine.step(session,command)});
        return json(400,{error:'Opération invalide'});
      }catch(e){return json(400,{error:e.message});}
    }
    if(path==='/football-manifest.json'&&footballManifest&&req.method==='GET')return json(200,footballManifest);
    if(['/football-session','/technica-trial','/contactus-trial','/technica-witness'].includes(path)&&footballManifest&&req.method==='POST'){
      // Local, same-origin JSON only. Requests advance explicit fixed steps.
      if(!/^127\.0\.0\.1(?::[0-9]+)?$|^localhost(?::[0-9]+)?$/.test(req.headers.host||'') ||
         req.headers.origin!=='http://'+req.headers.host || req.headers['content-type']!=='application/json')return json(403,{error:'Origine locale requise'});
      let body='';for await(const chunk of req){body+=chunk;if(body.length>(path==='/football-session'?MAX_SESSION_JSON:4096))return json(413,{error:'Requête trop grande'});}
      try{
        const command=JSON.parse(body);
        if(path==='/technica-witness')return json(200,await nativeContactWitness(originsBase));
        if(path==='/contactus-trial'){
          if(contactusBusy)return json(429,{error:'Un essai CONTACTUS est en cours'});
          contactusBusy=true;
          try{const engine=await(contactusPromise??=nativeContactus(originsBase));return json(200,await engine.trial(command));}
          finally{contactusBusy=false;}
        }
        if(path==='/technica-trial'){
          if(technicaBusy)return json(429,{error:'Un essai est en cours'});
          technicaBusy=true;
          try{const engine=await(technicaPromise??=nativeTechnica(originsBase));return json(200,await engine.trial(command));}
          finally{technicaBusy=false;}
        }
        const native=await(nativePromise??=nativeFootball(originsBase));
        if(command.op==='create'){
          const avatar=command.avatar??'male';avatarId(avatar);const session=native.create();const id=installSession(session,avatar);return json(200,{id,state:native.snapshot(session)});
        }
        if(command.op==='import'){
          const avatar=command.avatar??'male';avatarId(avatar);
          const session=await native.importRun(command.artifact,footballManifest.models,avatar);
          const id=installSession(session,avatar);return json(200,{id,state:native.snapshot(session),benchmark:native.benchmark(session)});
        }
        let session=sessions.get(command.id);if(!session)return json(404,{error:'Session expirée'});
        if(command.op==='reset'){const avatar=session.avatar;session=native.create();session.avatar=avatar;sessions.set(command.id,session);return json(200,{state:native.snapshot(session)});}
        if(command.op==='state')return json(200,{state:native.snapshot(session),benchmark:native.benchmark(session)});
        if(command.op==='export')return json(200,{artifact:await native.exportRun(session,footballManifest.models,session.avatar)});
        if(command.op==='step')return json(200,{state:native.step(session,command),benchmark:native.benchmark(session)});
        return json(400,{error:'Opération invalide'});
      }catch(e){return json(400,{error:e.message});}
    }
    if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405).end();return;}
    if(await serveSignals(signalSource,path,req,res))return;
    if(await serveUrbisSource(urbisSource,path,req,res))return;
    if(await serveKartSource(kartSource,path,req,res))return;
    if(await serveLumenSource(lumenSource,path,req,res))return;
    if(await serveSpeculumSource(speculumSource,path,req,res)||await serveSpeculumSource(baselineSource,path,req,res))return;
    const asset=assetChecks.get(path);
    if(asset){try{const bytes=await verifiedAsset(originsBase,asset);res.writeHead(200,{'Content-Type':types['.glb'],'Content-Length':bytes.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(req.method==='HEAD'?undefined:bytes);}
      catch(e){return json(409,{error:e.message});}return;}
    const allowed=routes.get(path);
    const file=await realpath(allowed??resolve(root,'.'+(path==='/'?'/index.html':path)));
    if ((!allowed&&!file.startsWith(root+sep)) || (allowed&&!file.startsWith(originsBase+sep)) || !(await stat(file)).isFile()) throw Error();
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch {res.writeHead(404).end('Fichier introuvable');}
}).listen(port,'127.0.0.1',()=>console.log('OFFICINA · http://127.0.0.1:'+port));
