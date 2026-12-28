import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {init,variant,makePatch,assertBase,sources,files} from '../tools/iteration-loader.mjs';
import {suites} from '../tools/verify.mjs';
import {compare,report} from '../tools/iteration.mjs';

function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'officina-test-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const dir=join(root,'candidate');
 mkdirSync(join(root,'src'));
 writeFileSync(join(root,'package.json'),'{"type":"module"}');
 writeFileSync(join(root,'src',files[0]),'export function footballBoots(){return 1}\n');
 writeFileSync(join(root,'src',files[1]),"import {footballBoots} from './football-boots.js';\nexport function poseFootballGesture(){return footballBoots()}\n");
 init(root,dir);
 return {root,dir,edit:n=>writeFileSync(join(dir,'src',files[0]),'export function footballBoots(){return '+n+'}\n')};
}

test('Une révision recharge les deux modules, même après une erreur de syntaxe',async t=>{
 const {root,dir,edit}=fixture(t);
 const original=await variant(root,sources(root));
 edit('???');await assert.rejects(variant(root,sources(dir)),SyntaxError);
 for(const n of [2,3]){
  edit(n);
  const current=await variant(root,sources(dir));
  assert.equal(current.footballBoots(),n);assert.equal(current.poseFootballGesture(),n);
  assert.equal(original.poseFootballGesture(),1);
 }
});
test('Refuser une base obsolète, une modification concurrente et tout écrasement',t=>{
 const {root,dir,edit}=fixture(t);
 assert.throws(()=>init(root,dir),{code:'EEXIST'});
 const base=assertBase(root,dir);
 assert.throws(()=>makePatch(root,dir,base),/Aucune modification/);
 edit(2);
 const checked=sources(dir);
 edit(3);
 assert.throws(()=>makePatch(root,dir,checked),/candidat/);
 writeFileSync(join(root,'src',files[1]),'// drift');
 assert.throws(()=>assertBase(root,dir),/sources de départ/);
});
test('Le patch isolé reproduit uniquement les sources testées',t=>{
 const {root,dir,edit}=fixture(t);
 const base=sources(root);
 edit(7);
 const candidate=sources(dir);
 const patch=makePatch(root,dir,candidate);
 assert.deepEqual(sources(root),base);
 assert.equal(patch.includes(files[1]),false);
 const applied=spawnSync('git',['apply','-'],{cwd:root,input:patch,encoding:'utf8'});
 assert.equal(applied.status,0,applied.stderr);
 assert.deepEqual(sources(root),candidate);
 assert.equal(readFileSync(join(root,'package.json'),'utf8'),'{"type":"module"}');
});
test('Une amélioration ne masque ni une perte locale ni un échantillon manquant',()=>{
 const hit=id=>({id,accepted:true,gap:.001,near:.01}),miss=id=>({id,accepted:false});
 const before={rows:[hit('a'),miss('b')]};
 assert.deepEqual(compare(before,{rows:[hit('b'),miss('a')]}),{fixed:['b'],lost:['a'],failed:['a']});
 for(const rows of [[hit('a')],[hit('a'),hit('a')],[hit('x')]])assert.throws(()=>compare(before,{rows}));
 for(const bad of [{gap:.005},{near:.025},{near:NaN}]){
  assert.deepEqual(compare(before,{rows:[{...hit('a'),...bad},miss('b')]}).lost,['a']);
 }
});

test('Groupes dédupliqués par dépôt, y compris les tests .js',()=>{
 const football=suites([]);
 assert.equal(football.origins.size,10);
 assert.ok(football.origins.has('tests/football-integration.test.js'));
 assert.ok(football.officina.has('tests/football-articulatio.test.mjs'));
 const all=suites(['marche','football','faune','vetements','football','performances']);
 assert.equal(all.origins.size,21);
 assert.equal(all.officina.size,7);
 assert.throws(()=>suites(['inconnu']));
});

test('Rapport lié aux sources et à la pose, sans inventer de commit hors Git',t=>{
 const {root,dir,edit}=fixture(t);
 edit(4);
 const row={id:'male/Sprint_Loop/0/outside/-1',accepted:false};
 const result={rows:[row],shots:[]};
 const evidence=report(root,sources(root),sources(dir),result,compare(result,result),10,[],true);
 assert.equal(evidence.origins.head,null);
 assert.notEqual(evidence.baseSHA256,evidence.candidateSHA256);
 assert.deepEqual(evidence.failures,[row]);
 assert.equal(evidence.scope,'probe');
});
