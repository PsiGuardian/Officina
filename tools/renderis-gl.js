(()=>{
 const p=WebGL2RenderingContext.prototype;
 let counts={},frame=0;
 for(const name of ['getShaderParameter','getProgramParameter','getShaderInfoLog','getProgramInfoLog','getUniformLocation','getActiveUniform','compileShader','linkProgram','useProgram','drawElements','drawArrays','drawElementsInstanced','texImage2D','texSubImage2D','compressedTexSubImage2D','bufferData','bufferSubData','generateMipmap','clientWaitSync','readPixels','finish','getError','getParameter','clear','bindFramebuffer','checkFramebufferStatus']){
  const fn=p[name];if(!fn)continue;
  p[name]=function(...args){
   const t=performance.now(),v=fn.apply(this,args),d=performance.now()-t;
   const s=counts[name]??=[0,0,0];s[0]++;s[1]+=d;s[2]=Math.max(s[2],d);return v;
  }
 }
 window.glFrames=[];
 window.addEventListener('arkhe-frame',e=>{if(glFrames.length<4096)glFrames.push({frame:++frame,counts});counts={}});
})();
