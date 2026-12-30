import * as T from 'three';
import {MAX_ASSET,readGLB,digest} from './actus.mjs';
import {createGLBLoader} from './glb-view.mjs';

// Never export a file name or imported bytes. Replay binds edits to the exact file.
export async function inspectLocalGLB(renderer,file){
 if(!file?.size || file.size>MAX_ASSET)throw Error('Choisir un fichier GLB de 48 Mio maximum.');
 const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer);
 const doc=readGLB(bytes),hash=await digest(bytes);
 const loader=createGLBLoader(renderer);
 let model;
 try{model=await loader.parseAsync(buffer,'');}
 finally{loader.dracoLoader?.dispose();loader.ktx2Loader?.dispose();}
 const root=new T.Group(),materials=new Set(),textures=new Set(),resources=new Set();
 root.add(model.scene);
 root.traverse(n=>{
  if(!n.isMesh)return;
  n.castShadow=n.receiveShadow=true;
  resources.add(n.geometry);
  if(n.skeleton)resources.add(n.skeleton);
  for(const mat of [n.material].flat()){
   resources.add(mat);
   if(mat.isMeshStandardMaterial)materials.add(mat);
   for(const v of Object.values(mat))if(v?.isTexture)textures.add(v);
  }
 });
 const dispose=()=>{
  root.removeFromParent();
  for(const resource of resources)resource.dispose();
  const images=new Set();
  for(const t of textures){images.add(t.image);t.dispose();}
  for(const image of images)image?.close?.();
 };
 try{
  if(!materials.size)throw Error('Aucun matériau PBR modifiable dans la scène principale.');
  const box=new T.Box3().setFromObject(root,true),center=box.getCenter(new T.Vector3());
  const span=Math.max(...box.getSize(new T.Vector3()).toArray());
  if(!(span>0&&Number.isFinite(span)))throw Error('Volume GLB inexploitable.');
  // Fit a staging parent, preserving the hierarchy, geometry, material and authored scale.
  const scale=2/span;
  root.scale.setScalar(scale);root.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(scale);
  return {root,materials:[...materials],dispose,summary:{hash,bytes:bytes.length,scale,
   textures:textures.size,pbr:materials.size,images:doc.images?.length??0,clips:model.animations.length}};
 }catch(e){dispose();throw e;}
}
