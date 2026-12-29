import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three/build/three.module.js'
import {axisDelta,angleDelta} from '../lib/corpus-editor.mjs'
import {volumes,capture,restore,qualify,applyContacts} from '../lib/corpus-session.mjs'
import {validateActus} from '../lib/actus.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const V=T.Vector3
test('Déplacement métrique sur objet tourné et redimensionné, pas 1 cm et 15°',()=>{
 const g=new T.Group();g.rotation.y=Math.PI/2;g.scale.setScalar(2);g.position.set(9,1,7)
 assert.ok(axisDelta(g,new V(0,0,-1),.124,true).distanceTo(new V(.06,0,0))<1e-8)
 assert.equal(angleDelta(new V(1,0,0),new V(.02,0,-1),new V(0,1,0),true),90)
})
test('ACTUS conserve les orientations et rejette les angles invalides',()=>{
 const point={kind:'seat',position:[0,0,0],yaw:45}
 const doc={schema:'actus/1',scenarios:[],assets:[],objects:[{id:'a',asset:null,primitive:'box',name:'a',position:[0,0,0],rotation:[0,0,0],scale:1,size:[1,1,1],center:[0,0,0],massKg:1,friction:.5,collider:'box',anchors:[point]}]}
 assert.equal(validateActus(JSON.parse(JSON.stringify(doc))).objects[0].anchors[0].yaw,45)
 point.yaw=Infinity;assert.throws(()=>validateActus(doc))
})
test('Capture et restitution sans modifier les clips',()=>{
 const a=new T.Group(),b=new T.Bone();a.add(b);b.rotation.x=.8;a.visible=false
 const data=capture([a,b])
 b.rotation.x=0;a.visible=true;restore([a,b],data)
 assert.ok(Math.abs(b.rotation.x-.8)<1e-6);assert.equal(a.visible,false)
})
test('Qualification prudente des contacts',()=>{
 const row={hands:[],posture:null,support:0}
 assert.equal(qualify(row,null),'incomplet')
 assert.equal(qualify(row,[]),'observation')
 assert.equal(qualify(row,[{depth:.04}]),'à contrôler')
 row.hands=[{accepted:false}];assert.equal(qualify(row,[]),'à contrôler')
 row.hands[0].accepted=true;assert.equal(qualify(row,[]),'dans les seuils')
})
test('Volumes en espace local, sans le personnage ni les objets cachés',()=>{
 const o={id:'a',scale:2,center:[0,0,0],size:[1,1,1],collider:'box'}
 const g=new T.Group();g.position.set(1,2,3);g.rotation.y=1;g.scale.setScalar(2)
 const boxes=volumes([o,{...o,id:'b'}],()=>({group:g}),{hidden:new Set(['b'])})
 assert.equal(boxes.length,1);assert.ok(g.position.clone().applyMatrix4(boxes[0].inverse).length()<1e-8)
})
const root=process.env.OFFICINA_ORIGINS
test('Prise simultanée, correction du poignet et relâchement',{skip:!root},async()=>{
 const {createCorpus}=await import(pathToFileURL(resolve(root,'src/corpus-workshop.js')))
 const actor=new T.Group(),obj=new T.Group()
 for(const side of ['r','l']){
  let parent=actor
  for(const name of ['upperarm','lowerarm','hand']){
   const b=new T.Bone();b.name=name+'_'+side
   if(parent===actor)b.position.set(side==='r'?-.2:.2,1.3,0)
   else b.position.set(0,-.3,0)
   parent.add(b);parent=b
  }
 }
 const port=createCorpus(actor)
 const s={actor:{id:'a'},native:{corpus:port},carry:{id:'b',center:[0,0,0],anchors:[-.2,.2].map(x=>({kind:'grasp',position:[x,0,0]}))}}
 applyContacts(s,id=>({group:id==='a'?actor:obj}))
 assert.equal(s.contacts.hands.length,2)
 assert.ok(s.contacts.hands.every(h=>h.accepted))
 for(const i of [0,1])assert.ok(port.palm(i).distanceTo(obj.localToWorld(new V(i?-.2:.2,0,0)))<.001)
 port.restore()
 assert.ok(port.palm(0).distanceTo(new V(.2,.7,0))<1e-6)
})
import {editor} from '../lib/corpus-editor.mjs'
test('Manipulateur 3D, rayons caméra, annulation et rétablissement',()=>{
 globalThis.window=new EventTarget()
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.1,100),group=new T.Group()
 camera.position.set(0,2,5);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 const o={anchors:[{kind:'seat',position:[0,0,0]}]},controls={enabled:true}
 const canvas=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({left:0,top:0,width:500,height:500}),setPointerCapture(){},hasPointerCapture:()=>false})
 const ui=editor({scene,camera,canvas,controls,current:()=>o,entry:()=>({group}),commit:(o,a)=>o.anchors=a,active:()=>false,status:()=>{},reset:()=>{}})
 ui.choose(o,0)
 const send=(type,x)=>{
  const p=new V(x,0,0).project(camera)
  canvas.dispatchEvent(Object.assign(new Event(type),{button:0,pointerId:7,clientX:(p.x+1)*250,clientY:250,shiftKey:true}))
 }
 send('pointerdown',.35);assert.equal(controls.enabled,false)
 send('pointermove',.55);send('pointerup',.55);assert.equal(controls.enabled,true)
 assert.equal(o.anchors[0].position[0],.2)
 ui.undo(true);assert.equal(o.anchors[0].position[0],0)
 ui.undo(false);assert.equal(o.anchors[0].position[0],.2)
 send('pointerdown',.55);send('pointermove',.8);send('pointercancel',.8)
 assert.equal(o.anchors[0].position[0],.2)
})
import {createPlay} from '../play.mjs'
import {createAction} from '../lib/interactions.mjs'
import {attach} from '../lib/autonomia.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {digest,readGLB} from '../lib/actus.mjs'
test('Lecture de scène, portage du seau et dépose avec UAL',{skip:!root},async t=>{
 const models=JSON.parse(readFileSync(resolve(root,'assets/catalog.json'))).models
 const names=['humans-superhero-female-fullbody','animations-ual1-standard','props-bucket-wooden-1']
 const files=names.map(id=>models.find(m=>m.id===id))
 if(files.some(m=>!existsSync(resolve(root,m.file))))return t.skip('GLB locaux absents')
 globalThis.window=new EventTarget()
 const old=[globalThis.self,globalThis.createImageBitmap]
 t.after(()=>{[globalThis.self,globalThis.createImageBitmap]=old})
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 const [glb,bank,bucket]=await Promise.all(files.map(async m=>{
  const data=new Uint8Array(readFileSync(resolve(root,m.file)))
  assert.equal(await digest(data),m.sha256);readGLB(data)
  return new GLTFLoader().parseAsync(data.buffer,'')
 }))
 const [corpus,contact,rig,ual,port]=await Promise.all(['corpus-workshop','contact-presentation','organism-rig','ual-morphology-presentation','autonomia'].map(n=>import(pathToFileURL(resolve(root,'src/'+n+'.js')))))
 glb.animations=rig.compatibleClips(glb.scene,ual.morphologyBank(glb,bank,files[0],files[1]))
 const entries={}
 const [actor,tool]=[glb,bucket].map(({scene},id)=>{
  const group=new T.Group();group.add(scene)
  const box=new T.Box3().setFromObject(scene),size=box.getSize(new V()),center=box.getCenter(new V()),scale=(id?.32:1.66)/size.y
  group.scale.setScalar(scale);group.position.set(0,-box.min.y*scale,id*.9)
  entries[id]={group,mesh:scene,clips:[]}
  return {id,name:names[id?2:0],size:size.toArray(),center:center.toArray(),scale,collider:'box',anchors:[],interactions:[]}
 })
 tool.interactions.push(createAction('grab','take'))
 tool.anchors.push({kind:'grasp',position:tool.center})
 attach(entries[0],{runtime:port.createLocalHuman('F'),corpus,contact,glb,bank:files[1],rejected:[]})
 const mixer=new T.AnimationMixer(glb.scene)
 mixer.clipAction(glb.animations.find(c=>c.name==='Idle_Loop')).play()
 const play=createPlay({objects:()=>[actor,tool],entry:id=>entries[id],camera:new T.PerspectiveCamera(),controls:{target:new V(),update(){}},onMode(){},onHUD(){},onLog(){},animate(){}})
 play.start(actor);play.trigger('take')
 for(let i=0;i<15;i++){
  const p=entries[0].native.corpus
  p.restore();play.tick(.02);mixer.update(.02);play.syncHand()
  assert.ok(play.state().contacts.hands[0]?.accepted)
  assert.ok(entries[1].group.localToWorld(new V(...tool.center)).distanceTo(p.palm(1))<1e-6)
 }
 play.trigger('take');assert.equal(play.state().carry,null)
 play.stop()
})
import {monitor} from '../lib/corpus-session.mjs'
test('Relecture bornée, retour à la pose en temps réel et fermeture',()=>{
 const ui=[]
 globalThis.document={createElement:tag=>({tag,style:{},append(e){ui.push(e)}}),getElementById:()=>({append(){}})}
 const scene=new T.Scene(),group=new T.Group(),mesh=new T.Group(),bone=new T.Bone()
 group.add(mesh);mesh.add(bone)
 let paused=false,report
 const actor={id:'a',anchors:[]},state={actor,time:0,hidden:new Set(),native:{corpus:{scan:()=>[]}},contacts:{hands:[],support:0,posture:null}}
 const view=monitor({scene,play:{state:()=>state,suspend:x=>paused=x},objects:()=>[actor],entry:()=>({group,mesh}),download:(_,data)=>report=data})
 const [record,slider,resume,,save]=ui
 record.onclick()
 for(let i=0;i<170;i++){
  bone.position.x=i;state.time=i/10;view.sample()
 }
 slider.value='0';slider.oninput()
 assert.equal(paused,true);assert.equal(bone.position.x,20)
 resume.onclick();assert.equal(bone.position.x,169);assert.equal(paused,false)
 save.onclick();assert.equal(report.samples.length,150)
 view.end();assert.ok(slider.hidden)
 delete globalThis.document
})
