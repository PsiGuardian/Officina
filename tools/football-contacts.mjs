// Run in a separate process: the geometry harness rejects game dependencies.
// Sample native gestures without starting a world, renderer or simulation loop.
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {nativeFootball} from '../lib/football-native.mjs';

const root=resolve(process.argv[2]);
const lab=await nativeFootball(root);
const {footballStep,manualFootballStrike,dribbleFootball,linkTouch}=await import(pathToFileURL(join(root,'src/football.js')));
function sample(kind,side){
 const {w,a,r}=lab.create(),shot=kind==='shot';
 a.angle=0;a.x=r.x;a.z=r.z-.5;
 if(shot)r.ball.x+=side*.03;
 assert.ok(shot?manualFootballStrike(w,a,r,kind,1):kind==='sole'?linkTouch(w,a,r,'sole',side,side*.6,0):dribbleFootball(w,a,r,kind,side));
 const local=point=>[point[0]-a.x,point[1],point[2]-a.z];
 const frames=[];
 for(let tick=0;tick<72&&r.pendingTouch;tick++){
  const pose=structuredClone(r.pendingTouch);
  pose.foot=local(pose.foot);
  if(pose.impact){
   pose.impact.ball=local(pose.impact.ball);pose.impact.point=local(pose.impact.point);
  }
  frames.push(pose);
  if(kind==='sole')footballStep(w,1/120,a,a,'free');else footballStep(w,1/120);
 }
 assert.equal(r.pendingTouch,undefined);
 const at=frames.findIndex(f=>f.contacts===1);
 assert.ok(at>0&&frames.at(-1).contacts===1);
 return {kind,side,at,frames:shot?frames:[frames[at]]};
}
const samples=['inside','outside','push','rake','pull',...(process.argv.includes('--sole')?['sole']:[]),'shot'].flatMap(kind=>[1,-1].map(side=>sample(kind,side)));
process.stdout.write(JSON.stringify(samples));
