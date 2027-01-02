import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const load=file=>import(pathToFileURL(resolve(process.argv[2],'src',file+'.js')));
const {createWorld}=await load('world');
const {enableAnima}=await load('anima');
const {communityStep,speak}=await load('anima-society');
const w=createWorld({population:240,animals:0});
enableAnima(w);
// 24 groupes de dix. Interrompre les contacts après émission.
for(const [i,a] of w.agents.entries())Object.assign(a,{x:10*Math.floor(i/10),z:i%10*.15,footY:2});
for(let i=0;i<240;i+=10)assert.ok(speak(w,w.agents[i],'appeal'));
for(const a of w.agents)a.z+=1;
communityStep(w);
const samples=[];
for(let i=0;i<41;i++){
 const start=process.threadCpuUsage();
 for(let j=0;j<2000;j++){w.elapsed+=.00001;communityStep(w);}
 const cpu=process.threadCpuUsage(start);
 if(i)samples.push((cpu.user+cpu.system)/1000);
}
assert.equal(w.anima.log.length,24);
samples.sort((a,b)=>a-b);
console.log({median:samples[20],p95:samples[37],peak:samples.at(-1)});
