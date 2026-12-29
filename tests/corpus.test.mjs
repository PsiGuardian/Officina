import {arrangeBucket} from '../lib/contactus-motion.mjs'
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
 point.roll=76;assert.throws(()=>validateActus(doc));point.roll=70
 point.curl=[1,1,1,1,-1];assert.throws(()=>validateActus(doc));point.curl=[1,.5,1,1,1];validateActus(doc)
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
import {suggest} from '../lib/naturalitas.mjs'
import {defaultsFor} from '../lib/operatio.mjs'
const cases=[['F',60,null,false,false,'dam'],['M',60,null,false,false,'dam'],['F',60,null,false,false,true],['M',60,null,false,false,true],['M',60,'inventory-shovel',false,true],['F',60,null,true],['M',60,null,true],['F',30,'inventory-shovel'],['M',120,'inventory-shovel'],['M',60,'inventory-shovel'],['M',60,'props-carrot'],['F',30],['M',60],['F',120],...['props-farmcrate-empty','props-pot-1','inventory-shovel','props-carrot'].map(id=>['F',60,id])]
for(const [sex,hz,other,water,same,channel] of cases)test((channel==='dam'?'Barrage':channel?'Rigole':same?'Remblai sur place':water?'Réserve et bac':other??'Seau et table')+' UAL '+sex+' '+hz+' Hz',{skip:!root},async t=>{
 const models=JSON.parse(readFileSync(resolve(root,'assets/catalog.json'))).models
 const names=[sex==='F'?'humans-superhero-female-fullbody':'humans-superhero-male-fullbody','animations-ual1-standard',other??'props-bucket-wooden-1',...(channel?['inventory-shovel']:water?['props-pot-1','props-barrel']:['props-table-large'])]
 const files=names.map(id=>models.find(m=>m.id===id))
 if(files.some(m=>!existsSync(resolve(root,m.file))))return t.skip('GLB locaux absents')
 globalThis.window=new EventTarget()
 const old=[globalThis.self,globalThis.createImageBitmap]
 t.after(()=>{[globalThis.self,globalThis.createImageBitmap]=old})
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 const [glb,bank,bucket,table,barrel]=await Promise.all(files.map(async m=>{
  const data=new Uint8Array(readFileSync(resolve(root,m.file)))
  assert.equal(await digest(data),m.sha256);readGLB(data)
  return new GLTFLoader().parseAsync(data.buffer,'')
 }))
 const [corpus,contact,rig,ual,port]=await Promise.all(['corpus-workshop','contact-presentation','organism-rig','ual-morphology-presentation','autonomia'].map(n=>import(pathToFileURL(resolve(root,'src/'+n+'.js')))))
 glb.animations=rig.compatibleClips(glb.scene,ual.morphologyBank(glb,bank,files[0],files[1]))
 const entries={}
 const [actor,tool]=[glb,bucket].map(({scene},id)=>{
  const group=new T.Group();group.add(scene)
  const box=new T.Box3().setFromObject(scene),size=box.getSize(new V()),center=box.getCenter(new V()),scale=(id?.32:port.createLocalHuman(sex).height)/size.y
  group.scale.setScalar(scale);group.position.set(0,-box.min.y*scale,id*.9)
  entries[id]={group,mesh:scene,clips:[]}
  return {id,name:names[id?2:0],size:size.toArray(),center:center.toArray(),scale,collider:'box',anchors:[],interactions:[]}
 })
 tool.interactions.push(createAction('grab','take'))
 const handle=contact.toolGrip('Bucket_Wooden_1',bucket.scene)
 if(handle)tool.anchors.push({kind:'grasp',position:handle.toArray()})
 const desk={id:2,collider:'box',name:'table',anchors:[],interactions:[],scale:1}
 const tableBox=new T.Box3().setFromObject(table.scene)
 desk.size=tableBox.getSize(new V()).toArray();desk.center=tableBox.getCenter(new V()).toArray()
 const group=new T.Group();group.add(table.scene);group.position.set(0,-tableBox.min.y,2.4)
 entries[2]={group,mesh:table.scene,clips:[]}
 arrangeBucket(tool,desk)
 if(other==='inventory-shovel')desk.position[2]=3.8
 if(other){
  tool.scale=other==='props-carrot'?.45:1
  const demo=other==='inventory-shovel'&&hz!==60
  if(demo)tool.massKg=2
  tool.position=[0,(tool.size[1]/2-tool.center[1])*tool.scale,demo?.65+tool.size[2]/2:.9]
 }
 const scenario=[actor,tool,desk]
 if(channel){
  desk.position=[-.91,desk.size[1]/2-desk.center[1],1.31]
  desk.anchors=[{kind:'grasp',position:[0,.763,-.018]}]
  desk.interactions=[createAction('grab','spade')]
  tool.operation={...defaultsFor('bucket'),radius:.16};tool.massKg=1
 }
 if(water){
  const box=new T.Box3().setFromObject(barrel.scene),group=new T.Group()
  group.add(barrel.scene)
  const reserve={id:3,name:'source',anchors:[],interactions:[],collider:'box',size:box.getSize(new V()).toArray(),center:box.getCenter(new V()).toArray()}
  entries[3]={group,mesh:barrel.scene,clips:[]}
  scenario.push(reserve)
  tool.operation={...defaultsFor('bucket'),waterL:0,radius:.16};tool.massKg=1
  for(const [o,role,x,z,scale,radius] of [[desk,'receiver',0,1.57,1.55,.34],[reserve,'source',-.8,.57,.65,.16]]){
   o.scale=scale;o.position=[x,(o.size[1]/2-o.center[1])*scale,z]
   o.operation={...defaultsFor(role),radius}
  }
 }
 for(const o of scenario.slice(1)){
  entries[o.id].group.position.fromArray(o.position)
  entries[o.id].group.scale.setScalar(o.scale)
 }
 attach(entries[0],{runtime:port.createLocalHuman(sex),corpus,contact,glb,bank:files[1],rejected:[]})
 if(other){
  tool.anchors=suggest(tool,entries[1],entries[0].native.corpus)
  assert.equal(tool.anchors.length,/pot|crate/.test(other)?2:1)
 }
 const mixer=new T.AnimationMixer(glb.scene)
 let current=mixer.clipAction(glb.animations.find(c=>c.name==='Idle_Loop')).play()
 function animate(o,motion){
  const next=mixer.clipAction(entries[0].native.runtime.clip(glb.animations,motion))
  if(next!==current){next.reset().play().crossFadeFrom(current,.17,false);current=next}
 }
 const play=createPlay({objects:()=>scenario,entry:id=>entries[id],camera:new T.PerspectiveCamera(),controls:{target:new V(),update(){}},onMode(){},onHUD(){},onLog(){},animate})
 if(channel){
  const {spawnNear,placeActor}=await import('../lib/autonomia.mjs')
  placeActor(actor,spawnNear(tool,[tool,desk],id=>entries[id],actor.size[1]*actor.scale))
  entries[0].group.position.fromArray(actor.position)
 }
 play.start(actor)
 if(channel!=='dam'&&channel)play.state().site.domain.channel()
 mixer.update(0);if(channel!=='dam')play.trigger('take')
 const dt=1/hz
 const phases=new Set(),costs=[]
 let measured=false,near=0,drift=0,stable=0,locks=0
 let maxSpeed=0,maxError=0,closed=0,maxPalm=0,maxCarry=0
 if(channel==='dam'){
  const s=play.state()
  s.site.experiment('entaille')
  const d=s.site.domain
  function idle(){
   entries[0].native.corpus.restore()
   play.tick(dt);mixer.update(dt);play.syncHand()
  }
  for(let i=0;i<12;i++)idle()
  assert.equal(d.sediment().steps,0)
  s.site.paused=false
  for(let i=0;i<hz*5;i++)idle()
  assert.ok(d.sediment().breachStep>0)
  assert.ok(s.contacts.site.sediment.suspendedG>0)
  assert.deepEqual(d.report().deltaG,[0,0])
  play.stop();return
 }

 function frame(){
  const p=entries[0].native.corpus,before=entries[1].group.position.clone()
  const palm=p.palm(play.state().hand);p.restore();play.tick(dt);mixer.update(dt);play.syncHand()
  const {phase,hands,fingers}=play.state().contacts

  const {balance,grip,cpuMs,progress}=play.state().contacts
  if(phase==='creuser'){
   const head=entries[0].group.getObjectByName('Head').getWorldPosition(new V())
   const shaft=new T.Line3(...[.28,1.1].map(y=>entries[1].group.localToWorld(new V(0,y,0))))
   assert.ok(shaft.closestPointToPoint(head,true,new V()).distanceTo(head)>.135,'Manche trop proche de la tête')
   if(progress>=.25)assert.ok(hands.length===2&&hands.every(h=>h.accepted),'Prise secondaire perdue')
  }
  if(phase==="décharger"&&progress<=.75)assert.ok(hands.length===2&&hands.every(h=>h.accepted),"Déchargement sans prise double")
  if(phase==="portage"&&other==="inventory-shovel"&&play.state().lastTool?.soilG)assert.ok(hands.length===2&&hands.every(h=>h.accepted),JSON.stringify(hands))
  if(phase==='transfert')assert.ok(hands.some(h=>h.accepted),'Transfert sans main en contact')
  costs.push(cpuMs)
  if(balance?.measured){
   measured=true
   if(balance.contacts===2&&balance.margin>=0)stable++
   if(phase==='portage'&&balance.soles.some(x=>x.locked))locks++
   if(phase==='prise')for(const sole of balance.soles)drift=Math.max(drift,sole.drift??0)
  }
  near=Math.max(near,grip?.[0]?.near??0)
  if(phase==='portage')maxCarry=Math.max(maxCarry,hands[0].error)
  maxPalm=Math.max(maxPalm,palm.distanceTo(p.palm(play.state().hand)))
  phases.add(phase);closed=Math.max(closed,fingers[0]??0)
  const speed=before.distanceTo(entries[1].group.position)*hz
  if(['contact','approche','prise'].includes(phase))assert.equal(speed,0)
  if(['levage','dépose'].includes(phase)){
   maxSpeed=Math.max(speed,maxSpeed);maxError=Math.max(maxError,hands[0].error)
  }
 }
 function advance(){
  for(let i=0;i<4*hz&&play.state().flow;i++)frame()
  assert.equal(play.state().flow,null)
  assert.ok(play.state().log.at(-1).success,play.state().log.at(-1).message)
 }
 if(other){
  const before=entries[1].group.position.clone()
  for(let i=0;i<4*hz&&play.state().flow&&play.state().flow.phase!=='levage';i++)frame()
  assert.equal(play.state().flow?.phase,'levage',other+' '+JSON.stringify(play.state().log.at(-1)))
  for(let i=0;i<20;i++)frame()
  play.pauseGesture();assert.ok(play.paused())
  const elapsed=play.state().flow.elapsed
  play.tick(dt);assert.equal(play.state().flow.elapsed,elapsed)
  play.pauseGesture();frame()
  assert.ok(near>0&&maxError<.025&&play.state().contacts.grip.every(g=>g.source==="mesh"))
  t.diagnostic(JSON.stringify({other,near,maxError,grip:play.state().contacts.grip?.map(g=>g.source)}))
  play.undoGesture()
  for(let i=0;i<3*hz&&play.state().flow;i++)frame()
  assert.ok(!play.state().carry&&!play.state().flow&&!play.state().log.at(-1).success)
  assert.ok(entries[1].group.position.distanceTo(before)<1e-6)
  if(other==='inventory-shovel'||other==='props-carrot'){
   play.trigger('take');advance()
   const originalHand=play.state().hand
   const transfer=other==='props-carrot'
   play.useTool(transfer)
   assert.equal(play.state().flow?.phase,transfer?'transfert':'creuser')
   advance()
   if(transfer)assert.equal(play.state().hand,1-originalHand)
   else{
    assert.equal(play.state().lastTool.soilG,1200)
    assert.equal(play.state().site.domain.report().deltaG.join(','),'0,0')
    assert.ok(Math.abs(play.state().lastTool.impact[1])<.012)
    const site=play.state().site.domain
    assert.ok([...site.columns.values()].some(c=>c.height<-.01))
    if(!same){
     play.touch('up',true)
     for(let i=0;i<Math.round(.25*hz);i++)frame()
     play.touch('up',false)
     for(let i=0;i<Math.ceil(.4*hz);i++)frame()
    }
    play.useTool();assert.equal(play.state().flow?.phase,'décharger');advance()
    if(!same){
     assert.ok([...site.columns.values()].some(c=>c.height>.01))
     assert.ok([...site.columns.values()].some(c=>c.height<-.01))
    }
    assert.equal(play.state().lastTool.soilG,0)
    assert.deepEqual(site.report().deltaG,[0,0])
   }
  }
  play.stop();return
 }
 advance();assert.equal(play.state().carry,tool)
 for(let i=0;i<15;i++){
  frame()
  assert.ok(play.state().contacts.hands[0]?.accepted)
  assert.ok(entries[1].group.localToWorld(handle.clone()).distanceTo(entries[0].native.corpus.palm(play.state().hand))<1e-6)
 }
 if(channel){
  play.useTool();advance()
  const d=play.state().site.domain
  const {movedG}=play.state().lastTool
  assert.ok(movedG>0)
  for(let i=0;i<hz*2;i++)frame()
  const {free,bound,cells}=play.state().contacts.site
  assert.equal(free+bound,movedG)
  assert.ok(free>0&&bound>0&&cells.filter(c=>c.waterG).length>2)
  assert.deepEqual(d.report().deltaG,[0,0])
  t.diagnostic(JSON.stringify({sex,free,bound,movedG,wetCells:cells.filter(c=>c.waterG).length}))
  play.stop();return
 }
 if(water){
  const site=play.state().site
  const read=id=>site.domain.content(site.items.get(id).key).waterG
  assert.equal(read(1),0)
  play.useTool(false,true);advance()
  assert.equal(read(1),4000);assert.equal(read(3),8000)
  play.touch('up',true)
  for(let i=0;i<Math.round(.37*hz);i++)frame()
  play.touch('up',false)
  for(let i=0;i<20;i++)frame()
  play.useTool();advance()
  assert.ok(read(2)>0,'Jet hors du bac')
  assert.equal(read(1)+read(2),4000)
  assert.deepEqual(site.domain.report().deltaG,[0,0])
  t.diagnostic(JSON.stringify({sex,bucket:read(1),basin:read(2),source:read(3)}))
  play.stop();return
 }
 play.useTool()
 assert.equal(play.state().flow?.phase,'verser')
 for(let i=0;i<hz*1.14;i++)frame()
 assert.ok(play.state().flow.tx.read().movedG>0)
 play.undoGesture()
 for(let i=0;i<4*hz&&play.state().flow;i++)frame()
 assert.equal(play.state().site.domain.revision,0)
 play.useTool();advance()
 const {waterG,movedG}=play.state().lastTool
 assert.ok(waterG<4000&&waterG>0)
 assert.equal(waterG+movedG,4000)
 assert.deepEqual(play.state().site.domain.report().deltaG,[0,0])
 assert.ok([...play.state().site.domain.columns.values()].some(c=>c.wet>0))
 play.touch('up',true)
 for(let i=0;i<hz;i++)frame()
 play.touch('up',false)
 play.trigger('take')
 assert.equal(play.state().flow?.goal.support,desk.id)
 advance();assert.equal(play.state().carry,null)
 t.diagnostic(JSON.stringify({sex,hz,maxSpeed,maxError,closed,maxPalm,maxCarry,measured,near,drift,stable,locks,p95:costs.sort((a,b)=>a-b)[Math.floor(.95*costs.length)]}))
 assert.ok(locks>0&&measured&&stable>0&&near>0&&drift<.005)
 assert.ok(maxSpeed<3.5&&maxError<.025&&maxCarry<.025&&maxPalm*hz<5&&closed>0)
 for(const stage of ['approche','appuis','contact','prise','levage','portage','dépose','relâchement'])assert.ok(phases.has(stage))
 const after=new T.Box3().setFromObject(entries[1].group)
 assert.ok(Math.abs(after.min.y-desk.size[1])<.006)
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
