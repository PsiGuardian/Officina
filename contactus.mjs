import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createGLBLoader} from './lib/glb-view.mjs';
import {readGLB,digest} from './lib/actus.mjs';
const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));$('field').append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x9caebd);scene.add(new T.HemisphereLight(0xe5edff,0xa69b85,2.1));const sun=new T.DirectionalLight(0xffeed9,2.2);sun.position.set(4,8,7);scene.add(sun);
scene.add(new T.GridHelper(40,40,0x547556,0x76947a));
const camera=new T.PerspectiveCamera(45,1,.02,100);camera.position.set(3,2,4);const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(2,.8,0);
const ball=new T.Mesh(new T.SphereGeometry(.11,24,16),new T.MeshStandardMaterial({color:0xffffff}));scene.add(ball);
const {fitModel}=await import('./speculum-adapters/organism-rig.js');
const loader=createGLBLoader(renderer),cache=new Map();let avatar=null,bones=new Map(),trial=null,time=0,playing=false,last=performance.now();
async function avatarFor(sex){
 const id='humans-superhero-'+sex+'-fullbody';if(avatar?.userData.id===id)return;
 if(!cache.has(id)){
  const manifest=await(await fetch('./speculum-manifest.json')).json(),m=manifest.models.find(m=>m.id===id),r=await fetch('./speculum-assets/'+id+'.glb');if(!r.ok||!m)throw Error('GLB absent');
  const bytes=await r.arrayBuffer();readGLB(new Uint8Array(bytes));if(await digest(new Uint8Array(bytes))!==m.sha256)throw Error('Empreinte invalide');cache.set(id,bytes);
 }
 const root=(await loader.parseAsync(cache.get(id).slice(0),'')).scene;fitModel(root,1.75);
 if(avatar){scene.remove(avatar);avatar.traverse(o=>{o.geometry?.dispose();o.skeleton?.dispose();for(const m of [o.material].flat().filter(Boolean)){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});}
 avatar=root;root.userData.id=id;bones=new Map();root.traverse(o=>{if(o.isBone)bones.set(o.name,o);if(o.isSkinnedMesh)o.frustumCulled=false;});scene.add(root);
}
function pose(t){
 if(!trial)return;const fs=trial.frames;time=T.MathUtils.clamp(t,0,fs.at(-1).t);
 let j=fs.findIndex(f=>f.t>=time);if(j<0)j=fs.length-1;
 const a=fs[Math.max(0,j-1)],b=fs[j],f=b.t===a.t?0:(time-a.t)/(b.t-a.t);
 avatar.position.fromArray(a.rootP).lerp(new T.Vector3(...b.rootP),f);avatar.quaternion.fromArray(a.rootQ).slerp(new T.Quaternion().fromArray(b.rootQ),f);
 a.joints.forEach((v,i)=>{const bone=bones.get(v.name),w=b.joints[i];if(!bone)return;bone.position.fromArray(v.p).lerp(new T.Vector3(...w.p),f);bone.quaternion.fromArray(v.q).slerp(new T.Quaternion().fromArray(w.q),f);});
 ball.position.fromArray(a.ball).lerp(new T.Vector3(...b.ball),f);
 const q=x=>new T.Quaternion(x[1],x[2],x[3],x[0]);ball.quaternion.copy(q(a.orientation)).slerp(q(b.orientation),f);
 avatar.updateMatrixWorld(true);$('phase').value=time/fs.at(-1).t;$('clock').textContent=time.toFixed(3)+' s';
}
function play(v){playing=v;$('play').textContent=v?'Pause':'Lecture';}
async function calculate(){
 play(false);$('calculate').disabled=true;$('status').textContent='Calcul en cours…';
 try{
  const args={sex:$('sex').value,run:$('run').value==='true',ballOffset:Number($('distance').value),commands:[{time:Number($('first').value),side:'r'},{time:Number($('second').value),side:'l'}]};
  const r=await fetch('./contactus-trial',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)}),data=await r.json();if(!r.ok)throw Error(data.error);
  await avatarFor(args.sex);trial=data;pose(0);controls.target.set(trial.frames.at(-1).rootP[0]/2,.8,trial.frames.at(-1).rootP[2]/2);controls.update();
  $('metrics').textContent=JSON.stringify({clip:trial.clip,...trial.metrics},null,2);$('events').textContent=JSON.stringify({attempts:trial.attempts,events:trial.events},null,2);$('status').textContent='Parcours calculé.';play(true);
 }catch(e){$('status').textContent=e.message;}finally{$('calculate').disabled=false;}
}
$('calculate').onclick=calculate;$('phase').oninput=()=>{play(false);pose(Number($('phase').value)*trial.frames.at(-1).t);};
$('play').onclick=()=>{if(!trial)return;if(time>=trial.frames.at(-1).t)pose(0);play(!playing);};
$('prev').onclick=()=>{play(false);pose(time-1/30);};$('next').onclick=()=>{play(false);pose(time+1/30);};
controls.update();
function tick(now){requestAnimationFrame(tick);if(playing&&trial){pose(time+Math.min(.1,(now-last)/1000));if(time>=trial.frames.at(-1).t)play(false);}last=now;const w=$('field').clientWidth,h=$('field').clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}}
requestAnimationFrame(tick);calculate();
