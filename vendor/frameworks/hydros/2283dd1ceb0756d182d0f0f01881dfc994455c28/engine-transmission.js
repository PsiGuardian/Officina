// NORMALIS: explicit crankshaft, clutch, selected gear and ideal ratio train.
// The caller owns the engine map and shift schedule; no vehicle constants are inferred.
import {stepPlanarTransmission} from './transmission.js';
import {admitSourceWork} from './work-budget.js';

const need=(ok,msg)=>{if(!ok)throw new RangeError('HYDROS ENGINE TRANSMISSION: '+msg);};
const finite=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));

function prepare(p={}){
 const e=p.engine,t=p.transmission,s=p.state;
 need(e&&t&&s,'profile and state');
 need(Array.isArray(e.torqueCurve)&&e.torqueCurve.length>=2&&e.torqueCurve.length<=128,'torque curve');
 let last=-1;
 for(const point of e.torqueCurve){need(finite(point.rpm,0,30000)&&finite(point.torqueNm,0,1e7)&&point.rpm>last,'ordered nonnegative torque curve');last=point.rpm;}
 need(e.torqueCurve[0].rpm===0&&finite(e.inertiaKgM2,.001,1000)&&finite(e.frictionTorqueNm,0,1e6)&&finite(e.maxRpm,100,30000)&&e.maxRpm<=last&&finite(e.idleRpm,0,e.maxRpm)&&finite(e.idleGovernorGainNmPerRadS,0,1e6)&&finite(e.idleGovernorMaxTorqueNm,0,1e6),'engine parameters');
 need(Array.isArray(t.forwardRatios)&&t.forwardRatios.length>=1&&t.forwardRatios.length<=16&&t.forwardRatios.every(x=>finite(x,.001,100)),'forward ratios');
 need(finite(t.reverseRatio,.001,100)&&finite(t.reverseFinalDrive,.001,100)&&Array.isArray(t.finalDriveByGear)&&t.finalDriveByGear.length===t.forwardRatios.length&&t.finalDriveByGear.every(x=>finite(x,.001,100)),'final drive');
 need(finite(t.clutchCapacityNm,.001,1e7)&&finite(t.clutchViscousNmsPerRad,.001,1e8)&&finite(t.shiftDurationS,0,.5)&&finite(t.shiftTorqueCut,0,1)&&t.shiftTorqueCut===1,'clutch and shift declaration');
 need(Array.isArray(t.upshiftRpm)&&t.upshiftRpm.length===t.forwardRatios.length&&t.upshiftRpm.every(x=>finite(x,0,e.maxRpm)),'upshift schedule');
 need(Array.isArray(t.downshiftRpm)&&t.downshiftRpm.length===t.forwardRatios.length&&t.downshiftRpm.every(x=>finite(x,0,e.maxRpm)),'downshift schedule');
 need(finite(p.throttle,0,1)&&finite(p.durationS,1e-5,.05)&&Number.isSafeInteger(s.gear)&&s.gear>=-1&&s.gear<t.forwardRatios.length&&finite(s.engineOmegaRadS,0,e.maxRpm*Math.PI/30)&&finite(s.shiftRemainingS,0,.5)&&Number.isSafeInteger(s.shiftTargetGear)&&s.shiftTargetGear>=-1&&s.shiftTargetGear<t.forwardRatios.length,'command or state');
 need(p.requestedGear===undefined||Number.isSafeInteger(p.requestedGear)&&p.requestedGear>=-1&&p.requestedGear<t.forwardRatios.length,'requested gear');
 need(p.clutchEngaged===undefined||typeof p.clutchEngaged==='boolean','clutch command');
 need(p.vehicle&&Array.isArray(p.vehicle.wheels)&&p.vehicle.wheels.length>=2&&p.vehicle.groups?.length,'vehicle transmission');
 return {e,t,s,dt:p.durationS,throttle:p.throttle};
}
function engineTorque(curve,rpm){
 if(rpm<=curve[0].rpm)return curve[0].torqueNm;
 for(let i=1;i<curve.length;i++)if(rpm<=curve[i].rpm){const a=curve[i-1],b=curve[i],f=(rpm-a.rpm)/(b.rpm-a.rpm);return a.torqueNm+(b.torqueNm-a.torqueNm)*f;}
 return 0;
}
function deliveredTorque(e,throttle,omega){
 const rpm=Math.max(0,omega*30/Math.PI),base=throttle*engineTorque(e.torqueCurve,rpm);
 const error=(e.idleRpm-rpm)*Math.PI/30;
 return base+clamp(e.frictionTorqueNm+error*e.idleGovernorGainNmPerRadS,0,e.idleGovernorMaxTorqueNm);
}
function ratioAt(t,gear){return gear<0?-t.reverseRatio*t.reverseFinalDrive:t.forwardRatios[gear]*t.finalDriveByGear[gear];}

/**
 * One explicit coupled interval. The engine is an independent rotational
 * degree of freedom. A bounded viscous clutch law transfers torque to an
 * ideal selected ratio; clutch slip loss, crank work, crank kinetic change
 * and existing vehicle/wheel work must close before a receipt is accepted.
 * Gear shifts are explicit torque-interruption states, not hidden timers.
 */
export function stepEngineTransmission(input={}){
 const {e,t,s,dt,throttle}=prepare(input),vehicle=input.vehicle;
 const reject=reason=>({version:1,accepted:false,reason});
 const activeShift=s.shiftRemainingS>0;
 let gear=s.gear,target=s.shiftTargetGear,remaining=s.shiftRemainingS;
 if(activeShift){
  remaining=Math.max(0,remaining-dt);
  if(remaining===0){gear=target;target=gear;}
 }else {
  const rpm=s.engineOmegaRadS*30/Math.PI;
  let next=gear;
  if(input.requestedGear!==undefined&&input.requestedGear!==gear){
   if(Math.abs(vehicle.state.speedMps)<=.05)next=input.requestedGear;
  }else if(gear>=0&&gear<t.forwardRatios.length-1&&rpm>=t.upshiftRpm[gear])next=gear+1;
  else if(gear>0&&rpm<=t.downshiftRpm[gear]){
   const predicted=rpm*ratioAt(t,gear-1)/ratioAt(t,gear);
   if(predicted<=e.maxRpm)next=gear-1;
  }
  if(next!==gear){target=next;remaining=Math.max(0,t.shiftDurationS-dt);if(remaining===0)gear=target;}
 }
 const shifting=activeShift||target!==s.gear||remaining>0;
 const baseState={...vehicle.state};delete baseState.budget;
 const driven=vehicle.wheels.filter(w=>w.driven);
 if(!driven.length)return reject('no-driven-wheels');
 const ratio=ratioAt(t,gear);
 const torqueAt=(omega)=>deliveredTorque(e,shifting?0:throttle,omega);
 const freeEngine=()=>{
  let next=s.engineOmegaRadS;
  for(let i=0;i<24;i++){
   const mid=(s.engineOmegaRadS+next)/2;
   const q=s.engineOmegaRadS+dt*(torqueAt(mid)-e.frictionTorqueNm)/e.inertiaKgM2;
   if(!Number.isFinite(q)||q<0)return null;
   if(Math.abs(q-next)<1e-13*Math.max(1,q))return q;
   next=q;
  }
  return null;
 };
 if(shifting||input.clutchEngaged===false){
  const omega=freeEngine();if(omega===null)return reject('engine-implicit-residual');
  const r=stepPlanarTransmission({...vehicle,state:baseState,driveTorqueNm:0,durationS:dt,maxMotorPowerW:undefined});
  if(!r.accepted)return r;
  const mid=(s.engineOmegaRadS+omega)/2,engineWorkJ=torqueAt(mid)*mid*dt,frictionLossJ=e.frictionTorqueNm*mid*dt,deltaEngineKineticJ=.5*e.inertiaKgM2*(omega-s.engineOmegaRadS)*(omega+s.engineOmegaRadS),residualJ=engineWorkJ-frictionLossJ-deltaEngineKineticJ;
  if(Math.abs(residualJ)>1e-8*Math.max(1,Math.abs(engineWorkJ),frictionLossJ,Math.abs(deltaEngineKineticJ)))return reject('engine-energy-residual');
  const sourceBudget=vehicle.state.budget?{...vehicle.state.budget}:undefined,source=admitSourceWork(sourceBudget,engineWorkJ,dt,vehicle.maxMotorPowerW);if(!source.accepted)return reject(source.reason);
  return {...r,...source,motorWorkJ:engineWorkJ,vehicleMotorWorkJ:r.motorWorkJ,engineFrictionLossJ:frictionLossJ,clutchLossJ:0,deltaEngineKineticJ,powertrainOutputWorkJ:0,residualJ:r.residualJ+residualJ,version:1,state:{...r.state,...(sourceBudget?{budget:sourceBudget}:{}),powertrain:{engineOmegaRadS:omega,gear,shiftRemainingS:remaining,shiftTargetGear:target}},powertrain:{gear,ratio,shifting,clutchEngaged:false,engineWorkJ,frictionLossJ,deltaEngineKineticJ,clutchTorqueNm:0,clutchLossJ:0,residualJ}};
 }
 const capacity=t.clutchCapacityNm,stiffness=t.clutchViscousNmsPerRad;
 const trial=clutchNm=>{
  const r=stepPlanarTransmission({...vehicle,state:baseState,driveTorqueNm:clutchNm*ratio,durationS:dt,maxMotorPowerW:undefined});
  if(!r.accepted)return {r};
  const midpointEngine=(omega)=>.5*(s.engineOmegaRadS+omega);
  let omega=s.engineOmegaRadS;
  for(let i=0;i<24;i++){
   const mid=midpointEngine(omega),next=s.engineOmegaRadS+dt*(torqueAt(mid)-e.frictionTorqueNm-clutchNm)/e.inertiaKgM2;
   if(!Number.isFinite(next)||next<0)return {r:null};
   if(Math.abs(next-omega)<1e-13*Math.max(1,next)){omega=next;break;}
   omega=next;
  }
  const drivenIds=new Set(driven.map(w=>w.id));
  const shaftOmega=vehicle.wheels.reduce((sum,w,i)=>sum+(drivenIds.has(w.id)?ratio*.5*(baseState.angularRadS[i]+r.state.angularRadS[i]):0),0)/driven.length;
  const slip=.5*(s.engineOmegaRadS+omega)-shaftOmega,targetTorque=clamp(stiffness*slip,-capacity,capacity);
  return {r,omega,shaftOmega,slip,clutchNm,residual:clutchNm-targetTorque};
 };
 let lo=-capacity,hi=capacity,x=clamp(t.clutchViscousNmsPerRad*(s.engineOmegaRadS-vehicle.wheels.reduce((sum,w,i)=>sum+(w.driven?ratio*baseState.angularRadS[i]:0),0)/driven.length),lo,hi),candidate=null;
 const lower=trial(lo),upper=trial(hi);
 if(!lower.r||!upper.r)return reject('vehicle-interval-refused');
 if(!lower.r.accepted)return lower.r;
 if(!upper.r.accepted)return upper.r;
 if(lower.residual>1e-8*Math.max(1,capacity)||upper.residual< -1e-8*Math.max(1,capacity))return reject('clutch-root-not-bracketed');
 let prev={...lower,x:lo},curr={...upper,x:hi};
 for(let i=0;i<24;i++){
  if(i===0){const den=upper.residual-lower.residual;x=den!==0?clamp(lo-lower.residual*(hi-lo)/den,lo,hi):(lo+hi)/2;}
  const q=trial(x);if(!q.r)return q.r||reject('engine-state-envelope');if(!q.r.accepted)return q.r;
  candidate=q;
  if(Math.abs(q.residual)<=1e-11*Math.max(1,capacity))break;
  if(q.residual>0)hi=x;else lo=x;
  const den=curr.residual-prev.residual;
  const secant=den!==0?curr.x-curr.residual*(curr.x-prev.x)/den:NaN;
  prev=curr;curr={...q,x};
  x=Number.isFinite(secant)&&secant>lo&&secant<hi?secant:(lo+hi)/2;
 }
 if(!candidate||Math.abs(candidate.residual)>1e-7*Math.max(1,capacity))return reject('clutch-coupling-residual');
 const midEngine=.5*(s.engineOmegaRadS+candidate.omega),engineWorkJ=torqueAt(midEngine)*midEngine*dt,frictionLossJ=e.frictionTorqueNm*midEngine*dt,clutchLossJ=candidate.clutchNm*candidate.slip*dt,deltaEngineKineticJ=.5*e.inertiaKgM2*(candidate.omega-s.engineOmegaRadS)*(candidate.omega+s.engineOmegaRadS),residualJ=engineWorkJ-frictionLossJ-clutchLossJ-deltaEngineKineticJ-candidate.r.motorWorkJ;
 if(clutchLossJ< -1e-8||Math.abs(residualJ)>1e-7*Math.max(1,Math.abs(engineWorkJ),frictionLossJ,clutchLossJ,Math.abs(deltaEngineKineticJ),Math.abs(candidate.r.motorWorkJ)))return reject('powertrain-energy-residual');
 const sourceBudget=vehicle.state.budget?{...vehicle.state.budget}:undefined,source=admitSourceWork(sourceBudget,engineWorkJ,dt,vehicle.maxMotorPowerW);if(!source.accepted)return reject(source.reason);
 return {...candidate.r,...source,motorWorkJ:engineWorkJ,vehicleMotorWorkJ:candidate.r.motorWorkJ,engineFrictionLossJ:frictionLossJ,clutchLossJ,deltaEngineKineticJ,powertrainOutputWorkJ:candidate.r.motorWorkJ,residualJ:candidate.r.residualJ+residualJ,version:1,state:{...candidate.r.state,...(sourceBudget?{budget:sourceBudget}:{}),powertrain:{engineOmegaRadS:candidate.omega,gear,shiftRemainingS:remaining,shiftTargetGear:target}},powertrain:{gear,ratio,shifting:false,clutchEngaged:true,engineOmegaRadS:candidate.omega,engineTorqueNm:torqueAt(midEngine),clutchTorqueNm:candidate.clutchNm,clutchSlipRadS:candidate.slip,engineWorkJ,frictionLossJ,clutchLossJ,deltaEngineKineticJ,powertrainOutputWorkJ:candidate.r.motorWorkJ,residualJ}};
}

export function initializeEngineTransmission({idleRpm,gear=0,ratios,forwardRatios}={}){
 const gs=forwardRatios??ratios;
 need(finite(idleRpm,0,30000)&&Array.isArray(gs)&&gs.length>=1&&Number.isSafeInteger(gear)&&gear>=0&&gear<gs.length,'initial state');
 return {engineOmegaRadS:idleRpm*Math.PI/30,gear,shiftRemainingS:0,shiftTargetGear:gear};
}
