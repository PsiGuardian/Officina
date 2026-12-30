// Adaptation de l'importmap de l'atelier pour les tests Node 22.15+.
import {registerHooks} from 'node:module'
registerHooks({resolve(id,context,next) {
 if(id==='three'||id.startsWith('three/addons/')){
  const path=id==='three'?'build/three.module.js':id.replace('three/addons/','examples/jsm/')
  return {url:new URL('../../three/'+path,import.meta.url).href,shortCircuit:true}
 }
 return next(id,context)
}})
