/** Scope: a single HUMANUM portrait lit by a fixed directional light.
 * The application owns the clock. External mesh edits must call invalidate(). */
export function trackInputs({pose,expression,eyes,idle,root}){
 const body=Object.keys(pose).filter(k=>k!=='l'&&k!=='r')
 const face=Object.keys(expression)
 const rest=['blink','blinkRight','pitch','convergence','gaze','breath','browLeft','browRight']
 const nodes=[],last=[]
 root.traverse(n=>nodes.push(n))
 let dirty=true,i=0
 function check(v){
   if(last[i]!==v){last[i]=v;dirty=true}
   i++
 }
 function changed(){
   i=0
   for(const k of body)check(pose[k])
   for(const side of [pose.l,pose.r])for(let f=0;f<5;f++)check(side[f])
   for(const k of face)check(expression[k])
   check(eyes.pitch);check(eyes.convergence)
   for(const k of rest)check(idle.sample?.[k])
   for(const n of nodes){
     check(n.visible)
     if(n.isMesh){
       check(n.castShadow);check(n.material);check(n.material.side);check(n.material.alphaMap);check(n.material.map)
       check(n.material.visible);check(n.material.opacity);check(n.material.alphaTest)
     }
   }
   const result=dirty
   dirty=false
   return result
 }
 return {changed,invalidate(){dirty=true}}
}
