import {platform,transfer,recovery} from './equilibrium.mjs'
import * as T from 'three'
const [rig,F]=window.bioData,$=id=>document.getElementById(id),V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),Y=V(0,1,0),pos=b=>b.getWorldPosition(V()),deg=180/Math.PI
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,50),renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true})
scene.add(new T.GridHelper(6,30,0x598391,0x284152),new T.HemisphereLight(0xffffff,0x999999,2))
const light=new T.DirectionalLight(0xffffff,2);light.position.set(1,3,2);scene.add(light)
function actor(color){
 let root=new T.Group(),bones=rig.map(([n,p,t,q,s])=>{let b=new T.Bone();b.name=n;if(t)b.position.fromArray(t);if(q)b.quaternion.fromArray(q);if(s)b.scale.fromArray(s);return b})
 bones.forEach((b,i)=>(bones[rig[i][1]]||root).add(b))
 let D=Object.fromEntries(bones.map(b=>[b.name,b])),rest=bones.map(b=>pos(b)),q=bones.map(b=>b.quaternion.clone())
 let lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color,depthTest:false})),dot=new T.Mesh(new T.SphereGeometry(.036),new T.MeshBasicMaterial({color}))
 lines.frustumCulled=false;lines.renderOrder=3;scene.add(root,lines,dot)
 return {root,bones,D,rest,q,lines,dot,R:n=>rest[bones.indexOf(D[n])].clone()}
}
const A=actor(0x74ecd0),B=actor(0xffbf65)
B.root.rotation.y=Math.PI
const masses=[['pelvis','spine_05',.49,.145],['spine_05','head',.09,.105]]
for(let s of ['_l','_r'])for(let [x,y,m,r] of [['upperarm','lowerarm',.03,.044],['lowerarm','hand',.02,.04],['thigh','calf',.10,.073],['calf','foot',.05,.052],['foot','toe2-1',.01,.04]])masses.push([x+s,y+s,m,r])
function aim(b,child,target){
 const o=pos(b),u=pos(child).sub(o).normalize(),v=target.clone().sub(o).normalize(),p=b.parent.getWorldQuaternion(Q())
 b.quaternion.premultiply(p.clone().invert().multiply(Q().setFromUnitVectors(u,v)).multiply(p)).normalize()
}
function solve(a,s,arm,target){
 const [x,y,z]=(arm?['upperarm','lowerarm','hand']:['thigh','calf','foot']).map(n=>a.D[n+s])
 const o=pos(x),l=o.distanceTo(pos(y)),r=pos(y).distanceTo(pos(z)),d=target.clone().sub(o),len=d.length(),v=d.normalize()
 const min=arm?8:3,max=arm?145:139,reach=angle=>Math.sqrt(l*l+r*r+2*l*r*Math.cos(angle/deg))
 const h=T.MathUtils.clamp(len,reach(max),reach(min)),k=(l*l-r*r+h*h)/(2*h)
 const pole=(arm?V(s=='_r'?-.6:.6,-1,-.38):V(s=='_r'?-.18:.18,.14,1)).applyQuaternion(a.root.quaternion)
 pole.addScaledVector(v,-pole.dot(v)).normalize()
 aim(x,y,o.clone().addScaledVector(v,k).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-k*k))))
 aim(y,z,o.clone().addScaledVector(v,h))
 return [Math.acos(T.MathUtils.clamp((h*h-l*l-r*r)/(2*l*r),-1,1))*deg,pos(z).distanceTo(target)]
}
function pose(a,i,partner=false,iv=true,state=null){
 let [id,n,surf,origin,x,y,u,v]=F[+$('f').value],arm=origin=='épaule',sg=$('side').value=='r'?-1:1
 let t=Math.min(i/16,(32-i)/16),w=t*t*(3-2*t),p=partner?0:w,turn=-sg*p*(arm?.32:.54)
 a.bones.forEach((b,j)=>b.quaternion.copy(a.q[j]))
 a.root.position.set(partner?0:($('balance').checked&&!arm?-sg*.075*p:0),-.035,partner?+$('gap').value/100:0)
 const moved=iv&&!partner&&$('balance').checked, load=moved&&!arm?transfer(t):0
 if(moved){
  a.root.position.x=-sg*load*(.177+.022*w)
  a.root.position.z=.036*load-.043*load*w+.014*p*(arm?1:0)
  a.root.position.y-=.03*load
 }
 if(state)a.root.position.z-=state.x
 a.D.pelvis.rotateOnWorldAxis(Y,turn)
 for(let j=1;j<=5;j++){
 let b=a.D['spine_0'+j];b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),-sg*p*(arm?.075:(iv?-.066:-.038)))
 }
 if(load){
  for(let j=1;j<=5;j++){
   let b=a.D['spine_0'+j],inv=b.getWorldQuaternion(Q()).invert()
   b.rotateOnAxis(V(1,0,0).applyQuaternion(inv),-.042*load*w)
  }
 }
 let stats=[]
 for(let side of [-1,1]){
 let s=side<0?'_r':'_l',active=!partner&&side===sg
 for(let [name,k] of [['clavicle',.1],['shoulder01',.07]]){
 let b=a.D[name+s];b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),active?-side*k*p:0)
 }
 for(let isArm of [true,false]){
 let end=(isArm?'hand':'foot')+s,base=(isArm?'upperarm':'thigh')+s
 let anchor=a.R(end).applyQuaternion(a.root.quaternion).add(V(0,0,partner?a.root.position.z:0))
 if(state&&!isArm&&side!==sg){anchor.z-=state.foot;anchor.y+=state.lift}
 let start=isArm?pos(a.D[base]).add(V(side*.013,.025,.27).applyQuaternion(a.root.quaternion)):anchor
 let target=start.clone()
 if(active&&arm===isArm){
 let L=a.R(base).distanceTo(a.R(end)),O=pos(a.D[base])
 let high=/haut|High|hache/i.test(n),low=/bas|Low|calf|balay/i.test(n)
 let dest=O.add(V(-side*.10,arm?(/corps/.test(n)?-.18:.015):high?.54:low?-.52:.16,1).normalize().multiplyScalar(L*(['coude','genou'].includes(surf)?.49:.95)))
 const phase=load?T.MathUtils.clamp((t-.25)/.75,0,1):t
 let k=phase*phase*(3-2*phase)
 target.lerp(dest,k).addScaledVector(V(side*((1-k)*x+k*u),(1-k)*y+k*v,0),3*k*(1-k)*L)
 }
 if(load&&active&&!isArm)target.y+=.03*load*w
 stats.push(...solve(a,s,isArm,target))
 if(!isArm)a.D[end].quaternion.premultiply(a.D[end].parent.getWorldQuaternion(Q()).invert().multiply(a.root.quaternion).multiply(a.D[end].parent.userData.bind))
 if(load&&!active&&!isArm){
  let b=a.D[end]
  b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),sg*.42*load*w)
 }
 }
 }
 if(state?.angle){
  let pelvis=a.D.pelvis
  pelvis.rotateOnWorldAxis(V(1,0,0),-state.angle)
  a.root.position.y-=.75*(1-Math.cos(state.angle))
  a.root.updateMatrixWorld(true)
  a.root.position.y-=Math.min(0,...a.bones.map(b=>b.matrixWorld.elements[13]-.04))
 }
 a.root.updateMatrixWorld(true)
 let pts=a.bones.map(b=>V().setFromMatrixPosition(b.matrixWorld)),C=V()
 let seg=masses.map(([x,y,m,r])=>{let l=V().setFromMatrixPosition(a.D[x].matrixWorld),h=V().setFromMatrixPosition(a.D[y].matrixWorld);C.addScaledVector(l,m/2).addScaledVector(h,m/2);return [l,h,r]})
 return {pts,C,seg,stats}
}
for(let a of [A,B])for(let s of ['_l','_r']){
 let b=a.D['foot'+s].parent;b.userData.bind=a===A?b.getWorldQuaternion(Q()):B.root.quaternion.clone().invert().multiply(b.getWorldQuaternion(Q()))
}
function contacts(a,b){
 let out=[]
 a.seg.forEach(([p,q,r],i)=>b.seg.forEach(([s,t,h],j)=>{
 if(Math.min(p.z,q.z)>Math.max(s.z,t.z)+r+h||Math.max(p.z,q.z)<Math.min(s.z,t.z)-r-h||Math.min(p.y,q.y)>Math.max(s.y,t.y)+r+h||Math.max(p.y,q.y)<Math.min(s.y,t.y)-r-h)return
 const u=q.clone().sub(p),v=t.clone().sub(s),d=p.clone().sub(s),l=u.dot(u),m=v.dot(v),n=u.dot(v),o=u.dot(d),k=v.dot(d),clip=x=>Math.max(0,Math.min(1,x))
 const y=clip((n*clip((n*k-m*o)/Math.max(1e-12,l*m-n*n))+k)/m),x=clip((n*y-o)/l)
 const X=p.clone().addScaledVector(u,x),Z=s.clone().addScaledVector(v,y),depth=r+h-X.distanceTo(Z)
 if(depth>0)out.push([i,j,depth,X.lerp(Z,.5)])
 }))
 return out
}
function support(a){
 let pts=a.seg.filter((_,i)=>[6,11].includes(i)).flatMap(([x,y])=>[x,y]).filter(p=>p.y<.14)
 let d=Infinity
 for(let x of pts)for(let y of pts){
 let u=y.clone().sub(x).setY(0),v=a.C.clone().sub(x).setY(0)
 d=Math.min(d,v.clone().addScaledVector(u,-T.MathUtils.clamp(v.dot(u)/Math.max(1e-9,u.lengthSq()),0,1)).length())
 }
 return .065-d
}
let az=1.07,el=.14,meshMap=[],ref=null
const hits=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xff6048,size:.074,depthTest:false}));hits.frustumCulled=false;hits.renderOrder=5;scene.add(hits)
function line(a,v){
 a.lines.geometry.dispose();a.lines.geometry=new T.BufferGeometry().setFromPoints(v.pts.flatMap((p,j)=>rig[j][1]<0?[]:[v.pts[rig[j][1]],p]))
 a.dot.position.copy(v.C).setY(.01)
}
function shift(actor,v,z){
 actor.root.position.z+=z
 for(let p of v.pts)p.z+=z
 for(let [p,q] of v.seg){p.z+=z;q.z+=z}
 v.C.z+=z
}
function sample(i,iv=$('version').value==='4'){
 const stress=iv?+$('stress').value:0
 const state=stress?recovery(i,stress):null
 let a=pose(A,stress?0:i,false,iv,state),b=pose(B,i,true,iv),h=$('duo').checked?contacts(a,b):[]
 let before=h.length,push=0,peak=Math.max(0,...h.map(x=>x[2]))
 // Séparation bornée le long de l'axe du duel. Le déplacement global des appuis est comptabilisé.
 for(let k=0;iv&&h.length&&k<5&&push<.12;k++){
  let step=Math.min(.12-push,.85*Math.max(...h.map(x=>x[2])))
  shift(A,a,-.35*step);shift(B,b,.65*step);push+=step;h=contacts(a,b)
 }
 return {a,b,h,before,push,peak,state}
}
const polygon=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x9fe5ff}))
polygon.frustumCulled=false;scene.add(polygon)
function draw(){
 let i=+$('t').value,{a,b,h,before,push,state}=sample(i),g=+$('gap').value/100
 line(A,a);line(B,b);B.lines.visible=B.dot.visible=$('duo').checked
 for(let [bone,j] of meshMap)bone.quaternion.copy(A.bones[j].quaternion)
 hits.geometry.dispose();hits.geometry=new T.BufferGeometry().setFromPoints(h.map(x=>x[3]))
 $('frame').value=i+' / 32';$('dist').value=g.toFixed(2)+' m'
 let {margin,hull}=platform(a)
 polygon.geometry.dispose();polygon.geometry=new T.BufferGeometry().setFromPoints(hull.map(p=>V(p.x,.006,p.z)))
 polygon.material.color.set(margin>=0?0x74ecd0:0xff6048)
 $('report').textContent='Marge d’appui estimée '+(margin===null?'indisponible':Math.round(margin*1000)+' mm')+'   •   '+h.length+' contacts   •   '+Math.round(1000*Math.max(0,...h.map(x=>x[2])))+' mm de chevauchement maximal\nHauteur du centre de masse '+a.C.y.toFixed(3)+' m   •   Cible la plus éloignée de sa solution '+Math.round(1000*Math.max(...a.stats.filter((_,k)=>k%2)))+' mm'
 $('report').textContent+='\nContacts avant correction '+before+' • séparation '+Math.round(push*1000)+' mm • '+(state?.mode||'geste')
 let c=$('view'),z=B.lines.visible?g/2:.2
 renderer.setSize(c.clientWidth,c.clientHeight,false);camera.aspect=c.clientWidth/c.clientHeight;camera.updateProjectionMatrix()
 let r=Math.max(3.35,3.05/camera.aspect)
 camera.position.set(r*Math.sin(az),.91+el*r,z+r*Math.cos(az));camera.lookAt(0,.91,z);renderer.render(scene,camera)
 $('report').textContent+='\nWebGL · '+renderer.info.render.calls+' appels · '+renderer.info.render.triangles+' triangles' 
}
function tables(){
 const out={
  '01_Rig':[['os','parent','x','y','z','qx','qy','qz','qw'],...rig.map(([n,p],i)=>[n,rig[p]?.[0]||'',...A.rest[i].toArray(),...A.q[i].toArray()])],
  '02_Segments':[['parent','enfant','longueur_m'],...rig.flatMap(([n,p],i)=>p<0?[]:[[rig[p][0],n,A.rest[p].distanceTo(A.rest[i])]])],
  '03_Limites':[['zone','min_deg','max_deg','origine'],['coude',8,145,'hypothèse'],['genou',3,139,'hypothèse']],
  '04_Epaules':[['image','os','qx','qy','qz','qw']],'05_Colonne':[['image','os','qx','qy','qz','qw']],
  '06_Centre':[['image','x','y','z']],'07_Masses':[['de','vers','fraction','rayon_m'],...masses],
  '08_Appuis':[['image','pied','derive_m','hauteur_m']],'09_IK':[['image','chaine','flexion_deg','residu_m']],
  '10_Equilibre':[['image','marge_estimee_m']],'11_Contacts':[['image','capsule_A','capsule_B','profondeur_m']],
  '12_Duo':[['image','acteur','os','x','y','z']],'13_Rotations':[['image','os','qx','qy','qz','qw']],
  '14_Capture':[['image','os','x','y','z']],'15_Session':[['frappe','cote','distance_cm','compensation','duo'],[F[+$('f').value][0],$('side').value,$('gap').value,$('balance').checked,$('duo').checked]]
 }
 for(let i=0;i<33;i++){
 let {a,b,h}=sample(i)
 rig.forEach(([n],j)=>{
 let rot=[i,n,...A.bones[j].quaternion.toArray()]
 out['13_Rotations'].push(rot)
 if(/^(clavicle|shoulder)/.test(n))out['04_Epaules'].push(rot)
 if(n.startsWith('spine'))out['05_Colonne'].push(rot)
 if(n.startsWith('foot_'))out['08_Appuis'].push([i,n,a.pts[j].distanceTo(A.rest[j]),a.pts[j].y])
 out['12_Duo'].push([i,'A',n,...a.pts[j].toArray()],[i,'B',n,...b.pts[j].toArray()])
 out['14_Capture'].push([i,n,...a.pts[j].toArray()])
 })
 out['06_Centre'].push([i,...a.C.toArray()]);out['10_Equilibre'].push([i,support(a)])
 for(let k=0;k<4;k++)out['09_IK'].push([i,['bras_r','jambe_r','bras_l','jambe_l'][k],...a.stats.slice(k*2,k*2+2)])
 h.forEach(([x,y,d])=>out['11_Contacts'].push([i,x,y,d]))
 }
 draw();return out
}
function csv(rows){return rows.map(r=>r.join(';')).join('\n')}
$('save').onclick=()=>{
 let out=tables(),menu=document.createElement('p')
 $('links')?.remove();menu.id='links'
 for(let [n,v] of Object.entries(out)){
 let a=document.createElement('a');a.textContent=n+' ';a.download='BIO-'+n+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+csv(v)]));menu.append(a)
 }
 $('save').after(menu)
}
$('cap').onchange=async()=>{
 try{
 let rows=(await $('cap').files[0].text()).trim().split(/\r?\n/).slice(1),map=new Map()
 for(let row of rows){let [i,n,...p]=row.split(';');if(p.length!=3||p.some(x=>!x.trim()||!Number.isFinite(+x)))throw Error();map.set(i+n,V(...p.map(Number)))}
 let W=tables()['14_Capture'].slice(1)
 if(map.size!==W.length||rows.length!==W.length)throw Error()
 let sum=W.reduce((s,[i,n,...p])=>s+map.get(i+n).distanceToSquared(V(...p)),0)
 const bias=V()
 for(let [i,n,...p] of W)if(i===0)bias.add(map.get(i+n)).sub(V(...p))
 bias.divideScalar(rig.length)
 let fit=W.reduce((s,[i,n,...p])=>s+map.get(i+n).distanceToSquared(V(...p).add(bias)),0)
 $('err').value='RMS brut '+(1000*Math.sqrt(sum/W.length)).toFixed(2)+' mm • après translation initiale '+(1000*Math.sqrt(fit/W.length)).toFixed(2)+' mm'
 }catch{$('err').value='CSV incomplet ou incompatible'}
}
$('mesh').onchange=async()=>{
 try{
 let buf=await $('mesh').files[0].arrayBuffer()
 if(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('')!=='13f475b3ab4678e09dc8a26ed02a600a5c5e54b4e3475399d0477c73faf5969f')throw Error('Version IV.7 LOD2 requise')
 let {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 let loader=new GLTFLoader()
 loader.register(parser=>({name:'Neutral',beforeRoot(){let j=parser.json;j.images=[];j.textures=[];j.extensionsRequired=[];j.materials=j.materials.map(()=>({doubleSided:true}))}}))
 let g=await loader.parseAsync(buf,'')
 meshMap=rig.map(([n],j)=>[g.scene.getObjectByName(n),j]);if(meshMap.some(x=>!x[0]))throw Error('Rig incompatible')
 A.root.add(g.scene);$('mesh').disabled=true;$('msg').textContent='Surface IV.7 vérifiée';draw()
 }catch(e){$('msg').textContent=e.message}
}
F.forEach(([id,n],i)=>$('f').add(new Option(id+' · '+n,i)))
for(let id of ['version','stress','t','f','gap','side','duo','balance'])$(id).oninput=()=>{$('err').value='';draw()}
let timer,drag
$('play').onclick=()=>{if(timer){clearInterval(timer);timer=null;$('play').textContent='Lecture'}else{timer=setInterval(()=>{$('t').value=(+$('t').value+1)%33;draw()},90);$('play').textContent='Pause'}}
$('view').onpointerdown=e=>{drag=e;$('view').setPointerCapture(e.pointerId)}
$('view').onpointermove=e=>{if(drag){az+=(e.clientX-drag.clientX)*.01;el=T.MathUtils.clamp(el+(e.clientY-drag.clientY)*.008,-1,1);drag=e;draw()}}
$('view').onpointerup=$('view').onpointercancel=()=>drag=null
window.onresize=draw;draw();window.lab={tables,sample,draw,platform,support,recovery}
$('csvIV').onclick=()=>{
 const rows=[['technique','cote','image','version','mode','marge_m','contacts_bruts','contacts_fin','separation_m','pic_initial_m','pic_final_m']]
 for(let i=0;i<33;i++){
 let {a,h,before,push,peak,state}=sample(i)
 rows.push([F[+$('f').value][0],$('side').value,i,$('version').value,state?.mode||'geste',platform(a).margin,before,h.length,push,peak,Math.max(0,...h.map(x=>x[2]))])
 }
 draw();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv(rows)]));a.download='AEQ-session.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
