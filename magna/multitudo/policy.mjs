import {detail} from './efficientia.mjs'
export function profile({mobile=false,ram=8,cores=8}={}){
 const small=mobile||ram<=4||cores<=4
 return {budget:(small?132:300)*1048576,dpr:small?1:1.75,phases:small?4:8,lead:small?.25:.45}
}
// Conservative occlusion. All eight corners must project inside the same solid
// rectangular wall. Straddling a plane always keeps the actor visible.
export function hidden(p,camera,w){
 if(!w||camera.z<=w.z||p.z+1>=w.z)return false
 for(const x of [p.x-1,p.x+1])for(const z of [p.z-1,p.z+1]){
  const t=(w.z-camera.z)/(z-camera.z)
  if(Math.abs(camera.x+(x-camera.x)*t-w.x)>=w.width/2)return false
  for(const y of [0,2.1]){
   const h=camera.y+(y-camera.y)*t
   if(h<=0||h>=w.height)return false
  }
 }
 return true
}
export function rank(pixels,last,focus){
 return focus?-1:detail(Math.max(0,pixels),last)
}
export function transition(state,to,now,ms=280){
 if(state.level==null){state.level=to;state.from=null}
 if(state.from!=null&&now-state.start>=ms)state.from=null
 if(state.from==null&&to!==state.level){
  state.from=state.level;state.level=to;state.start=now
 }
 if(state.from==null)return [[state.level,1]]
 if(ms===0){state.from=null;return [[state.level,1]]}
 const t=Math.max(0,Math.min(1,(now-state.start)/ms))
 return [[state.from,-t],[state.level,t]]
}
// Signed screen-door thresholds. Negative zero cannot mark an outgoing group.
export function coverage(value){return Object.is(value,-0)?1:value}
// Resident estimates include geometry, textures, mip chains and morph targets.
// The portrait has absolute priority. Reserve the lowest mesh for the crowd.
export const cost={'-1':201,0:82,1:40,2:24,3:5,4:3}
export function fit(wanted,limit){
 const keep=new Set([4])
 let used=cost[4]
 for(const n of [...new Set(wanted)].sort((a,b)=>a-b)){
  if(n===4)continue
  if(n===-1||used+cost[n]<=limit/1048576){keep.add(n);used+=cost[n]}
 }
 return {keep,used,resolve(n){while(!keep.has(n)&&n<4)n++;return n}}
}
