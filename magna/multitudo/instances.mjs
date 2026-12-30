import {Skeleton} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {bindPerformance} from './preview.mjs'
import {attachDermis} from './dermis.mjs'
import {cornealReflection} from './cornea.mjs'

/** One pool per world. Geometry, baseline materials, animation clips and textures
 * are immutable and shared. Each actor has its own joints and morph coefficients.
 * Dispose Vestiarium overrides before releasing the corresponding actor. */
export function createHumanumPool(loader=new GLTFLoader()){
 const live=new Map()
 function dispose(root){
  const textures=new Set(),geometries=new Set(),materials=new Set(),skeletons=new Set()
  root.traverse(n=>{
   if(!n.isMesh)return
   geometries.add(n.geometry)
   if(n.skeleton)skeletons.add(n.skeleton)
   for(const m of [n.material].flat())materials.add(m)
  })
  for(const m of materials){
   for(const tex of Object.values(m))if(tex?.isTexture)textures.add(tex)
   m.dispose()
  }
  for(const t of textures)t.dispose()
  for(const g of geometries)g.dispose()
  for(const s of skeletons)s.dispose()
 }
 async function acquire(url){
  let entry=live.get(url)
  if(!entry){
   entry={refs:0,ready:loader.loadAsync(url).then(g=>{
     cornealReflection(g.scene)
     attachDermis(g.scene)
     return g
   })}
   live.set(url,entry)
  }
  entry.refs++
  let g
  try{
   g=await entry.ready
   const root=g.scene.clone(true),map=new Map(),rigs=new Map()
   function pair(a,b){
    map.set(a,b)
    for(let i=0;i<a.children.length;i++)pair(a.children[i],b.children[i])
   }
   pair(g.scene,root)
   for(const [a,b] of map){
    if(!a.isSkinnedMesh)continue
    const base=a.skeleton
    if(!rigs.has(base)){
     const bones=base.bones.map(bone=>map.get(bone))
     if(bones.includes(undefined))throw Error('Squelette extérieur au modèle')
     rigs.set(base,new Skeleton(bones,base.boneInverses.map(m=>m.clone())))
    }
    b.bind(rigs.get(base),a.bindMatrix)
   }
   const driver=bindPerformance({scene:root,animations:g.animations})
   let released=false
   return {...driver,release(){
    if(released)return
    released=true
    root.removeFromParent()
    for(const rig of rigs.values())rig.dispose()
    if(--entry.refs===0){live.delete(url);dispose(g.scene)}
   }}
  }catch(error){
   if(--entry.refs===0){live.delete(url);if(g)dispose(g.scene)}
   throw error
  }
 }
 return {acquire,get size(){return live.size}}
}
