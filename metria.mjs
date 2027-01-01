const finite=Number.isFinite;
export function percentile(values,q){
 const sorted=values.filter(finite).sort((a,b)=>a-b);
 return sorted[Math.ceil(q*sorted.length)-1]??null;
}
export function analyze(r){
 if(r?.schema!==3||!r.profile?.groups||!Array.isArray(r.samples))throw Error('Rapport METRIA v3 attendu');
 const rows=Object.entries(r.profile.groups).filter(([,g])=>g?.count>0&&finite(g.totalMs)).sort((a,b)=>b[1].totalMs-a[1].totalMs);
 const active=r.samples.filter(s=>s&&!s.paused);
 const frames=active.map(s=>s.renderer).filter(Boolean);
 const gpu=frames.filter(m=>m.gpuTimerStatus==='valid').map(m=>m.gpuMs).filter(finite);
 const ticks=(r.ticks||[]).filter(finite);
 const city=active.filter(s=>s.mode==='3d'&&!s.assetInspection&&s.renderer?.viventia?.city&&s.renderer.viventia.signals>0);
 const unique=new Map();
 for(const {renderer:m} of city){
  if(m.gpuTimerStatus==='valid'&&finite(m.gpuSampleId)&&finite(m.gpuMs))unique.set(m.gpuSampleId,m.gpuMs);
 }
 const urban={samples:city.length,gpuSamples:unique.size,gpu:percentile([...unique.values()],.95),
  fps:percentile(city.map(s=>s.fps),.5),vehicles:percentile(city.map(s=>s.renderer.viventia.vehicleCount),1),
  culled:percentile(city.map(s=>s.renderer.viventia.culled),1),
  braking:percentile(city.map(s=>s.renderer.viventia.braking),1),
  calls:percentile(city.map(s=>s.renderer.drawCalls),.95),triangles:percentile(city.map(s=>s.renderer.triangles),.95)};
 return {urban,rows,ticks,median:percentile(ticks,.5),p95:percentile(ticks,.95),peak:percentile(ticks,1),
  gpu:percentile(gpu,.95),fps:percentile(active.map(s=>s.fps),.5),calls:percentile(frames.map(m=>m.drawCalls),.95),
  triangles:percentile(frames.map(m=>m.triangles),.95),gap:r.profile.groups.drawInterval??r.profile.groups.frameInterval};
}
const fmt=n=>finite(n)?n.toLocaleString('fr-FR',{maximumFractionDigits:2}):'—';
function add(parent,tag,value){
 const el=document.createElement(tag);if(value!==undefined)el.textContent=value;parent.append(el);return el;
}
export function frequencyRows(r){
 if(r.clock!=='process.cpuUsage'||!finite(r.simSeconds)||r.simSeconds<=0)throw Error('Durée CPU ou horloge invalide');
 const row=(name,count,ms)=>[name,count,count/r.simSeconds,ms,ms/count];
 const calls=analyze(r).rows.map(([k,g])=>row(k,g.count,g.totalMs));
 const visits=(r.visits??[]).map(v=>row([v.species,v.action,v.kind,v.model].filter(Boolean).join(' → '),v.count,v.cpuMs));
 return {calls,visits};
}
export function comparison(a,b){
 if(!a?.state||a.clock!=='process.cpuUsage'||b?.clock!==a.clock||a.simSeconds!==b.simSeconds||
    a.agents!==b.agents||a.settings.seed!==b.settings.seed||a.settings.population!==b.settings.population||
    a.warmup!==b.warmup||a.steps!==b.steps)return null;
 const track=r=>[...r.startup??[],...r.trace];
 const x=track(a),y=track(b);
 const same=a.state===b.state&&x.length===y.length&&x.every((t,i)=>t.digest&&t.digest===y[i].digest&&t.elapsed===y[i].elapsed);
 const delta=(old,next)=>old>0&&finite(next)?100*(old-next)/old:null;
 const requests=k=>delta(a.profile.groups[k]?.count,b.profile.groups[k]?.count??0);
 return {same,cpu:delta(a.profile.measuredMs,b.profile.measuredMs),collision:requests('collisionQuery'),route:requests('routePlanning')};
}
function timeline(box,r){
 if(!r.warmup)return;
 add(box,'p','Démarrage hors cumul · '+fmt(r.startup.reduce((s,t)=>s+t.cpuMs,0)/1000)+' s CPU');
 const peak=r.trace.reduce((a,t)=>a.cpuMs>=t.cpuMs?a:t);
 add(box,'strong','Pic en continu · '+fmt(peak.cpuMs)+' ms CPU à '+fmt(peak.elapsed)+' s');
 const pane=add(box,'details');
 add(pane,'summary','Déroulé par pas · démarrage puis continu');
 const t=add(pane,'table'),head=add(t,'tr');
 for(const k of ['Temps (s)','CPU ms','Décisions','Collisions','Segments'])add(head,'th',k);
 for(const step of [...r.startup,...r.trace]){
  const row=add(t,'tr');
  if(step===r.trace[0])row.style.borderTop='2px solid #ffdb97';
  for(const n of [step.elapsed,step.cpuMs,step.counts.actorDecision,step.counts.collisionQuery,step.counts.routePlanning])add(row,'td',fmt(n));
 }
}
function showScala(box,r){
 const {calls,visits}=frequencyRows(r);
 add(box,'strong',fmt(r.profile.measuredMs/1000)+' s CPU pour '+fmt(r.simSeconds)+' s simulée(s)');
 add(box,'p',fmt(r.humans)+' humains avec les régions · '+fmt(r.homes)+' foyers · graine '+r.settings.seed+(r.warmup?' · après '+r.warmup+' pas':' · départ à froid')+' · sans rendu');
 timeline(box,r);
 if(!r.warmup)add(box,'p','CPU par pas en secondes · '+r.trace.map(t=>fmt(t.cpuMs/1000)).join(' / '));
 function table(rows){
  const t=add(box,'table'),head=add(t,'tr');
  for(const k of ['Activité','Nombre','/s simulée','CPU ms','ms/unité'])add(head,'th',k);
  for(const [name,...values] of rows){
   const tr=add(t,'tr');add(tr,'td',name);
   for(const v of values)add(tr,'td',fmt(v));
  }
 }
 if(r.trace[0]?.potential){
  const sum=k=>r.trace.reduce((s,t)=>s+t.potential[k],0);
  add(box,'h3','POTENTIA · hors champ');
  add(box,'p',fmt(sum('eligible'))+' passages admissibles · '+fmt(sum('certified'))+' zones validées · '+fmt(sum('reused'))+' réutilisations · '+fmt(sum('native'))+' retours au contrôle normal · '+fmt(sum('sharedSegments'))+' segments partagés.');
 }
 add(box,'h3','Appels mesurés');
 add(box,'p','Temps inclusifs du processus, postes imbriqués. Ne pas additionner les lignes.');
 table(calls);
 if(visits.length){
  add(box,'h3','Passages par agent et action');
  add(box,'p','Un passage par agent et par pas, décision et déplacement compris. Une action en cours peut revenir plusieurs fois. Cible indiquée si connue au démarrage.');
  table(visits);
 }else add(box,'p','Ventilation par passage indisponible sur cette campagne.');
 add(box,'small','État final · '+r.state);
}
function show(root,r,name){
 const a=analyze(r),s=r.settings||{},box=add(root,'article');
 add(box,'small',(r.label||name)+(r.partial?' · partiel':''));
 add(box,'h2',s.mode==='CPU'?s.population+' demandés · '+r.agents+' agents':(s.mode||'Jeu')+' · '+(s.qualityPreference||'')+' → '+(s.quality||'')+' · cible '+fmt(s.targetFps)+' FPS');
 if(s.mode==='CPU'&&!a.ticks.length){
  add(box,'strong','Création · '+fmt(r.setupMs/1000)+' s');
  add(box,'p',fmt(r.housed)+' habitants logés sur '+fmt(r.humans)+' · '+fmt(r.homes)+' foyers · sauvegarde relue de '+fmt(r.saveBytes/1e6)+' Mo. Sans pas de simulation.');
  return;
 }
 if(r.clock==='process.cpuUsage')return showScala(box,r);
 if(a.ticks.length){
  add(box,'strong','Médiane '+fmt(a.median)+' ms · P95 '+fmt(a.p95)+' ms');
  add(box,'p','Création '+fmt(r.setupMs)+' ms · maximum '+fmt(a.peak)+' ms · '+a.ticks.filter(t=>t>50).length+' / '+a.ticks.length+' pas au-delà de 50 ms (orange)');
  const bars=add(box,'figure');
  for(const ms of a.ticks){const b=add(bars,'i');b.style.height=100*ms/(a.peak||1)+'%';b.title=fmt(ms)+' ms';if(ms>50)b.className='hot'}
  if(r.humans!=null)add(box,'p',r.housed+' / '+r.humans+' humains avec adresse, régions comprises.');
  add(box,'small','État final · '+r.state);
 }else{
  add(box,'strong',fmt(a.fps)+' FPS médians · GPU P95 '+fmt(a.gpu)+' ms');
  add(box,'p','Intervalle entre images · P95 ≤ '+fmt(a.gap?.p95UpperMs)+' ms · max '+fmt(a.gap?.maxMs)+' ms · '+fmt(a.gap?.over50ms)+' au-delà de 50 ms');
  add(box,'p','P95 · '+fmt(a.calls)+' appels de dessin · '+fmt(a.triangles)+' triangles. Tiret = mesure indisponible. GPU limité aux échantillons valides.');
 }
 const u=a.urban;
 if(u.samples){
  add(box,'strong','Rivage · '+u.samples+' relevés avec feux · '+fmt(u.fps)+' FPS médians');
  add(box,'p','Maximum de '+fmt(u.vehicles)+' véhicules dans le monde et '+fmt(u.braking)+' en freinage à proximité. Phares hors champ écartés au maximum par image (véhicules) · '+fmt(u.culled)+'. P95 de '+fmt(u.calls)+' appels et '+fmt(u.triangles)+' triangles. GPU P95 '+fmt(u.gpu)+' ms sur '+u.gpuSamples+' mesures distinctes.');
 }
 const highlights=a.rows.filter(([k])=>['collisionQuery','render','simulation','drive','ui','actorDecision'].includes(k));
 for(const [k,g] of highlights){
  const line=add(box,'div',k+' · '+fmt(g.totalMs)+' ms au total · '+fmt(g.meanMs)+' ms/appel');
  line.style.background='linear-gradient(to right,#264940 '+Math.min(100,100*g.totalMs/(r.profile.measuredMs||1))+'%,transparent 0)';
  line.style.margin='4px 0';line.style.padding='4px';
 }
 add(box,'p','Durées en ms · postes imbriqués, ne pas les additionner. P95 par tranche.');
 const pane=add(box,'details');
 add(pane,'summary','Tous les postes · '+a.rows.length+' mesures');
 const t=add(pane,'table'),head=add(t,'tr');
 for(const k of ['Poste','Appels','Total','Moy.','P95 ≤','Max'])add(head,'th',k);
 for(const [key,g] of a.rows){
  const tr=add(t,'tr');add(tr,'td',key);
  for(const v of [g.count,g.totalMs,g.meanMs,g.p95UpperMs,g.maxMs])add(tr,'td',fmt(v));
 }
}
if(typeof document!=='undefined'&&document.getElementById('reports')){
 const el=id=>document.getElementById(id);
 async function load(files){
  const main=el('reports');main.replaceChildren();el('status').textContent='';
  for(const file of files)try{
   const data=JSON.parse(await file.text());
   const reports=data.reports??[data];
   for(const r of reports)show(main,r,file.name);
   if(reports.length===2){
    const c=comparison(...reports);
    if(c)el('status').textContent+=c.same?
     'Traces et état final identiques. Variations sur la période mesurée · CPU '+fmt(-c.cpu)+' % · collisions '+fmt(-c.collision)+' % · segments '+fmt(-c.route)+' %. ':
     'Attention, divergence des traces ou de l’état final. ';
   }
  }catch(e){el('status').textContent+=file.name+' · '+e.message+' ';}
 }
 el('files').onchange=e=>load([...e.target.files]);
 el('demo').onclick=()=>load([{name:'ATLAS',text:async()=>(await fetch('./metria-cpu.json')).text()}]);
 el('scala').onclick=()=>load([{name:'MULTITUDO',text:async()=>(await fetch('./multitudo.json')).text()}]);
 el('localitas').onclick=()=>load([{name:'LOCALITAS',text:async()=>(await fetch('./localitas.json')).text()}]);
 const query=new URLSearchParams(globalThis.location?.search);
 if(query.has('indeterminatio'))load([{name:'INDETERMINATIO',text:async()=>(await fetch('./indeterminatio.json')).text()}]);
 else if(query.has('potentia'))load([{name:'POTENTIA',text:async()=>(await fetch('./potentia-atlas.json')).text()}]);
 else el(query.has('localitas')?'localitas':query.has('multitudo')?'scala':'demo').click();
}
