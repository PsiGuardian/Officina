import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../three/build/three.module.js';
import {createPlay} from '../play.mjs';
import {createAction,checkInteractions,pruneInteractionLinks} from '../lib/interactions.mjs';
import {validateActus} from '../lib/actus.mjs';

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
test('Le personnage avance, heurte un obstacle et reprend sa pose en quittant',()=>{
  const actor=item('actor',[0,0,0],null,[.5,1.7,.45]);
  const wall=item('wall',[0,0,-1.7],null,[4,2,.15]);
  const {play,entries,camera,target}=stage([actor,wall]);
  play.start(actor);camera.position.set(0,2,4);camera.lookAt(target);play.touch('up',true);
  for(let i=0;i<80;i++)play.tick(.02);
  const position=entries.get('actor').group.position;
  assert.ok(position.z<-.5&&position.z>-1.53);
  play.stop();assert.deepEqual(position.toArray(),[0,0,0]);
});
test('Une porte s’ouvre autour de son repère, refuse un obstacle et peut être commandée à distance',()=>{
  const actor=item('actor',[0,0,-1.5]);
  const door=item('door',[0,0,0],'hinge',[1,2,.1]);
  door.anchors=[{kind:'hinge',position:[-.5,0,0]}];
  const control=item('control',[.75,0,-1.5],'toggleTarget');
  control.interactions[0].target=door.id;
  const wall=item('wall',[-.5,0,-.52],null,[.16,2,.16]);
  const {play,entries,logs}=stage([actor,door,control,wall]);
  play.start(actor);play.trigger('control-action');
  assert.equal(logs.at(-1).success,false);
  assert.equal(entries.get('door').group.position.x,0);
  entries.get('wall').group.position.z=-4;
  play.trigger('control-action');
  assert.equal(logs.at(-1).success,true);
  assert.ok(entries.get('door').group.position.z<-.45);
  play.stop();
  assert.equal(entries.get('door').group.position.x,0);
  assert.equal(entries.get('wall').group.position.z,-.52);
});
test('Collecter, utiliser, sortir du jeu et retrouver l’objet dans la scène',()=>{
  const actor=item('actor',[0,0,0]), coin=item('coin',[.75,0,0],'collect'), device=item('device',[0,0,-1],'use');
  const {play,entries,logs}=stage([actor,coin,device]);
  play.start(actor);play.trigger('device-action');assert.equal(logs.at(-1).success,false);
  play.trigger('coin-action');assert.equal(entries.get('coin').group.visible,false);
  play.trigger('device-action');assert.equal(logs.at(-1).success,true);
  assert.equal(play.state().inventory.size,0);
  play.stop();assert.equal(entries.get('coin').group.visible,true);
});
test('Une ceinture empêche la sortie du véhicule jusqu’au détachement',()=>{
  const actor=item('actor',[0,0,0]),car=item('car',[0,0,-1],'board',[1,1,1]);
  car.interactions.push(createAction('belt','belt'));
  const {play,logs}=stage([actor,car]);play.start(actor);
  play.trigger('car-action');assert.equal(play.state().seat?.o.id,car.id);
  play.trigger('belt');play.trigger('car-action');
  assert.equal(logs.at(-1).success,false);
  play.trigger('belt');play.trigger('car-action');assert.equal(play.state().seat,null);
});
test('ACTUS conserve les interactions et détache les cibles supprimées',()=>{
  const actor=item('actor',[0,0,0]);actor.actor=true;
  const target=item('target',[0,0,1],'hinge'), control=item('control',[0,0,-1],'toggleTarget');
  control.interactions[0].target=target.id;
  const doc={schema:'actus/1',assets:[],objects:[actor,target,control],scenarios:[]};
  const restored=validateActus(JSON.parse(JSON.stringify(doc)));
  assert.equal(restored.objects[2].interactions[0].target,target.id);
  assert.throws(()=>checkInteractions([actor,control]));
  pruneInteractionLinks([actor,control],target.id);
  assert.doesNotThrow(()=>checkInteractions([actor,control]));
  assert.equal(control.interactions[0].target,'');
});
test('Le catalogue Origins signale une vérification native nécessaire',()=>{
  const actor=item('actor',[0,0,0]), chess=item('table',[1,0,0],'origin');
  chess.interactions[0].origin='chess_match';
  const {play,logs}=stage([actor,chess]);play.start(actor);play.trigger('table-action');
  assert.equal(logs.at(-1).success,false);
  assert.match(logs.at(-1).message,/Échecs.*vérifier dans Origins/);
});
