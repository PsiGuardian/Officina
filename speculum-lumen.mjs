import * as T from 'three';
import {validateLumenConfig,validateLumenReplay,comparePixels,specimen,surfaceColours,views} from './lib/speculum-lumen.mjs';
const $=id=>document.getElementById(id),keys=['surface','a','b','view','minute','exposure','tone'];
const status=s=>$('status').textContent=s;
let report=null,busy=false;
try {
const res=await fetch('/speculum-lumen-manifest.json'),identity=await res.json();
if(!res.ok)throw Error(identity.error);
const {applySolarDirection,sampleSolarLight}=await import('/speculum-lumen-adapters/solar-light.mjs');
const {createMateriaPalette,buildMateriaPiece}=await import('/speculum-lumen-adapters/materia-presentation.js');
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(640,450);renderer.setPixelRatio(1);
renderer.info.autoReset=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new T.Scene(),hemisphere=new T.HemisphereLight('#d5e8f4','#68724f',2.15),sun=new T.DirectionalLight('#ffe3b1',3);
scene.background=new T.Color('#a9c5cb');scene.add(hemisphere,sun,sun.target);
sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:420});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0002;
const camera=new T.PerspectiveCamera(48,640/450,.05,30),palette=createMateriaPalette(),ground=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({color:'#777c6c',roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.008;ground.receiveShadow=true;scene.add(ground);
const target=new T.Vector3(0,1,0),solarVector=new T.Vector3();
const gl=renderer.getContext(),timer=Boolean(gl.getExtension('EXT_disjoint_timer_query_webgl2'));
let piece=null;
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
const config=()=>validateLumenConfig(Object.fromEntries(keys.map(k=>[k,k==='minute'||k==='exposure'?Number($(k).value):$(k).value])));
function apply(c){
 if(piece)scene.remove(piece);
 piece=buildMateriaPiece(palette.pieceGeometry,specimen,palette.material(c.surface,surfaceColours[c.surface]));scene.add(piece);
 camera.position.fromArray(views[c.view].camera);camera.lookAt(new T.Vector3(...views[c.view].target));camera.updateMatrixWorld(true);
 const solar=sampleSolarLight(c.minute);applySolarDirection(solar,sun,target,solarVector);sun.intensity=solar.direct;hemisphere.intensity=solar.hemisphere;
 renderer.shadowMap.enabled=sun.castShadow=solar.direct>0;scene.background.set('#182d4e').lerp(new T.Color('#b6d2d3'),solar.skyMix);
 renderer.toneMapping={none:T.NoToneMapping,linear:T.LinearToneMapping,aces:T.ACESFilmicToneMapping}[c.tone];renderer.toneMappingExposure=c.exposure;
 return solar;
}
async function capture(quality,id){
 palette.setQuality(quality);
 renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);
 // Warm, fixed-clock and same exact scene. Disallow readback during CPU timings.
 const samples=[];for(let i=0;i<6;i++){renderer.info.reset();renderer.shadowMap.needsUpdate=true;const start=performance.now();renderer.render(scene,camera);samples.push(performance.now()-start);}
 const c=$(id).getContext('2d',{willReadFrequently:true});c.drawImage(renderer.domElement,0,0);
 const pixels=c.getImageData(0,0,640,450);const sorted=samples.slice().sort((a,b)=>a-b),resident=new Set();palette.retain(resident);
 return {pixels,metrics:{profile:quality,imageSha256:await digest(pixels.data),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,texturesResident:renderer.info.memory.textures,paletteBytes:[...resident].filter(x=>x.isTexture).reduce((sum,t)=>sum+t.image.data.byteLength,0),submitMs:samples,submitMedianMs:(sorted[2]+sorted[3])/2}};
}
function enabled(flag){for(const key of keys)$(key).disabled=!flag;for(const id of ['run','import','swap'])$(id).disabled=!flag;for(const id of ['export','png'])$(id).disabled=!flag||!report;}
async function run(){
 if(busy)return;busy=true;report=null;enabled(false);status('Campagne A/B…');
 try{
  const c=config(),solar=apply(c);
  for(const q of ['low','high']){palette.setQuality(q);renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);}
  const a=await capture(c.a,'image-a'),b=await capture(c.b,'image-b');
  const diff=$('image-diff').getContext('2d'),image=diff.createImageData(640,450),difference=comparePixels(a.pixels.data,b.pixels.data,image.data);diff.putImageData(image,0,0);
  report={schema:'officina-lumen-speculum/1',rendererRevision:T.REVISION,identity,config:c,solar,resolution:[640,450],a:a.metrics,b:b.metrics,difference,gpu:{timerExtensionAvailable:timer,measured:false,ms:null},webgl2:gl instanceof WebGL2RenderingContext,scope:'Présentation de spécimen natif, hors partie complète'};
  $('caption-a').textContent='A · '+c.a;$('caption-b').textContent='B · '+c.b;$('result').textContent=JSON.stringify(report,null,2);$('summary').textContent=[
  'Pixels différents : '+difference.changed+' / '+difference.pixels,
  'Écart maximal : '+difference.maxChannelDelta+' / 255',
  'Appels (ombre incluse) A / B : '+a.metrics.draws+' / '+b.metrics.draws,
  'Triangles A / B : '+a.metrics.triangles+' / '+b.metrics.triangles,
  'Textures résidentes A / B : '+a.metrics.texturesResident+' / '+b.metrics.texturesResident,
  'Mémoire palette : '+Math.round(b.metrics.paletteBytes/1024)+' Kio (base)',
  'CPU médiane A / B : '+a.metrics.submitMedianMs.toFixed(2)+' / '+b.metrics.submitMedianMs.toFixed(2)+' ms',
  'Timer GPU : '+(timer?'disponible, non mesuré':'indisponible')
 ].join('\n');status('Comparaison terminée');
  return report;
 }catch(e){status(e.message);throw e;}finally{busy=false;enabled(true);}
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
$('run').onclick=()=>run().catch(()=>{});
$('swap').onclick=()=>{const v=$('a').value;$('a').value=$('b').value;$('b').value=v;void run().catch(()=>{});};
$('export').onclick=()=>download(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'speculum-lumen.json');
$('png').onclick=()=>{const c=document.createElement('canvas');c.width=1920;c.height=450;const g=c.getContext('2d');['image-a','image-b','image-diff'].forEach((id,i)=>g.drawImage($(id),640*i,0));c.toBlob(blob=>download(blob,'speculum-lumen.png'));};
$('import').onclick=()=>$('file').click();
async function replay(data){if(busy)throw Error('Comparaison en cours');const c=validateLumenReplay(data,identity,T.REVISION);for(const k of keys)$(k).value=c[k];return run();}
$('file').onchange=async()=>{try{const f=$('file').files[0];if(!f||f.size>1024*1024)throw Error('Rapport indisponible ou trop grand');await replay(JSON.parse(await f.text()));}catch(e){status(e.message);}$('file').value='';};
window.lumenSpeculum={run,replay,report:()=>report};
window.addEventListener('pagehide',()=>{palette.dispose();ground.geometry.dispose();ground.material.dispose();sun.shadow.map?.dispose();renderer.dispose();},{once:true});
for(const key of keys)$(key).addEventListener('change',()=>{report=null;enabled(true);status('Paramètres modifiés : relancer la comparaison.');});
enabled(true);status('Ports natifs vérifiés');

}catch(e){status('LUMEN indisponible : '+e.message);}
