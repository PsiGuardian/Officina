import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Deux copies de confiance, chargées dans des espaces de modules distincts.
const [before,after]=process.argv.slice(2);
assert.ok(before&&after&&resolve(before)!==resolve(after));
async function routes(root){
 const source=name=>pathToFileURL(resolve(root,'src',name)).href;
 await import(source('world.js'));
 return (await import(source('domus.js'))).domesticPath;
}
const prior=await routes(before),current=await routes(after);
const homes=Array.from({length:25},(_,i)=>({id:i,x:17*(i%5-2),z:17*(Math.floor(i/5)-2)}));
const w={civ:'medieval',resources:[],domus:{homes}};
let hits=0,misses=0;
for(const base of [(a,b)=>[b],(a,b)=>a.x*b.x<0&&a.z>b.z?null:[b],(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)>42?null:[b],(a,b)=>a.x<=0&&b.x>0?null:[b]]){
 for(let i=0;i<48;i++){
  const a={x:-52,z:i*2-48},b={x:52,z:((i*7)%48)*2-48};
  const old=prior(w,a,b,base),next=current(w,a,b,base);
  assert.deepEqual(next,old);
  if(old)hits++;else misses++;
 }
}
assert.equal(misses,48);
console.log(JSON.stringify({hits,misses}));
