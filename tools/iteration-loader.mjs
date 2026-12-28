// Local source overlay. Resolve the real relative imports in Origins while
// supplying the exact, immutable text of both candidate modules to Node.
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

export const files=['football-boots.js','football-presentation.js'];
export function sources(dir){
 return Object.fromEntries(files.map(name=>[name,readFileSync(join(dir,'src',name),'utf8')]));
}
export function digest(data){
 return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}
export function init(root,dir){
 const base=sources(root);
 mkdirSync(dir);
 mkdirSync(join(dir,'src'));
 for(const name of files)writeFileSync(join(dir,'src',name),base[name],{flag:'wx'});
 writeFileSync(join(dir,'base.sha256'),digest(base)+'\n',{flag:'wx'});
}
export function assertBase(root,dir){
 const base=sources(root);
 assert.equal(readFileSync(join(dir,'base.sha256'),'utf8').trim(),digest(base),
  'Les sources de départ ont changé. Recréer un atelier dans un nouveau dossier.');
 return base;
}

let revision=0;
export async function variant(root,data){
 const urls=files.map(name=>pathToFileURL(resolve(root,'src',name)).href);
 const suffix='?officina='+ ++revision;
 const table=new Map(urls.map((url,i)=>[url+suffix,data[files[i]]]));
 const hook=registerHooks({
  resolve(id,context,next){
   const result=next(id,context);
   if(table.has(context.parentURL)&&urls.includes(result.url))return {...result,url:result.url+suffix};
   return result;
  },
  load(url,context,next){
   if(table.has(url))return {shortCircuit:true,format:'module',source:table.get(url)};
   return next(url,context);
  }
 });
 try{
  // Boot profile and presentation must reference the very same revision.
  const boots=await import(urls[0]+suffix);
  const pose=await import(urls[1]+suffix);
  assert.equal(typeof boots.footballBoots,'function');
  assert.equal(typeof pose.poseFootballGesture,'function');
  return {footballBoots:boots.footballBoots,poseFootballGesture:pose.poseFootballGesture};
 }finally{hook.deregister()}
}

export function makePatch(root,dir,checked){
 const base=assertBase(root,dir);
 assert.deepEqual(sources(dir),checked,'Le candidat a changé pendant les tests.');
 assert.notEqual(digest(base),digest(checked),'Aucune modification.');
 const tmp=mkdtempSync(join(tmpdir(),'officina-'));
 try{
  for(const [side,data] of [['a',base],['b',checked]]){
   mkdirSync(join(tmp,side,'src'),{recursive:true});
   for(const name of files)writeFileSync(join(tmp,side,'src',name),data[name]);
  }
  const diff=spawnSync('git',['diff','--no-index','--no-color','--no-prefix','--no-ext-diff','a/src','b/src'],{cwd:tmp,encoding:'utf8'});
  assert.equal(diff.status,1,diff.error?.message||diff.stderr);
  assert.ok(diff.stdout.startsWith('diff --git a/src/'));
  const check=spawnSync('git',['apply','--check','-'],{cwd:root,input:diff.stdout,encoding:'utf8'});
  assert.equal(check.status,0,check.error?.message||check.stderr);
  return diff.stdout;
 }finally{rmSync(tmp,{recursive:true,force:true})}
}
