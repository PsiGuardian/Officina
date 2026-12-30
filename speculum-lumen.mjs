import * as T from 'three';
import {digest} from './lib/actus.mjs';
import {inspectLocalGLB} from './lib/luminis-glb.mjs';
import {validateLumenConfig,validateLumenReplay,comparePixels,specimen,surfaceColours,views,
 controls,sides,editSurface,inspectSurface} from './lib/speculum-lumen.mjs';

const $=id=>document.getElementById(id);
const status=s=>$('status').textContent=s;
const number=id=>$(id).valueAsNumber;
const download=(blob,name)=>{
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
const common=['surface','a','b','view','minute','exposure','tone'];
const fields=['profile','grade','sky','tint',...Object.keys(controls)];
const field=(id,key)=>$(id+'-'+key);
const readSide=id=>Object.fromEntries(fields.map(k=>[k,Object.hasOwn(controls,k)?field(id,k).valueAsNumber:field(id,k).value]));

try{
 const res=await fetch('/speculum-lumen-manifest.json'),identity=await res.json();
 if(!res.ok)throw Error(identity.error);
 const {applySolarDirection,sampleSolarLight}=await import('/speculum-lumen-adapters/solar-light.mjs');
 const {createMateriaPalette,buildMateriaPiece}=await import('/speculum-lumen-adapters/materia-presentation.js');
 const {createCaelum,createSolarPalette}=await import('/speculum-lumen-adapters/caelum.mjs');
 const {LUMINIS_PROFILES:profiles,GRADES:grades,PROFILE_LABELS,GRADE_LABELS}=await import('/speculum-lumen-adapters/luminis-profiles.mjs');
 const {createPhotorealismus}=await import('/speculum-lumen-adapters/photorealismus.mjs');
 const labels={profile:'Rendu',grade:'Étalonnage',sky:'Ciel',tint:'Teinte ×',rough:'Rugosité ×',metal:'Métal ±',
  relief:'Relief ×',emission:'Émission +',intensity:'Éclairement',rotation:'Azimut (°)',bloom:'Bloom ×',volume:'Diffusion ×'};
 const skies={off:'Sans',sky:'Simulé',hdr:'Fichier HDR'};
 const choices={profile:profiles,grade:grades,sky:Object.keys(skies)};
 for(const k of fields){
  const caption=document.createElement('span');caption.textContent=labels[k];$('variants').append(caption);
  for(const id of sides){
   const el=document.createElement(choices[k]?'select':'input');
   el.id=id+'-'+k;el.setAttribute('aria-label',labels[k]+' '+id.toUpperCase());
   if(choices[k])for(const value of choices[k]){const title=(k==='profile'?PROFILE_LABELS:k==='grade'?GRADE_LABELS:skies)[value]; const item=new Option(k==='profile'?value:title,value);item.title=title;el.add(item);}
   else if(k==='tint')el.type='color';
   else Object.assign(el,{type:'number',min:controls[k][1],max:controls[k][2],step:k==='rotation'?1:.05});
   $('variants').append(el);
  }
 }
 function defaults(){
  $('a').value='low';$('b').value='high';
  for(const id of sides)for(const k of fields)
   field(id,k).value=({profile:'pc-eco',grade:'naturel',sky:'off',tint:'#ffffff'})[k]??controls[k][0];
 }
 defaults();

 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(640,450);renderer.setPixelRatio(1);
 renderer.info.autoReset=false;renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),hemisphere=new T.HemisphereLight('#d5e8f4','#68724f',2.15),sun=new T.DirectionalLight('#ffe3b1',3);
 const skyPalette=createSolarPalette(),backdrop=new T.Color('#a9c5cb');scene.background=backdrop;scene.add(hemisphere,sun,sun.target);
 sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:420});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0002;
 const camera=new T.PerspectiveCamera(48,640/450,.05,30),palette=createMateriaPalette();
 const ground=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({color:'#777c6c',roughness:1}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.008;ground.receiveShadow=true;scene.add(ground);
 const target=new T.Vector3(0,1,0),solarVector=new T.Vector3();
 const gl=renderer.getContext(),timer=Boolean(gl.getExtension('EXT_disjoint_timer_query_webgl2'));
 const post=createPhotorealismus(renderer),caelum=createCaelum(renderer,scene);
 let piece=null,asset=null,hdr=null,appliedHDR=null,busy=false,report=null;

 const context=()=>({profiles,grades,asset:asset?.summary.hash,materialCount:asset?.materials.length,hdri:hdr?.hash});
 const config=()=>validateLumenConfig({
  ...Object.fromEntries(common.map(k=>[k,$(k).value])),
  minute:number('minute'),exposure:number('exposure'),asset:asset?.summary.hash??null,
  material:Number($('material').value),hdri:hdr?.hash,
  variants:Object.fromEntries(sides.map(id=>[id,readSide(id)]))
 },context());

 function prepare(c){
  piece?.removeFromParent();
  piece=asset?.root??buildMateriaPiece(palette.pieceGeometry,specimen,palette.material(c.surface,surfaceColours[c.surface]));
  scene.add(piece);
  camera.position.fromArray(views[c.view].camera);camera.lookAt(new T.Vector3(...views[c.view].target));
  camera.updateMatrixWorld(true);
  const solar=sampleSolarLight(c.minute);applySolarDirection(solar,sun,target,solarVector);
  sun.intensity=solar.direct;hemisphere.intensity=solar.hemisphere;renderer.shadowMap.enabled=sun.castShadow=solar.direct>0;
  backdrop.copy(skyPalette.darkHorizon).lerp(skyPalette.lightHorizon,solar.skyMix);
  renderer.toneMapping={none:T.NoToneMapping,linear:T.LinearToneMapping,aces:T.ACESFilmicToneMapping}[c.tone];
  renderer.toneMappingExposure=c.exposure;
  return solar;
 }
 async function capture(c,id){
  const v=c.variants[id],quality=c[id],mat=asset?.materials[c.material]??piece.material;
  const source=v.sky==='hdr'?hdr:null;
  if(source!==appliedHDR){caelum.setHDR(source?.buffer??null);appliedHDR=source;}
  caelum.update({enabled:v.sky!=='off',now:performance.now(),sunDirection:solarVector,sunIntensity:sun.intensity,
   intensity:v.intensity,rotation:T.MathUtils.degToRad(v.rotation),immediate:true,background:true});
  if(v.sky!=='off'&&!caelum.active)throw Error(caelum.diagnostics().error??'Ciel indisponible');
  if(!asset)palette.setQuality(quality);
  const restore=editSurface(mat,quality,v);
  const options={profile:v.profile,grade:v.grade,bloom:v.bloom,volume:v.volume,exposure:1,
   sun,sunDirection:solarVector,sunIntensity:sun.intensity,dt:1/60,autoExposure:false};
  const draw=()=>{renderer.shadowMap.needsUpdate=true;post.render(scene,camera,options);};
  try{
   draw();
   const samples=[];
   for(let i=0;i<6;i++){
    renderer.info.reset();
    const start=performance.now();draw();samples.push(performance.now()-start);
   }
   const canvas=$('image-'+id).getContext('2d',{willReadFrequently:true});canvas.drawImage(renderer.domElement,0,0);
   const pixels=canvas.getImageData(0,0,640,450),sorted=samples.slice().sort((a,b)=>a-b),resident=new Set();
   palette.retain(resident);
   const metrics={profile:quality,imageSha256:await digest(pixels.data),draws:renderer.info.render.calls,
    triangles:renderer.info.render.triangles,texturesResident:renderer.info.memory.textures,
    paletteBytes:[...resident].filter(x=>x.isTexture).reduce((sum,t)=>sum+(t.image?.data?.byteLength??0),0),
    submitMs:samples,submitMedianMs:(sorted[2]+sorted[3])/2,material:inspectSurface(mat),
    sky:structuredClone(caelum.diagnostics()),render:structuredClone(post.diagnostics())};
   return {pixels,metrics};
  }finally{restore();}
 }
 function update(){
  for(const el of document.querySelectorAll('input,button,select'))el.disabled=busy;
  $('surface').disabled=busy||!!asset;
  for(const id of ['export','png'])$(id).disabled=busy||!report;
 }
 function changed(message='Paramètres modifiés. Relancer la comparaison.'){
  report=null;update();status(message);
  $('result').textContent=$('textures').textContent=$('summary').textContent='—';
 }
 function show(r){
  const {a,b,difference,config:c}=r;
  for(const id of sides){
   const variant=c.variants[id],mode=r[id].render.status;
   $('caption-'+id).textContent=id.toUpperCase()+' · '+PROFILE_LABELS[variant.profile]+' · '+
    (mode==='hdr'?GRADE_LABELS[variant.grade]:mode==='unsupported'?'HDR indisponible':'direct');
  }
  $('result').textContent=JSON.stringify(r,null,2);
  $('textures').textContent=sides.map(id=>id.toUpperCase()+' · '+r[id].material.type+'\n'+
   (r[id].material.maps.map(t=>[t.slot,t.width+' × '+t.height,t.colourSpace,'UV'+t.channel,t.compressed?'compressée':''].join(' · ').replace(/ · $/,'')).join('\n')||'Aucune texture')).join('\n\n');
  $('summary').textContent=[
   'Pixels différents  '+difference.changed+' / '+difference.pixels,
   'Écart maximal  '+difference.maxChannelDelta+' / 255',
   'Appels A / B  '+a.draws+' / '+b.draws,
   'Triangles A / B  '+a.triangles+' / '+b.triangles,
   'Textures résidentes  '+a.texturesResident+' / '+b.texturesResident,
   'CPU médiane  '+a.submitMedianMs.toFixed(2)+' / '+b.submitMedianMs.toFixed(2)+' ms',
   'Cibles post-traitement  '+(a.render.bytes/1048576).toFixed(1)+' / '+(b.render.bytes/1048576).toFixed(1)+' Mio',
   'Temps GPU non mesuré'
  ].join('\n');status('Comparaison terminée');
 }
 async function run(){
  if(busy)return;
  busy=true;changed('Calcul des deux variantes…');
  try{
   const c=config(),solar=prepare(c);
   const a=await capture(c,'a'),b=await capture(c,'b');
   const diff=$('image-diff').getContext('2d'),image=diff.createImageData(640,450);
   const difference=comparePixels(a.pixels.data,b.pixels.data,image.data);diff.putImageData(image,0,0);
   report={schema:'officina-lumen-speculum/2',rendererRevision:T.REVISION,identity,config:c,solar,
    resolution:[640,450],a:a.metrics,b:b.metrics,difference,gpu:{timerExtensionAvailable:timer,measured:false,ms:null},
    webgl2:gl instanceof WebGL2RenderingContext,glb:asset?.summary??null,scope:'Atelier à horloge fixe, hors gameplay'};
   show(report);return report;
  }catch(e){status(e.message);throw e;}finally{busy=false;update();}
 }
 function replaceAsset(next){
  asset?.dispose();asset=next;
  $('object').hidden=!asset;
  $('material').replaceChildren();
  if(!asset)return;
  asset.materials.forEach((m,i)=>$('material').add(new Option((i+1)+' · '+(m.name||m.type),i)));
  $('description').textContent=asset.summary.pbr+' matériaux PBR · '+asset.summary.textures+' textures · cadrage normalisé';
 }
 function localFile(id,button,handle){
  $(button).onclick=()=>$(id).click();
  $(id).onchange=async()=>{
   const file=$(id).files[0];
   if(!file||busy)return;
   busy=true;update();status('Lecture du fichier…');
   try{await handle(file);}catch(e){status(e.message);}
   finally{$(id).value='';busy=false;update();}
  };
 }
 localFile('model','glb',async file=>{
  const next=await inspectLocalGLB(renderer,file);
  replaceAsset(next);$('view').value='full';changed('GLB vérifié. Choisir le matériau et comparer.');
 });
 localFile('hdr','load-hdr',async file=>{
  if(file.size>40*1024*1024)throw Error('Le ciel dépasse 40 Mio.');
  const buffer=await file.arrayBuffer(),hash=await digest(buffer);
  caelum.setHDR(buffer);
  appliedHDR=hdr={buffer,hash};
  field('b','sky').value='hdr';
  $('hdr-status').textContent='Radiance · '+hash.slice(0,12)+'…';
  changed('Ciel HDR chargé en B.');
 });
 $('remove').onclick=()=>{replaceAsset(null);changed();};
 $('reset').onclick=()=>{defaults();changed();};
 $('demo').onclick=()=>{
  field('b','profile').value='ultra';field('b','grade').value='cinema';field('b','sky').value=hdr?'hdr':'sky';
  run().catch(()=>{});
 };
 $('run').onclick=()=>run().catch(()=>{});
 $('swap').onclick=()=>{
  for(const key of [null,...fields]){
   const [a,b]=sides.map(id=>key?field(id,key):$(id));
   [a.value,b.value]=[b.value,a.value];
  }
  run().catch(()=>{});
 };
 $('export').onclick=()=>download(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'speculum-lumen.json');
 $('png').onclick=()=>{
  const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=450;
  const g=canvas.getContext('2d');['image-a','image-b','image-diff'].forEach((id,i)=>g.drawImage($(id),640*i,0));
  canvas.toBlob(blob=>download(blob,'speculum-lumen.png'));
 };
 async function replay(data){
  if(busy)throw Error('Comparaison en cours');
  const c=validateLumenReplay(data,identity,T.REVISION,context());
  if(!c.asset)replaceAsset(null);
  else $('material').value=c.material;
  for(const k of common)$(k).value=c[k];
  for(const id of sides)for(const k of fields)field(id,k).value=c.variants[id][k];
  return run();
 }
 $('import').onclick=()=>$('file').click();
 $('file').onchange=async()=>{
  try{
   const f=$('file').files[0];if(!f||f.size>1024*1024)throw Error('Rapport indisponible ou trop grand');
   await replay(JSON.parse(await f.text()));
  }catch(e){status(e.message);}
  $('file').value='';
 };
 window.lumenSpeculum={run,replay,report:()=>report};
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return;
  asset?.dispose();post.dispose();caelum.dispose();palette.dispose();ground.geometry.dispose();
  ground.material.dispose();sun.shadow.map?.dispose();renderer.dispose();
 });
 renderer.domElement.addEventListener('webglcontextlost',()=>{caelum.reset();post.reset();changed('Contexte WebGL perdu. Recharger l’atelier.');});
 for(const input of document.querySelectorAll('select,input:not([type=file])'))input.addEventListener('input',()=>changed());
 update();status('Ports natifs vérifiés');
}catch(e){status('LUMEN indisponible · '+e.message);}
