import * as T from 'three';
import {makeLoad,percentile} from './signal-load.mjs';

// Explicit, bounded experiment. One draw of instanced traffic markers per frame.
export async function profileSignals(api,renderer,count,canvas){
 const load=makeLoad(api,count,true,{intervals:true}),timer=api.createGpuTimer(renderer.getContext(),{minInterval:0});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-36,36,21,-21,.1,100);
 camera.position.z=10;
 const boxes=new T.InstancedMesh(new T.BoxGeometry(.4,.83,.5),new T.MeshBasicMaterial({color:0x84e1ce}),count);
 boxes.frustumCulled=false;scene.add(boxes);
 const matrix=new T.Matrix4(),cpu=[],gpu=[],columns=Math.ceil(Math.sqrt(count/4*1.72));
 const rows=Math.ceil(count/4/columns);
 let last=0,status='unsupported';
 try{
  for(let frame=0;frame<180;frame++){
   const now=await new Promise(resolve=>requestAnimationFrame(resolve));
   if(!canvas.isConnected||renderer.getContext().isContextLost())throw Error('Contexte graphique interrompu');
   const start=performance.now();load.tick();cpu.push(performance.now()-start);
   load.read().forEach((v,i)=>{
    const lane=i>>2,dx=72/columns,dy=42/rows;
    matrix.makeScale(dx*.42,dy*.074,1);
    matrix.setPosition((lane%columns+.5)*dx-36,20-(Math.floor(lane/columns)+.5-v.z/110)*dy,0);
    boxes.setMatrixAt(i,matrix);
   });
   boxes.instanceMatrix.needsUpdate=true;
   const measuring=timer.begin(now);
   try{renderer.render(scene,camera);}finally{if(measuring)timer.end();}
   const sample=timer.snapshot(performance.now());status=sample.gpuTimerStatus;
   if(status==='valid'&&sample.gpuSampleId!==last){last=sample.gpuSampleId;gpu.push(sample.gpuMs);}
  }
  return {count,frames:cpu.length,controllerP95:percentile(cpu,.95),gpuP95:percentile(gpu,.95),
   gpuSamples:gpu.length,status,matrixBytes:boxes.instanceMatrix.array.byteLength,
   heap:performance.memory?.usedJSHeapSize??null,stats:load.stats,counters:load.counters};
 }finally{timer.dispose();boxes.dispose();boxes.geometry.dispose();boxes.material.dispose();}
}
