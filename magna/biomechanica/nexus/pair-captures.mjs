import * as T from 'three';
import {loadCorpus} from '../transitio/loader.mjs';
import {compile,pose} from '../cinematica/retarget.mjs';
const V=(...x)=>new T.Vector3(...x);
export async function loadPairReferences(read=async url=>{const r=await fetch(url);if(!r.ok)throw Error('NEXUS : '+r.status);return r.json()}){
 const base=new URL('./corpus/',import.meta.url),[data,c]=await Promise.all([read(new URL('pairs.json',base)),loadCorpus(base,read)]);
 const clips=new Map(c.clips.map(x=>[x.meta.id,x]));
 if(data.schema!==1)throw Error('Schéma de paire inconnu');
 for(const p of data.pairs){
  if(p.clips.length!==2||p.rootTracks.length!==2||p.initialYaw.length!==2||p.dt<=0||p.n<2||
    p.clips.some((id,i)=>{const m=clips.get(id)?.meta;return !m||m.n!==p.n||Math.abs(m.dt-p.dt)>1e-8||m.sha256!==p.sourceHashes[i]||p.rootTracks[i].length!==p.n||p.rootTracks[i].some(v=>v.length!==3||!v.every(Number.isFinite))}))throw Error('Paire désynchronisée : '+p.id);
 }
 return {pairs:data.pairs,clips};
}
export class PairCapturePlayer{
 constructor(players,bank){this.players=players;this.bank=bank;this.bindings=players.map(()=>new Map())}
 sample(id,t){
  const p=this.bank.pairs.find(x=>x.id===id);if(!p)throw Error('Paire absente : '+id);
  const x=T.MathUtils.clamp(t/p.dt,0,p.n-1),i=Math.floor(x),j=Math.min(i+1,p.n-1),u=x-i;
  const length=this.players.reduce((s,a)=>s+a.a.length,0)/2;
  this.players.forEach((v,k)=>{
   const A=v.a,c=this.bank.clips.get(p.clips[k]),map=this.bindings[k];
   if(!map.has(c.meta.id))map.set(c.meta.id,compile(A,c));
   v.frame.position.set(0,0,0);v.frame.quaternion.identity();v.frame.remove(A.scene);
   pose(A,c,x*p.dt,map.get(c.meta.id),false);
   A.scene.rotation.set(0,p.initialYaw[k],0);A.scene.updateWorldMatrix(true,true);
   const target=V(...p.rootTracks[k][i]).lerp(V(...p.rootTracks[k][j]),u).multiplyScalar(length);
   A.scene.position.add(target.sub(A.B.pelvis.getWorldPosition(V())));
   v.frame.add(A.scene);A.scene.updateWorldMatrix(true,true);
  });
  return {id:p.id,frame:i,alpha:u,duration:(p.n-1)*p.dt,sourceHz:p.sourceHz,scope:p.scope};
 }
}
