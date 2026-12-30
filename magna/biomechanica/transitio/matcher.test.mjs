import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCorpus} from './loader.mjs';
import {MotionMatcher,MotionController,feature} from './matcher.mjs';
const {clips}=await loadCorpus(new URL('./',import.meta.url),async url=>JSON.parse(await readFile(url,'utf8')));
const matcher=new MotionMatcher(clips);
test('corpus: provenance, temps et données finies',()=>{
 assert.equal(clips.length,60);assert.equal(new Set(clips.map(c=>c.meta.id)).size,60);
 for(const c of clips){const m=c.meta;assert.match(m.sha256,/^[a-f0-9]{64}$/);assert.equal(c.poses.length,m.n);assert.equal(c.points.length,m.n);assert.ok(m.entry<=m.entryEnd&&m.entryEnd<=m.finish&&m.finish<=m.duration);assert.ok(c.poses.every(r=>r.length===c.bones.length*4&&r.every(Number.isFinite)));assert.ok(c.points.every(r=>r.length===c.posnames.length*3&&r.every(Number.isFinite)));}
});
test('index intégral et features finies',()=>{for(const c of clips){assert.ok(matcher.index.some(e=>e.clip===c));const f=feature(c,Math.floor(c.meta.n/2));assert.ok([...f.joints,...f.velocities,...f.future,...f.velocity].every(Number.isFinite));}assert.ok(matcher.index.length>400);});
test('sélection optimale, filtre des disciplines, diversité des entrées',()=>{let improved=0,nonzero=0,total=0;
 for(const profile of ['boxe','kickboxing','mma'])for(const c of clips.filter(c=>c.meta.profiles.includes(profile)))for(const action of ['forward','back','left','right','idle','jab-l','cross-r','roundhousebody-r']){
 const p=matcher.choose({clip:c,t:c.meta.duration*.52},action,profile);if(!p){assert.equal(profile,'boxe');continue;}total++;assert.ok(p.cost<=p.baseline+1e-10);assert.ok(p.clip.meta.profiles.includes(profile));if(p.cost<p.baseline-1e-6)improved++;if(p.i>0)nonzero++;}
 assert.ok(improved>100);assert.ok(nonzero>100);console.log(JSON.stringify({total,improved,nonzero,candidates:matcher.index.length,frames:clips.reduce((s,c)=>s+c.meta.n,0)}));
});
test('file FIFO, pas de coup interrompu par locomotion',()=>{const c=new MotionController(matcher,'kickboxing');c.command('jab-l');const first=c.current.clip.meta.id;c.command('cross-r');c.command('back');for(let i=0;i<10;i++)c.tick(.05);assert.equal(c.current.clip.meta.id,first);assert.equal(c.queue.length,1);while(c.current.clip.meta.id===first)c.tick(.05);assert.equal(c.current.clip.meta.action,'cross-r');while(c.locked)c.tick(.05);assert.equal(c.current.clip.meta.action,'back');});
test('déterminisme, durée et garde',()=>{const a=new MotionController(matcher,'mma'),b=new MotionController(matcher,'mma');for(const c of [a,b]){c.command('forward');for(let i=0;i<100;i++)c.tick(.033);c.command('roundhousebody-r');c.command('crouch');for(let i=0;i<300;i++)c.tick(.033);}assert.deepEqual(a.events,b.events);assert.equal(a.locked,false);assert.equal(new MotionController(matcher,'boxe').command('roundhousebody-r'),false);});
test('API Origins: aucun état d’apprentissage ni état partagé entre agents',async()=>{
 const {createTransitio}=await import('./runtime.mjs');const runtime=await createTransitio({clips});
 const a=runtime.create('mma'),b=runtime.create('boxe');assert.equal(a.request('roundhousebody-r'),true);assert.equal(b.request('roundhousebody-r'),false);
 a.tick(.05);assert.notEqual(a.state.id,b.state.id);assert.equal(b.state.time,a.controller.matcher.choose(null,'idle','boxe').t);
});
