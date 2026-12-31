const fmt=n=>Number.isFinite(n)?n.toLocaleString('fr-FR',{maximumFractionDigits:2}):'—';
export function validate(r){
 if(r?.schema!=='officina-encounters/1'||!Array.isArray(r.models)||!Array.isArray(r.variants)||!Array.isArray(r.pairs)||!Array.isArray(r.codes)||!r.config?.distances?.length)throw Error('Campagne incompatible');
 const ids=new Set(r.models.map(m=>m.id)),n=r.variants.length;
 if(ids.size!==r.models.length||r.pairs.length!==n)throw Error('Inventaire incohérent');
 const check=(cell,pair)=>Array.isArray(cell)&&cell.slice(0,2).every(t=>Number.isFinite(t)&&t>=0)&&r.codes[cell[2]]!=null&&(!pair||r.codes[cell[3]]!=null&&Number.isFinite(cell[4]));
 const series=(s,p)=>s?.length===r.config.distances.length&&s.every(c=>check(c,p));
 r.variants.forEach((v,i)=>{
  if(v.contacts?.some(c=>c.cells.length!==r.config.distances.length||c.cells.some(x=>typeof x[2]!=='boolean'||typeof x[3]!=='boolean'||!Number.isFinite(x[4]))))throw Error('Contact invalide');
  if(!ids.has(v.id)||!(v.failure?r.pairs[i]===null:series(v.world,false)&&r.pairs[i]?.length===n&&r.pairs[i].every(s=>series(s,true))))throw Error('Ligne invalide '+v.id);
 });
 return r;
}
export function contrast([,,withA,alone]){
 if(withA===alone)return withA?'Refus commun':'Admis dans les deux cas';
 return !alone?'Refus avec A':!withA?'Admis avec A':'Motif différent';
}
export function summary(r){
 return r.config.distances.map((d,k)=>{
  const ok=[],refused=[];let changed=0;
  for(const row of r.pairs)if(row)for(const series of row){
   const [us,,decision,control]=series[k];
   (decision?refused:ok).push(us);
   if(decision&&!control)changed++;
  }
  const median=values=>{
   if(!values.length)return null;
   values.sort((a,b)=>a-b);
   return (values[(values.length-1)>>1]+values[values.length>>1])/2;
  };
  return [d,ok.length,median(ok),refused.length,median(refused),changed];
 });
}
export function rank(r,a,k){
 return (r.pairs[a]??[]).map((cells,i)=>({i,us:cells[k][0]})).sort((x,y)=>y.us-x.us);
}
if(typeof document!=='undefined')start();
function start(){
 const $=id=>document.getElementById(id);
 function add(parent,tag,text){
  const node=document.createElement(tag);if(text!=null)node.textContent=text;parent.append(node);return node;
 }
 const button=(p,label,fn)=>{const b=add(p,'button',label);b.onclick=fn;return b};
 const table=(p,headers,rows)=>{
  const wrap=add(p,'div');wrap.className='scroll';
  const t=add(wrap,'table'),head=add(t,'tr');
  for(const name of headers)add(head,'th',name);
  for(const cells of rows){
   const tr=add(t,'tr');
   for(const value of cells){const td=add(tr,'td');if(typeof value==='function')value(td);else td.textContent=value??'—'}
  }
 };
 let r,a,b,id,registry=new Map(),sequence=0;
 const name=v=>v.id+(v.variant==='default'?'':' · '+v.variant);
 const list=m=>r.variants.filter(v=>v.id===m.id);
 function menu(){
  if(!r)return;const q=$('search').value.toLowerCase(),f=$('filter').value;
  const items=r.models.filter(m=>{
   const vs=list(m);
   return [m.id,m.role,m.loc,m.act,...vs.map(v=>v.spec.actions)].join(' ').toLowerCase().includes(q)&&
    (!f||(f==='action'?vs.some(v=>v.actions?.some(t=>t.cpu!=null)):vs.some(v=>v.world)===(f==='yes')));
  });
  $('models').replaceChildren();$('count').textContent=items.length+' modèles';
  for(const m of items){
   const el=button($('models'),m.id,()=>select(m.id));
   add(el,'span',(m.role||'GLB')+' · '+(list(m).some(v=>v.world)?'mesuré':'sans mesure'));
   el.setAttribute('aria-pressed',String(m.id===id));
  }
 }
 function select(key,index){
  id=key;a=index??r.variants.findIndex(v=>v.id===id);
  const m=r.models.find(x=>x.id===id),v=r.variants[a],p=$('identity'),h=$('human');
  menu();p.replaceChildren();h.replaceChildren();
  add(p,'small','A  /  '+(m.role||'GLB')+' · '+fmt(m.bytes/1e6)+' Mo · fichier sur le banc '+m.local);
  add(p,'h2',id);
  add(p,'p',[m.loc,m.status,m.act==='—'?null:m.act].filter(Boolean).join(' · '));
  const usage=registry.get(id);
  if(usage&&usage.sha256===m.sha256)add(p,'p','REGISTRUM · joueur '+fmt(usage.player)+' · autonome '+fmt(usage.auto)+' · appels graphiques '+fmt(usage.calls)+' · triangles '+fmt(usage.tris));
  for(const choice of list(m))button(p,choice.variant,()=>select(id,r.variants.indexOf(choice))).setAttribute('aria-pressed',String(choice===v));
  $('metadata').textContent=JSON.stringify({model:m,contract:v?.spec,point:v?.point,support:v?.support,waterDepth:v?.depth},null,2);
  $('compare').hidden=!v?.world;h.hidden=!v?.actor;
  if(!v?.world){add(p,'p',v?.failure||'Aucun contrat de placement qualifié pour ce fichier. Coût inconnu.').className='warn';return}
  add(p,'h3','GLB → monde · '+v.spec.kind);
  add(p,'p',v.spec.actions);
  table(p,['m','CPU médian µs','Max µs','Placement'],v.world.map(([us,max,c],i)=>[fmt(r.config.distances[i]),fmt(us),fmt(max),r.codes[c]]));
  if(v.contacts?.length){
   add(p,'h3','Passage · volumes de collision du jeu');
   const body=add(p,'select');body.setAttribute('aria-label','Corps testé');
   v.contacts.forEach((c,i)=>add(body,'option',c.label).value=i);
   const area=add(p,'div');
   body.onchange=()=>{
    area.replaceChildren();
    table(area,['m','Avec A µs','Max µs','Sans A µs','Avec A','Sans A'],v.contacts[Number(body.value)].cells.map(([t,max,free,alone,cost],i)=>[fmt(r.config.distances[i]),fmt(t),fmt(max),fmt(cost),free?'Libre':'Bloqué',alone?'Libre':'Bloqué']));
   };
   body.onchange();
   add(p,'small','Position ponctuelle, sans intégration du mouvement. Le test véhicule porte sur les volumes statiques et les autres véhicules. Il exclut les réactions des passants.');
  }
  if(v.actor){
   add(h,'h3','Humain → '+id+' · recherche des actions disponibles');
   table(h,['m','CPU médian µs','Max µs','Actions'],v.actor.map(([d,t,max,ids])=>[fmt(d),fmt(t),fmt(max),ids?.join(', ')||(t==null?'Appui indisponible':'Aucune à cette distance')]));
   add(h,'h3','Exécutions isolées · UTILITAS');
   if(v.actions?.length)table(h,['Séquence','m','CPU final µs','s simulées','Résultat'],v.actions.map(t=>[t.path.join(' → '),fmt(t.distance),fmt(t.cpu),fmt(t.seconds),t.error||(t.unfinished?'Inachevée':t.confirmed?'Confirmée':'Non confirmée')]));
   else add(h,'p',v.error||'Aucune exécution enregistrée dans ce contexte.');
  }
  compare();
 }
 function compare(){
  if(!r?.pairs[a])return;
  const series=r.pairs[a][b],k=Number($('range').value);
  $('target').value=b;$('pair').replaceChildren();
  table($('pair'),['m','Avec A µs','Max µs','Sans A µs','Comparaison','Avec A / témoin'],series.map((c,i)=>[fmt(r.config.distances[i]),fmt(c[0]),fmt(c[1]),fmt(c[4]),contrast(c),r.codes[c[2]]+' / '+r.codes[c[3]]]));
  const calls=$('calls').valueAsNumber;
  $('estimate').textContent=Number.isSafeInteger(calls)&&calls>0?'Projection linéaire · '+fmt(calls*series[k][0]/1000)+' ms par image pour ce seul contrôle. Un habitant ne correspond pas à un appel.':'Nombre entier positif requis.';
  $('rank').replaceChildren();
  table($('rank'),['B','CPU médian µs','Comparaison'],rank(r,a,k).slice(0,6).map(({i,us})=>[td=>button(td,name(r.variants[i]),()=>{b=i;compare()}),fmt(us),contrast(r.pairs[a][i][k])]));
 }
 function display(data){
  r=validate(data);const vs=r.variants;
  $('stats').replaceChildren();
  for(const [n,label] of [[r.models.length,'GLB distribués'],[new Set(vs.filter(v=>v.world).map(v=>v.id)).size,'GLB mesurés'],[r.pairs.filter(Boolean).length*vs.length,'paires orientées avec variantes'],[vs.flatMap(v=>v.actions||[]).filter(t=>t.confirmed&&!t.unfinished).length,'actions confirmées']]){
   const block=add($('stats'),'div');add(block,'strong',fmt(n));add(block,'span',label);
  }
  $('overall').replaceChildren();
  const witness=r.config.witness;
  if(witness)add($('overall'),'p',fmt(witness.measured)+' mesures témoins distinctes · '+fmt(witness.reused)+' réutilisations à position et contrat identiques. Les scènes occupées sont mesurées séparément.');
  table($('overall'),['m','Admis','Médiane µs','Refus','Médiane µs','Refus avec A seul en plus'],summary(r).map(values=>values.map(fmt)));
  $('protocol').textContent=JSON.stringify(r.config,null,2);
  $('range').replaceChildren();r.config.distances.forEach((d,i)=>add($('range'),'option',d+' m').value=i);
  $('target').replaceChildren();vs.forEach((v,i)=>add($('target'),'option',name(v)).value=i);
  b=Math.max(0,vs.findIndex(v=>v.id==='props-barrel'));
  $('search').value='';$('filter').value='';
  select(vs.find(v=>v.id==='props-axe-bronze')?.id||r.models[0].id);
 }
 async function load(source,label){
  const token=++sequence;
  try{
   const blob=typeof source==='string'?await fetch(source,{cache:'no-store'}).then(x=>{if(!x.ok)throw Error('Campagne absente. Lancez npm run encounters.');return x.blob()}):source;
   const gzip=new Uint8Array(await blob.slice(0,1).arrayBuffer())[0]===31;
   const data=await new Response(gzip?blob.stream().pipeThrough(new DecompressionStream('gzip')):blob).json();
   if(token!==sequence)return;
   if(data.schema==='registrum/2'&&r){registry=new Map(data.rows.map(m=>[m.id,m]));select(id,a)}
   else display(data);
   $('status').textContent=label+' · '+r.config.version+' · '+r.config.cpu+' · mesures hors rendu';
  }catch(e){if(token===sequence)$('status').textContent=e.message+' Le dernier affichage valide est conservé.'}
 }
 $('import').onchange=e=>{const file=e.target.files[0];if(file)load(file,file.name)};
 $('reset').onclick=()=>load('./encounters.gz','Référence');
 $('local').onclick=()=>load('./encounters-local.gz','Campagne locale');
 $('search').oninput=$('filter').onchange=menu;
 $('target').onchange=e=>{b=Number(e.target.value);compare()};
 $('range').onchange=$('calls').oninput=compare;
 $('swap').onclick=()=>{const next=b;b=a;select(r.variants[next].id,next)};
 async function live(){
  if(document.hidden)return;
  const p=$('live');
  try{
   const {version,events}=await (await fetch('./metria-encounters')).json();
   p.replaceChildren();add(p,'p',version?'Origins '+version+' · durée réelle et CPU du fil si disponible.':'Aucun jeu raccordé.');
   if(events.length)table(p,['Heure','GLB','Action','m','CPU µs','Durée ms','État'],events.map(t=>{
    const verified=r?.models.some(m=>m.id===t.id&&m.sha256===t.sha256);
    const index=r?.variants.findIndex(v=>v.id===t.id&&v.variant===t.variant);
    return [new Date(t.at).toLocaleTimeString(), verified&&index>=0?td=>button(td,name(r.variants[index]),()=>select(t.id,index)):t.id+' · autre référence',t.action,fmt(t.distance),fmt(t.cpuUs),fmt(t.wallMs),t.unfinished?'Inachevée':t.confirmed==null?'Scène':t.confirmed?'Confirmée':'Non confirmée'];
   }));
  }catch{p.textContent='Journal disponible via le serveur OFFICINA.'}
 }
 $('reset').click();live();setInterval(()=>{if($('live').parentElement.open)live()},3000);
}
