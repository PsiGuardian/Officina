import {trackInputs} from './reuse.mjs'
import {attachDermis} from './dermis.mjs'
import {labels,resolveExpression} from './face.mjs'
import {cornealReflection} from "./cornea.mjs"
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {bindCorpus,defaults} from '../humanum/corpus.mjs'

const fields={front:1.81*1024/991,face:.306841574,eyes:.148,l:.335,r:.335,feet:.65,torso:1.2}
export function frameHeight(view){return fields[view]||1.885}

export async function inspect({canvas,context,buffer,sharedRenderer,reuse=true,loader=new GLTFLoader()}){
  const renderer=sharedRenderer??new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  if(!sharedRenderer)renderer.setSize(canvas.width,canvas.height,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,30)
  const light=new T.DirectionalLight(0xffefd9,2.1)
  light.position.set(3,4,4)
  // A low frontal reflector in the portrait studio catches the convex cornea.
  // Its direction is fixed in world coordinates, so the highlight follows the optics.
  const reflector=new T.DirectionalLight(0xe4f3ff,.56)
  reflector.position.set(-1.75,1.05,5.15)
  const rim=new T.DirectionalLight(0xbde2ff,1.65)
  rim.position.set(-2,3,-3)
  const hemi=new T.HemisphereLight(0xeaf6ff,0xd1aea7,1.42)
  scene.add(light,rim,hemi)
  const g=await loader.parseAsync(buffer,'')
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  scene.add(light.target)
  light.castShadow=true
  light.shadow.mapSize.set(2048,2048)
  Object.assign(light.shadow.camera,{left:-1.2,right:1.2,top:1.2,bottom:-1.2,near:1,far:12})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias=-.000085
  light.shadow.normalBias=.001
  light.shadow.radius=2.2
  g.scene.traverse(n=>{if(n.isMesh){n.castShadow=!n.material.transparent;n.receiveShadow=true}})
  cornealReflection(g.scene)
  const dermis=attachDermis(g.scene)
  scene.add(g.scene)
  const {model,pose,expression,eyes,idle,apply:solve}=bindPerformance(g)
  const tracker=trackInputs({pose,expression,eyes,idle,root:g.scene})
  const metrics={solves:0,shadows:0}
  let closeLast=null
  light.shadow.autoUpdate=!reuse
  function invalidate(){tracker.invalidate();light.shadow.needsUpdate=true}
  function apply(){invalidate();solve();metrics.solves++}
  function dirtyPose(){
    if(!reuse||tracker.changed()){
      solve();metrics.solves++
      light.shadow.needsUpdate=true
    }
  }
  function frameCenter(view){
    return view==="front"?new T.Vector3(0,.89952,0):view==="face"?new T.Vector3(0,1.67941,.10):
      view==="eyes"?new T.Vector3(0,1.694,.123):model.view(view)[0]
  }
  function draw(view='front',angle=0,zoom=1,tilt=0,anchor=null){
    dirtyPose()
    const center=anchor??frameCenter(view)
    const height=frameHeight(view)/zoom
    const close=view==="face"||view==="eyes"
    if(close!==closeLast){light.shadow.needsUpdate=true;closeLast=close}
    const half=close ? .38 : 1.2
    const offset=light.position.clone().sub(light.target.position)
    light.target.position.set(0,close ? 1.679 : .91,0)
    light.position.copy(offset).add(light.target.position)
    Object.assign(light.shadow.camera,{left:-half,right:half,top:half,bottom:-half})
    light.shadow.radius=close ? 4.5 : 2.2
    light.shadow.camera.updateProjectionMatrix()
    const width=height*canvas.width/canvas.height
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2})
    camera.position.setFromSphericalCoords(4,Math.PI/2-tilt,angle).add(center)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    if(light.castShadow&&(light.shadow.needsUpdate||light.shadow.autoUpdate))metrics.shadows++
    renderer.render(scene,camera)
    return {...renderer.info.render}
  }
  function lighting(preset){
    light.shadow.needsUpdate=true
    if(preset==='portrait')scene.add(reflector)
    else if(reflector.parent)scene.remove(reflector)
    light.castShadow=preset!=='origins'
    const [key,fill,edge,tint,x,y,z]=({
      origins:[2.1,1.42,1.65,0xffefd9,3,4,4],
      portrait:[2.78,1.20,1.05,0xfff1e7,-1.25,3.55,5.55],
      studio:[2.38,1.53,1.51,0xfff0e2,2.4,3.8,5.6],
      diffuse:[1.45,1.7,.45,0xf6faff,-2,2,5],
      grazing:[3.15,.88,1.12,0xfff2e7,-4,1.4,1.9]
    })[preset]
    light.color.setHex(tint)
    light.target.position.set(0,.91,0)
    light.position.set(x,y,z).add(light.target.position)
    light.intensity=key
    hemi.intensity=fill
    rim.intensity=edge
  }
  lighting("studio")
  return {metrics,invalidate,dermis,renderer,scene,model,root:g.scene,draw,pose,expression,lighting,eyes,idle,apply,frameCenter}
}

/** Bind only the pose and facial channels, without allocating a renderer. */
export function bindPerformance(g){
  const model=bindCorpus(g.scene,g.animations[0])
  const pose=defaults()
  const morphs=new Map()
  g.scene.traverse(node=>{
    if(!node.isSkinnedMesh)return
    for(const [name,index] of Object.entries(node.morphTargetDictionary||{})){
      if(!morphs.has(name))morphs.set(name,[])
      morphs.get(name).push([node,index])
    }
  })
  const expression=Object.fromEntries(Object.keys(labels).filter(name=>morphs.has(name)).map(name=>[name,0]))
  const eyes={pitch:0,convergence:0},idle={sample:null}
  const controls=['l','r'].map((side,i)=>{
    const bone=g.scene.getObjectByName('eye_'+side)
    const inverse=bone.getWorldQuaternion(new T.Quaternion()).invert()
    return {bone,sign:i===0?-1:1,up:new T.Vector3(0,1,0).applyQuaternion(inverse),right:new T.Vector3(1,0,0).applyQuaternion(inverse)}
  })
  function apply(){
    const sample=idle.sample
    model.apply(sample?{...pose,gaze:pose.gaze+sample.gaze,breath:pose.breath+(1-pose.breath)*sample.breath}:pose)
    const pitch=T.MathUtils.clamp(eyes.pitch+(sample?.pitch||0),-1,1)
    const vergence=T.MathUtils.clamp(eyes.convergence+(sample?.convergence||0),0,1)
    if(pitch||vergence){
      for(const {bone,up,right,sign} of controls){
        bone.rotateOnAxis(right,-pitch*.14)
        bone.rotateOnAxis(up,sign*vergence*.045)
      }
      g.scene.updateMatrixWorld(true)
    }
    const follow=Math.max(0,-pitch)*.18
    const weights=resolveExpression(expression,follow+(1-follow)*(sample?.blink||0))
    if(sample){
      if('Blink_R' in expression&&sample.blinkRight!=null){
        const commanded=expression.Blink_R
        weights.Blink_R=1-(1-commanded)*(1-follow)*(1-sample.blinkRight)
      }
      for(const [name,extra] of [['Brow_L',sample.browLeft],['Brow_R',sample.browRight]]){
        if(name in weights&&extra)weights[name]+=(1-weights[name])*extra
      }
    }
    for(const [name,v] of Object.entries(weights)){
      for(const [node,i] of morphs.get(name)??[])node.morphTargetInfluences[i]=v
    }
  }
  return {root:g.scene,model,pose,expression,eyes,idle,apply}
}
