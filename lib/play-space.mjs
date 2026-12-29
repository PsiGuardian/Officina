import * as T from '../three/build/three.module.js';

// Conservative local authoring proxies. The base scenario bench remains the native solver.
export function colliderBox(object,group){
  const size=new T.Vector3(...object.size);
  if(object.collider==='sphere')size.setScalar(Math.min(...object.size));
  const center=new T.Vector3(...object.center);
  const half=size.multiplyScalar(.5);
  group.updateMatrixWorld(true);
  const box=new T.Box3(center.clone().sub(half),center.clone().add(half)).applyMatrix4(group.matrixWorld);
  // Upright ACTUS boxes retain a horizontal footprint in their own frame.
  const m=group.matrixWorld.elements
  if(object.collider==='box'&&Math.abs(m[1])+Math.abs(m[9])<1e-8&&Math.abs(m[2])>1e-8){
    const scale=Math.hypot(m[0],m[2])
    box.footprint={center:center.applyMatrix4(group.matrixWorld),x:m[0]/scale,z:m[2]/scale,
      hx:half.x*scale,hz:half.z*Math.hypot(m[8],m[10])}
  }
  return box;
}

function insideFootprint(feet,radius,f){
  const dx=feet.x-f.center.x,dz=feet.z-f.center.z
  const x=Math.max(0,Math.abs(dx*f.x+dz*f.z)-f.hx)
  const z=Math.max(0,Math.abs(dz*f.x-dx*f.z)-f.hz)
  return x*x+z*z<radius*radius
}
const separation=.008;
export function capsuleHits(feet,radius,height,box){
  if(feet.y>=box.max.y-separation||feet.y+height<=box.min.y+separation)return false;
  if(box.footprint)return insideFootprint(feet,radius-separation,box.footprint)
  const x=feet.x-T.MathUtils.clamp(feet.x,box.min.x,box.max.x);
  const z=feet.z-T.MathUtils.clamp(feet.z,box.min.z,box.max.z);
  return x*x+z*z<(radius-separation)**2;
}

export function supportTop(feet,radius,boxes,maxY){
  let ground=boxes.level?.(feet.x,feet.z)??0;
  for(const {box} of boxes){
    if(feet.x+radius*.55<=box.min.x||feet.x-radius*.55>=box.max.x||
       feet.z+radius*.55<=box.min.z||feet.z-radius*.55>=box.max.z)continue;
    if(box.footprint&&!insideFootprint(feet,radius*.55,box.footprint))continue
    if(box.max.y<=maxY&&box.max.y>ground)ground=box.max.y;
  }
  return ground;
}

export function walkStep(feet,delta,radius,height,boxes,step=.24){
  const next=feet.clone();
  for(const axis of ['x','z']){
    const candidate=next.clone();
    candidate[axis]+=delta[axis];
    const top=supportTop(candidate,radius,boxes,next.y+step);
    if(top>next.y)candidate.y=top;
    if(!boxes.some(row=>capsuleHits(candidate,radius,height,row.box)))next.copy(candidate);
  }
  return next;
}
export function adjustInventory(inventory,item,count){
  const after=(inventory.get(item)??0)+count;
  if(after<0)return false;
  if(after===0)inventory.delete(item);
  else inventory.set(item,after);
  return true;
}
