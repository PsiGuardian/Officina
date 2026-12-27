import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {nativeFootball} from '../lib/football-native.mjs';
const root=process.env.OFFICINA_ORIGINS&&resolve(process.env.OFFICINA_ORIGINS);
test('Pediludium natif : possession, frappe, règles, conduite et clôture', {skip:!root},async()=>{
 const n=await nativeFootball(root);
 const s=n.create();const before=n.snapshot(s);assert.equal(before.canKick,true);
 const moved=n.step(s,{steps:1,input:{forward:true}});assert.ok(moved.player.x>before.player.x);assert.equal(moved.player.action,'move');
 assert.equal(n.step(s,{steps:0,kick:'shot'}).commands.at(-1).accepted,true);
 assert.equal(n.step(s,{steps:0,kick:'shot'}).commands.at(-1).accepted,false);
 for(let i=0;i<100;i++)n.step(s,{steps:3});assert.equal(n.snapshot(s).score.goals,1);
 for(const kick of ['pass','lob']){const trial=n.create();const res=n.step(trial,{steps:0,kick,power:.7});assert.equal(res.commands.at(-1).accepted,true);assert.ok(res.ball.vx>0);if(kick==='lob')assert.ok(res.ball.vy>1);}
 const far=n.create();far.a.x-=10;assert.equal(n.step(far,{steps:0,kick:'shot'}).commands.at(-1).accepted,false);
 const out=n.create();Object.assign(out.r.ball,{x:out.r.x+n.PITCH.lineX-.1,z:out.r.z+5,vx:15});n.step(out,{steps:6});assert.equal(out.r.football.outs,1);assert.equal(out.r.football.goals,0);
 const d=n.create();for(let i=0;i<15;i++)n.step(d,{steps:3,input:{forward:true}});assert.ok(d.r.ball.x>d.r.x+.1);
 const fence=n.create();Object.assign(fence.a,{x:fence.r.x+21,z:fence.r.z,angle:Math.PI/2});for(let i=0;i<40;i++)n.step(fence,{steps:3,input:{forward:true}});assert.ok(fence.a.x-fence.r.x<22.6);
 assert.throws(()=>n.step(s,{steps:7}),/invalide/);assert.throws(()=>n.step(s,{kick:'curve'}),/invalide/);
 assert.equal(n.snapshot(n.create()).score.goals,0);assert.ok(n.benchmark(s).p95Ms>=0);
});
test('API locale : ressources exactes, session et refus d’origine tierce',{skip:!root},async()=>{
 const port=41000+Math.floor(Math.random()*10000),base='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['serve.mjs',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,OFFICINA_ORIGINS:root},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((ok,no)=>{const timeout=setTimeout(()=>no(Error('server timeout')),5000);child.stdout.once('data',()=>{clearTimeout(timeout);ok();});child.once('exit',()=>{clearTimeout(timeout);no(Error('server exited'));});});
  const manifest=await (await fetch(base+'/football-manifest.json')).json();assert.ok(manifest.models.some(m=>m.id==='football-stadium'));assert.equal((await fetch(base+'/football-assets/football-district.glb',{method:'HEAD'})).status,200);assert.equal((await fetch(base+'/football-assets/football-stadium.glb',{method:'HEAD'})).status,404);
  const post=(body,origin=base)=>fetch(base+'/football-session',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
  assert.equal((await post({op:'create'},'https://example.com')).status,403);
  const session=await (await post({op:'create'})).json();assert.ok(session.id);assert.equal(session.state.ticks,0);
  const r=await (await post({op:'step',id:session.id,steps:2,kick:'pass'})).json();assert.equal(r.state.ticks,2);assert.equal(r.state.commands.at(-1).accepted,true);
  assert.equal((await post({op:'step',id:session.id,steps:7})).status,400);
  const reset=await(await post({op:'reset',id:session.id})).json();assert.equal(reset.state.ticks,0);
  assert.equal((await fetch(base+'/football.html')).status,200);
  const tech=await fetch(base+'/technica-trial',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({gesture:'stepover',sex:'female',side:'l'})});
  assert.equal(tech.status,200);const trial=await tech.json();assert.equal(trial.contactAccepted,false);assert.ok(trial.frames.length>20);
  assert.equal((await fetch(base+'/technica.html')).status,200);
 }finally{child.kill();}
});
