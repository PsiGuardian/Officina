// Explicit synthetic contact witness. Same native HYDROS port used by
// TECHNICA, two spheres only, no GLB, character, city or additional solver.
import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';import {readFile} from 'node:fs/promises';
const HYDROS='vendor/frameworks/hydros/926ba5d2c12518f64e595267e7e0965c494c19ef/rigid-contact.js';
const DT=1/120,R=.11,F=.026,M=.43;
export async function nativeContactWitness(base){
 const {rigidImpact,rigidFreeStep,rigidInertia}=await import(pathToFileURL(join(base,HYDROS)));
 const body=(id,positionM,radiusM,massKg,velocityMps)=>({id,positionM,shape:{kind:'sphere',radiusM},massKg,velocityMps,angularMomentum:[0,0,0],orientation:[1,0,0,0],fixed:false,friction:.5,restitution:.28});
 let ball=body('ball',[0,.4,.135],R,M,[0,0,0]),foot=body('proxy',[0,.4,0],F,2.5,[0,0,2.5]);
 const initial={t:0,foot:foot.positionM,q:[],ball:ball.positionM,orientation:ball.orientation,forceSample:null};
 const hit=rigidImpact(foot,ball,{restitution:.45,friction:.55,maxDepthM:.002});if(!hit.accepted)throw Error('Témoin HYDROS refusé : '+hit.reason);
 ball=hit.bodies[1];const event={timeS:DT,pointM:hit.contact.pointM,normal:hit.contact.normal,impulseNs:hit.impulseNs,normalImpulseNs:hit.normalImpulseNs,tangentialImpulseNs:hit.tangentialImpulseNs,actualShoeGapM:null,ballVelocityMps:ball.velocityMps,ballAngularRadps:rigidInertia(ball).angularRadps};
 const frames=[initial,{...initial,t:DT,ball:ball.positionM,orientation:ball.orientation}];
 // Short free-flight interval only; no fabricated ground reaction.
 for(let i=2;i<=24;i++){const forceSample={timeS:(i-1)*DT,durationS:DT,pointM:ball.positionM.slice(),gravityN:[0,-9.81*M,0],aeroN:null};ball=rigidFreeStep(ball,DT,[0,-9.81,0]).body;frames.push({t:i*DT,foot:foot.positionM,q:[],ball:ball.positionM,orientation:ball.orientation,forceSample});}
 return {fixture:true,gesture:'witness',assets:{},sources:{[HYDROS]:createHash('sha256').update(await readFile(join(base,HYDROS))).digest('hex')},rig:{bones:[],limits:null},basePose:[],frames,events:[event],contactAccepted:true,calibration:{ballMassKg:M,ballRadiusM:R,proxyRadiusM:F,dt:DT,source:'deux sphères synthétiques, impulsion sur le ballon'},finalBallM:ball.positionM};
}
