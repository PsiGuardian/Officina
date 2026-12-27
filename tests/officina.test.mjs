import test from 'node:test';
import assert from 'node:assert/strict';
import {readGLB,readBundle,digest} from '../lib/actus.mjs';
import {makeRunner,makeSchedule} from '../lib/scenarios.mjs';
const m=x=>[1,0,0,x,0,1,0,0,0,0,1,0,0,0,0,1];
const shape=(id,x,collider='box')=>({id,collider,worldCenter:[x,0,0],worldAnchors:[[x,0,0]],matrix:m(x),size:[1,1,1],radius:.5,massKg:10,friction:.5});
const glb=()=>{
 const json=Buffer.from('{"asset":{"version":"2.0"}} ');
 const b=Buffer.alloc(20+json.length);b.writeUInt32LE(0x46546c67);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(json.length,12);b.writeUInt32LE(0x4e4f534a,16);json.copy(b,20);return b;
};
test('GLB local et vérification de l’empreinte ACTUS',async()=>{
 const b=glb();assert.equal(readGLB(b).asset.version,'2.0');
 const doc={schema:'actus/1',objects:[],scenarios:[],assets:[{id:'a',name:'a.glb',bytes:b.length,sha256:await digest(b),glb:b.toString('base64')}]};
 const decode=s=>Buffer.from(s,'base64');
 assert.equal((await readBundle(doc,decode)).bytesById.size,1);
 doc.assets[0].sha256='0'.repeat(64);await assert.rejects(readBundle(doc,decode),/Empreinte/);
});
test('MORPHOS observe le dégagement et la pénétration',async()=>{
 for(const [x,ok] of [[2,true],[1,true],[.75,false]]){
  const pair=new Map([['a',shape('a',0)],['b',shape('b',x)]]);
  const r=await makeRunner({a:'a',b:'b',mode:'overlap'},pair,{pose:a=>a});
  assert.equal(r.frame(0).ok,ok);
 }
});
test('HYDROS ferme le bilan d’un impact puis refuse un appui trop chargé',async()=>{
 const pair=new Map([['a',shape('a',0,'sphere')],['b',shape('b',1,'sphere')]]);
 const impact=await makeRunner({a:'a',b:'b',mode:'impact',delta:[2,0,0]},pair,{});
 const receipt=impact.frame(0);
 assert.ok(receipt.ok);assert.ok(Math.abs(receipt.report.energyResidualJ)<1e-10);
 const support=await makeRunner({a:'a',mode:'support',delta:[80,0,0]},pair,{gravity:9.81});
 assert.equal(support.frame(0).ok,false);
});
test('COUPLING avance une seule échéance par pas',async()=>{
 const calendar=await makeSchedule(3);
 assert.deepEqual(calendar.takeDue(0,1),[{id:'0',at:0}]);
 assert.deepEqual(calendar.takeDue(1,1),[{id:'1',at:1}]);
 assert.deepEqual(calendar.takeDue(2,1),[{id:'2',at:2}]);
 assert.equal(calendar.size,0);
});

test('ZETA propose une affordance quand deux exemples indépendants concordent',async()=>{
 const {compareAffordances}=await import('../lib/recognition.mjs');
 const o=id=>({id,collider:'box',size:[.5,.9,.5],scale:1,anchors:[{kind:'seat'}]});
 const a=await compareAffordances([o('a'),o('b'),{...o('target'),anchors:[]}],'target');
 assert.equal(a.candidate,'seat');
});
