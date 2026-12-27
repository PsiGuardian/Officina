import {frameworks, FRAMEWORK_PINS} from './framework-vendors.js';

const moduleAt = (name,path) => import(new URL('../vendor/frameworks/'+name+'/'+FRAMEWORK_PINS[name]+'/'+path,import.meta.url));
export async function makeRunner(s, snapshot, scene) {
  const a = snapshot.get(s.a), b = snapshot.get(s.b);
  const started = performance.now();
  const result = (ok, report, view = {}) => ({ok,report,view,elapsedMs:performance.now()-started});
  if (!a || (!b && s.mode!=='support')) throw Error('Sélectionnez les objets du scénario.');
  if (s.mode==='impact') {
    if (a.collider!=='sphere' || b.collider!=='sphere') throw Error('HYDROS attend deux colliders sphériques.');
    const {evaluateSphereContact}=await moduleAt('hydros','contact.js');
    const body = (o,v)=>({id:o.id,massKg:o.massKg,radiusM:o.radius,positionM:o.worldCenter,velocityMps:v,angularRadps:[0,0,0]});
    const receipt=evaluateSphereContact(body(a,s.delta),body(b,[0,0,0]),{friction:Math.min(a.friction,b.friction),restitution:.25,contactToleranceM:1e-5});
    return {count:1, frame:()=>result(receipt.accepted,{authority:'HYDROS',...receipt},{arrow:receipt.accepted?[a.worldCenter,receipt.impulseNs]:null})};
  }
  if (s.mode==='support') {
    const evaluate=await frameworks.loadCapability('hydros','contact.evaluateOrientedContact');
    const receipt=evaluate({normal:[0,1,0],heading:[0,0,1],leverM:[0,0,0],velocityMps:[0,0,0],angularRadps:[0,0,0],
      friction:a.friction,normalN:a.massKg*scene.gravity,longitudinalN:s.delta[2],lateralN:s.delta[0]});
    return {count:1,frame:()=>result(receipt.withinFrictionCone,{authority:'HYDROS',scope:'Appui horizontal prescrit',...receipt},{arrow:[a.worldCenter,receipt.forceN]})};
  }
  if (s.mode==='anchor') {
    const from=a.worldAnchors[s.anchorA], to=b.worldAnchors[s.anchorB];
    if (!from || !to) throw Error('Déclarez les deux points d’interaction.');
    const distance=Math.hypot(...to.map((v,i)=>v-from[i]));
    return {count:1,frame:()=>result(distance<=s.reach,{authority:'OFFICINA',scope:'Portée géométrique',distanceM:distance,limitM:s.reach},{line:[from,to]})};
  }
  if (a.collider!=='box'||b.collider!=='box') throw Error('Le contrôle MORPHOS de ces trajectoires attend deux volumes boîte.');
  const [admit, intersect, {primitive}]=await Promise.all([
    frameworks.loadCapability('morphos','geometry.admitCompiledBox'),
    frameworks.loadCapability('morphos','geometry.intersectExactConvex'),
    moduleAt('morphos','src/geometry/primitives.js')
  ]);
  const cell=(o,matrix)=>{
    const node={id:o.id,kind:'box',sizeM:o.size};
    return admit(node,{...primitive(node),nodeId:o.id,materialRef:{id:'officina',revision:1},matrix},{maxErrorM:1e-7});
  };
  const stationary=cell(b,b.matrix);
  const one=s.mode==='overlap';
  const pivot=a.worldAnchors[s.anchorA];
  if(s.mode==='motion'&&!pivot) throw Error('Ajoutez un repère de pivot à l’objet A.');
  return {count:one?1:s.steps+1,frame(index){
    const t=one?0:index/s.steps;
    const pose=scene.pose(a,s,t,pivot);
    const intersection=intersect([cell(a,pose.matrix),stationary]);
    const penetrates=intersection.dimension===3;
    return result(!penetrates,{authority:'MORPHOS',scope:one?'Intersection de deux volumes':'Trajectoire échantillonnée',
      sample:index,dimension:intersection.dimension,volumeM3:Number(intersection.exactVolumeM3.n)/Number(intersection.exactVolumeM3.d)},
      {pose,line:one?null:[a.worldCenter,pose.center]});
  }};
}

export async function makeSchedule(count) {
  const {EventCalendar}=await moduleAt('coupling','src/event-calendar.mjs');
  const calendar=new EventCalendar();
  for(let index=0;index<count;index++) calendar.schedule(String(index),index);
  return calendar;
}
