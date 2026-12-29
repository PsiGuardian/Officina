import {intersectExactTriangles,orient3dFiltered} from '../vendor/frameworks/morphos/f08e3c8d32c2ceba2389a7b1abe4c8312e5af6be/src/geometry/exact-surface-complex.js';
import {binaryRound} from '../vendor/frameworks/morphos/f08e3c8d32c2ceba2389a7b1abe4c8312e5af6be/src/geometry/exact-rational.js';
import {PENETRATIO_PAIRS,PENETRATIO_REGIONS} from './penetratio-contract.mjs';
const MAX_CANDIDATES=2_000_000,MAX_EXACT=200_000,DETAIL_LIMIT=4096,CELL=.055;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a),near=(a,b)=>length(sub(a,b))<1e-7,pt=(a,i)=>[a[3*i],a[3*i+1],a[3*i+2]],key=p=>p.map(x=>Math.round(x*1e6)).join(':'),edge=(a,b)=>a<b?a+'|'+b:b+'|'+a,overlap=(a,b)=>a.lo.every((x,j)=>x<=b.hi[j]&&b.lo[j]<=a.hi[j]);
const rational=p=>p.map(x=>binaryRound(x,64));
// These charts describe the authenticated stock M/F bind coordinates only,
// not semantic anatomy of arbitrary meshes. Faces straddling a region are other.
export function stockRegion(points,model){
 const neck=model==='humans-superhero-male-fullbody'?1.50:model==='humans-superhero-female-fullbody'?1.45:null;if(neck===null)return 'other';
 return points.every(v=>v[1]>neck&&Math.abs(v[0])<.22)?'collar':points.every(v=>Math.abs(v[0])>.40&&v[1]>1.18&&v[1]<1.6)?'cuff':'other';
}
function meshFaces(mesh,model){
 const {positions,bind,indices,id,slot,rimStart}=mesh;
 if(!['skin','top','outer'].includes(slot)||!ArrayBuffer.isView(positions)||!ArrayBuffer.isView(bind)||!ArrayBuffer.isView(indices)||positions.length!==bind.length||positions.length%3||indices.length%3||indices.length>1_000_000)throw Error('Surface PENETRATIO incompatible');
 const n=positions.length/3,edges=new Map(),faces=[];let degenerate=0;
 for(let i=0;i<indices.length;i+=3){const ids=[indices[i],indices[i+1],indices[i+2]];if(ids.some(j=>!Number.isInteger(j)||j<0||j>=n))throw Error('Indice de surface invalide');const p=ids.map(j=>pt(positions,j)),raw=ids.map(j=>pt(bind,j));if([...p,...raw].flat().some(x=>!Number.isFinite(x)))throw Error('Sommet non fini');
  if(length(cross(sub(p[1],p[0]),sub(p[2],p[0])))<1e-11){degenerate++;continue;}
  const ks=raw.map(key);for(let j=0;j<3;j++){const a=ks[j],b=ks[(j+1)%3];if(a!==b){const k=edge(a,b);edges.set(k,(edges.get(k)??0)+1);}}
  faces.push({mesh:id,slot,triangle:i/3,p,raw,ks,lo:[0,1,2].map(j=>Math.min(...p.map(v=>v[j]))),hi:[0,1,2].map(j=>Math.max(...p.map(v=>v[j]))),region:stockRegion(raw,model),rim:rimStart!==null&&i/3>=rimStart});
 }
 for(const f of faces)f.boundary=f.ks.map((k,i)=>edges.get(edge(k,f.ks[(i+1)%3]))===1);
 return {faces,degenerate};
}
function cellsFor(f,visit){const a=f.lo.map(v=>Math.floor(v/CELL)),b=f.hi.map(v=>Math.floor(v/CELL));let count=1;for(let i=0;i<3;i++)count*=b[i]-a[i]+1;if(count>100000)throw Error('Triangle trop étendu pour ce banc local');for(let x=a[0];x<=b[0];x++)for(let y=a[1];y<=b[1];y++)for(let z=a[2];z<=b[2];z++)visit(x+','+y+','+z);}
function index(faces){const cells=new Map();for(const f of faces)cellsFor(f,k=>{let rows=cells.get(k);if(!rows)cells.set(k,rows=[]);rows.push(f);});return cells;}
function separated(a,b){const s=orient3dFiltered(...a.p,b.p[0]).sign;return s!==0&&b.p.slice(1).every(p=>orient3dFiltered(...a.p,p).sign===s);}
function commonBoundary(a,b,vertices,pair){
 if(pair!=='top-skin'||vertices.length!==2)return false;
 const e=f=>{for(let i=0;i<3;i++){const j=(i+1)%3;if(f.boundary[i]&&(near(vertices[0],f.p[i])&&near(vertices[1],f.p[j])||near(vertices[1],f.p[i])&&near(vertices[0],f.p[j])))return edge(f.ks[i],f.ks[j]);}return null;};
 const u=e(a),v=e(b);return !!u&&u===v;
}
const descriptor=f=>({mesh:f.mesh,slot:f.slot,triangle:f.triangle,vertices:f.p,rim:f.rim});
function area(triangles){return triangles.reduce((sum,[a,b,c])=>sum+length(cross(sub(b,a),sub(c,a)))*.5,0);}
export function scanPenetrations({model,meshes,pairs=['top-skin','outer-top','outer-skin'],region='collar',detailLimit=DETAIL_LIMIT}){
 if(!PENETRATIO_REGIONS.includes(region)||!Array.isArray(pairs)||!pairs.length||pairs.some(p=>!Object.hasOwn(PENETRATIO_PAIRS,p))||new Set(pairs).size!==pairs.length||!Number.isSafeInteger(detailLimit)||detailLimit<1||detailLimit>DETAIL_LIMIT)throw Error('Paramètres PENETRATIO invalides');
 const start=performance.now(),slots=new Map(),degenerate={};
 for(const m of meshes){const {faces,degenerate:count}=meshFaces(m,model);if(!slots.has(m.slot))slots.set(m.slot,[]);slots.get(m.slot).push(...faces);degenerate[m.id]=count;}
 const indexes=new Map(),summary=[],proof=[],contacts=[];let candidates=0,exact=0,hitCount=0;
 for(const pair of pairs){const [sa,sb]=PENETRATIO_PAIRS[pair],left=(slots.get(sa)??[]).filter(f=>region==='all'||f.region===region),right=slots.get(sb)??[],row={pair,available:!!slots.get(sa)?.length&&!!right.length,facesA:left.length,facesB:right.length,candidates:0,exactTests:0,point:0,sharedEdge:0,segment:0,coplanar:0,lengthM:0,areaM2:0};summary.push(row);
  if(!row.available||!left.length)continue;if(!indexes.has(sb))indexes.set(sb,index(right));const cells=indexes.get(sb);
  for(const a of left){const seen=new Set();cellsFor(a,k=>{for(const b of cells.get(k)??[]){if(seen.has(b)||!overlap(a,b))continue;seen.add(b);row.candidates++;if(++candidates>MAX_CANDIDATES)throw Error('Budget de présélection dépassé : réduire la région');if(separated(a,b)||separated(b,a))continue;row.exactTests++;if(++exact>MAX_EXACT)throw Error('Budget MORPHOS dépassé : réduire la région');const r=intersectExactTriangles(a.p,b.p);if(r.dimension<0)continue;const vertices=r.vertices.map(rational),shared=r.dimension===1&&commonBoundary(a,b,vertices,pair);const kind=r.dimension===0?'point':shared?'shared-edge':r.dimension===1?'segment':'coplanar',lengthM=r.dimension===1?length(sub(vertices[1],vertices[0])):0,areaTriangles=r.dimension===2?r.triangles.map(t=>t.map(rational)):[],areaM2=area(areaTriangles);
   if(kind==='point')row.point++;else if(shared)row.sharedEdge++;else if(kind==='segment'){row.segment++;row.lengthM+=lengthM;}else{row.coplanar++;row.areaM2+=areaM2;}
   hitCount++;const bucket=kind==='segment'||kind==='coplanar'?proof:contacts;if(bucket.length<detailLimit)bucket.push({pair,region:a.region,kind,dimension:r.dimension,vertices,...(areaTriangles.length?{areaTriangles,exactChartArea:{numerator:String(r.exactChartArea.n),denominator:String(r.exactChartArea.d)}}:{}),lengthM,areaM2,a:descriptor(a),b:descriptor(b)});
  }});}
 }
 const hits=[...proof,...contacts].slice(0,detailLimit);
 return {summary,hits,hitCount,detailTruncated:hitCount>hits.length,candidates,exactTests:exact,degenerate,elapsedMs:performance.now()-start};
}
// Numeric witnesses above derive from exact rational incidence. They are
// not penetration depths, signed volumes, collision forces or continuous CCD.
