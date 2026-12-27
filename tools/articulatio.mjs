// Fast regression screen against saved ANATOMIA samples, without loading the world.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {probes} from './articulatio-probes.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const reference=read(new URL('../docs/ANATOMIA.json',import.meta.url));
const key=row=>JSON.stringify([row.sex,row.clip,row.phase]);
const pairs=s=>s.segments+s.areas;
function count(n){assert.ok(Number.isSafeInteger(n)&&n>=0,'Invalid count');return n}
export function compare(candidate,baseline=reference){
 assert.deepEqual(candidate.assets,baseline.assets,'Unexpected GLB set');
 const rows=baseline.variants.base.rows;
 const index=new Map(rows.map(r=>[key(r),r]));
 const seen=new Set(),issues=[];
 let before=0,after=0;
 for(const r of candidate.rows){
  const id=key(r),b=index.get(id);
  assert.ok(b&&!seen.has(id),'Unknown or duplicate sample '+id);
  assert.equal(r.timeS,b.timeS,'Clip time differs');
  seen.add(id);
  for(const slot of ['lower','top','shoes','medial']){
   const a=slot==='medial'?b.medialSourceCrossings:b.slots[slot];
   const v=slot==='medial'?r.medialSourceCrossings:r.slots[slot];
   count(v.segments);count(v.areas);
   const delta=pairs(v)-pairs(a);
   const faces=slot==='medial'?0:count(v.affectedFaces)-a.affectedFaces;
   if(slot==='medial'){before+=pairs(a);after+=pairs(v)}
   if(delta>0||faces>0)issues.push({sex:r.sex,clip:r.clip,phase:r.phase,slot,deltaPairs:delta,deltaFaces:faces});
  }
 }
 const expected=candidate.quick?rows.filter(r=>probes.some(([clip,phase])=>clip===r.clip&&phase===r.phase)):rows;
 assert.ok(expected.length===(candidate.quick?8:60)&&seen.size===expected.length&&expected.every(r=>seen.has(key(r))),'Incomplete sample set');
 return {samples:seen.size,medialBefore:before,medialAfter:after,issues:issues.sort((a,b)=>b.deltaFaces-a.deltaFaces||b.deltaPairs-a.deltaPairs)};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [mode='saved',root='../arkhe-origins']=process.argv.slice(2);
 assert.ok(['saved','base','full','legs'].includes(mode),'Expected saved, base, full or legs');
 if(mode==='saved'){
  for(const [name,value] of Object.entries(reference.variants)){
   const r=compare({...value,assets:reference.assets});
   console.log(name,r.samples,'poses, écarts défavorables par pose et zone',r.issues.length,'paires médiales',r.medialAfter);
   console.table(r.issues.slice(0,3));
  }
 }else{
  const path=resolve('inspection-output/articulatio-'+mode+'.json');
  const run=spawnSync(process.execPath,[fileURLToPath(new URL('./draperia-audit.mjs',import.meta.url)),root,path],
   {stdio:'inherit',env:{...process.env,DRAPERIA_QUICK:'1',DRAPERIA_SEX:'',DRAPERIA_RETARGET:mode==='base'?'0':'1',DRAPERIA_RETARGET_SCOPE:mode==='legs'?'legs':'full'}});
  if(run.error)throw run.error;
  assert.equal(run.status,0,'Audit failed');
  const r=compare(read(path));
  console.log(path,r.samples,'poses, paires médiales',r.medialBefore,'→',r.medialAfter);
  if(r.issues.length){console.table(r.issues);process.exitCode=2}
  else console.log('Aucune hausse sur cet échantillon. Qualification complète requise.');
 }
}
