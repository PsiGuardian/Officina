import {meshPoints} from './speculum-measure.mjs';
import {digest} from './actus.mjs';
import {PENETRATIO_SCHEMA,PENETRATIO_PAIRS,PENETRATIO_REGIONS,MORPHOS_PIN} from './penetratio-contract.mjs';
const utf8=new TextEncoder(),slots=new Set(['skin','top','outer']);
export const PENETRATIO_MAX_FRAMES=9,PENETRATIO_DETAIL=1200;
const canonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const hash=o=>digest(utf8.encode(canonical(o)));
function indicesOf(g){return g.index?Uint32Array.from({length:g.index.count},(_,i)=>g.index.getX(i)):Uint32Array.from({length:g.attributes.position.count},(_,i)=>i);}
function valuesOf(a){const out=new Float64Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)out[i*a.itemSize+j]=a.getComponent(i,j);return out;}
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
async function attrHash(a){return {count:a.count,size:a.itemSize,sha256:await digest(bytes(valuesOf(a)))};}
function selected(actor){return actor.meshes.filter(m=>slots.has(m.slot)).map((m,i)=>({...m,id:m.slot+':'+i}));}
export async function penetrationIdentity(actor){
 const topology=[],geometry=[];
 for(const {mesh,slot,id} of selected(actor)){const g=mesh.geometry,indices=indicesOf(g),top={id,slot,vertices:g.attributes.position.count,indices:indices.length,indexSha256:await digest(bytes(indices))};topology.push(top);const attrs={};for(const k of ['position','skinIndex','skinWeight','uv'])if(g.attributes[k])attrs[k]=await attrHash(g.attributes[k]);const morphs=[];for(const m of g.morphAttributes.position??[])morphs.push({name:m.name,...await attrHash(m)});geometry.push({...top,attributes:attrs,morphs});}
 return {topologySha256:await hash(topology),geometrySha256:await hash(geometry),topology};
}
export function penetrationMeshes(actor){
 const meshes=[],transfer=[];for(const {mesh,slot,id} of selected(actor)){const g=mesh.geometry,p=meshPoints(mesh),positions=new Float64Array(p.length*3);p.forEach((v,i)=>{positions[3*i]=v.x;positions[3*i+1]=v.y;positions[3*i+2]=v.z;});const bind=valuesOf(g.attributes.position),indices=indicesOf(g),hems=g.userData.garment?.hems??0,rimStart=hems?indices.length/3-hems*2:null;
  meshes.push({id,slot,positions,bind,indices,rimStart});transfer.push(positions.buffer,bind.buffer,indices.buffer);
 }return {meshes,transfer,vertices:meshes.reduce((n,m)=>n+m.positions.length/3,0)};
}
export function validatePenetrationParameters({pairs,region,phases}){
 if(!Array.isArray(pairs)||!pairs.length||pairs.some(p=>!Object.hasOwn(PENETRATIO_PAIRS,p))||new Set(pairs).size!==pairs.length||!PENETRATIO_REGIONS.includes(region)||!Array.isArray(phases)||phases.length<1||phases.length>PENETRATIO_MAX_FRAMES||phases.some(p=>!Number.isFinite(p)||p<0||p>1)||phases.some((p,i)=>i>0&&phases[i-1]>=p))throw Error('Paramètres/instants PENETRATIO incompatibles');
 return {pairs:[...pairs],region,phases:[...phases],detailLimit:PENETRATIO_DETAIL};
}
export function frameComparison(frame,actors){
 const [a,b]=frame.actors,[x,y]=actors,compatible=x.id===y.id&&x.assetSha256===y.assetSha256&&x.topologySha256===y.topologySha256;
 return {sameTopology:compatible,scope:compatible?'Même modèle et même topologie indexée : correspondance d’indice possible, différences de pose/forme explicites.':'Topologies ou modèles différents : totaux descriptifs seulement, pas de correspondance triangle à triangle.',pairs:a.result.summary.map(l=>{const r=b.result.summary.find(q=>q.pair===l.pair);return {pair:l.pair,available:l.available&&!!r?.available,left:l.segment,right:r?.segment??null,delta:l.available&&r?.available?r.segment-l.segment:null,leftAreaM2:l.areaM2,rightAreaM2:r?.areaM2??null};})};
}
export function artifactIdentity(actors,clip,phaseMode){return {scene:'SPECULUM/penetration',operator:{framework:'MORPHOS',pin:MORPHOS_PIN},clip,phaseMode,actors:actors.map(a=>({id:a.id,assetSha256:a.assetSha256,bankSha256:a.bankSha256,source:a.source,mode:a.mode,bankMode:a.bankMode,actualClip:a.actualClip,duration:a.duration,scale:a.scale,topologySha256:a.topologySha256,geometrySha256:a.geometrySha256}))};}
function evidence(frame){return {phase:frame.phase,actors:frame.actors.map(({id,clipPhase,timeS,result})=>({id,clipPhase,timeS,summary:result.summary,hits:result.hits,hitCount:result.hitCount,detailTruncated:result.detailTruncated,degenerate:result.degenerate}))};}
export async function createPenetrationArtifact(identity,parameters,frames){
 const params=validatePenetrationParameters(parameters);if(!Array.isArray(frames)||frames.length!==params.phases.length||frames.some((f,i)=>f.phase!==params.phases[i]||f.actors.length!==2))throw Error('Cadence PENETRATIO incompatible');
 return {schema:PENETRATIO_SCHEMA,identity,parameters:params,discrete:true,warning:'Incidences de triangles aux seules poses échantillonnées ; pas de profondeur, volume, force ou détection continue.',evidenceSha256:await hash(frames.map(evidence)),frames};
}
export function validatePenetrationImport(value,identity){
 const a=value?.measurements?.penetration??value;
 if(!a||a.schema!==PENETRATIO_SCHEMA||a.discrete!==true||canonical(a.identity)!==canonical(identity)||!a.evidenceSha256||!/^[a-f0-9]{64}$/.test(a.evidenceSha256))throw Error('Rapport incompatible : charger les mêmes modèles, sources/version, géométries, clip et mode de phase.');
 const p=validatePenetrationParameters(a.parameters);if(a.parameters.detailLimit!==PENETRATIO_DETAIL||!Array.isArray(a.frames)||a.frames.length!==p.phases.length||a.frames.some((f,i)=>f.phase!==p.phases[i]))throw Error('Cadence ou limite de rapport incompatible');
 // Imported witnesses are never rendered blindly. The caller recomputes
 // all stored phases and checks this fingerprint before using any overlay.
 return {parameters:p,evidenceSha256:a.evidenceSha256};
}
