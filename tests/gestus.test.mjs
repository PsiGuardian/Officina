import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nativeFootball} from '../lib/football-native.mjs';

const root=process.env.GESTUS_ORIGINS;
test('FTB-005 · deux centres à portée comparable, premier rebond mesuré à 60 Hz',{skip:!root},async()=>{
 const base=resolve(root),lab=await nativeFootball(base);
 const src=name=>import(pathToFileURL(join(base,'src',name+'.js')));
 const {manualFootballStrike}=await src('football'),{footballInput}=await src('football-controls');
 function launch(high){
  const s=lab.create();s.a.x+=.45;let t=0;
  const input=footballInput({now:()=>t,context:()=>({actor:s.a,ball:s.r.ball}),show(){},
   execute:(action,power)=>manualFootballStrike(s.w,s.a,s.r,action,power)});
  if(high){input.press(8,'extra');input.release(8)}
  input.press(7,'cross');assert.equal(s.r.ball.vx,0);
  t=850;assert.equal(input.release(7),true);assert.equal(s.r.ball.vx,0);
  let peak=0,previous=s.r.ball.vy;
  for(let i=0;i<180;i++){
   const b=lab.step(s).ball;peak=Math.max(peak,b.h);
   if(previous<0&&b.vy>0)return {peak,range:Math.hypot(b.x,b.z),ticks:i+1};
   previous=b.vy;
  }
  assert.fail('Rebond non observé');
 }
 const low=launch(false),high=launch(true);
 console.log({low,high});
 assert.ok(low.range>8&&Math.abs(low.range-high.range)<.5);
 assert.ok(high.peak>low.peak+.7&&high.ticks>low.ticks);
});

test('FTB-006/013/024 · entrée manuelle sur une conduite VIATOR en cours',{skip:!root},async()=>{
 const base=resolve(root),lab=await nativeFootball(base);
 const src=name=>import(pathToFileURL(join(base,'src',name+'.js')));
 const {dribbleFootball}=await src('football'),{footballInput}=await src('football-controls');
 for(const side of [1,-1])for(const kind of ['inside','outside','double','push','stepover']){
  const s=lab.create();s.a.x+=.45;
  const forward={input:{forward:true}};
  const initial=lab.step(s,forward);
  assert.ok(initial.ball.vx>0&&initial.canKick,'La conduite doit rester interruptible');
  const input=footballInput({
   context:()=>({actor:s.a,ball:s.r.ball}),show(){},
   execute:(action,power,direction)=>dribbleFootball(s.w,s.a,s.r,action,direction)
  });
  if(kind==='stepover'||kind==='double')input.press(8,'extra');
  input.press(4,side>0?'touchLeft':'touchRight');
  if(kind==='outside')input.move(4,-side*24,0);
  if(kind==='stepover'||kind==='push')input.move(4,0,-24);
  assert.ok(input.release(4));
  const touch=s.r.pendingTouch;
  assert.equal(touch.kind,kind);
  let frame;
  for(let i=1;i<=16;i++){
   frame=lab.step(s,forward);
   if(i===6&&kind==='double')assert.ok(frame.ball.vz*side<-1&&touch.contacts===1);
  }
  assert.ok(frame.player.x>initial.player.x+.7);
  const {ball:b}=frame;
  if(kind==='double')assert.ok(b.vz*side>1&&touch.contacts===2);
  if(kind==='inside'||kind==='outside')assert.ok(b.vz*side<-1&&touch.contacts===1);
  if(kind==='stepover')assert.ok(b.vx<initial.ball.vx&&b.vz===0&&touch.contacts===0);
  if(kind==='push')assert.ok(b.x-frame.player.x<.8&&b.x>frame.player.x&&touch.contacts===1);
 }
});
