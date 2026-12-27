import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
export function createGLBLoader(renderer){
 const draco=new DRACOLoader().setDecoderPath('./three/examples/jsm/libs/draco/gltf/').setWorkerLimit(2);
 const ktx=new KTX2Loader().setTranscoderPath('./three/examples/jsm/libs/basis/').setWorkerLimit(2).detectSupport(renderer);
 return new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
}
