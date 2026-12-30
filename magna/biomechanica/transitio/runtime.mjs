// Shared headless entry point. The game owns physics, root position, and combat permissions.
// Importing this module never starts animation, fetches data, or modifies agents.
import {loadCorpus} from './loader.mjs';
import {MotionMatcher,MotionController} from './matcher.mjs';
const profiles=['boxe','kickboxing','mma'];
export async function createTransitio(options={}){
 const {clips}=options.clips?{clips:options.clips}:await loadCorpus(options.base,options.read);
 const matcher=new MotionMatcher(clips);
 return Object.freeze({
  clips,
  matcher,
  create(profile='kickboxing'){
   if(!profiles.includes(profile))throw RangeError('Discipline non prise en charge');
   const c=new MotionController(matcher,profile);
   return Object.freeze({
    request:action=>c.command(action),
    tick:dt=>c.tick(dt),
    get state(){return {id:c.current.clip.meta.id,time:c.current.t,locked:c.locked,queued:[...c.queue],match:{...c.last}}},
    get capture(){return c.current.clip},
    get controller(){return c}
   });
  }
 });
}
