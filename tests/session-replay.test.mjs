import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {nativeFootball} from '../lib/football-native.mjs';
import {compatible,sceneIdentity,normalizeCommand,SESSION_SCHEMA,identity,exportSession} from '../lib/session-replay.mjs';
const root=process.env.OFFICINA_ORIGINS&&resolve(process.env.OFFICINA_ORIGINS);
const clone=x=>JSON.parse(JSON.stringify(x));
const hashes=['football-district','football-ball','animations-ual1-standard','humans-superhero-male-fullbody','humans-superhero-female-fullbody'].map((id,i)=>({id,sha256:String(i+1).repeat(64)}));
test('ITERATIO-01: schema, scene SHA, sequence and command admission reject incompatible or modified records',()=>{
 const scene=sceneIdentity({version:'test',sourceTreeSha256:'a'.repeat(64)},hashes,'male');
 const artifact={schema:SESSION_SCHEMA,identity:scene,inputs:[{index:0,tick:0,command:normalizeCommand({steps:1})}],final:{ticks:1,sha256:'b'.repeat(64)}};
 assert.equal(compatible(artifact,scene),artifact);
 for(const edit of [a=>a.identity.avatar='female',a=>a.identity.assets[0].sha256='c'.repeat(64),a=>a.identity.origin.version='z',a=>a.inputs[0].tick=1,a=>a.inputs[0].command.steps=7,a=>a.final.ticks=0,a=>a.fault={message:'error'}]){
  const altered=clone(artifact);edit(altered);assert.throws(()=>compatible(altered,scene));
 }
});
test('ITERATIO-05: failure diagnostic retains exact scene/command even when snapshot cannot be read',()=>{
 const scene=sceneIdentity({version:'test',commit:'a'.repeat(40)},hashes);
 const s={ticks:3,history:[],w:{},commands:[],fault:{tick:3,index:0,command:normalizeCommand({steps:4}),message:'test failure'}};
 const a=exportSession(s,scene,()=>{throw Error('unreadable');});assert.equal(a.final.state,null);assert.equal(a.final.sha256,null);assert.equal(a.fault.tick,3);assert.equal(a.identity.origin.commit,'a'.repeat(40));assert.throws(()=>compatible(a,scene),/interrompue/);
});
test('ITERATIO-04: source identity follows edits in isolated fixture, never borrows ancestor Git commit',async()=>{
 const base=await mkdtemp(join(tmpdir(),'officina-fingerprint-'));
 try{await mkdir(join(base,'src'));await writeFile(join(base,'package.json'),JSON.stringify({version:'test'}));await writeFile(join(base,'src','a.js'),'export const x=1;');const before=await identity(base);assert.equal(before.commit,null);assert.equal(before.sourceFiles,2);assert.ok(before.officinaVersion);
 const git=promisify(execFile);await git('git',['init','-q'],{cwd:base});await git('git',['add','.'],{cwd:base});await git('git',['-c','user.name=Officina Test','-c','user.email=officina@example.invalid','commit','-qm','fixture'],{cwd:base});const head=(await git('git',['rev-parse','HEAD'],{cwd:base})).stdout.trim();const committed=await identity(base);assert.equal(committed.commit,head);assert.equal(committed.dirty,false);
 await writeFile(join(base,'src','a.js'),'export const x=2;');const after=await identity(base);assert.notEqual(before.sourceTreeSha256,after.sourceTreeSha256);assert.equal(after.sourceFiles,2);assert.equal(after.commit,head);assert.equal(after.dirty,true);}
 finally{await rm(base,{recursive:true,force:true});}
});
test('ITERATIO-02: actual Origins driveStep + footballStep, pause, replay, same final and resumed next step',{skip:!root},async()=>{
 const n=await nativeFootball(root),catalog=JSON.parse(await readFile(join(root,'assets/catalog.json'),'utf8')).models,s=n.create();
 const before=n.snapshot(s);assert.equal(before.ticks,0);assert.equal(before.sequence,0);
 const moved=n.step(s,{steps:1,input:{forward:true},expectedSequence:0});assert.equal(moved.ticks,1);assert.equal(moved.sequence,1);assert.ok(moved.player.x>before.player.x);
 // A paused kick at the same tick is a distinct command, not a second clock.
 n.step(s,{steps:0,kick:'pass',power:.7,expectedSequence:1});n.step(s,{steps:0,kick:'pass',expectedSequence:2});assert.equal(n.snapshot(s).ticks,1);
 for(let i=0;i<30;i++)n.step(s,{steps:3,input:{left:i%4===0,forward:i%3===0},expectedSequence:3+i});
 const a=await n.exportRun(s,catalog,'male');assert.equal(a.inputs.length,33);assert.equal(a.final.ticks,91);assert.equal(a.fault,null);
 const resumed=await n.importRun(clone(a),catalog,'male');const b=await n.exportRun(resumed,catalog,'male');assert.equal(a.final.sha256,b.final.sha256);assert.deepEqual(a.final.state,b.final.state);assert.deepEqual(a.inputs,b.inputs);
 assert.throws(()=>n.step(resumed,{steps:1,expectedSequence:0}),/obsolète/);assert.equal(n.snapshot(resumed).ticks,91);
 n.step(resumed,{steps:1,input:{right:true},expectedSequence:33});n.step(s,{steps:1,input:{right:true},expectedSequence:33});assert.equal((await n.exportRun(resumed,catalog,'male')).final.sha256,(await n.exportRun(s,catalog,'male')).final.sha256);
 const tampered=clone(a);tampered.final.sha256='f'.repeat(64);await assert.rejects(n.importRun(tampered,catalog,'male'),/État final différent/);
 const display=clone(a);display.final.state.player.x+=1;await assert.rejects(n.importRun(display,catalog,'male'),/État final différent/);
 await assert.rejects(n.importRun(a,catalog,'female'),/incompatible/);
 console.log('ITERATIO native',JSON.stringify({entries:a.inputs.length,ticks:a.final.ticks,sha256:a.final.sha256,resumedTicks:n.snapshot(resumed).ticks,origin:a.identity.origin}));
});
test('ITERATIO-03: API HTTP actual native session: pause, export, incompatible import, resume and stale command',{skip:!root},async()=>{
 const port=41000+Math.floor(Math.random()*10000),base='http://127.0.0.1:'+port,child=spawn(process.execPath,['serve.mjs',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,OFFICINA_ORIGINS:root},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((ok,no)=>{const timeout=setTimeout(()=>no(Error('server timeout')),10000);child.stdout.once('data',()=>{clearTimeout(timeout);ok();});child.once('exit',()=>{clearTimeout(timeout);no(Error('server exited'));});});
  const post=body=>fetch(base+'/football-session',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(body)});
  const created=await(await post({op:'create',avatar:'male'})).json();assert.ok(created.id);
  const a=await(await post({op:'step',id:created.id,steps:1,expectedSequence:0,input:{forward:true}})).json();assert.equal(a.state.ticks,1);
  assert.equal((await post({op:'step',id:created.id,steps:1,expectedSequence:0})).status,400);
  const exported=await(await post({op:'export',id:created.id})).json();assert.equal(exported.artifact.final.ticks,1);
  const altered=clone(exported.artifact);altered.identity.assets[0].sha256='f'.repeat(64);assert.equal((await post({op:'import',avatar:'male',artifact:altered})).status,400);
  const paused=await(await post({op:'state',id:created.id})).json();assert.equal(paused.state.ticks,1);
  const r=await(await post({op:'import',avatar:'male',artifact:exported.artifact})).json();assert.ok(r.id&&r.id!==created.id);assert.equal(r.state.ticks,1);
  const more=await(await post({op:'step',id:r.id,steps:1,expectedSequence:1})).json();assert.equal(more.state.ticks,2);
  assert.equal((await fetch(base+'/football.html')).status,200);
 }finally{child.kill();}
});
