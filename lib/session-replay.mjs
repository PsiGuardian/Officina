import {join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readdir,readFile,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

export const SESSION_SCHEMA='officina-pediludium-session/1';
export const MAX_INPUTS=4096,MAX_TICKS=21600,MAX_SESSION_JSON=1024*1024;
const hash=x=>createHash('sha256').update(x).digest('hex');
const exec=promisify(execFile);
const KEYS=['forward','back','left','right','run'];
const MODEL_IDS=['football-district','football-ball','animations-ual1-standard'];
export function canonical(value){
 return JSON.stringify(value,(_,v)=>{
  if(typeof v==='number'&&!Number.isFinite(v))throw Error('État natif non fini');
  if(v&&typeof v==='object'&&!Array.isArray(v))return Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]]));
  return v;
 });
}
export const fingerprint=value=>hash(canonical(value));
export function avatarId(avatar='male'){if(!['male','female'].includes(avatar))throw Error('Avatar incompatible');return 'humans-superhero-'+avatar+'-fullbody';}
export function normalizeCommand({input={},steps=1,kick=null,power=1}={}){
 if(!Number.isInteger(steps)||steps<0||steps>6||!Number.isFinite(power)||power<.3||power>1||kick!==null&&!['shot','pass','lob'].includes(kick))throw Error('Commande invalide');
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Entrées invalides');
 return {input:Object.fromEntries(KEYS.map(k=>[k,input[k]===true])),steps,kick,power};
}
export function sceneIdentity(origin,models,avatar='male'){
 const ids=[...MODEL_IDS,avatarId(avatar)];
 const assets=ids.map(id=>{const m=models.find(x=>x.id===id);if(!m||!/^[a-f0-9]{64}$/.test(m.sha256))throw Error('Empreinte modèle manquante : '+id);return {id,sha256:m.sha256};});
 return {scene:'PEDILUDIUM/free-training',avatar,origin,assets,dt:1/60};
}
async function sourceFiles(base,dir,out){
 let rows;try{rows=await readdir(join(base,dir),{withFileTypes:true});}catch(e){if(e.code==='ENOENT')return;throw e;}
 for(const row of rows.sort((a,b)=>a.name.localeCompare(b.name))){
  const p=join(dir,row.name);
  if(row.isDirectory())await sourceFiles(base,p,out);
  else if(row.isFile()&&/\.(?:m?js|json)$/.test(row.name))out.push(p);
 }
}
async function gitIdentity(base){
 let commit=null,dirty=null;
 try{const top=(await exec('git',['rev-parse','--show-toplevel'],{cwd:base,timeout:3000})).stdout.trim();if(await realpath(top)!==await realpath(base))return {commit,dirty};const head=(await exec('git',['rev-parse','HEAD'],{cwd:base,timeout:3000})).stdout.trim();if(/^[a-f0-9]{40,64}$/.test(head)){commit=head;dirty=!!(await exec('git',['status','--porcelain','--untracked-files=no'],{cwd:base,timeout:3000})).stdout.trim();}}catch{}return {commit,dirty};
}
export async function identity(base){
 const files=['package.json'];for(const dir of ['src','vendor/frameworks','frameworks'])await sourceFiles(base,dir,files);
 files.sort();const digests=await Promise.all(files.map(async p=>[p.split(sep).join('/'),hash(await readFile(join(base,p)))]));
 const {commit,dirty}=await gitIdentity(base);
 const officinaBase=fileURLToPath(new URL('../',import.meta.url)),officina=await gitIdentity(officinaBase),officinaVersion=JSON.parse(await readFile(join(officinaBase,'package.json'),'utf8')).version;
 const version=JSON.parse(await readFile(join(base,'package.json'),'utf8')).version;
 const adapter=hash(await readFile(new URL('./football-native.mjs',import.meta.url)));
 const protocol=hash(await readFile(new URL(import.meta.url)));
 return {version,commit,dirty,officinaVersion,officinaCommit:officina.commit,officinaDirty:officina.dirty,sourceTreeSha256:fingerprint(digests),sourceFiles:digests.length,adapterSha256:adapter,protocolSha256:protocol};
}
export function compatible(artifact,current,{schema=SESSION_SCHEMA,normalize=normalizeCommand,maxInputs=MAX_INPUTS,maxTicks=MAX_TICKS}={}){
 if(!artifact||artifact.schema!==schema||artifact.fault)throw Error('Session incompatible ou interrompue en erreur');
 if(canonical(artifact.identity)!==canonical(current))throw Error('Session incompatible : scène, modèle, version ou empreinte source différente');
 if(!Array.isArray(artifact.inputs)||artifact.inputs.length>maxInputs||!artifact.final||!Number.isInteger(artifact.final.ticks)||artifact.final.ticks<0||artifact.final.ticks>maxTicks||!/^[a-f0-9]{64}$/.test(artifact.final.sha256))throw Error('Journal de session invalide');
 let tick=0;
 for(const [index,row] of artifact.inputs.entries()){
  if(!row||row.index!==index||row.tick!==tick||!row.command)throw Error('Ordre causal du journal invalide');
  const command=normalize(row.command);
  if(canonical(command)!==canonical(row.command))throw Error('Commande enregistrée invalide');
  tick+=command.steps;if(tick>maxTicks)throw Error('Durée de session excessive');
 }
 if(tick!==artifact.final.ticks)throw Error('Chronologie incompatible');
 return artifact;
}
export function exportSession(s,scene,snapshot,{schema=SESSION_SCHEMA}={}){
 let state=null,sha256=null;try{const {lastCpuMs,...current}=snapshot(s);state=current;sha256=stateFingerprint(s);}catch(e){if(!s.fault)throw e;}
 return {schema,identity:scene,inputs:structuredClone(s.history),final:{ticks:s.ticks,sha256,state},fault:s.fault??null};
}
export const stateFingerprint=s=>fingerprint({ticks:s.ticks,world:s.w,commands:s.commands});
export function replaySession(artifact,scene,create,step,snapshot,policy){
 compatible(artifact,scene,policy);
 const trial=create();
 for(const row of artifact.inputs)step(trial,{...row.command,expectedSequence:row.index});
 const {lastCpuMs,...state}=snapshot(trial);
 if(stateFingerprint(trial)!==artifact.final.sha256||canonical(state)!==canonical(artifact.final.state))throw Error('État final différent : reprise refusée');
 return trial;
}
