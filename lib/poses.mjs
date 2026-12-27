import * as T from '../three/build/three.module.js';

const vector=a=>new T.Vector3(...a);
const rad=T.MathUtils.degToRad;
const matrix=m=>[...m.clone().transpose().elements];
export const rotation=o=>new T.Euler(...o.rotation.map(rad));
export function snapshot(objects){
  return new Map(objects.map(o=>{
    const quaternion=new T.Quaternion().setFromEuler(rotation(o)), origin=vector(o.position);
    const point=p=>vector(p).multiplyScalar(o.scale).applyQuaternion(quaternion).add(origin).toArray();
    const worldCenter=point(o.center);
    const scale=new T.Vector3().setScalar(o.scale);
    return [o.id,{...o,origin,scale,quaternion,worldCenter,worldAnchors:o.anchors.map(a=>point(a.position)),
      radius:Math.min(...o.size)*o.scale/2,matrix:matrix(new T.Matrix4().compose(vector(worldCenter),quaternion,scale))}];
  }));
}
export function pose(o,s,t,pivot){
  const origin=o.origin.clone(),q=o.quaternion.clone();
  if(s.mode==='motion'){
    const p=vector(pivot), turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),rad(s.angle)*t);
    origin.sub(p).applyQuaternion(turn).add(p);q.premultiply(turn);
  }
  if(s.mode==='clearance')origin.addScaledVector(vector(s.delta),t);
  const c=vector(o.center).multiply(o.scale).applyQuaternion(q).add(origin);
  return {id:o.id,origin,q,center:c.toArray(),matrix:matrix(new T.Matrix4().compose(c,q,o.scale))};
}
