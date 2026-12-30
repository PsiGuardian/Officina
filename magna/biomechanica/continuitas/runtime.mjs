// Shared experimental engine boundary. Origins owns movement physics and game permissions.
// No fetch, renderer or per-agent state is created at module import.
import {loadContinuitas,ContinuityMatcher,ContinuityController} from './matcher.mjs';
import {reachEnvelope} from './geometry.mjs';
const profiles=['boxe','kickboxing','mma'];
export async function createContinuitas(options={}){
 const {clips}=await loadContinuitas(options),matcher=new ContinuityMatcher(clips);
 function check(profile){if(!profiles.includes(profile))throw RangeError('Discipline non prise en charge');}
 return Object.freeze({
  clips,matcher,
  create(profile='kickboxing'){
   check(profile);const C=new ContinuityController(matcher,profile);
   return Object.freeze({
    request:action=>C.command(action),tick:dt=>C.tick(dt),
    requestRange:(action,distance,legLength)=>C.requestRange(action,distance,legLength),
    followRange:(distance,legLength)=>C.followRange(distance,legLength),
    range:action=>{const c=clips.find(c=>c.meta.action===action&&c.meta.profiles.includes(profile));return c?reachEnvelope(c):null;},
    get state(){return {id:C.current.clip.meta.id,time:C.current.t,posture:C.posture,locked:C.locked,queued:[...C.queue],match:{...C.last},rejected:C.rejected}},
    get capture(){return C.current.clip},
    get controller(){return C}
   });
  },
  // Browser renderer opt-in only, using the existing certified HUM adapter.
  async attach(actor,profile='kickboxing'){
   check(profile);if(!actor?.scene||!actor?.B?.pelvis||!actor?.B?.thigh_l||!actor?.B?.foot_r||!actor?.rest||!actor?.sole||!actor?.bones||!Number.isFinite(actor.length))throw TypeError('Adaptateur HUM requis');
   const {ContinuityPlayer}=await import('./player.mjs');return new ContinuityPlayer(actor,matcher,profile);
  }
 });
}
