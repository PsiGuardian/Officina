import {validateComparisonView} from './speculum-inspection.mjs';
export const surfaceColours=Object.freeze({plaster:'#dfd2ad',stone:'#93928a',timber:'#b28254',tile:'#67564f',concrete:'#9b9b93',soil:'#8d7056',grass:'#7e8644',rock:'#898784'});
export const specimen=Object.freeze({x:0,z:0,width:2.4,depth:.3,bottom:0,height:2});
export const views=Object.freeze({full:{camera:[.35,1.2,2.95],target:[0,1,0]},portrait:{camera:[.24,1.73,.95],target:[0,1.66,0]},front:{camera:[2.8,1.8,4.2],target:[0,1,0]},raking:{camera:[3.5,1.55,1.4],target:[0,1,0]},close:{camera:[.7,1.35,1.4],target:[0,1,0]}});
export const controls=Object.freeze({
 rough:[1,0,2],metal:[0,-1,1],relief:[1,0,4],emission:[0,0,8],
 intensity:[.35,0,2],rotation:[0,-180,180],bloom:[1,0,2],volume:[.5,0,2],
});
export const sides=['a','b'];
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function variant(v,profiles,grades){
 if(!v||!profiles.includes(v.profile)||!grades.includes(v.grade)||!['off','sky','hdr'].includes(v.sky)
  ||typeof v.tint!=='string'||!/^#[a-fA-F0-9]{6}$/.test(v.tint))throw Error('Profil LUMINIS incompatible');
 const out={profile:v.profile,grade:v.grade,sky:v.sky,tint:v.tint};
 for(const [key,[,min,max]] of Object.entries(controls)){
  if(!Number.isFinite(v[key])||v[key]<min||v[key]>max)throw Error('Paramètre hors plage · '+key);
  out[key]=v[key];
 }
 return out;
}
export function validateLumenConfig(c,{profiles,grades,asset=null,hdri=null,materialCount=0}){
 if(!c||!Object.hasOwn(surfaceColours,c.surface)||!['low','high'].includes(c.a)||!['low','high'].includes(c.b)||!Object.hasOwn(views,c.view)||!Number.isInteger(c.minute)||c.minute<0||c.minute>1439)throw Error('Configuration LUMEN incompatible');
 const v=validateComparisonView({...views[c.view],fov:48,ambient:1,sun:1,exposure:c.exposure,tone:c.tone,locked:true});
 const variants=Object.fromEntries(sides.map(id=>[id,variant(c.variants?.[id],profiles,grades)]));
 if(c.asset!==null&&(!hash(c.asset)||c.asset!==asset||!Number.isInteger(c.material)||c.material<0||c.material>=materialCount))
  throw Error('Charger le même GLB et son matériau avant la comparaison.');
 const usesHDR=sides.some(id=>variants[id].sky==='hdr');
 if(usesHDR&&(!hash(c.hdri)||c.hdri!==hdri))throw Error('Charger le même ciel Radiance HDR avant la comparaison.');
 return {surface:c.surface,a:c.a,b:c.b,view:c.view,minute:c.minute,exposure:v.exposure,tone:v.tone,
  variants,asset:c.asset,material:c.asset?c.material:0,hdri:usesHDR?c.hdri:null};
}
export function comparePixels(a,b,out){
 if(a.length!==b.length||a.length!==out.length||a.length%4!==0)throw Error('Images incompatibles');
 let changed=0,maximum=0,total=0;
 for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<3;j++){const v=Math.abs(a[i+j]-b[i+j]);d=Math.max(d,v);total+=v;out[i+j]=Math.min(255,4*v);}out[i+3]=255;if(d)changed++;maximum=Math.max(maximum,d);}
 return {changed,pixels:a.length/4,maxChannelDelta:maximum,meanChannelDelta:total/(3*a.length/4)};
}
export function validateLumenReplay(report,identity,revision,context){
 if(report?.schema!=='officina-lumen-speculum/2'||report.rendererRevision!==revision||JSON.stringify(report.resolution)!=='[640,450]'||typeof report.identity?.sha256!=='string'||report.identity.sha256!==identity.sha256||JSON.stringify(report.identity.ports)!==JSON.stringify(identity.ports))throw Error('Source de présentation différente');
 return validateLumenConfig(report.config,context);
}

export function inspectSurface(m){
 const maps=Object.entries(m).filter(([,v])=>v?.isTexture).map(([slot,t])=>({
  slot,width:t.image?.width??null,height:t.image?.height??null,
  colourSpace:t.colorSpace||'données',channel:t.channel,
  mipmaps:t.mipmaps?.length|| (t.generateMipmaps?'auto':0),compressed:!!t.isCompressedTexture,
 }));
 return {type:m.type,roughness:m.roughness,metalness:m.metalness,tint:'#'+m.color.getHexString(),maps};
}

// The palette owns its shader hooks. Cloning the material would lose them.
// Restore before every next variant, on exception and before releasing a GLB.
export function editSurface(m,q,v){
 const source={roughness:m.roughness,metalness:m.metalness,color:m.color.clone(),
  normalMap:m.normalMap,normalScale:m.normalScale.clone(),emissive:m.emissive.clone()};
 if(q==='low'&&m.normalMap){m.normalMap=null;m.needsUpdate=true;}
 m.normalScale.multiplyScalar(v.relief);
 m.roughness=Math.min(1,m.roughness*v.rough);
 m.metalness=Math.max(0,Math.min(1,m.metalness+v.metal));
 m.color.multiply(m.color.clone().set(v.tint));
 if(v.emission)m.emissive.add(m.color.clone().multiplyScalar(v.emission));
 return ()=>{
  m.roughness=source.roughness;m.metalness=source.metalness;
  m.color.copy(source.color);m.normalScale.copy(source.normalScale);m.emissive.copy(source.emissive);
  if(m.normalMap!==source.normalMap){m.normalMap=source.normalMap;m.needsUpdate=true;}
 };
}
