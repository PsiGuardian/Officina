async ({cadence,startup})=>{
 const turn=startup?2:64;
 const T=await import('three'),{renderQueue}=await import('/src/renderis.js');
 const {scenePreparation}=await import('/src/gpu-preparation.js');
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
 renderer.setSize(256,192);
 const gl=renderer.getContext(),s=new T.Scene(),camera=new T.PerspectiveCamera(54,4/3,.1,80);
 camera.position.z=6;
 const q=renderQueue(renderer,T),prep=scenePreparation?.(renderer,camera,s,false);
 prep?.setEnabled(true);
 const light=new T.DirectionalLight(0xffeedb,2);light.position.set(1,2,4);
 s.add(light,new T.HemisphereLight());
 const box=new T.BoxGeometry(.48,.48,.48);
 const make=(x,y,n)=>{
  const data=new Uint8Array(512*512*4);
  for(let i=0;i<data.length;i+=4){data[i]=i%251;data[i+1]=130+n*7;data[i+2]=211;data[i+3]=255}
  const map=new T.DataTexture(data,512,512);map.needsUpdate=true;
  const mat=new T.MeshStandardMaterial({map,roughness:.65});
  mat.defines={...mat.defines,TEST_ID:n};
  mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n diffuseColor.r += 0.003 * float(TEST_ID);')};
  const obj=new T.Mesh(box,mat);obj.position.set(x,y,0);s.add(obj);
 };
 make(0,0,0);
 for(let i=0;i<8;i++)make(4.8,(i-3.5)*.62,i+1);
 const result={pixels:[],draw:[],frames:[]};
 const data=new Uint8Array(256*192*4);
 let row,previous;
 for(const k of ['linkProgram','texSubImage2D','getProgramInfoLog']){
  const fn=gl[k].bind(gl);gl[k]=(...args)=>{row[k]++;return fn(...args)};
 }
 for(let frame=0;frame<turn+3;frame++){
  camera.position.x=frame<turn?0:1.75;
  row={linkProgram:0,texSubImage2D:0,getProgramInfoLog:0};
  if(cadence)await new Promise(resolve=>requestAnimationFrame(resolve));
  const t=performance.now();
  if(previous)previous.interval=t-previous.start;
  previous=row;row.start=t;
  q.prepare(s,camera,prep,frame?12:0,startup&&frame===0);
  q.draw(()=>renderer.render(s,camera));q.submit();
  row.submit=performance.now()-t;
  const capture=!cadence||frame===0||frame===turn-1||frame===turn+2;
  if(capture)gl.readPixels(0,0,256,192,gl.RGBA,gl.UNSIGNED_BYTE,data);
  if(capture)row.ready=performance.now()-t;
  if(capture&&gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
  result.frames.push(row);
  result.draw.push([renderer.info.render.calls,renderer.info.render.triangles]);
  result.pixels.push(capture?[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(x=>x.toString(16).padStart(2,'0')).join(''):null);
  if(!cadence)await new Promise(resolve=>setTimeout(resolve,16));
 }
 if(result.draw[turn-1][0]!==1||result.draw[turn][0]!==9||result.pixels[turn-1]===result.pixels[turn+2])throw Error('Trajet incomplet');
 result.turn=turn;result.boot=q.stats.startup;
 result.stats=prep?.snapshot();q.reset();renderer.dispose();
 return result;
}
