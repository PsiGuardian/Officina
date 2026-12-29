import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../three/build/three.module.js';
import {createPlay} from '../play.mjs';
import {createAction} from '../lib/interactions.mjs';
function item(id,position,kind=null,size=[.5,1,.5]){
  return {id,name:id,primitive:'box',asset:null,position,rotation:[0,0,0],scale:1,
    size,center:[0,size[1]/2,0],collider:'box',massKg:5,friction:.5,anchors:[],
    interactions:kind?[createAction(kind,id+'-action')]:[]};
}
function stage(objects){
  globalThis.window=new EventTarget();
  const camera=new T.PerspectiveCamera(),target=new T.Vector3(),entries=new Map();
  for(const o of objects){
    const group=new T.Group();
    group.position.fromArray(o.position);
    entries.set(o.id,{group,mesh:new T.Group()});
  }
  const logs=[];
  const play=createPlay({camera,controls:{target,update:()=>camera.lookAt(target)},objects:()=>objects,
    entry:id=>entries.get(id),onMode:()=>{},onHUD:()=>{},onLog:rows=>logs.splice(0,logs.length,...rows),animate:()=>{}});
  return {play,entries,logs,camera,target};
}
import {spawnNear,placeActor,diagnostics,rigId} from '../lib/autonomia.mjs'
import {prepareSpeculumSource} from '../lib/speculum-source.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=process.env.OFFICINA_ORIGINS
test('Montage limité aux ports du personnage',{skip:!root},async()=>{
 const source=await prepareSpeculumSource(root)
 assert.equal(source.assets.size,3)
 for(const name of ['autonomia','viator-input','fluiditas','humanitas','human-locomotion','organism-rig','ual-morphology-presentation','gait-calibration']){
  assert.ok(source.manifest.renderIdentity.ports.find(o=>o.path==='src/'+name+'.js')?.sha256,name)
 }
 assert.ok(!source.routes.has('/speculum-adapters/world.js'))
 for(const sex of ['F','M'])assert.ok(source.assets.has('/speculum-assets/'+rigId(sex)+'.glb'))
})
test('Approche, obstacle, édition suspendue et reprise',{skip:!root},async()=>{
 const {createLocalHuman}=await import(pathToFileURL(resolve(root,'src/autonomia.js')))
 const actor=item('actor',[0,0,0],null,[.6,1.7,.45]),wall=item('wall',[0,0,2],null,[4,2,.15])
 actor.actor=true
 const {play,entries}=stage([actor,wall])
 const e=entries.get(actor.id)
 e.native={runtime:createLocalHuman('F')}
 play.start(actor);play.touch('up',true)
 for(let i=0;i<80;i++)play.tick(.02)
 assert.ok(e.group.position.z>1&&e.group.position.z<1.7)
 assert.equal(e.native.motion.motion,'idle')
 play.suspend(true)
 assert.throws(()=>play.edit(wall,g=>g.position.copy(e.group.position)))
 assert.equal(entries.get('wall').group.position.z,2)
 play.edit(wall,g=>g.position.z=4)
 play.suspend(false);play.touch('up',true)
 for(let i=0;i<20;i++)play.tick(.02)
 assert.ok(e.group.position.z>2)
 play.stop()
 assert.equal(entries.get('wall').group.position.z,4)
})
test('Essai isolé, prise sur la main et retour à la pose éditée',()=>{
 const actor=item('actor',[0,0,0]),tool=item('tool',[0,0,1],'grab')
 tool.anchors=[{kind:'grasp',position:[0,.2,0]}]
 const {play,entries,logs}=stage([actor,tool])
 const e=entries.get(actor.id),hand=new T.Bone()
 e.group.add(hand);hand.position.set(.4,1,.1)
 e.native={runtime:{reset(){},height:1.75},hand}
 assert.equal(play.rehearse(actor)[0].success,true)
 assert.equal(logs.length,0)
 play.start(actor);play.trigger('tool-action');play.syncHand()
 assert.deepEqual(entries.get('tool').group.position.toArray(),[.4,.8,.1])
 play.stop()
 assert.equal(entries.get('tool').group.position.z,1)
})
test('Placement et diagnostic du modèle',()=>{
 const o=item('a',[0,0,0]),mesh=new T.Mesh(new T.BoxGeometry()),entry=()=>({mesh,group:mesh,clips:[]})
 o.locomotion={walk:'Absent'}
 const pos=spawnNear(o,[o],entry,1.7)
 assert.ok(pos.p.z<-.5)
 placeActor(o,pos)
 const r=diagnostics(o,entry())
 assert.equal(r.triangles,12);assert.ok(r.geometryBytes>0)
 assert.deepEqual(r.missingBindings,['Absent'])
})
import {colliderBox,supportTop,capsuleHits} from '../lib/play-space.mjs'
test('Le coin vide de la boîte englobante ne porte ni ne bloque',()=>{
 const g=new T.Group();g.rotation.y=Math.PI/4
 const box=colliderBox(item('bench',[0,0,0],null,[4,1,.25]),g)
 for(const [z,hit] of [[1,false],[-1,true]]){
  const feet=new T.Vector3(1,0,z)
  assert.equal(capsuleHits(feet,.28,1.7,box),hit)
  assert.equal(supportTop(feet,.28,[{box}],1.1),Number(hit))
 }
})
test('Assise native sur le bassin et refus des clips absents',()=>{
 const actor=item('actor',[0,0,0]),seat=item('seat',[0,0,1],'sit')
 const {play,entries,logs}=stage([actor,seat])
 const e=entries.get(actor.id),pelvis=new T.Bone()
 e.group.add(pelvis);pelvis.position.y=.9
 e.native={runtime:{reset(){},height:1.75},pelvis}
 e.clips=[{name:'Sitting_Idle_Loop'}]
 play.start(actor)
 seat.interactions[0].clip='Absent'
 play.trigger('seat-action')
 assert.equal(logs.at(-1).success,false)
 seat.interactions[0].clip=''
 play.trigger('seat-action');play.syncHand()
 assert.ok(pelvis.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(0,.5,1))<1e-10)
 play.stop()
})
