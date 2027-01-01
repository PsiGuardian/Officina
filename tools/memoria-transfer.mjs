// Standalone Node preload, used only in an isolated measurement process.
// Serialized V8 sizes are proxies for structured clone, not physical bus bytes.
import {Worker,isMainThread} from 'node:worker_threads';
import {serialize} from 'node:v8';
if(isMainThread){
 const sums={initial:0,initialBytes:0,updates:0,cloneBytes:0,bufferBytes:0,packed:0,edits:0,detached:0};
 function measure(m){
  if(m?.initial){sums.initial++;sums.initialBytes+=serialize(m.initial).byteLength}
  const patch=m?.input??m?.delta;
  if(!patch?.writes)return;
  sums.updates++;
  sums.packed+=patch.count??0;
  sums.edits+=patch.writes.length;
  const {buffer,...metadata}=patch;
  sums.cloneBytes+=serialize(metadata).byteLength;
  sums.bufferBytes+=buffer?.byteLength??0;
 }
 const send=Worker.prototype.postMessage,emit=Worker.prototype.emit;
 Worker.prototype.postMessage=function(m,...args){
  measure(m);
  const buffer=m?.input?.buffer;
  const result=send.call(this,m,...args);
  if(buffer?.byteLength===0)sums.detached++;
  return result;
 };
 Worker.prototype.emit=function(kind,...args){
  if(kind==='message')measure(args[0]);
  return emit.call(this,kind,...args);
 };
 process.once('exit',()=>console.error(JSON.stringify(sums)));
}
