import {readFile,stat,mkdtemp,writeFile,rename,rm,mkdir,realpath} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {MAX_SCENE,readBundle,digest} from './lib/actus.mjs';

async function main(){
  const [file,directory]=process.argv.slice(2);
  if(!file||!directory)throw Error('Usage : node import-origins.mjs scene.actus.json /chemin/vers/ARKHE');
  const root=await realpath(directory);
  const pkg=JSON.parse(await readFile(join(root,'package.json'),'utf8'));
  if(pkg.name!=='arkhe-vivens'||!(await stat(join(root,'src','framework-vendors.js'))).isFile())throw Error('Dossier ARKHÉ Origins invalide.');
  const input=resolve(file);
  if((await stat(input)).size>MAX_SCENE*1.5)throw Error('Paquet ACTUS trop volumineux.');
  const bytes=await readFile(input);
  const {doc,bytesById}=await readBundle(JSON.parse(bytes),s=>new Uint8Array(Buffer.from(s,'base64')));
  const id=await digest(bytes);
  const parent=join(root,'local-assets','officina');
  await mkdir(parent,{recursive:true});
  const destination=join(parent,id);
  const stage=await mkdtemp(join(parent,'.import-'));
  try{
    const manifest={...doc,assets:doc.assets.map(({glb,...asset})=>({...asset,file:asset.sha256+'.glb'}))};
    const written=new Set();
    for(const a of manifest.assets){
      if(written.has(a.sha256))continue;
      await writeFile(join(stage,a.file),bytesById.get(a.id),{flag:'wx'});
      written.add(a.sha256);
    }
    await writeFile(join(stage,'scene.actus.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
    await writeFile(join(stage,'bundle.sha256'),id+'\n',{flag:'wx'});
    try{await rename(stage,destination);}
    catch(e){
      if(!['ENOTEMPTY','EEXIST'].includes(e.code))throw e;
      const previous=await readFile(join(destination,'scene.actus.json'),'utf8');
      if(previous!==JSON.stringify(manifest,null,2)+'\n')throw Error('Le catalogue existant diffère du paquet.');
      for(const a of manifest.assets)if(await digest(await readFile(join(destination,a.file)))!==a.sha256)throw Error('Une ressource déjà importée a été modifiée.');
    }
    console.log(destination);
  } finally {await rm(stage,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
