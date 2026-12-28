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
  const s=lab.create();let t=0;
  const input=footballInput({now:()=>t,context:()=>({actor:s.a,ball:s.r.ball}),show(){},
   execute:(action,power)=>manualFootballStrike(s.w,s.a,s.r,action,power)});
  if(high){input.press(8,'extra');input.release(8)}
  input.press(7,'cross');assert.equal(s.r.ball.vx,0);
  t=850;assert.equal(input.release(7),true);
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
