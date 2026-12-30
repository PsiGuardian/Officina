import {createCrowd,population} from '../crowd.mjs'
import {square} from '../scene.mjs'
export async function setup(){
 const canvas=document.querySelector('canvas'),s=square(canvas,640,360),gl=s.renderer.getContext()
 const crowd=await createCrowd(s.renderer,s.scene)
 const pixel=new Uint8Array(4)
 async function run(n,classic){
  const people=population(n),samples=[]
  let last
  for(let i=-2;i<7;i++){
   const start=performance.now()
   const stats=await crowd.update(people,s.camera,360,(i+2)*125,{classic,fixed:4,wall:s.wall,wait:true})
   const cpu=performance.now()
   s.renderer.render(s.scene,s.camera)
   gl.readPixels(320,180,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   const end=performance.now()
   const {calls,triangles}=s.renderer.info.render
   if(gl.getError()!==0)throw Error('WebGL')
   if(i>=0)samples.push({ms:end-start,update:cpu-start,calls,triangles,...stats})
   last=stats
  }
  return {n,classic,samples,image:canvas.toDataURL(),memory:{...s.renderer.info.memory}}
 }
 return run
}
