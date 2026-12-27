import {frameworks, FRAMEWORK_PINS} from './framework-vendors.js';

export async function compareAffordances(objects,targetId){
  const [observe,associate,recognize]=await Promise.all([
    import(new URL('../vendor/frameworks/zeta/'+FRAMEWORK_PINS.zeta+'/src/perceptio-patterns.mjs',import.meta.url)).then(m=>m.patternObservationEvent),
    frameworks.loadCapability('zeta','recognitio.patternAssociationEvent'),
    frameworks.loadCapability('zeta','recognitio.recognizePattern')
  ]);
  const target=objects.find(o=>o.id===targetId);
  if(!target)throw Error('Choisissez un objet à comparer.');
  const observer='officina';
  const labels=o=>[...new Set(o.anchors.map(a=>a.kind))];
  const features=o=>o.size.map((value,i)=>({name:['width','height','depth'][i],unit:'m',value:value*o.scale,sigma:0}));
  const observerRow=(o,tick)=>observe({id:'geometry-'+o.id,observer,tick,subject:o.id,modality:'visual',features:features(o)});
  const rows=[];
  let tick=0;
  for(const sample of objects){
    if(sample.id===targetId||sample.collider==='none'||!labels(sample).length)continue;
    rows.push(observerRow(sample,++tick));
    for(const label of labels(sample))rows.push(associate({id:sample.id+'-'+label,observer,subject:sample.id,tick:++tick,modality:'visual',label,episode:sample.id}));
  }
  rows.push(observerRow(target,++tick));
  const result=recognize({version:1,observer,rows},tick,'geometry-'+target.id,{
    tolerances:features(target).map(({name,unit,value})=>({name,unit,tolerance:Math.max(.05,value*.15)}))
  });
  return {authority:'ZETA',scope:'Hypothèse à partir des dimensions et des repères annotés. Un candidat demande deux exemples distincts.',...result};
}
