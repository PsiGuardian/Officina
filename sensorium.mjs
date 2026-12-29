const $=id=>document.getElementById(id);
let manifest=null,id=null,state=null,busy=false,running=false,runGeneration=0,matrix=null;
const status=(text)=>{$('status').textContent=text;};
const n=(x,d=2)=>Number.isFinite(x)?x.toFixed(d):'—';
const sci=x=>Number.isFinite(x)?x.toExponential(3):'—';
const SVG='http://www.w3.org/2000/svg';
function svg(tag,attrs={},text=null){const el=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==null)el.textContent=text;return el;}
function controls(){
 const ready=!!id&&!busy&&!running;
 $('create').disabled=!manifest||busy||running;$('matrixRun').disabled=!manifest||busy||running;$('matrixExport').disabled=!matrix||busy||running;
 for(const k of ['step','batch','reset','export'])$(k).disabled=!ready;
 $('run').disabled=!ready||state?.ticks>=manifest?.maxTicks;
 $('pause').disabled=!running;
 $('import').disabled=!manifest||busy||running;
 for(const b of $('commands').querySelectorAll('button')){
  const ctl=b.dataset.control;b.disabled=!ready||ctl.startsWith('door-')&&!state?.home;
 }
}
function config(){
 return {seed:Number($('seed').value),species:$('species').value,scene:$('scene').value,location:$('location').value,foodType:$('foodType').value,food:Number($('food').value),water:Number($('water').value),fallback:Number($('fallback').value),door:$('door').value,weather:$('weather').value,thermal:$('thermal').value,source:$('source').value,needs:Object.fromEntries(['faim','soif','sommeil','securite'].map(k=>[k,Number($(k).value)]))};
}
function syncConfig(c){for(const k of ['seed','species','scene','location','foodType','food','water','fallback','door','thermal','weather','source'])$(k).value=c[k];for(const k in c.needs)$(k).value=c.needs[k];sceneChange();}
function sceneChange(){const home=$('scene').value==='home';for(const k of ['location','door','thermal'])$(k).disabled=!home;if(!home){$('location').value='outside';$('thermal').value='unknown';}}
$('scene').onchange=sceneChange;sceneChange();
async function request(payload){
 if(busy)throw Error('Une commande est déjà en cours');busy=true;controls();
 try{const res=await fetch('/sensorium-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),data=await res.json();if(!res.ok)throw Error(data.error??'Erreur native');if(data.id)id=data.id;if(data.state){state=data.state;render();}return data;}
 finally{busy=false;controls();}
}
function draw(){
 const node=$('map');node.replaceChildren();if(!state)return;
 const {sceneOrigin:o}=state,rel=p=>({x:p.x-o.x,z:p.z-o.z});
 for(let i=-12;i<=12;i+=3){node.append(svg('line',{x1:i,y1:-14,x2:i,y2:14,stroke:'#243236','stroke-width':.025}),svg('line',{x1:-14,y1:i,x2:14,y2:i,stroke:'#243236','stroke-width':.025}));}
 for(const s of state.odor.samples){const p=rel(s),alpha=s.total>0?Math.max(.06,Math.min(.85,(Math.log10(s.total)+10)/4)):.025;node.append(svg('rect',{x:p.x-1.42,y:p.z-1.42,width:2.84,height:2.84,fill:'#51c1ae',opacity:alpha}));}
 if(state.home){const h=state.home,p=rel(h);node.append(svg('rect',{x:p.x-h.half,y:p.z-h.half,width:2*h.half,height:2*h.half,fill:'none',stroke:'#c3ae80','stroke-width':.12}));const x=p.x+h.doorX,y=p.z+h.half;node.append(svg('line',{x1:x-h.doorHalf,y1:y,x2:x+h.doorHalf,y2:y,stroke:h.progress>.55?'#49d6a0':'#f1a269','stroke-width':.22}));}
 if(state.trail.length>1)node.append(svg('polyline',{points:state.trail.map(p=>{const r=rel(p);return r.x+','+r.z;}).join(' '),fill:'none',stroke:'#74ade5','stroke-width':.09}));
 if(state.subject?.action?.way?.length){const way=[state.subject,...state.subject.action.way];node.append(svg('polyline',{points:way.map(p=>{const r=rel(p);return r.x+','+r.z;}).join(' '),fill:'none',stroke:'#eacb81','stroke-width':.07,'stroke-dasharray':'.23 .15'}));}
 for(const r of state.resources){if(!['food','water'].includes(r.kind))continue;const p=rel(r);node.append(svg('rect',{x:p.x-.23,y:p.z-.23,width:.46,height:.46,fill:r.kind==='food'?'#f0c67b':'#6aa8e8',stroke:r.stock>0?'#e4f2e3':'#58636b','stroke-width':.07}),svg('text',{x:p.x+.3,y:p.z+.12,fill:'#e5eded','font-size':.45},n(r.stock,1)));}
 for(const s of state.odor.sources){const p=rel(s);node.append(svg('circle',{cx:p.x,cy:p.z,r:.28,fill:'none',stroke:'#ea8d77','stroke-width':.08}));}
 if(state.producer){const p=rel(state.producer),r=state.producer.radius??.4;node.append(svg('path',{d:`M ${p.x} ${p.z-r} L ${p.x+r} ${p.z} L ${p.x} ${p.z+r} L ${p.x-r} ${p.z} Z`,fill:'#f2a28d',stroke:'#ffe1c9','stroke-width':.08}));}
 if(state.subject){const a=state.subject,p=rel(a),r=a.radius??.35;node.append(svg('circle',{cx:p.x,cy:p.z,r,fill:'#d6f7ef',stroke:'#3db5a8','stroke-width':.12}),svg('line',{x1:p.x,y1:p.z,x2:p.x+Math.sin(a.angle)*r*1.6,y2:p.z+Math.cos(a.angle)*r*1.6,stroke:'#d6f7ef','stroke-width':.1}));}
 node.append(svg('text',{x:-13.6,y:13.2,fill:'#a8baba','font-size':.45},'Axes 3 m · x/z natifs'));
}
function render(){
 if(!state)return;
 draw();const a=state.subject;
 $('clock').textContent=`${n(state.seconds,1)} s simulées · ${state.ticks} pas · séquence ${state.sequence}`;
 $('nativeAction').textContent=a?`${a.species} · ${a.label}${a.action?.target?' → '+a.action.target:''}${a.blocked?' · refus '+a.blocked:''}`:'Sujet absent';
 $('needs').replaceChildren();if(a)for(const [k,v] of Object.entries(a.needs)){const row=document.createElement('div');row.className='need';const q=document.createElement('span');q.textContent=k;const meter=document.createElement('progress');meter.max=100;meter.value=v;const val=document.createElement('span');val.textContent=n(v,0);row.append(q,meter,val);$('needs').append(row);}
 $('wind').textContent='Vent natif : '+state.odor.wind+' · Conditions : '+state.odor.weather;
 $('windLab').textContent='Vent de laboratoire prescrit, sans effet sur la lecture native : ['+state.odor.windLab.windMps.join(', ')+'] m/s\n'+(state.odor.windLab.probes.length?state.odor.windLab.probes.map(p=>p.side+' · '+Object.entries(p.concentrations).map(([k,v])=>k+' '+sci(v)+' kg/m³').join(' ; ')).join('\n'):'Deux probes libres à ±4 m : aucune source urine/fèces');
 $('thermalReading').textContent=a?.temperature?'THERMOS : '+n(a.temperature.temperatureK-273.15,1)+' °C · '+a.temperature.zone:'Température inconnue';
 $('receptor').textContent=a?.odorProfile?`Récepteur ${a.odorProfile.kind} · hauteur nominale ${n(a.odorProfile.height)} m · seuil ${sci(state.odor.threshold)}`:'Récepteur absent';
 $('bands').replaceChildren();for(const [i,name] of ['Charge domestique','Déchets / traceur fumée','Urine','Organique'].entries()){const row=document.createElement('tr');for(const text of [name,sci(state.odor.nose?.[i])]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}$('bands').append(row);}
 $('signal').textContent='Dernier signal natif : '+(a?.observed?JSON.stringify(a.observed,null,2):'Aucun')+(a?.animalSample?'\nMesure animale : '+JSON.stringify(a.animalSample,null,2):'');
 $('budget').textContent=Object.entries(state.odor.budget).map(([k,v])=>k+' : '+(k==='count'?v:sci(v)+' kg')).join('\n');
 $('doorReading').textContent=state.home?`Progression ${n(state.home.progress*100,1)} % · ${state.home.blocked?'obstruée':'native'} · échange ${n(state.home.exchangeM3S,3)} m³/s`:'Aucun ouvrant';
 $('stocks').replaceChildren();for(const r of state.resources){const box=document.createElement('span');box.className='stock';box.textContent=r.id+' · '+n(r.stock,2)+' / '+n(r.max,0)+(r.foodType?' · '+r.foodType:'');$('stocks').append(box);}
 $('journal').textContent=state.commands.map(r=>`${n(r.tick*.5,1)}s ${r.control}: ${r.accepted?'admis':'refusé'} · ${r.reason}`).join('\n')||'Aucune intervention';
 $('identity').textContent=JSON.stringify({scene:'SENSORIUM/native-needs-and-odor',representation:'native-map-no-glb',origin:manifest?.origin,config:state.config},null,2);
}
function renderMatrix(){
 const table=document.createElement('table'),head=document.createElement('thead'),row=document.createElement('tr');
 for(const label of ['Espèce','Déclencheur','Première action / cible','Minimum besoin','Issue','Essai']){const c=document.createElement('th');c.textContent=label;row.append(c);}head.append(row);table.append(head);
 const body=document.createElement('tbody');for(const r of matrix.rows){const row=document.createElement('tr');for(const val of [r.species,r.trigger,(r.first.action??'—')+(r.first.target?' · '+r.first.target:''),n(r.minimumNeed,1),r.result]){const c=document.createElement('td');c.textContent=val;row.append(c);}const c=document.createElement('td'),b=document.createElement('button');b.textContent='Préparer';b.onclick=()=>{syncConfig(r.config);status('Conditions de la ligne préparées ; créer la scène pour rejouer.');};c.append(b);row.append(c);body.append(row);}table.append(body);$('matrixRows').replaceChildren(table);
}
async function advance(steps,control='none'){return request({op:'step',id,expectedSequence:state.sequence,steps,control});}
const action=fn=>async()=>{try{await fn();}catch(e){status(e.message);}};
$('matrixRun').onclick=action(async()=>{status('Exécution de la matrice dans de petits mondes natifs…');const result=await request({op:'matrix'});matrix=result.matrix;renderMatrix();controls();status(matrix.rows.length+' lignes de comportement natif observées.');});
$('matrixExport').onclick=()=>{if(!matrix)return;const url=URL.createObjectURL(new Blob([JSON.stringify(matrix,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='SENSORIUM-matrix.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
$('create').onclick=action(async()=>{await request({op:'create',config:config()});$('replayStatus').textContent='Session native enregistrable.';status('Scène créée ; aucune action du sujet imposée.');});
$('step').onclick=action(()=>advance(1));$('batch').onclick=action(()=>advance(10));
$('reset').onclick=action(async()=>{await request({op:'reset',id});status('Conditions initiales restaurées.');});
$('run').onclick=async()=>{if(running||busy||!id)return;running=true;const generation=++runGeneration;controls();try{while(running&&generation===runGeneration&&state.ticks<manifest.maxTicks){await advance(Math.min(10,manifest.maxTicks-state.ticks));await new Promise(r=>setTimeout(r,160));}}catch(e){status(e.message);}finally{if(generation===runGeneration){running=false;controls();}}};
$('pause').onclick=()=>{running=false;runGeneration++;controls();status('Pause : dernier lot natif terminé ou en cours de retour.');};
for(const b of $('commands').querySelectorAll('button'))b.onclick=action(()=>advance(0,b.dataset.control));
$('export').onclick=action(async()=>{const {artifact}=await request({op:'export',id});const url=URL.createObjectURL(new Blob([JSON.stringify(artifact,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='SENSORIUM-session.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);$('replayStatus').textContent='État final SHA-256 : '+artifact.final.sha256;});
$('import').onchange=action(async()=>{try{const f=$('import').files[0];if(!f)return;if(f.size>1024*1024)throw Error('Fichier trop grand');const artifact=JSON.parse(await f.text());await request({op:'import',artifact});syncConfig(state.config);$('replayStatus').textContent='Session rejouée, état final vérifié : '+artifact.final.sha256;status('Reprise vérifiée.');}finally{$('import').value='';}});
try{const res=await fetch('/sensorium-manifest.json'),m=await res.json();if(!res.ok)throw Error(m.error);manifest=m;for(const s of m.species)$('species').append(new Option(s.id+(s.olfaction?' · '+s.olfaction:''),s.id));$('species').value='horse';$('species').disabled=false;$('connection').textContent='Origins '+m.origin.version+' raccordé · aucun GLB requis';status('Sélecteur natif disponible.');}catch(e){$('connection').textContent=e.message;status('SENSORIUM indisponible : '+e.message);}controls();
