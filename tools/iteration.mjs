// No game/server process. A watch session owns its two GLBs and contacts.
import {parseArgs} from 'node:util';
import {spawnSync} from 'node:child_process';
import {readFileSync,watch,writeFileSync} from 'node:fs';
import {resolve,join,basename,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {files,init,sources,digest,assertBase,variant,makePatch} from './iteration-loader.mjs';
import {footballReplay,checkReplay,passes} from './football-replay.mjs';

export function compare(before,after){
 const reference=new Map(before.rows.map(r=>[r.id,r]));
 const fixed=[],lost=[],failed=[];
 assert.equal(reference.size,before.rows.length);
 for(const row of after.rows){
  const old=reference.get(row.id);
  assert.ok(old,'Cas inconnu ou dupliqué '+row.id);
  reference.delete(row.id);
  if(!passes(row))failed.push(row.id);
  if(passes(old)&&!passes(row))lost.push(row.id);
  if(!passes(old)&&passes(row))fixed.push(row.id);
 }
 assert.equal(reference.size,0,'Échantillon incomplet');
 return {fixed,lost,failed};
}
function revision(dir){
 const head=spawnSync('git',['rev-parse','--show-toplevel','HEAD'],{cwd:dir,encoding:'utf8'});
 if(head.status!==0)return null;
 const [top,sha]=head.stdout.trim().split(/\r?\n/);
 return resolve(top)===resolve(dir)?sha:null;
}
export function report(root,base,data,result,changes,ms,assets,quick){
 const here=dirname(fileURLToPath(new URL('../package.json',import.meta.url)));
 const info=dir=>({head:revision(dir),version:JSON.parse(readFileSync(join(dir,'package.json'),'utf8')).version});
 return {schema:1,scope:quick?'probe':'full',node:process.version,origins:info(root),officina:info(here),
  baseSHA256:digest(base),candidateSHA256:digest(data),files,assets,elapsedMs:ms,
  cases:result.rows.length,accepted:result.rows.filter(passes).length,changes,
  failures:result.rows.filter(r=>!passes(r)),shots:result.shots};
}
const median=values=>values.toSorted((a,b)=>a-b)[Math.floor(values.length/2)];
async function main(){
 const {values:v,positionals}=parseArgs({allowPositionals:true,options:{
  report:{type:'string'},work:{type:'string'},init:{type:'string'},patch:{type:'string'},
  full:{type:'boolean'},watch:{type:'boolean'},bench:{type:'boolean'}
 }});
 assert.ok(positionals.length<=1);
 const root=resolve(positionals[0]||process.env.GESTUS_ORIGINS||process.env.OFFICINA_ORIGINS||'../arkhe-origins');
 const dir=v.work?resolve(v.work):root;
 assert.ok([v.init,v.watch,v.patch,v.bench].filter(Boolean).length<=1,'Choisir un seul mode.');
 if(v.report)assert.ok(!v.init&&!v.bench&&!v.watch,'Le rapport demande un essai unique.');
 if(v.init){
  assert.ok(!v.work);init(root,resolve(v.init));
  console.log('Espace de travail créé',resolve(v.init));return;
 }
 if(v.patch)assert.ok(v.work,'Préciser --work pour créer un patch.');
 const start=performance.now(),base=v.work?assertBase(root,dir):sources(root);
 const {replay,src,assets}=await footballReplay(root);
 const native={...await src('football-boots'),...await src('football-presentation')};
 const quick=!(v.full||v.patch);
 assert.deepEqual(sources(root),base,'Relancer après modification des fichiers de référence.');
 const reference=replay(native,{quick});
 if(!quick)checkReplay(reference);
 console.log('Préparation et référence',reference.rows.length,'poses,',Math.round(performance.now()-start),'ms');
 async function evaluate(data){
  const t=performance.now(),modules=await variant(root,data);
  const result=replay(modules,{quick});
  const changes=compare(reference,result);
  return {changes,result,ms:performance.now()-t};
 }
 if(v.bench){
  const data=sources(dir);
  const all=replay(native);
  checkReplay(all);
  const short=replay(native,{quick:true});
  const ids=new Set(short.rows.map(r=>r.id));
  assert.deepEqual(short.rows,all.rows.filter(r=>ids.has(r.id)));
  const series={quick:[],full:[]};
  for(let i=0;i<8;i++){
   for(const mode of (i%2?['quick','full']:['full','quick'])){
    const t=performance.now();
    const modules=await variant(root,data);
    const sparse=mode==='quick',after=replay(modules,{quick:sparse});
    const diff=compare(sparse?short:all,after);
    const ms=performance.now()-t;
    if(!sparse)checkReplay(after);
    assert.deepEqual(diff.lost,[]);
    if(i>0)series[mode].push(+ms.toFixed(2));
   }
  }
  for(const [name,values] of Object.entries(series))console.log(name,JSON.stringify(values),'médiane',median(values),'ms');
  return;
 }
 let last,rounds=0;
 async function run(){
  const data=sources(dir),key=digest(data);
  if(last===key)return;
  rounds++;
  const {result,changes:{fixed,lost,failed},ms}=await evaluate(data);
  const n=result.rows.length;
  console.log(quick?'Ciblé':'Complet',key.slice(0,10),ms.toFixed(1)+' ms',n-failed.length+'/'+n,'réussis,',fixed.length,'corrigés,',lost.length,'régressions');
  if(failed.length)console.log('À revoir',failed.join(', '));
  if(v.report){
   const evidence=report(root,base,data,result,{fixed,lost,failed},ms,assets,quick);
   writeFileSync(v.report,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
  }
  if(!quick)checkReplay(result);
  assert.deepEqual(lost,[],'Régression individuelle');
  if(v.patch){
   const patch=makePatch(root,dir,data);
   writeFileSync(v.patch,patch,{flag:'wx'});
   console.log('Patch vérifié',v.patch);
  }
  last=key;
 }
 if(!v.watch){await run();return}
 let timer,busy=false,pending=false;
 async function flush(){
  if(busy){pending=true;return}
  busy=true;
  try{await run()}catch(error){last=null;console.error(error.message)}
  finally{busy=false}
  if(rounds>=64){watcher.close();console.log('64 variantes chargées. Relancer pour purger le cache des modules.');return}
  if(pending){pending=false;await flush()}
 }
 const watcher=watch(join(dir,'src'),(_,name)=>{
  if(name&&!files.includes(basename(name)))return;
  clearTimeout(timer);
  timer=setTimeout(flush,60);
 });
 console.log('Surveillance',join(dir,'src'),files.join(', '),'· relancer si les autres sources ou GLB changent.');
 await flush();
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 main().catch(error=>{console.error(error);process.exitCode=1});
}
