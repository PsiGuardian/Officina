import * as T from '../three/build/three.module.js';
export const phaseTime=(phase,duration)=>T.MathUtils.clamp(phase,0,1)*duration;
export function meshPoints(mesh){
 mesh.updateWorldMatrix(true,false);mesh.skeleton?.update();
 const g=mesh.geometry,p=new T.Vector3(),out=[];
 for(let i=0;i<g.attributes.position.count;i++)out.push(mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).clone());
 return out;
}
export function triangles(mesh){
 const points=meshPoints(mesh),index=mesh.geometry.index;
 const n=index?.count??points.length,result=[];
 for(let i=0;i+2<n;i+=3){
  const tri=new T.Triangle(...[0,1,2].map(j=>points[index?index.getX(i+j):i+j]));
  if(tri.getArea()>1e-14)result.push({tri,normal:tri.getNormal(new T.Vector3()),id:i/3});
 }
 return result;
}
export function nearestSurface(point,surface){
 let sq=Infinity,sign=0,id=null;const closest=new T.Vector3(),delta=new T.Vector3();
 for(const {tri,normal,id:triangle} of surface){
  tri.closestPointToPoint(point,closest);const distance=point.distanceToSquared(closest);
  if(distance<sq){sq=distance;sign=Math.sign(delta.subVectors(point,closest).dot(normal));id=triangle;}
 }
 return id===null?null:{distance:Math.sqrt(sq),signed:Math.sqrt(sq)*sign,triangle:id};
}
export function sampledIndices(mesh,limit=220){
 const i=mesh.geometry.index;
 const used=i?[...new Set(Array.from(i.array))]:Array.from({length:mesh.geometry.attributes.position.count},(_,k)=>k);
 return Array.from({length:Math.min(limit,used.length)},(_,k)=>used[Math.floor(k*used.length/Math.min(limit,used.length))]);
}
export function influence(mesh,vertex,boneIndex){
 const g=mesh.geometry,w=g.attributes.skinWeight,j=g.attributes.skinIndex;if(!w||!j)return 0;
 let total=0;for(let k=0;k<4;k++)if(j.getComponent(vertex,k)===boneIndex)total+=w.getComponent(vertex,k);return total;
}
// Horizontal displacement during the lowest part of a raw clip. This is a
// diagnostic proxy, not the physical stance interval in Origins.
export function lowFootTravel(points,threshold=.025){
 if(!points.length)return null;
 const floor=Math.min(...points.map(p=>p[1]));let distance=0,segments=0;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(a[1]<=floor+threshold&&b[1]<=floor+threshold){distance+=Math.hypot(b[0]-a[0],b[2]-a[2]);segments++;}}
 return {distance,segments,threshold,minimumHeight:floor};
}
