// OFFICINA SENSORIUM. All locomotion, decisions, support, resources, smell,
// house air and thermal steps are owned by the attached Origins checkout.
// The fixture only declares initial conditions and recorded bench inputs.
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {identity,canonical,fingerprint,exportSession,replaySession,MAX_INPUTS} from './session-replay.mjs';
export const SENSORIUM_SCHEMA='officina-sensorium-session/1',SENSORIUM_DT=.5,SENSORIUM_MAX_TICKS=3600;
const hash=x=>createHash('sha256').update(x).digest('hex');
const KEYS=['faim','soif','sommeil','securite'];
const CONTROLS=['none','source-urine','source-feces','source-stop','door-open','door-close','weather-unknown','weather-dry','weather-humid','weather-rain','deplete-food','deplete-water','wind-east','wind-west','wind-calm'];
const number=(x,l,h)=>Number.isFinite(x)&&x>=l&&x<=h;
const integer=(x,l,h)=>Number.isInteger(x)&&number(x,l,h);
const p2=p=>({x:p.x,z:p.z});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(p,dx,dz)=>({x:p.x+dx,z:p.z+dz});
const selected=(x,options)=>options.includes(x);
export function normalizeSensorCommand(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Commande SENSORIUM invalide');
 const {steps=1,control='none'}=value;
 if(!integer(steps,0,20)||!selected(control,CONTROLS)||steps===0&&control==='none')throw Error('Commande SENSORIUM invalide');
 return {steps,control};
}
const policy={schema:SENSORIUM_SCHEMA,normalize:normalizeSensorCommand,maxInputs:MAX_INPUTS,maxTicks:SENSORIUM_MAX_TICKS};
export async function nativeSensorium(base){
 const src=name=>import(pathToFileURL(join(base,'src',name+'.js')));
 const [world,viator,lib,domus,profiles,fauna,actions,vital,olfaction,odorProfile,trace,thermal,air,intake,excretion]=await Promise.all(['world','viator','libertas','domus','fauna-generation-profile','fauna-ii','fauna-actions','vital-contract','olfactio','odor-profile','odor-trace','thermal-scenario','house-air','fauna-intake','fauna-elimination'].map(src));
 const {createWorld,step:worldStep,ACTIONS}=world;
 if(!odorProfile.odorProfile||!trace.setOdorWeather||!thermal.initializeThermalLab)throw Error('Checkout Origins incomplet : SENSORIUM requiert OLFACTIO PERCEPTIO V / THERMOS.');
 const origin0=await identity(base),adapterSha256=hash(await readFile(new URL(import.meta.url))),origin={...origin0,sensoriumAdapterSha256:adapterSha256};
 const species=['human',...Object.keys(profiles.LAND_GENERATION)];
 const sourceFiles=['world','fauna-autonomy','fauna-behavior','fauna-odor','fauna-refuge','olfactio','odor-profile','odor-trace','thermal-scenario','house-air','libertas','vital-contract','fauna-intake','fauna-elimination'];
 const sources=Object.fromEntries(await Promise.all(sourceFiles.map(async n=>[n,hash(await readFile(join(base,'src',n+'.js')))])));
 const checkIdentity=async()=>{if(canonical(await identity(base))!==canonical(origin0)||hash(await readFile(new URL(import.meta.url)))!==adapterSha256)throw Error('Sources modifiées : redémarrer OFFICINA avant export ou reprise.');};
 function normalizeConfig(value={}){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Scène SENSORIUM invalide');
  const {seed=427,species:kind='horse',scene='open',location='outside',foodType='forage',food=3,water=3,fallback=2,door='closed',weather='unknown',thermal:temperature='unknown',source='none',needs={}}=value;
  if(!integer(seed,0,4294967295)||!selected(kind,species)||!selected(scene,['open','home'])||!selected(location,['outside','inside'])||scene==='open'&&location==='inside'||!selected(foodType,['forage','meat'])||![food,water,fallback].every(x=>integer(x,0,10))||!selected(door,['open','closed'])||!selected(weather,['unknown','dry','humid','rain'])||!selected(temperature,['unknown','cold','hot'])||scene==='open'&&temperature!=='unknown'||!selected(source,['none','urine','feces']))throw Error('Paramètres de scène SENSORIUM hors limites');
  if(!needs||typeof needs!=='object'||Array.isArray(needs)||Object.keys(needs).some(k=>!KEYS.includes(k)))throw Error('Besoins SENSORIUM invalides');
  const initial=Object.fromEntries(KEYS.map(k=>[k,needs[k]??10]));
  if(!Object.values(initial).every(x=>number(x,0,100)))throw Error('Besoins hors de 0 à 100');
  return {seed,species:kind,scene,location,foodType,food,water,fallback,door,weather,thermal:temperature,source,needs:initial};
 }
 function sceneIdentity(config){const c=normalizeConfig(config);return {scene:'SENSORIUM/native-needs-and-odor',representation:'native-map-no-glb',origin,assets:[],dt:SENSORIUM_DT,config:c,configSha256:fingerprint(c)};}
 function available(){return {schema:SENSORIUM_SCHEMA,origin,sources,species:species.map(kind=>{const a={species:kind,health:100,age:30};return {id:kind,movement:kind==='human'?null:fauna.faunaMovement(a),olfaction:odorProfile.odorProfile(a)?.kind??null};}),controls:CONTROLS,dt:SENSORIUM_DT,maxTicks:SENSORIUM_MAX_TICKS};}
 function create(config={}){
  const c=normalizeConfig(config),w=viator.initializeViator(createWorld({civ:'medieval',seed:c.seed,population:2,animals:0})),[a,producer]=w.agents;
  // Retain the native world/counters and actual selected DOMUS envelope.
  // Remove unrelated population/resources/vehicles for a small test fixture.
  const h=c.scene==='home'?(w.domus.homes??[]).find(x=>!x.annexOf):null;
  if(c.scene==='home'&&!h)throw Error('Maison native indisponible');
  const shelter=h&&w.resources.find(r=>r.id===h.id&&r.kind==='shelter');
  w.resources=shelter?[shelter]:[];w.domus.homes=h?[h]:[];w.vehicles=[];w.construction.kits=0;
  Object.assign(a,{species:c.species,name:'Sujet '+c.species,age:30,health:100,action:null,effect:null,angle:0,possessed:false});
  if(c.species==='human'){a.family.ageExact=30;a.family.home=h?.id??null;a.family.partner=null;}
  else{delete a.family;a.knowledge=null;}
  Object.assign(producer,{species:'horse',name:'Émetteur témoin',age:30,health:100,action:null,effect:null,angle:0,possessed:false,knowledge:null});delete producer.family;
  for(const p of [a,producer])for(const k of Object.keys(p.needs))vital.setNeed(p,k,10);
  for(const k of KEYS)vital.setNeed(a,k,c.needs[k]);
  vital.setNeed(producer,'vessie',90);vital.setNeed(producer,'transit',90);
  if(h){h.door=c.door==='open'?1:0;h.openUntil=c.door==='open'?12:0;h.doorContract='measured-v1';delete h.doorIntent;delete h.doorBlocked;}
  const OUT=h?{x:h.x+domus.DOOR_X,z:h.z+domus.HOME_HALF+2.25}:{x:-180,z:40};
  const IN=h?{x:h.x,z:h.z}:null;
  const clear=(actor,p)=>lib.waterDepth(w,p)<=.08&&Number.isFinite(lib.supportSurface(w,p,false).y)&&lib.pedestrianClear(w,{...actor,...p},p);
  const admit=(actor,points,label)=>{const p=points.find(p=>clear(actor,p));if(!p)throw Error('Position native non admise : '+label);return p2(p);};
  const start=c.location==='inside'?IN:OUT;
  Object.assign(a,admit(a,[start,point(start,1,0),point(start,-1,0),point(start,0,1)],'sujet'));
  const gap=lib.pedestrianRadius(a)+lib.pedestrianRadius(producer)+.12;
  Object.assign(producer,admit(producer,[point(OUT,-1.25,0),point(OUT,1.25,0),point(OUT,0,1.75),point(OUT,-2.75,0),point(OUT,2.75,0),point(OUT,0,3)].filter(p=>dist(a,p)>=gap),'émetteur'));
  if(!viator.possess(w,producer.id))throw Error('Émetteur natif non possédable');
  // Controlled native resource descriptors; exact stocks/max and kind are
  // kept in the same w.resources the real autonomous selector will consult.
  const add=(id,kind,points,stock,extra={})=>{
   const p=admit(a,points,id);const r={id,kind,...p,stock,max:stock,...extra};w.resources.push(r);return r;
  };
  const primary=h?IN:OUT;
  add('sensor-food-near','food',[point(primary,2,1),point(primary,-2,1),point(primary,1,0)],c.food,{faunaFood:c.foodType});
  add('sensor-water-near','water',[point(primary,-2,-1),point(primary,2,-1),point(primary,-1,0)],c.water);
  add('sensor-food-fallback','food',[point(OUT,5,3),point(OUT,-5,3),point(OUT,0,7)],c.fallback,{faunaFood:c.foodType});
  add('sensor-water-fallback','water',[point(OUT,-5,5),point(OUT,5,5),point(OUT,0,8)],c.fallback);
  if(!h)add('sensor-shelter','shelter',[point(OUT,-4,-4),point(OUT,4,-4)],0);
  // Actual temperature lab and explicit rain calibration, never inferred.
  if(c.thermal!=='unknown'&&!thermal.initializeThermalLab(w,c.thermal))throw Error('Banc thermique natif indisponible');
  if(!trace.setOdorWeather(w,c.weather==='unknown'?'':c.weather))throw Error('Banc olfactif natif indisponible');
  if(c.source!=='none'&&!actions.startAnimalActivity(w,producer,c.source==='urine'?'uriner':'defequer',null,ACTIONS))throw Error('Source native initiale non admise');
  return {w,config:c,subject:a.id,producer:producer.id,home:h?.id??null,origin:p2(OUT),ticks:0,commands:[],history:[],fault:null,windLab:0,trail:[p2(a)]};
 }
 function control(s,mode){
  const w=s.w,p=w.agents.find(a=>a.id===s.producer),h=w.domus.homes.find(h=>h.id===s.home);
  if(mode==='none')return null;
  let accepted=false,reason='';
  if(mode==='source-urine'||mode==='source-feces'){
   accepted=!!p&&actions.startAnimalActivity(w,p,mode==='source-urine'?'uriner':'defequer',null,ACTIONS);
   reason=accepted?'Travail natif admis, émission seulement à son terme':'Action ou besoin non admis';
  }else if(mode==='source-stop'){
   accepted=!!p?.action?.manual&&['uriner','defequer'].includes(p.action.id);
   if(accepted)p.action=null;
   reason=accepted?'Action interrompue, résidu émis conservé':'Pas de source active à interrompre';
  }else if(mode==='door-open'||mode==='door-close'){
   if(h){const opening=mode==='door-open';h.doorIntent=opening?'open':'close';h.openUntil=opening?w.elapsed+12:0;h.doorContract='measured-v1';delete h.doorBlocked;accepted=true;}
   reason=accepted?'Intention de banc, la porte bouge uniquement via DOMUS':'Aucune porte dans cette scène';
  }else if(mode.startsWith('weather-')){
   const preset=mode.slice(8);accepted=trace.setOdorWeather(w,preset==='unknown'?'':preset);reason='Banc olfactif expérimental';
  }else if(mode.startsWith('wind-')){
   s.windLab=mode==='wind-east'?1:mode==='wind-west'?-1:0;accepted=true;reason='Vent prescrit de diagnostic uniquement, aucun effet sur la perception native';
  }else if(mode==='deplete-food'||mode==='deplete-water'){
   const r=w.resources.find(r=>r.id===(mode==='deplete-food'?'sensor-food-near':'sensor-water-near'));if(r){r.stock=0;r.max=0;accepted=true;}reason='Épuisement imposé par le banc, pas consommation d’un acteur';
  }
  return {tick:s.ticks,control:mode,accepted,reason};
 }
 function snapshot(s){
  const w=s.w,a=w.agents.find(p=>p.id===s.subject),producer=w.agents.find(p=>p.id===s.producer),h=w.domus.homes.find(h=>h.id===s.home);
  const field=olfaction.odorField(w),subject=a?{id:a.id,species:a.species,x:a.x,z:a.z,angle:a.angle,radius:lib.pedestrianRadius(a),floorY:lib.supportSurface(w,a,false).y,health:a.health,needs:{...a.needs},action:a.action?structuredClone(a.action):null,label:ACTIONS[a.action?.id]?.label??'Aucune',avoid:a.faunaResourceAvoid??[],blocked:a.faunaBlocked??a.blockedTarget??null,odorProfile:odorProfile.odorProfile(a),observed:a.odorSense??null,animalSample:a.faunaOdorSample??null,temperature:thermal.thermalExposure(w,a)}:null;
  // Instrument grid is made only for the developer's display. No samples,
  // positions or source identity are written into the subject state.
  const traceSource=(w.olfaction?.sources??[]).find(r=>['urine','feces'].includes(r.kind)&&w.elapsed-r.atS<r.expiryS),vector=[s.windLab,0,0];
 const windLab=traceSource?{windMps:vector,kind:traceSource.kind,probes:[-1,1].map(side=>{const p=[traceSource.originM[0]+side*4,traceSource.originM[1]+1,traceSource.originM[2]];return {side:side<0?'ouest':'est',pointM:p,concentrations:excretion.odorAt(w,p,vector)};})}:{windMps:vector,kind:null,probes:[]};
 const samples=[];if(a&&a.health>0)for(let z=-9;z<=9;z+=3)for(let x=-9;x<=9;x+=3){
   const p={...a,x:s.origin.x+x,z:s.origin.z+z,footY:undefined};
   if(!Number.isFinite(lib.supportSurface(w,p,false).y)||!lib.pedestrianClear(w,p,p))continue;
   const bands=olfaction.localOdor(field,w,p);samples.push({x:p.x,z:p.z,total:bands.reduce((n,x)=>n+x,0)});
  }
  return {ticks:s.ticks,sequence:s.history.length,seconds:w.elapsed,config:s.config,sceneOrigin:s.origin,subject,producer:producer?{x:producer.x,z:producer.z,radius:lib.pedestrianRadius(producer),action:producer.action?.id??null,remaining:producer.action?.remaining??null,needs:producer.needs}:null,
   resources:w.resources.map(r=>({id:r.id,kind:r.kind,x:r.x,z:r.z,stock:r.stock,max:r.max,foodType:r.faunaFood??null})),
   home:h?{id:h.id,x:h.x,z:h.z,half:domus.HOME_HALF,doorX:domus.DOOR_X,doorHalf:domus.DOOR_HALF,progress:h.door??0,blocked:!!h.doorBlocked,exchangeM3S:air.doorExchangeM3S(h),massKg:h.odorAir?.massKg??[0,0,0,0]}:null,
   odor:{unit:'kg/m³ de traceur (calibration gameplay)',wind:'Inconnu ; modèle natif en air calme (0 m/s)',windLab,weather:w.olfactoryWeather?.preset??'unknown',nose:a&&a.health>0?olfaction.localOdor(field,w,a):null,threshold:a?olfaction.odorThreshold(w,a):null,budget:trace.odorTraceBudget(w),samples,sources:(w.olfaction?.sources??[]).map(r=>({id:r.id,kind:r.kind,x:r.originM[0],z:r.originM[2],airKg:trace.projectOdorTrace(w,r)?.airKg??null,ageS:w.elapsed-r.atS}))},
   trail:s.trail.map(p2),commands:s.commands.map(x=>({...x})),events:w.events.slice(-8),fault:s.fault};
 }
 function step(s,request={}){
  const cmd=normalizeSensorCommand(request);
  if(s.fault)throw Error('Session en erreur : réinitialiser');
  if(request.expectedSequence!==s.history.length)throw Error('Séquence obsolète');
  if(s.history.length>=MAX_INPUTS||s.ticks+cmd.steps>SENSORIUM_MAX_TICKS)throw Error('Limite d’enregistrement SENSORIUM atteinte');
  const row={index:s.history.length,tick:s.ticks,command:cmd};
  try{
   const result=control(s,cmd.control);if(result){s.commands.push(result);if(s.commands.length>100)s.commands.shift();}
   for(let i=0;i<cmd.steps;i++){worldStep(s.w,SENSORIUM_DT);s.ticks++;const a=s.w.agents.find(a=>a.id===s.subject);if(a&&dist(s.trail.at(-1),a)>.05){s.trail.push(p2(a));if(s.trail.length>240)s.trail.shift();}}
   s.history.push(row);return snapshot(s);
  }catch(error){s.fault={tick:s.ticks,index:row.index,message:String(error.message??error),command:cmd};throw error;}
 }
 function matrix(){
  const rows=[];
  for(const kind of species){
   const initial=create({species:kind,foodType:'forage'}),a=initial.w.agents.find(p=>p.id===initial.subject),r=initial.w.resources.find(r=>r.id==='sensor-food-near');
   const foodType=kind==='human'||intake.admitLandSource(initial.w,a,'manger',r)?'forage':'meat';
   const cases=[['faim',{faim:85},3,2],['soif',{soif:85},3,2],['sommeil',{sommeil:85},3,2],['pénurie',{faim:85},0,0]];
   for(const [trigger,needs,food,fallback] of cases){
    const s=create({species:kind,foodType,needs,food,fallback}),key=trigger==='pénurie'?'faim':trigger;
    let r=step(s,{steps:2,expectedSequence:0}),first={action:r.subject?.action?.id??null,target:r.subject?.action?.target??null};
    const initialNeed=needs[key];let low=r.subject?.needs[key]??initialNeed;
    // At most 40 simulated seconds, and actual admitted work may finish
    // earlier. Shortage is observed over ten seconds, not a forced failure.
    const limit=trigger==='pénurie'?20:80;
    while(s.ticks<limit&&(trigger==='pénurie'||low>=initialNeed-1)){
     r=step(s,{steps:Math.min(10,limit-s.ticks),expectedSequence:s.history.length});low=Math.min(low,r.subject?.needs[key]??low);
    }
    const result=trigger==='pénurie'?(r.resources.filter(r=>r.kind==='food').every(r=>r.stock===0)&&first.action!=='manger'?'pénurie observée':'autre issue'):low<initialNeed-1?'besoin réduit':'non terminé dans la fenêtre';
    rows.push({species:kind,trigger,first,last:r.subject?.action?.id??null,initialNeed,minimumNeed:low,result,ticks:r.ticks,config:s.config,stocks:r.resources.filter(r=>['food','water'].includes(r.kind))});
   }
  }
  return {scene:'SENSORIUM/native-matrix',origin,dt:SENSORIUM_DT,rows};
 }
 async function exportRun(s){await checkIdentity();return exportSession(s,sceneIdentity(s.config),snapshot,policy);}
 async function importRun(artifact){await checkIdentity();const c=normalizeConfig(artifact?.identity?.config);return replaySession(artifact,sceneIdentity(c),()=>create(c),step,snapshot,policy);}
 return {available,normalizeConfig,create,step,snapshot,matrix,exportRun,importRun,sceneIdentity};
}
