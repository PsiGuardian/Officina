import {step,start} from '../pugilatus/ground.mjs'
let s
function run(n){
 for(let i=0;i<n;i++){
   s=start()
   for(const action of ['take','begin','finish'])s=step(s,{side:'R',action})
 }
}
run(10000)
const cpu=process.cpuUsage(),t=performance.now()
run(100000)
const {user,system}=process.cpuUsage(cpu)
console.log({node:process.version,cycles:100000,final:s.position,cpuMs:(user+system)/1000,elapsedMs:performance.now()-t,rssBytes:process.memoryUsage().rss})
