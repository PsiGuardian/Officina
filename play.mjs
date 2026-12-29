import {attachSite,tickSite} from './lib/operatio.mjs'
import {startTool,skirt} from './lib/dexteritas.mjs'
import {carryAdmission} from './lib/naturalitas.mjs'
import {reverseFlow,beginFlow,advanceFlow,progressFlow} from './lib/contactus-motion.mjs'
import {applyContacts} from './lib/corpus-session.mjs'

import * as T from './three/build/three.module.js';
import {ORIGINS_ACTIONS} from './lib/origins-actions.mjs';
import {colliderBox,capsuleHits,supportTop,walkStep,adjustInventory} from './lib/play-space.mjs';

const KEY={KeyW:'up',KeyZ:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',
  KeyA:'left',KeyQ:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'run',ShiftRight:'run'};
const vector=a=>new T.Vector3(...a);
const directions={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
const overlap=(a,b)=>['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>.008);

export function createPlay({camera,controls,objects,entry,beforeStop,onSuccess,onMode,onHUD,onLog,animate:present}){
  const animate=(...args)=>{if(!rehearsing)present(...args)}
  let session=null,suspended=false,rehearsing=false;
  const keys=new Set();
  const touch=new Set();
  const held=key=>keys.has(key)||touch.has(key);
  const localAnchor=(o,a)=>vector(o.anchors.find(p=>p.kind===a.anchor)?.position??o.center);
  const anchor=(o,a)=>entry(o.id).group.localToWorld(localAnchor(o,a));
  const clonePose=g=>({position:g.position.clone(),quaternion:g.quaternion.clone()});
  const apply=(g,p)=>{g.position.copy(p.position);g.quaternion.copy(p.quaternion);g.updateMatrixWorld(true);};
  const actionAnchor=(o,a)=>a.kind==='hinge'?anchor(o,{anchor:'grasp'}):anchor(o,a);
  const state=()=>session;
  function log(success,message){
    session.log.push({t:Math.round(session.time*100)/100,success,message});
    if(session.log.length>160)session.log.shift();
    if(!rehearsing)onLog(session.log);
  }
  function boxes(skip=[]){
    const rows=objects().filter(o=>o.collider!=='none'&&!skip.includes(o.id))
      .filter(o=>o.id!==session.actor.id&&o.id!==session.carry?.id&&!session.hidden.has(o.id))
      .map(o=>({id:o.id,box:colliderBox(o,entry(o.id).group)}));
    if(session.site)rows.level=session.site.domain.support
    return rows
  }
  function fit(feet,obstacles){return !obstacles.some(({box})=>capsuleHits(feet,session.radius,session.height,box));}
  function moveActor(feet,yaw=session.yaw){
    session.feet.copy(feet);session.yaw=yaw;
    const g=entry(session.actor.id).group;
    g.rotation.set(0,yaw,0);
    g.position.copy(feet).sub(session.localFeet.clone().multiplyScalar(g.scale.x).applyQuaternion(g.quaternion));
    g.updateMatrixWorld(true);
  }
  function normalPose(o){
    const g=entry(o.id).group;
    return session.initial.get(o.id)?.pose??clonePose(g);
  }
  function visibility(o,visible){
    const g=entry(o.id).group;
    g.visible=visible;
    const e=entry(o.id);
    if(e.bones)e.bones.visible=visible&&session.initial.get(o.id).bones;
  }
  function start(actor){
    if(session||!actor)return;
    const g=entry(actor.id).group;
    const localFeet=vector(actor.center);localFeet.y-=actor.size[1]/2;
    const feet=g.localToWorld(localFeet.clone());
    const height=T.MathUtils.clamp(actor.size[1]*actor.scale,.45,3.8);
    const native=entry(actor.id).native;native?.runtime.reset();
    const radius=native?.runtime?.height ? .28 : T.MathUtils.clamp(Math.min(actor.size[0],actor.size[2])*actor.scale/2,.12,.65);
    const initial=new Map(objects().map(o=>{
      const e=entry(o.id);return [o.id,{pose:clonePose(e.group),visible:e.group.visible,bones:e.bones?.visible??false,clip:e.clip??''}];
    }));
    session={actor,meshVisible:entry(actor.id).mesh.visible,native,localFeet,feet,height,radius,yaw:g.rotation.y,initial,
      cameraPos:camera.position.clone(),cameraTarget:controls.target.clone(),
      time:0,velocityY:0,grounded:false,seat:null,carry:null,belt:false,water:false,hidden:new Set(),flags:new Map(),
      inventory:new Map(),log:[],candidate:0,lastHUD:-Infinity,walk:null,firstPerson:false};
    try{attachSite(session,objects(),entry)}catch(error){session=null;throw error}
    controls.target.copy(feet).add(new T.Vector3(0,height*.72,0));
    camera.position.copy(controls.target).add(native?new T.Vector3(0,1.15,-3.3).applyAxisAngle(new T.Vector3(0,1,0),session.yaw):new T.Vector3(2.7,1.55,3.8));
    controls.update();
    if(!rehearsing)onMode(true);
    log(true,'Personnage contrôlé : '+actor.name);
    showHUD();
  }
  function stop(){
    suspended=false;
    if(!session)return;
    if(!rehearsing)beforeStop?.()
    session.native?.corpus?.restore()
    session.native?.corpus?.motion?.reset()
    for(const o of objects()){
      const old=session.initial.get(o.id);
      if(!old)continue;
      const e=entry(o.id);apply(e.group,old.pose);e.group.visible=old.visible;
      if(e.bones)e.bones.visible=old.bones;
    }
    entry(session.actor.id).mesh.visible=session.meshVisible;
    camera.position.copy(session.cameraPos);
    controls.target.copy(session.cameraTarget);controls.update();
    keys.clear();touch.clear();session=null;if(!rehearsing)onMode(false);
  }
  function context(){
    if(!session)return [];
    const list=[];
    for(const o of objects()){
      if(o.id===session.actor.id||session.hidden.has(o.id))continue;
      for(const a of o.interactions??[]){
        if(a.kind==='belt'&&(session.seat?.o!==o||session.seat.kind!=='board'))continue;
        if(session.seat&&o!==session.seat.o)continue;
        const p=actionAnchor(o,a),delta=p.sub(session.feet);
        const horizontal=Math.hypot(delta.x,delta.z);
        const distance=Math.hypot(horizontal,Math.max(0,delta.y-session.height,-delta.y));
        if(distance<=a.range||session.seat?.o===o||session.carry===o)list.push({o,a,distance});
      }
    }
    return list.sort((a,b)=>a.distance-b.distance||a.a.label.localeCompare(b.a.label));
  }
  function showHUD(){
    if(rehearsing)return;
    session.lastHUD=session.time;
    const options=context();
    if(session.candidate>=options.length)session.candidate=0;
    onHUD({...session,options});
  }
  function canShift(o,p,others=boxes([o.id])){
    const g=entry(o.id).group,previous=clonePose(g);
    apply(g,p);
    const box=colliderBox(o,g);
    const blocked=o.collider!=='none'&&(!fit(session.feet,[{box}])||
      others.some(row=>overlap(box,row.box)));
    if(blocked)apply(g,previous);
    return !blocked;
  }
  function articulated(o,a,f=null){
    const g=entry(o.id).group,from=clonePose(g),closed=normalPose(o);
    const active=!!session.flags.get(a.id);
    const axis=vector(directions[a.axis]).applyQuaternion(closed.quaternion);
    const pivot=localAnchor(o,a).multiplyScalar(g.scale.x).applyQuaternion(closed.quaternion).add(closed.position);
    const start=active?1:0,end=1-start;
    const samples=Math.max(1,Math.ceil((f?Math.abs(f.progress-f.last):1)*Math.abs(a.amount)/(a.kind==='hinge'?5:.06)));
    if(samples>180)throw Error('Course trop grande pour l’atelier.');
    const obstacles=boxes([o.id]);
    for(let i=1;i<=samples;i++){
      const progress=start+(end-start)*(f?f.last+(f.progress-f.last)*i/samples:i/samples),p={position:closed.position.clone(),quaternion:closed.quaternion.clone()};
      if(a.kind==='hinge'){
        const turn=new T.Quaternion().setFromAxisAngle(axis,T.MathUtils.degToRad(a.amount)*progress);
        p.position.sub(pivot).applyQuaternion(turn).add(pivot);p.quaternion.premultiply(turn);
      }else p.position.addScaledVector(axis,a.amount*progress);
      if(!canShift(o,p,obstacles)){apply(g,from);throw Error('Course bloquée par un collider.');}
    }
    if(f){f.last=f.progress;return}
    session.flags.set(a.id,!active);
    return !active?'Ouvert':'Fermé';
  }
  function drop(){
    const o=session.carry;if(!o)throw Error('Mains libres.');
    const g=entry(o.id).group;
    const before=clonePose(g);
    const feet=session.feet;
    const ahead=new T.Vector3(0,0,session.radius+.7).applyAxisAngle(new T.Vector3(0,1,0),session.yaw).add(feet);
    const currentBox=colliderBox(o,g);
    const bottomOffset=g.position.y-currentBox.min.y;
    ahead.y=supportTop(ahead,.19,boxes(),feet.y+.35)+bottomOffset;
    if(!canShift(o,{position:ahead,quaternion:before.quaternion}))throw Error('Aucun espace libre pour déposer ici.');
    session.carry=null;
    return 'Déposé';
  }
  function leaveSeat(){
    if(session.belt)throw Error('Détachez d’abord la ceinture.');
    const o=session.seat.o,g=entry(o.id).group;
    const enclosure=colliderBox(o,g);
    const middle=enclosure.getCenter(new T.Vector3()),extent=enclosure.getSize(new T.Vector3());
    for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const feet=middle.clone().add(new T.Vector3(x*(extent.x/2+session.radius+.12),0,z*(extent.z/2+session.radius+.12)));
      feet.y=supportTop(feet,session.radius,boxes(),session.feet.y+.24);
      if(fit(feet,boxes())){
        if(!rehearsing)session.native?.corpus?.motion?.posture(false)
        session.seat=null;moveActor(feet);animate(session.actor,'idle',true);return 'Debout';
      }
    }
    throw Error('Aucune sortie libre.');
  }
  function execute(o,a,linked=false){
    const result=perform(o,a,linked)
    if(!rehearsing){
      if(['hinge','slide','toggle','toggleTarget','push','pull'].includes(a.kind)){
        const handle=o.anchors.find(x=>x.kind===(a.kind==='hinge'?'grasp':a.anchor))
        if(handle)session.reach={o,a:handle,until:session.time+.7}
      }
      onSuccess?.(o,a)
    }
    return result
  }
  function perform(o,a,linked=false){
    const g=entry(o.id).group;
    const seat=['sit','lie','board'].includes(a.kind)
    const clips=entry(seat?session.actor.id:o.id).clips
    if(a.clip&&clips&&!clips.some(c=>c.name===a.clip)&&!clips[Number(a.clip)])throw Error('Clip absent • '+a.clip)
    switch(a.kind){
      case 'hinge':case 'slide':return articulated(o,a);
      case 'sit':case 'lie':case 'board':{
        if(session.seat?.o===o)return leaveSeat();
        if(session.carry)throw Error('Déposez d’abord l’objet porté.');
        const offset=T.MathUtils.degToRad(o.anchors.find(x=>x.kind===a.anchor)?.yaw||0)
        const feet=anchor(o,a),yaw=g.rotation.y+offset;
        if(!fit(feet,boxes([o.id])))throw Error('Poste bloqué par un autre objet.');
        if(!rehearsing)session.native?.corpus?.motion?.posture(true)
        session.seat={o,kind:a.kind,local:localAnchor(o,a),yaw,offset};
        moveActor(feet,yaw);
        const clip=a.clip||(session.native&&a.kind!=='lie'&&clips?.find(c=>c.name==='Sitting_Idle_Loop')?.name)
        if(clip){
          animate(session.actor,clip,false,!a.clip)
          session.seat.pelvis=session.native?.pelvis
        }else if(session.native?.corpus&&a.kind==='lie')animate(session.actor,'idle',true)
        else animate(session.actor,'')
        return clip?'Poste occupé · animation lancée':session.native?.corpus&&a.kind==='lie'?'Couchage procédural':'Poste occupé · repère seul';
      }
      case 'belt':
        if(session.seat?.o!==o||session.seat.kind!=='board')throw Error('Montez d’abord dans le véhicule.');
        session.belt=!session.belt;return session.belt?'Ceinture attachée':'Ceinture détachée';
      case 'grab':
        if(session.carry===o)return drop();
        if(session.carry)throw Error('Vous portez déjà un objet.');
        session.carry=o;return 'Pris';
      case 'push':case 'pull':{
        const dist=a.amount*(a.kind==='pull'?-1:1);
        const d=g.position.clone().sub(session.feet).setY(0);
        if(d.lengthSq()<1e-8)d.set(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),session.yaw);
        d.normalize();
        const from=clonePose(g),steps=Math.min(100,Math.max(1,Math.ceil(Math.abs(dist)/.045)));
        if(Math.abs(dist)>4.5)throw Error('Déplacement limité à 4,5 m.');
        const obstacles=boxes([o.id]);
        for(let i=1;i<=steps;i++){
          if(!canShift(o,{position:from.position.clone().addScaledVector(d,dist*i/steps),quaternion:from.quaternion},obstacles)){
            apply(g,from);throw Error('Déplacement bloqué.');
          }
        }
        return 'Objet déplacé';
      }
      case 'climb':{
        const top=colliderBox(o,g).max.y,feet=anchor(o,a);feet.y=top;
        if(top-session.feet.y>Math.max(.24,a.amount)||!fit(feet,boxes()))throw Error('Appui hors de portée ou obstrué.');
        moveActor(feet);session.velocityY=0;return 'Appui atteint';
      }
      case 'toggle':
        session.flags.set(a.id,!session.flags.get(a.id));
        if(a.clip&&session.flags.get(a.id))animate(o,a.clip);
        else if(a.clip)animate(o,'');
        return session.flags.get(a.id)?'Activé':'Désactivé';
      case 'toggleTarget':{
        if(linked)throw Error('Commande en chaîne interdite.');
        const target=objects().find(item=>item.id===a.target);
        const action=target?.interactions?.find(item=>['hinge','slide','toggle','animate'].includes(item.kind));
        if(!action)throw Error('Reliez une cible portant une action d’ouverture, d’activation ou d’animation.');
        return target.name+' · '+execute(target,action,true);
      }
      case 'animate':
        if(!a.clip)throw Error('Choisissez un clip.');
        animate(o,a.clip);return 'Animation lancée';
      case 'collect':
        if(session.hidden.has(o.id))throw Error('Déjà collecté.');
        adjustInventory(session.inventory,a.item,a.amount);session.hidden.add(o.id);visibility(o,false);return '+'+a.amount+' '+a.item;
      case 'use':
        if(!adjustInventory(session.inventory,a.item,-a.amount))throw Error('Inventaire insuffisant : '+a.item);
        return 'Utilisé : '+a.amount+' '+a.item;
      case 'water':
        session.water=!session.water;return session.water?'Déplacement en eau · aperçu':'Hors de l’eau';
      case 'origin':{
        const native=ORIGINS_ACTIONS[a.origin];
        throw Error(native?native.label+' : repère accessible, exécution à vérifier dans Origins.':'Associez une action du catalogue Origins.');
      }
      case 'inspect':return o.name+' · '+o.size.map(x=>(x*o.scale).toFixed(2)).join(' × ')+' m';
      default:throw Error('Interaction indisponible.');
    }
  }
  function useTool(transfer=false,fill=false){
    if(!session||session.flow||suspended)return
    try{
      session.flow=startTool(session,entry,transfer,fill)
      session.native.runtime.reset()
      showHUD()
    }catch(error){log(false,error.message);showHUD()}
  }
  function trigger(id=null){
    if(suspended)return;
    if(!session)return;
    if(session.flow||session.native?.corpus?.motion?.blending)return
    const choices=context();
    const picked=id===null?choices[session.candidate]:choices.find(({a})=>a.id===id);
    try{
      if(!picked)throw Error('Aucune interaction à portée.');
      const {o,a}=picked
      if(!rehearsing&&session.native?.corpus?.motion&&['grab','hinge','slide'].includes(a.kind)){
        const flow=beginFlow(session,o,a,entry,objects())
        if(flow.drop){
          const ok=canShift(o,flow.goal)
          apply(entry(o.id).group,flow.initial)
          if(!ok)throw Error('Dépose obstruée.')
        }
        session.native.runtime.reset()
        session.blockedBy=null;session.grip=null;session.lastTool=null;session.flow=flow;flow.last=0;showHUD();return
      }
      log(true,picked.o.name+' · '+execute(picked.o,picked.a));
    }catch(error){log(false,error.message);}
    showHUD();
  }
  function keyboard(event,down){
    if(suspended){if(down&&event.code==='Escape'&&!document.querySelector('dialog[open]'))stop();return}
    if(!session)return;
    const field=event.target?.closest?.('input,select,textarea,[contenteditable=true]');
    if(down&&field&&event.code!=='Escape')return;
    if(KEY[event.code]){
      event.preventDefault();
      if(down)keys.add(KEY[event.code]);else keys.delete(KEY[event.code]);
      return;
    }
    if(!down||event.repeat)return;
    switch(event.code){
      case 'Escape':stop();break;
      case 'KeyB':useTool(false,true);break;
      case 'KeyU':useTool();break;
      case 'KeyH':useTool(true);break;
      case 'KeyP':pauseGesture();break;
      case 'KeyX':undoGesture();break;
      case 'KeyE':trigger();break;
      case 'KeyF':session.firstPerson=!session.firstPerson;showHUD();break;
      case 'KeyR':
        if(session.carry){if(session.native?.corpus?.motion){trigger(session.carry.interactions.find(x=>x.kind==='grab')?.id);break}try{log(true,drop());}catch(e){log(false,e.message);}showHUD();}break;
      case 'Space':
        event.preventDefault();if(!session.flow&&!session.seat&&(session.grounded||session.water)){session.velocityY=session.water?1.8:4.15;session.grounded=false;}break;
      case 'Tab':
        if(field||event.target?.closest?.('button,a'))return;
        event.preventDefault();session.candidate=(session.candidate+1)%Math.max(1,context().length);showHUD();break;
      default:return;
    }
  }
  window.addEventListener('keydown',e=>keyboard(e,true));
  window.addEventListener('keyup',e=>keyboard(e,false));
  window.addEventListener('blur',()=>{keys.clear();touch.clear();});
  function pauseGesture(){
    if(!suspended&&session?.flow)session.flow.frozen=!session.flow.frozen
  }
  function undoGesture(){
    if(!suspended&&reverseFlow(session)&&!session.flow)log(false,'Approche annulée')
  }
  function tick(dt){
    if(suspended||session?.flow?.frozen)return;
    if(!session)return;
    tickSite(session,dt)
    session.time+=dt;session.dt=dt;
    const prev=session.feet.clone(),f=Number(held('up'))-Number(held('down')),r=Number(held('right'))-Number(held('left'));
    const obstacles=boxes();session.obstacles=obstacles
    let motion='idle';
    if(session.flow){
      const yaw=session.yaw
      try{
        if(!session.velocityY)session.grounded=true
        const speed=advanceFlow(session,dt,moveActor,f=>articulated(f.o,f.a,f))
        camera.position.sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),session.yaw-yaw).add(controls.target)
        session.native.motion={speed,backward:false}
        session.walk=speed>.01?'walk':'idle';animate(session.actor,session.walk,true)
      }catch(e){cancelFlow(e)}
    }else if(session.seat?.kind==='board'){
      const {o,local}=session.seat,g=entry(o.id).group,prior=clonePose(g);
      if(f){
        g.rotateY(-r*f*dt*1.6);
        g.position.addScaledVector(new T.Vector3(0,0,1).applyQuaternion(g.quaternion),f*dt*(held('run')?7:4));
        const box=colliderBox(o,g);
        if(obstacles.some(other=>other.id!==o.id&&overlap(box,other.box)))apply(g,prior);
      }
      moveActor(g.localToWorld(local.clone()),g.rotation.y+session.seat.offset);
    }else if(!session.seat){
      if(session.native&&!session.water){
        const result=session.native.runtime.move(session.feet,session.yaw,dt,{turnAxis:-r,moveAxis:f,run:held('run')},(x,z)=>
         walkStep(session.feet,new T.Vector3(x,0,z),session.radius,session.height,obstacles,session.grounded?.24:.01))
        session.detour=null
        if(!skirt(session,entry,result,carryAdmission)){
          session.native.runtime.reset()
          Object.assign(result,{next:session.feet.clone(),heading:session.yaw,speed:0,motion:'idle'})
        }
        camera.position.sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),result.heading-session.yaw).add(controls.target)
        moveActor(result.next,result.heading)
        motion=result.motion
        session.native.motion=result
      }else{
      const forward=new T.Vector3();camera.getWorldDirection(forward);forward.y=0;
      if(forward.lengthSq()<1e-6)forward.set(0,0,-1);
      forward.normalize();
      const direction=forward.clone().multiplyScalar(f).addScaledVector(new T.Vector3(-forward.z,0,forward.x),r);
      if(direction.lengthSq()>0){
        direction.normalize();
        const speed=session.water?1.25:held('run')?4.7:2.55,delta=direction.clone().multiplyScalar(speed*dt);
        const next=walkStep(session.feet,delta,session.radius,session.height,obstacles,session.grounded?.24:.01);
        moveActor(next,Math.atan2(direction.x,direction.z));
        if(prev.distanceToSquared(next)>1e-8)motion=session.water?'swim':held('run')?'run':'walk';
      }
      }
      const ground=supportTop(session.feet,session.radius,obstacles,session.feet.y+.012);
      session.velocityY=Math.max(-18,session.velocityY-dt*(session.water?2:9.81));
      const next=session.feet.clone();
      next.y=Math.max(ground,next.y+session.velocityY*dt);
      session.grounded=next.y<=ground+.001;
      const distanceY=next.y-session.feet.y;
      const steps=Math.max(1,Math.ceil(Math.abs(distanceY)/.045));
      const from=session.feet.clone();
      for(let i=1;i<=steps;i++){
        const sample=from.clone();sample.y+=distanceY*i/steps;
        if(!fit(sample,obstacles)){session.velocityY=0;session.grounded=false;break;}
        moveActor(sample);
      }
      if(session.grounded)session.velocityY=0;
      if(!session.grounded&&(session.native||motion==='idle'))motion='jump';
      if(session.walk!==motion||session.native){session.walk=motion;animate(session.actor,motion,true);}
    }
    if(session.carry){
      const g=entry(session.carry.id).group;
      if(!session.native?.hand)g.position.copy(session.feet).add(new T.Vector3(.26,session.height*.57,session.radius+.32).applyAxisAngle(new T.Vector3(0,1,0),session.yaw));
      g.updateMatrixWorld(true);
    }
    const target=session.feet.clone().add(new T.Vector3(0,session.height*(session.firstPerson?.91:.72),0));
    if(session.firstPerson){
      const offset=camera.position.clone().sub(controls.target).normalize().multiplyScalar(.12);
      camera.position.copy(target).add(offset);
      entry(session.actor.id).mesh.visible=false;
    }else{
      const offset=camera.position.clone().sub(controls.target);
      if(offset.length()<.75){if(session.native)offset.set(0,1.15,-3.3).applyAxisAngle(new T.Vector3(0,1,0),session.yaw);else offset.set(1.7,1.05,3);}
      camera.position.copy(target).add(offset);
      entry(session.actor.id).mesh.visible=true;
    }
    controls.target.copy(target);controls.update();
    if(session.time-session.lastHUD>.12)showHUD();
  }
  // The host calls this after AnimationMixer.update, before rendering.
  function cancelFlow(error){
    const f=session.flow
    if(f){apply(entry(f.o.id).group,f.initial);session.carry=f.drop||f.tool?f.o:null;session.flow=null}
    log(false,error.message);showHUD()
  }
  function syncHand(){
    if(suspended||session?.flow?.frozen)return
    if(session?.native?.corpus){
      try{
        applyContacts(session,entry)
        const done=progressFlow(session)
        if(done){
          if(done.tool){
            session.grip=null;session.loadPose=null
            session.lastTool={phase:done.phase,error:done.error,floor:done.floor,impact:done.error?null:done.impact,...done.receipt,receiver:done.receiver,id:done.o.id}
          }
          if(!done.error)onSuccess?.(done.o,done.tool?{kind:done.phase,label:done.phase}:done.a)
          log(!done.error,done.o.name+' · '+(done.error||(done.drop?'Déposé':done.a.label)))
          showHUD()
        }
      }catch(e){if(!session.flow)throw e;cancelFlow(e)}
      return
    }
    const seat=session?.seat
    if(seat?.pelvis){
      const target=entry(seat.o.id).group.localToWorld(seat.local.clone())
      const g=entry(session.actor.id).group
      g.position.add(target.sub(seat.pelvis.getWorldPosition(new T.Vector3())))
      g.updateMatrixWorld(true)
    }
    if(!session?.carry||!session.native?.hand)return
    const o=session.carry,g=entry(o.id).group
    const anchor=localAnchor(o,{anchor:'grasp'}).multiplyScalar(g.scale.x).applyQuaternion(g.quaternion)
    const {hand,palm}=session.native
    if(palm)hand.localToWorld(g.position.copy(palm))
    else hand.getWorldPosition(g.position)
    g.position.sub(anchor)
    g.updateMatrixWorld(true)
  }
  function suspend(value){
    suspended=value;keys.clear();touch.clear()
  }
  function edit(o,transform){
    if(!session||session.flow||!suspended||o.actor||session.seat||session.carry||session.hidden.has(o.id)||session.flags.size)throw Error('Libérer le poste et les objets, puis réinitialiser les articulations.')
    const g=entry(o.id).group,previous=clonePose(g),scale=g.scale.clone()
    try{
      transform(g)
      if(!canShift(o,clonePose(g)))throw Error('Volume occupé par le personnage ou un autre objet.')
      session.initial.get(o.id).pose=clonePose(g)
    }catch(error){g.scale.copy(scale);apply(g,previous);throw error}
  }
  function rehearse(actor){
    if(session)throw Error('Quitter la session active.')
    const rows=[]
    rehearsing=true
    try{
      for(const o of objects())for(const a of o.interactions??[]){
        if(o===actor)continue
        start(actor)
        try{
          const reachable=context().some(x=>x.a===a)
          if(reachable)trigger(a.id)
          const result=session.log.at(-1)
          rows.push({object:o.id,action:a.id,label:o.name+' • '+a.label,reachable,success:reachable&&result.success,message:reachable?result.message:'Hors portée ou prérequis absent'})
        }finally{stop()}
      }
    }finally{rehearsing=false;stop()}
    return rows
  }
  return {state,start,stop,tick,trigger,syncHand,context,suspend,edit,rehearse,useTool,pauseGesture,undoGesture,paused:()=>suspended||!!session?.flow?.frozen, touch:(key,on)=>on?touch.add(key):touch.delete(key),firstPerson:()=>{
    if(session){session.firstPerson=!session.firstPerson;showHUD();}
  }};
}
