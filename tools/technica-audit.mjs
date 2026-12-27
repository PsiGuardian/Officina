import {resolve} from 'node:path';
import {nativeTechnica,GESTURES} from '../lib/technica-native.mjs';
const engine=await nativeTechnica(resolve(process.argv[2]||'../arkhe-origins')),trials=[];
for(const sex of ['male','female'])for(const side of ['r','l'])for(const gesture of Object.keys(GESTURES)){
 const {basePose,frames,...result}=await engine.trial({gesture,sex,side});
 trials.push({...result,frames:frames.length,peakBallHeightM:Math.max(...frames.map(f=>f.ball[1])),...(sex==='male'&&side==='r'?{trajectory:frames.filter((_,i)=>i%4===0||i===frames.length-1).map(({t,ball,foot})=>({t,ball,foot}))}:{})});
}
console.log(JSON.stringify({trials},null,2));
