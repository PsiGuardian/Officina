import {trace10,effector,surfaceGap,fitDepth,isRound} from './geometria10.mjs'
import {study,refine,marker9,kneePole,trace9} from './perfectio.mjs'
import {observatory} from './observer9.mjs'
import {profiles,profile} from './profils.mjs'
import {plan,codes,referenceMotion,segmentAt,markers} from './fluiditas.mjs'
import {checkPose} from './rigueur.mjs'
import {motion,combos,duration} from './motus.mjs'
import {studio,ids,install,sync,dispose} from './incarnatio.mjs'
import {detect,grip,obstacle,spring} from './contactus.mjs'
import {platform,transfer,recovery} from './equilibrium.mjs'
import * as T from 'three'
const [rig,F]=window.bioData,$=id=>document.getElementById(id),V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),Y=V(0,1,0),pos=b=>b.getWorldPosition(V()),deg=180/Math.PI
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,50),renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true})
scene.add(new T.GridHelper(6,30,0x598391,0x284152),new T.HemisphereLight(0xffffff,0x999999,2))
const light=new T.DirectionalLight(0xffffff,2);light.position.set(1,3,2);scene.add(light)
function actor(color){
 let root=new T.Group(),bones=rig.map(([n,p,t,q,s])=>{let b=new T.Bone();b.name=n;if(t)b.position.fromArray(t);if(q)b.quaternion.fromArray(q);if(s)b.scale.fromArray(s);return b})
 bones.forEach((b,i)=>(bones[rig[i][1]]||root).add(b))
 let D=Object.fromEntries(bones.map(b=>[b.name,b])),rest=bones.map(b=>pos(b)),q=bones.map(b=>b.quaternion.clone())
 let lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color,depthTest:false})),dot=new T.Mesh(new T.SphereGeometry(.036),new T.MeshBasicMaterial({color}))
 lines.frustumCulled=false;lines.renderOrder=3;scene.add(root,lines,dot)
 return {root,bones,D,rest,q,lines,dot,R:n=>rest[bones.indexOf(D[n])].clone()}
}
const A=actor(0x74ecd0),B=actor(0xffbf65)
B.root.rotation.y=Math.PI
for(const actor of [A,B]){
 const length=(x,y)=>actor.R(x).distanceTo(actor.R(y))
 actor.base={arm:length('upperarm_r','lowerarm_r')+length('lowerarm_r','hand_r'),leg:length('thigh_r','calf_r')+length('calf_r','foot_r'),width:length('upperarm_l','upperarm_r')}
 actor.shape={...actor.base,torso:1,limb:1,lower:1}
}
const radius=(a,i,r)=>r*(i<2?a.shape.torso:(i-2)%5<2?a.shape.limb:a.shape.lower)

const masses=[['pelvis','spine_05',.49,.145],['spine_05','head',.09,.105]]
for(let s of ['_l','_r'])for(let [x,y,m,r] of [['upperarm','lowerarm',.03,.044],['lowerarm','hand',.02,.04],['thigh','calf',.10,.073],['calf','foot',.05,.052],['foot','toe2-1',.01,.04]])masses.push([x+s,y+s,m,r])
function aim(b,child,target){
 const o=pos(b),u=pos(child).sub(o).normalize(),v=target.clone().sub(o).normalize(),p=b.parent.getWorldQuaternion(Q())
 b.quaternion.premultiply(p.clone().invert().multiply(Q().setFromUnitVectors(u,v)).multiply(p)).normalize()
}
function solve(a,s,arm,target,hook=0,ix=null){
 const [x,y,z]=(arm?['upperarm','lowerarm','hand']:['thigh','calf','foot']).map(n=>a.D[n+s])
 const o=pos(x),l=o.distanceTo(pos(y)),r=pos(y).distanceTo(pos(z)),d=target.clone().sub(o),len=d.length(),v=d.normalize()
 const min=arm?8:3,max=arm?145:139,reach=angle=>Math.sqrt(l*l+r*r+2*l*r*Math.cos(angle/deg))
 const h=T.MathUtils.clamp(len,reach(max),reach(min)),k=(l*l-r*r+h*h)/(2*h)
 let pole=(arm?V(s=='_r'?-.6:.6,-1,-.38):V(s=='_r'?-.18:.18,.14,1)).applyQuaternion(a.root.quaternion)
 if(ix&&!arm){
  if(ix.g.arm||ix.g.side!==s[1]){
   // Le genou d'appui accompagne la rotation de l'avant-pied.
   pole.applyAxisAngle(Y,ix.pivot*(ix.g.arm?.25:.63))
  }else pole=ix.pole10?.clone()||kneePole(v,s==='_r'?-1:1,ix,V)
 }
 if(ix&&arm){
  const sign=s==='_r'?-1:1
  // Coudes plus proches des côtes au repos. Sur un crochet, le coude
  // rejoint progressivement le plan horizontal de l'épaule.
  pole.set(.31*sign,-1,-.12)
  if(hook){
   const angle=.30+hook*(ix.g.family.startsWith('crochet')?1.69:1.04)
   pole.set(sign*Math.sin(angle),-Math.cos(angle),-.11)
  }
 }else if(hook)pole.lerp(V(s==='_r'?-1:1,-.12,-.14),hook)
 pole.addScaledVector(v,-pole.dot(v)).normalize()
 aim(x,y,o.clone().addScaledVector(v,k).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-k*k))))
 aim(y,z,o.clone().addScaledVector(v,h))
 return [Math.acos(T.MathUtils.clamp((h*h-l*l-r*r)/(2*l*r),-1,1))*deg,pos(z).distanceTo(target)]
}
function pose(a,i,partner=false,iv=true,state=null,ctl=null){
 let [id,n,surf,origin,x,y,u,v]=F[+$('f').value],arm=origin=='épaule',sg=$('side').value=='r'?-1:1
 let t=Math.min(i/16,(32-i)/16),w=t*t*(3-2*t),p=partner?0:w,turn=-sg*p*(arm?.32:.54)
 const ref=ctl?.config?.g
 if(ref){arm=ref.arm;sg=ref.side==='l'?1:-1}
 let m=ref?referenceMotion(i,partner,ctl.config):ctl?.config?motion(i,arm,sg,partner,ctl.config):null
 const ix=!!ref?.spec&&!partner
 if(ix)m=refine(m,i,ctl.config)
 if(m){p=m.strike;turn=m.yaw}
 a.bones.forEach((b,j)=>b.quaternion.copy(a.q[j]))
 a.root.position.set(partner?0:($('balance').checked&&!arm?-sg*.075*p:0),-.035,partner?+$('gap').value/100:0)
 const moved=iv&&!partner&&$('balance').checked, load=moved&&!arm?transfer(t):0
 if(moved){
  a.root.position.x=-sg*load*(.177+.022*w)
  a.root.position.z=.036*load-.043*load*w+.014*p*(arm?1:0)
  a.root.position.y-=.03*load
 }
 if(m){
  const k=a.shape.lower
  a.root.position.set(m.shift*k*(ref||$('balance').checked?1:0),-(m.drop+.032)*k,partner?+$('gap').value/100-m.body-m.drive:m.body*(ref?k:1)+m.drive)
 }
 if(state)a.root.position.z-=state.x
 if(ctl){
  a.root.position.x+=ctl.center||0
  a.root.position.z+=partner?ctl.recoil:0
  if(state?.angle)for(let [n,b] of Object.entries(a.D)){
   if(/^spine_0[2-5]$/.test(n))b.rotateX(.075*spring(i)*state.angle)
  }
 }
 a.D.pelvis.rotateOnAxis(Y.clone().applyQuaternion(a.D.pelvis.getWorldQuaternion(Q()).invert()),turn)
 if(m){
  // Répartir la torsion et garder les yeux vers le partenaire.
  const rotate=(b,axis,value)=>b.rotateOnAxis(axis.applyQuaternion(b.getWorldQuaternion(Q()).invert()),value)
  for(let j=1;j<=5;j++){
   const b=a.D['spine_0'+j]
   rotate(b,Y.clone(),m.shoulder/5)
   rotate(b,V(1,0,0),(partner?-1:1)*(.13+.05*m.gather-.19*m.recoil-(m.lean||0)*.33)/5)
   rotate(b,V(0,0,1),(-sg*(m.style.angle||.22)*m.slip+(arm?0:-sg*.28*p))/5)
  }
  for(const name of ['neck_01','neck_02','neck_03','head']){
   const b=a.D[name]
   rotate(b,Y.clone(),-(turn+m.shoulder)*.24)
   rotate(b,V(1,0,0),(partner?-1:1)*(.055-.105*m.recoil)/4)
  }
 }else{
 for(let j=1;j<=5;j++){
 let b=a.D['spine_0'+j];b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),-sg*p*(arm?.075:(iv?-.066:-.038)))
 }
 if(load){
  for(let j=1;j<=5;j++){
   let b=a.D['spine_0'+j],inv=b.getWorldQuaternion(Q()).invert()
   b.rotateOnAxis(V(1,0,0).applyQuaternion(inv),-.042*load*w)
  }
 }
 }
 let stats=[]
 for(let side of [-1,1]){
 let s=side<0?'_r':'_l',active=!partner&&side===sg
 for(let [name,k] of [['clavicle',.1],['shoulder01',.07]]){
 let b=a.D[name+s];b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),active?-side*k*p:0)
 if(ix&&arm&&active)b.rotateOnAxis(V(0,0,1).applyQuaternion(b.getWorldQuaternion(Q()).invert()),side*k*1.98*m.pole)
 }
 for(let isArm of [true,false]){
 let end=(isArm?'hand':'foot')+s,base=(isArm?'upperarm':'thigh')+s
 let anchor=a.R(end).applyQuaternion(a.root.quaternion).add(V(0,0,partner?+$("gap").value/100:0))
 if(state&&!isArm&&side!==sg){anchor.z-=state.foot;anchor.y+=state.lift}
 let start=isArm?pos(a.D[base]).add(V(side*.013,.025,.27).applyQuaternion(a.root.quaternion)):anchor
 let target=start.clone()
 let pivot=0
 if(m){
  const dir=partner?-1:1,scale=a.shape.limb
  if(isArm){
   const head=pos(a.D.head)
   if(ref){
    const forward=side===m.lead
    const retreat=(m.carrySide===side?.062*m.carry:0)
    target.copy(head).add(V(dir*side*(ix?.127:.108)*scale,(forward?-.022:0)-m.style.chin*scale-(ix?.043:0),
      dir*((forward?m.style.leadHand:m.style.rearHand)+retreat)*scale))
    if(ix){
     // La main en garde reste devant l'épaule, même en forte rotation.
     // Construire le dégagement minimal avec les deux longueurs du côté.
     const upper=pos(a.D[base]),elbow=a.R('lowerarm'+s)
     const u=a.R(base).distanceTo(elbow),v=a.R(end).distanceTo(elbow)
     const min2=u*u+v*v+2*u*v*Math.cos(137/deg)
     const z=Math.sqrt(Math.max(.004,min2-(target.x-upper.x)**2-(target.y-upper.y)**2))
     target.z=Math.max(target.z,upper.z+z)
    }
   }else target.copy(head).add(V(dir*side*.108*scale,(side>0?-.022:0)-m.style.chin*scale,dir*(m.style.hand+(side>0?.065:0))*scale))
  }else{
   const foot=m.foot(side)
   pivot=(active&&!arm?0:m.pivot*(arm?(active?1:.24):1))
   target.set(dir*(ref?foot.x:side*m.style.width)*a.shape.lower,anchor.y-.032*a.shape.lower+foot.lift,(partner?+$('gap').value/100:0)+dir*foot.z*a.shape.lower)
   const ball=a.R('toe2-1'+s).sub(a.R(end)).applyQuaternion(a.root.quaternion)
   target.add(ball).sub(ball.clone().applyAxisAngle(Y,pivot))
  }
  if(ref&&active&&arm===isArm){
   const o=pos(a.D[base]),joint=a.R((arm?'lowerarm':'calf')+s)
   const L=ix?a.R(base).distanceTo(joint)+joint.distanceTo(a.R(end)):arm?a.shape.arm:a.shape.leg
   const family=ref.family,hook=family.startsWith('crochet'),upper=family==='remontant'
   const short=hook||upper
   const level=family==='bas'?(ix?'thigh'+(side>0?'_r':'_l'):'thigh_l'):arm&&!/corps|bas/.test(family)?'head':'spine_03'
   const refActor=$('duo').checked?B:A
   const knee=$('duo').checked?ctl.config.B.knee:m.style.knee
   const height=refActor.R(level).y-(knee+.032)*refActor.shape.lower+(family==='bas'?-.23:0)
   const range=L*ref.reach
   const aimLevel=ix&&arm?(level==='head'?(upper?-.089:hook?-.079:-.082):.087):0
   const dy=T.MathUtils.clamp(height+aimLevel-o.y,-.73*range,.75*range)
   const dx=T.MathUtils.clamp(-o.x+(ix?side*ref.spec.lane:short?side*.066:0),-.43*range,.43*range)
   const destination=o.clone().add(V(dx,dy,Math.sqrt(Math.max(.001,range*range-dx*dx-dy*dy))))
   if(ix){
    if(ref.geometry10)trace10(target,o,destination,m,side,arm?scale:a.shape.lower,a.R(base).distanceTo(joint),joint.distanceTo(a.R(end)),V)
    else trace9(target,o,destination,m,side,arm?scale:a.shape.lower,a.R(base).distanceTo(joint),joint.distanceTo(a.R(end)))
   }
   else{
   const arc=Math.sin(Math.PI*p)
   target.lerp(destination,p)
   if(arm){
    target.x+=side*arc*(hook?.14:upper?.036:.009)*scale
    target.y+=arc*(upper?-.137:hook?.018:-.009)*scale
   }else{
    const round=family==='circulaire'||family==='bas'
    target.x+=side*arc*(ref.code==='F030'?-.104:round?.22:family==='latéral'?.105:.043)*scale
    target.y+=arc*(round?.16:.26)*scale
    target.z-=arc*(round?0:.078)*scale
   }}
  }else if(active&&arm===isArm){
   const o=pos(a.D[base]),L=arm?a.shape.arm:a.shape.leg
   const high=/haut|high|hache/i.test(n),low=/bas|low|calf|balay/i.test(n)
   const targetBone=arm?(/corps/i.test(n)?'spine_03':'head'):high?'head':low?'thigh_l':'spine_03'
   const height=($('duo').checked?B.R(targetBone).y-B.shape.lower*m.style.knee:A.R(targetBone).y-m.drop)
   const reach=L*(['coude','genou'].includes(surf)?.54:.97)
   const dy=T.MathUtils.clamp(height-o.y+(arm?.025:0),-.76*reach,.83*reach)
   const dx=T.MathUtils.clamp(-o.x,-.42*reach,.42*reach)
   const dest=o.clone().add(V(dx,dy,Math.sqrt(Math.max(.01,reach*reach-dy*dy-dx*dx))))
   const hook=/crochet|hook|overhand/i.test(n)
   const arc=Math.sin(Math.PI*p)
   target.lerp(dest,p)
   target.x+=side*arc*(arm?(hook?.24:.019):.32*Math.max(.2,Math.abs(x)*2))*scale
   target.y+=arc*(arm?(/uppercut/i.test(n)?-.18:hook?.07:-.022):.24)*scale
   if(!arm)target.z+=.14*arc
  }
 }else if(active&&arm===isArm){
 let L=a.R(base).distanceTo(a.R(end)),O=pos(a.D[base])
 let high=/haut|High|hache/i.test(n),low=/bas|Low|calf|balay/i.test(n)
 let dest=O.add(V(-side*.10,arm?(/corps/.test(n)?-.18:.015):high?.54:low?-.52:.16,1).normalize().multiplyScalar(L*(['coude','genou'].includes(surf)?.49:.95)))
 const phase=load?T.MathUtils.clamp((t-.25)/.75,0,1):t
 let k=phase*phase*(3-2*phase)
 target.lerp(dest,k).addScaledVector(V(side*((1-k)*x+k*u),(1-k)*y+k*v,0),3*k*(1-k)*L)
 }
 if(!m&&load&&active&&!isArm)target.y+=.03*load*w
 if(ctl){
  if(partner&&isArm)target.z+=ctl.guard[side<0?0:1]
  if(active&&arm===isArm){
   target.z-=ctl.back
   target.x+=ctl.tangent
  }
  if(active&&isArm&&ctl.lock){
   target.lerp(ctl.lock,Math.min(1,p*2)*ctl.weight)
   for(let finger of ['thumb','index','middle','ring','pinky'])for(let k=1;k<=3;k++){
    const bone=a.D[finger+'_0'+k+s]
    if(bone)bone.rotateX((finger==="thumb"?.4:-.85)*ctl.curl*p*ctl.weight)
   }
  }
 }
 if(isArm&&ctl&&!(active&&ctl.lock)&&(ref||$('hold').value==='free')){
  // Garde fermée. La flexion des phalanges suit les axes locaux HUMANUM.
  for(const finger of ['index','middle','ring','pinky'])for(let k=1;k<=3;k++)
   a.D[finger+'_0'+k+s].rotateX(-[0,1.18,1.45,.92][k]*(ix?1:!m?1:.88+.12*p))
  const thumb=k=>a.D['thumb_0'+k+s]
  aim(thumb(1),thumb(2),pos(a.D['index_02'+s]))
  aim(thumb(2),thumb(3),pos(a.D['middle_02'+s]))
 }
 const opening=ix&&active&&arm&&isArm?ref.spec.open*m.pole:
  ref&&active&&isArm&&ref.family.startsWith('crochet')?p:0
 stats.push(...solve(a,s,isArm,target,opening,ix?m:null))
 if(m&&isArm){
  const direction=pos(a.D[end]).sub(pos(a.D['lowerarm'+s])).normalize()
  aim(a.D[end],a.D['middle_01'+s],pos(a.D[end]).add(direction))
  if(ix&&arm&&active&&['direct','corps'].includes(ref.family)){
   // Pronation progressive autour de l'axe de l'avant-bras.
   const axis=direction.clone().applyQuaternion(a.D[end].getWorldQuaternion(Q()).invert())
   a.D[end].rotateOnAxis(axis,side*1.10*p)
  }
 }
 if(!isArm)a.D[end].quaternion.premultiply(a.D[end].parent.getWorldQuaternion(Q()).invert().multiply(a.root.quaternion).multiply(a.D[end].parent.userData.bind))
 if(m&&!isArm){
  const b=a.D[end]
  b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),pivot)
  if(active&&!arm){
   if(ref){
    const lateral=ref.family==='latéral',front=ref.family==='frontal'
    // Le talon précède les orteils pour les poussées, le cou-de-pied prolonge le tibia pour les circulaires.
    const tip=a.D['toe2-1'+s],dir=pos(tip).sub(pos(b)).normalize()
    const out=ref.geometry10&&isRound(ref)?pos(b).sub(pos(a.D['calf'+s])).normalize():lateral?V(-side*.65,.75,.03):front?V(0,.965,.26):V(side*.13,-.41,.90)
    aim(b,tip,pos(b).add(dir.lerp(out,p)))
   }else b.rotateX(.55*p)
  }
 }else if(load&&!m&&!active&&!isArm){
  let b=a.D[end]
  b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),sg*.42*load*w)
 }
 }
 }
 if(state?.angle){
  let pelvis=a.D.pelvis
  pelvis.rotateOnWorldAxis(V(1,0,0),-state.angle)
  a.root.position.y-=.75*(1-Math.cos(state.angle))
  a.root.updateWorldMatrix(true,false);a.D.pelvis.updateMatrixWorld(true)
  a.root.position.y-=Math.min(0,...a.bones.map(b=>b.matrixWorld.elements[13]-.04))
 }
 a.root.updateWorldMatrix(true,false);a.D.pelvis.updateMatrixWorld(true)
 let pts=a.bones.map(b=>V().setFromMatrixPosition(b.matrixWorld)),C=V()
 let seg=masses.map(([x,y,m,r],index)=>{let l=V().setFromMatrixPosition(a.D[x].matrixWorld),h=V().setFromMatrixPosition(a.D[y].matrixWorld);C.addScaledVector(l,m/2).addScaledVector(h,m/2);return [l,h,radius(a,index,r)]})
 return {pts,C,seg,stats,scale:a.shape.limb}
}
for(let a of [A,B])for(let s of ['_l','_r']){
 let b=a.D['foot'+s].parent;b.userData.bind=a===A?b.getWorldQuaternion(Q()):B.root.quaternion.clone().invert().multiply(b.getWorldQuaternion(Q()))
}
function contacts(a,b){
 let out=[]
 a.seg.forEach(([p,q,r],i)=>b.seg.forEach(([s,t,h],j)=>{
 if(Math.min(p.z,q.z)>Math.max(s.z,t.z)+r+h||Math.max(p.z,q.z)<Math.min(s.z,t.z)-r-h||Math.min(p.y,q.y)>Math.max(s.y,t.y)+r+h||Math.max(p.y,q.y)<Math.min(s.y,t.y)-r-h)return
 const u=q.clone().sub(p),v=t.clone().sub(s),d=p.clone().sub(s),l=u.dot(u),m=v.dot(v),n=u.dot(v),o=u.dot(d),k=v.dot(d),clip=x=>Math.max(0,Math.min(1,x))
 const y=clip((n*clip((n*k-m*o)/Math.max(1e-12,l*m-n*n))+k)/m),x=clip((n*y-o)/l)
 const X=p.clone().addScaledVector(u,x),Z=s.clone().addScaledVector(v,y),depth=r+h-X.distanceTo(Z)
 if(depth>0)out.push([i,j,depth,X.lerp(Z,.5)])
 }))
 return out
}
function support(a){
 let pts=a.seg.filter((_,i)=>[6,11].includes(i)).flatMap(([x,y])=>[x,y]).filter(p=>p.y<.14)
 let d=Infinity
 for(let x of pts)for(let y of pts){
 let u=y.clone().sub(x).setY(0),v=a.C.clone().sub(x).setY(0)
 d=Math.min(d,v.clone().addScaledVector(u,-T.MathUtils.clamp(v.dot(u)/Math.max(1e-9,u.lengthSq()),0,1)).length())
 }
 return .065-d
}
let az=1.07,el=.14,ref=null
const hits=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xff6048,size:.074,depthTest:false}));hits.frustumCulled=false;hits.renderOrder=5;scene.add(hits)
function line(a,v){
 a.lines.geometry.dispose();a.lines.geometry=new T.BufferGeometry().setFromPoints(v.pts.flatMap((p,j)=>rig[j][1]<0?[]:[v.pts[rig[j][1]],p]))
 a.dot.position.copy(v.C).setY(.01)
}
function shift(actor,v,z){
 actor.root.position.z+=z
 for(let p of v.pts)p.z+=z
 for(let [p,q] of v.seg){p.z+=z;q.z+=z}
 v.C.z+=z
}
// VIII s'appuie sur le même rig, le même solveur et le même catalogue que VII.
const is10=()=>$('version').value==='10'
const is9=()=>$('version').value==='9'||is10()
const is8=()=>$('version').value==='8'||is9()
let viewer
let rows8=[],epoch=0,config8,offset8=0,queued=null,transition=null
const impacts=new Map()
function invalidate8(){++epoch;impacts.clear();memo.clear()}
function stop(){if(timer)cancelAnimationFrame(timer);timer=null;$('play').textContent='Lecture'}
function reset8(offset=0){
 stop();invalidate8()
 offset8=offset;transition=null;queued=null
 $('pending8').textContent=''
 if(is9()){
  const g={...study($('gesture9').value,$('side9').value),geometry10:is10()}
  rows8=[g]
  config8={A:profile(viewer.styleFor(g.code)),B:profile('S01-03'),leadB:g.lead==='l'?'r':'l',defense:$('defense9').value,hit:0,hitAt:0}
  $('t').max=32;$('t').value=0
  viewer.select(g)
  return
 }
 const A=profile($('styleA').value),B=profile($('styleB').value)
 const single=$('series').value==='single'?{code:$('tech8').value,side:$('side8').value}:null
 $('isolated').hidden=!single
 rows8=plan(A.id,$('leadA').value,single,$('feint8').checked,$('step').value,offset)
 config8={A,B,leadB:$('leadB').value,defense:$('defense').value,hit:0,hitAt:0}
 $('t').max=rows8.length*32;$('t').value=0
 $('seriesNote').textContent=(A.id==='S03-02'&&!single?'Illustration basse, sans capture ni balayage. ':'')+
   rows8.map(g=>(g.feint?'Amorce ':'')+F.find(f=>f[0]===g.code)[1]+' '+(g.side==='l'?'G':'D')).join(' → ')+
   (rows8[0].arm?'':' · Pas désactivé sur appui unique')
}
function mode8(){
 stop();invalidate8()
 const on=is8()
 document.body.classList.toggle('v9',is9())
 viewer.enable(is9())
 document.body.classList.toggle('v8',on)
 $('eight').hidden=!on||is9();$('quality').hidden=!on
 $('studioTitle').textContent=is10()?'GEOMETRIA X':is9()?'PERFECTIO IX':on?'FLUIDITAS VIII':'MOTUS VII'
 document.title=document.title.split(' • ')[0]+' • '+$('studioTitle').textContent
 if(!is9()&&A.skin&&B.skin)$('pair').textContent=A.skin.id+' × '+B.skin.id+' · LOD '+A.skin.lod
 if(on){reset8();if(is10()){viewer.fit();if($('duo').checked)viewer.clear()}}
 else{$('t').max=32;$('t').value=Math.min(32,+$('t').value)}
}
function setup8(){
 for(const p of profiles)for(const id of ['styleA','styleB','target8'])$(id).add(new Option(p.id+' · '+p.name,p.id))
 for(const [code,n] of F)if(codes.includes(code))$('tech8').add(new Option(code+' · '+n,code))
 $('styleB').value='S01-03';$('target8').value='S02-01'
 for(const id of ['styleA','styleB','leadA','leadB','series','feint8','side8','tech8']){
  $(id).oninput=()=>{reset8();draw()}
 }
 $('switch8').onclick=()=>{
  queued=profile($('target8').value)
  $('pending8').textContent='Au prochain double appui en fin de série → '+queued.name
  if(!timer)play8(true)
 }
 $('csv8').onclick=export8
 $('t').addEventListener('pointerdown',()=>{if(is8())stop()})
 const v=new URLSearchParams(location.search).get('version')
 if(['3','4','5','7','8','9','10'].includes(v))$('version').value=v
 mode8()
}
function switchAtRest(){
 if(transition){
  const next=transition
  $('styleA').value=next.id
  const later=queued
  reset8(offset8)
  queued=later
  draw()
  return true
 }
 if(!queued)return false
 const last=rows8.at(-1)
 offset8=last.z+last.move
 transition=queued;queued=null
 $('pending8').textContent='Reprise des appuis · '+transition.name
 rows8=[{...last,z:offset8,move:0,ms:520,prev:null,next:null,arm:true,feint:false}]
 config8={...config8,swap:transition}
 $('t').max=32;$('t').value=0
 invalidate8();draw()
 return true
}
function play8(continueAtRest=false){
 if(!continueAtRest&&+$('t').value===+$('t').max&&!transition)reset8()
 $('play').textContent='Pause'
 let last=performance.now(),frame=+$('t').value,shown=frame
 function tick(now){
  const {g}=segmentAt(rows8,frame)
  frame+=Math.max(0,Math.min(90,now-last))*32*config8.A.tempo*(+$('speed').value)/g.ms
  last=now
  if(frame>=+$('t').max){
   $('t').value=$('t').max;draw()
   if(is9()){
    if(!viewer.loop()){stop();return}
    frame=shown=0;last=now;$('t').value=0;draw()
    timer=requestAnimationFrame(tick);return
   }
   if(!switchAtRest()){stop();return}
   frame=0;$('play').textContent='Pause'
  }
  if(is9()){
   // Résoudre aussi les quarts de pose pendant la lecture. Le cache reste
   // borné à 129 instants et les 33 repères entiers restent exportables.
   const knot=Math.floor(frame*4)/4
   if(knot!==shown){shown=knot;$('t').value=Math.round(knot);draw(knot)}
  }else if(Math.floor(frame)!==+$('t').value){$('t').value=Math.floor(frame);draw()}
  timer=requestAnimationFrame(tick)
 }
 timer=requestAnimationFrame(tick)
}
const ctl8=config=>({config,back:0,recoil:0,tangent:0,guard:[0,0],lock:null,curl:0})
// Le laboratoire X expose la géométrie brute. Les collisions sont signalées,
 // jamais cachées par un raccourcissement du membre. Les modes antérieurs
 // conservent leur solveur de contact et leur comportement.
function raw10(i,c){
 const ctl=ctl8({...c,hit:0,hitAt:0})
 const b=pose(B,i,true,true,null,ctl),a=pose(A,i,false,true,null,ctl)
 return {a,b,ctl}
}
function target10(b,g){
 const s=g.side==='l'?'_r':'_l'
 if(g.family==='bas')return [b.pts[byName['thigh'+s]],b.pts[byName['calf'+s]],.073*B.shape.lower]
 if(g.arm&&!/corps|bas/.test(g.family)){
  const h=b.pts[byName.head]
  return [h.clone().add(V(0,-.08,0)),h.clone().add(V(0,.10,0)),.092*B.shape.torso]
 }
 return [b.pts[byName.spine_02],b.pts[byName.spine_04],.125*B.shape.torso]
}
function measure10(){
 const {g}=segmentAt(rows8,0),c={...config8,g},v=raw10(g.peak,c)
 const e=effector(g,v.a,byName)
 const fit=fitDepth(e,target10(v.b,g),+$('gap').value/100)
 return {center:e.center.clone(),radius:e.radius,fit,root:v.a.pts[byName.pelvis].clone()}
}
// Recherche discrète d'une distance de démonstration sans chevauchement.
 // Ne garantit pas l'absence de contact entre deux images ni la bonne
 // exécution. La portée de la cible est conservée séparément.
function clearance10(){
 const {g}=segmentAt(rows8,0),c={...config8,g},start=+$('gap').value/100
 const samples=Array.from({length:33},(_,i)=>{
  const {a,b}=raw10(i,c)
  return [detailed(a),detailed(b)]
 })
 const maxOverlap=z=>{
  let peak=0
  for(const [a,b] of samples){
   const b2=b.map(([p,q,r])=>[p.clone().setZ(p.z+z-start),q.clone().setZ(q.z+z-start),r])
   peak=Math.max(peak,...detect(a,b2).hits.map(x=>x[2]))
  }
  return peak
 }
 let best=null,depth=0
 for(let cm=Math.round(start*100);cm<=165;cm+=1){
  depth=maxOverlap(cm/100)
  if(depth<=.005){best=cm;break}
 }
 return {distance:best,depth}
}
function resolve8(i,c){
 if(c.g.geometry10){
  const {a,b,ctl}=raw10(i,c)
  const h=$('duo').checked?detect(detailed(a),detailed(b)).hits:[]
  const peak=Math.max(0,...h.map(x=>x[2]))
  const reference=marker9(markers(i,c),refine(referenceMotion(i,false,c),i,c))
  const e=effector(c.g,a,byName),gap=surfaceGap(e,target10(b,c.g))
  const detail={...ctl,reference,status:h.length?'Chevauchement brut · à revoir':'Référence libre',bend:0,soft:0,gap10:gap,e}
  return {a,b,h,before:h.length,push:0,peak,state:null,detail}
 }
 const g=c.g,right=g.side==='r',arm=g.arm
 const active=j=>arm?(right?j>=18&&j<24:j>=12&&j<18):right?j===10||j===11:j===5||j===6
 // Les avant-bras peuvent traverser la garde même si la main la dépasse.
 // Corriger le membre entier sans lui attribuer une deuxième touche.
 const movable=j=>active(j)||(arm&&j===(right?8:3))
 const duo=$('duo').checked,mode=$('boundary').value
 const protect=j=>j===2||j===3||j===7||j===8||j>=12&&j<24
 // Recherche ordonnée du premier contact de l'effecteur, même en lecture aléatoire.
 if(duo&&!g.feint&&!c.swap&&i>=g.start){
  if(!impacts.has(g)){
   let first=null,prev=null
   const raw=ctl8(c)
   for(let j=g.start;j<=g.peak;j++){
    const av=detailed(pose(A,j,false,true,null,raw))
    const bv=detailed(pose(B,j,true,true,null,raw))
    const test=detect(av,bv,prev)
    const touched=test.hits.filter(([k])=>active(k))
    const target=touched.find(([,k])=>protect(k))||touched[0]
    if(target){
     first={hitAt:j,kind:protect(target[1])?'garde':'cible',hit:protect(target[1])?.23:.68}
     break
    }
    prev=[av,bv]
   }
   impacts.set(g,first)
  }
  const impact=impacts.get(g)
  if(impact&&i>=impact.hitAt)Object.assign(c,impact)
 }
 const ctl=ctl8(c)
 let b=pose(B,i,true,true,null,ctl),a=pose(A,i,false,true,null,ctl)
 let h=duo?detect(detailed(a),detailed(b)).hits:[]
 const before=h.length,peak=Math.max(0,...h.map(x=>x[2]))
 // Une amorce n'inflige aucune réaction, même si les capsules se chevauchent.
 for(let k=0;k<24&&h.length&&!g.feint&&!c.swap;k++){
  const depth=Math.max(0,...h.filter(([x])=>movable(x)).map(x=>x[2]))
  if(depth<.0005)break
  ctl.back=Math.min(.34,ctl.back+Math.min(.045,.00035+depth*.91))
  if(c.hit)for(let f=0;f<2;f++){
   const touch=h.filter(([x,y])=>movable(x)&&protect(y)&&(f===0?(y===7||y===8||y>=18):(y===2||y===3||y>=12&&y<18)))
   ctl.guard[f]=Math.min(.067,ctl.guard[f]+.45*Math.max(0,...touch.map(x=>x[2])))
  }
  b=pose(B,i,true,true,null,ctl);a=pose(A,i,false,true,null,ctl)
  h=detect(detailed(a),detailed(b)).hits
 }
 const bend=duo?obstacle(b.seg,mode,+$('gap').value/100+.19).bend:0
 let reference=markers(i,c)
 if(g.spec)reference=marker9(reference,refine(referenceMotion(i,false,c),i,c))
 const status=c.swap?'transition':g.feint?'amorce sans impact':c.kind||'libre'
 const detail={...ctl,reference,status,bend,soft:Math.min(.008,peak*.16)}
 return {a,b,h,before,push:0,peak,state:null,detail}
}
function sample8(t){
 const {g,i}=segmentAt(rows8,t)
 const result=resolve8(i,{...config8,g})
 result.detail.quality=checkPose(result)
 return result
}
function readout8(d,i){
 const r=d.reference,q=d.quality
 $('phase').textContent=r.code+' · '+(r.side==='l'?'Gauche':'Droite')+' · '+r.phase+' · '+d.status
 $('quality').classList.toggle('warn',!q.ok)
 $('quality').textContent=(q.ok?(is10()?'Contrôles numériques satisfaits · non validé':'Contrôles de pose satisfaits'):q.issues.join(' · '))+
  ' · Appui '+r.planted.map(s=>s==='l'?'G':'D').join(' + ')+
  ' · Écart de cible '+(1000*q.residual).toFixed(1)+' mm'+(q.margin<0?' · Centre hors appui statique':'')
}
function export8(){
 const table=[['A','B','style_A','style_B','garde_A','garde_B','pose','code','cote','appui','phase','feinte','reponse','type','derive_m','residu_m','penetration_m','marge_statique_m','anomalies']]
 for(let i=0;i<=+$('t').max;i++){
  const d=replay(i).detail,q=d.quality,r=d.reference
  table.push([A.skin?.id,B.skin?.id,config8.A.id,config8.B.id,r.lead,config8.leadB,i,r.code,r.side,r.planted.join('+'),r.phase,r.feint,r.hit,d.status,q.drift,q.residual,q.overlap,q.margin,q.issues.join(' | ')])
 }
 if(is9()){
  table[0].push('distance_cm','defense','lod','flexion_active_deg','articulation','x_m','y_m','z_m')
  if(is10())table[0].push('effecteur_x_m','effecteur_y_m','effecteur_z_m','rayon_estime_m','ecart_surface_B_m','recul_artificiel_m')
  const g=rows8[0],name=(g.arm?'middle_01_':'foot_')+g.side
  const idx=(g.side==='l'?4:0)+(g.arm?0:2)
  for(let i=0;i<33;i++){
   const a=replay(i).a
   table[i+1].push($('duo').checked?$('gap').value:'',$('duo').checked?config8.defense:'solo',A.skin?.lod,a.stats[idx],name,...a.pts[byName[name]].toArray())
   if(is10()){const d=replay(i).detail;table[i+1].push(d.e.center.x,d.e.center.y,d.e.center.z,d.e.radius,$('duo').checked?d.gap10:'',0)}
   if(!$('duo').checked){table[i+1][1]='';table[i+1][3]='';table[i+1][5]=''}
  }
 }
 draw()
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv(table)],{type:'text/csv;charset=utf-8'}))
 a.download=is9()?(is10()?'GEOMETRIA-':'PERFECTIO-')+A.skin?.id+'-'+rows8[0].code+'-'+rows8[0].side+'.csv':'FLUIDITAS-controle.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}

function sample(i,iv=$('version').value!=='3',five=['5','7'].includes($('version').value)){
 if(is8())return sample8(i)
 const stress=iv?+$('stress').value:0
 const state=stress?recovery(i,stress):null
 if(five)return resolveV(i,state)
 let a=pose(A,stress?0:i,false,iv,state),b=pose(B,i,true,iv),h=$('duo').checked?contacts(a,b):[]
 let before=h.length,push=0,peak=Math.max(0,...h.map(x=>x[2]))
 // Séparation bornée le long de l'axe du duel. Le déplacement global des appuis est comptabilisé.
 for(let k=0;iv&&h.length&&k<5&&push<.12;k++){
  let step=Math.min(.12-push,.85*Math.max(...h.map(x=>x[2])))
  shift(A,a,-.35*step);shift(B,b,.65*step);push+=step;h=contacts(a,b)
 }
 return {a,b,h,before,push,peak,state}
}
const barrier=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x688ab0}))
scene.add(barrier)
const byName=Object.fromEntries(rig.map(([n],i)=>[n,i]))
function detailed(v){
 let seg=v.seg.slice()
 for(let s of ['_l','_r']){
  const P=n=>v.pts[byName[n+s]]
  seg.push([P('hand'),P('middle_01'),.036*v.scale])
  for(let f of ['thumb','index','middle','ring','pinky'])seg.push([P(f+'_01'),P(f+'_03'),.011*v.scale])
 }
 const head=v.pts[byName.head]
 seg.push([head,head.clone().addScaledVector(head.clone().sub(v.pts[byName.spine_05]).normalize(),.065*v.scale),.092*v.scale])
 return seg
}
function lockPoint(b,side){
 const under=$('hold').value==='under'
 const point=b.pts[byName[(under?'lowerarm':'hand')+side]].clone()
 point.z-=.055*B.shape.limb
 if(under){point.x*=.7;point.y-=.03*B.shape.limb}
 return point
}
let lastImpact
function resolveV(i,state){
 const ctl={back:0,recoil:0,tangent:0,guard:[0,0],lock:null,curl:0}
 const mode=$('boundary').value,arm=F[+$('f').value][3]==='épaule',right=$('side').value==='r',duo=$('duo').checked
 const id=arm?(right?8:3):(right?10:5)
 const bSide=right?'_l':'_r',aSide=right?'_r':'_l'
 if($('version').value==='7'&&!state&&$('hold').value==='free'){
  const config=ctl.config={style:$('style').value,defense:$('defense').value,step:$('step').value,hit:0}
  if(duo&&i>=16){
   const key=[A.skin?.id,B.skin?.id,A.skin?.lod,config.style,config.defense,config.step,$('balance').checked,$('gap').value,$('f').value,right].join('/')
   if(lastImpact?.key!==key){
    const opponent=detailed(pose(B,16,true,true,null,ctl))
    const attacker=detailed(pose(A,16,false,true,null,ctl))
    const contact=detect(attacker,opponent).hits.filter(([j])=>j===id||j===id+1&& !arm||arm&&(right?j>=18&&j<24:j>=12&&j<18))
    lastImpact={key,hit:Math.min(1,Math.max(0,...contact.map(x=>x[2]))/.046)}
   }
   config.hit=lastImpact.hit
  }
 }
 let b=pose(B,i,true,true,null,ctl)
 const releasing=$('release').checked&&i>16
 if(duo&&$('hold').value!=='free'&&!state&&arm){
  ctl.lock=lockPoint(b,bSide)
  ctl.curl=.3;ctl.weight=releasing?Math.max(0,1-(i-16)/6):1
 }
 const prev=i>0&&duo&&!state?detailed(pose(A,i-1,false,true,null,ctl)):null
 let a=pose(A,state?0:i,false,true,state,ctl)
 const raw=detailed(a),def=detailed(b)
 const probe=duo?detect(raw,def,prev?[prev,def]:null):{hits:[],early:0,uncertain:0}
 let h=probe.hits,peak=Math.max(0,...h.map(x=>x[2])),before=h.length
 let soft=Math.min(.008,peak*.16),status='libre',bend=0
 if(ctl.lock){
  let hand=a.pts[byName['hand'+aSide]],gap=hand.distanceTo(ctl.lock)
  status=grip($('hold').value,gap,Math.abs(hand.x)<Math.abs(b.pts[byName['lowerarm'+bSide]].x),peak>.065)
  ctl.curl=status==='établi'?1:.2
  if(releasing)status=ctl.weight?'dégagement':'relâché'
  if(!ctl.weight||status==='contesté'||status==='hors de portée')ctl.lock=null
  a=pose(A,i,false,true,null,ctl);h=detect(detailed(a),def).hits
 }
 const active=j=>j===id||j===id-1||(!arm&&j===id+1)||(arm&&(right?j>=18&&j<24:j>=12&&j<18))
 for(let k=0;k<(ctl.config?5:10)&&h.length&&!state;k++){
  const depth=Math.max(0,...h.filter(([j])=>active(j)).map(x=>x[2]))
  const step=ctl.config?Math.min(.048,depth*.72+.0005):Math.min(.085,depth*1.22+.002)
  if(depth>.0001&&!ctl.lock)ctl.back=Math.min(.34,ctl.back+step)
  // Limiteur de glissement tangent proportionnel à la correction normale.
  if(prev&&depth>0)ctl.tangent=Math.max(-.028,Math.min(.028,Math.sign(prev[id][1].x-raw[id][1].x)*Math.min(.32*ctl.back,Math.abs(prev[id][1].x-raw[id][1].x))))
  const d=Math.max(...h.map(x=>x[2]))
  const wall=obstacle(b.seg,mode,+$('gap').value/100+.19)
  bend=Math.max(bend,wall.bend)
  ctl.recoil=Math.min(.044,Math.max(0,ctl.recoil+.36*d-Math.max(0,wall.depth-wall.bend)))
  for(let j=0;j<2;j++){
   let amount=Math.max(0,...h.filter(([,y])=>j===0?(y===7||y===8||(y>=18&&y<24)):(y===2||y===3||(y>=12&&y<18))).map(x=>x[2]))
   ctl.guard[j]=Math.min(.085,ctl.guard[j]+.56*amount)
  }
  b=pose(B,i,true,true,null,ctl)
  if(ctl.lock)ctl.lock=lockPoint(b,bSide)
  a=pose(A,i,false,true,null,ctl)
  h=detect(detailed(a),detailed(b)).hits
  if(h.length&&Math.max(...h.map(x=>x[2]))<.00002)break
 }
 if(platform(a).margin<0&&!arm&&!state&&$('balance').checked){
  let foot=a.seg[right?6:11][0]
  ctl.center=Math.sign(foot.x-a.C.x)*.006
  a=pose(A,i,false,true,null,ctl)
  h=duo?detect(detailed(a),detailed(b)).hits:[]
 }
 if(ctl.lock&&!releasing){
  const hand=a.pts[byName['hand'+aSide]]
  const now=grip($('hold').value,hand.distanceTo(ctl.lock),Math.abs(hand.x)<Math.abs(b.pts[byName['lowerarm'+bSide]].x),false)
  status=status==='établi'&&now!=='établi'?'relâché':now
 }
 if(duo)bend=Math.max(bend,obstacle(b.seg,mode,+$('gap').value/100+.19).bend)
 return {a,b,h,before,push:0,peak,state,detail:{...ctl,early:probe.early,uncertain:probe.uncertain,soft,status,bend}}
}
const polygon=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x9fe5ff}))
polygon.frustumCulled=false;scene.add(polygon)
// Réutiliser les 33 poses du geste courant, sans retenir de textures ou de GLB.
const memo=new Map()
let signature=''
function replay(i){
 const key=[is8()?epoch:0,A.skin?.id,B.skin?.id,A.skin?.lod,...['version','style','defense','step','gap','f','side','stress','boundary','hold'].map(k=>$(k).value),...['release','duo','balance'].map(k=>$(k).checked)].join('/')
 if(key!==signature){memo.clear();signature=key}
 const pair=[A,B]
 if(!memo.has(i)){
  const prior=is8()&&i>0?(memo.get(i-1)?.result??sample8(i-1)):null
  const result=sample(i)
  if(is8()){
   if(prior)result.detail.quality=checkPose(result,prior)
  }
  const pose=pair.map(a=>{
   const rotations=new Float64Array(4*a.bones.length)
   a.bones.forEach((b,j)=>b.quaternion.toArray(rotations,j*4))
   return {rotations,origin:a.root.position.clone()}
  })
  memo.set(i,{result,pose})
  return result
 }
 const {result,pose}=memo.get(i)
 pair.forEach((a,k)=>{
  a.root.position.copy(pose[k].origin)
  a.bones.forEach((b,j)=>b.quaternion.fromArray(pose[k].rotations,4*j))
 })
 return result
}
function draw(subframe){
 const mot=$('version').value==='7'||is8()
 $('controls').hidden=!mot
 let i=is9()&&Number.isFinite(subframe)?subframe:+$('t').value,{a,b,h,before,push,state,detail}=replay(i),g=+$('gap').value/100
 $('phase').textContent=F[+$('f').value][1]+' · '+(i<4?'Garde':i<10?'Transfert':i<16?'Accélération':i===16?'Extension':i<29?'Retour':'Garde')+(detail?.config?.hit?' · Contact à l’extension':'')
 if(is8())readout8(detail,i)
 if($('bones').checked||!A.skin)line(A,a);else A.dot.position.copy(a.C).setY(.01)
 if($('bones').checked||!B.skin)line(B,b);else B.dot.position.copy(b.C).setY(.01)
 sync(A,true,$('bones').checked);sync(B,$('duo').checked,$('bones').checked)

 hits.geometry.dispose();hits.geometry=new T.BufferGeometry().setFromPoints(h.map(x=>x[3]))
 $('frame').value=Math.round(i)+' / '+$('t').max;$('dist').value=g.toFixed(2)+' m'
 let {margin,hull}=platform(a)
 polygon.geometry.dispose();polygon.geometry=new T.BufferGeometry().setFromPoints(hull.map(p=>V(p.x,.006,p.z)))
 polygon.material.color.set(margin>=0?0x74ecd0:0xff6048)
 $('report').textContent='Marge d’appui estimée '+(margin===null?'indisponible':Math.round(margin*1000)+' mm')+'   •   '+h.length+' contacts   •   '+Math.round(1000*Math.max(0,...h.map(x=>x[2])))+' mm de chevauchement maximal\nHauteur du centre de masse '+a.C.y.toFixed(3)+' m   •   Cible la plus éloignée de sa solution '+Math.round(1000*Math.max(...a.stats.filter((_,k)=>k%2)))+' mm'
 $('report').textContent+='\nContacts avant correction '+before+' • séparation '+Math.round(push*1000)+' mm • '+(state?.mode||'geste')
 barrier.visible=!!detail&&$('boundary').value!=='open'
 if(barrier.visible){
  let pts=[],wall=$('boundary').value==='wall',z=g+.19
  for(let y of wall?Array.from({length:13},(_,j)=>j*.15):[.48,.87,1.26]){
   let mid=V(0,y,z+detail.bend)
   pts.push(V(-1.3,y,z),mid,mid,V(1.3,y,z))
  }
  if(wall)for(let x=-1.2;x<=1.21;x+=.15)pts.push(V(x,0,z),V(x,1.8,z))
  barrier.geometry.dispose();barrier.geometry=new T.BufferGeometry().setFromPoints(pts)
 }
 if(detail&&!is8())$('report').textContent+='\nMain · '+detail.status+'   •   balayages traversants '+detail.early+'   •   compression estimée '+Math.round(detail.soft*1000)+' mm   •   flexion barrière '+Math.round(detail.bend*1000)+' mm'
 let c=$('view'),z=B.root.visible?g/2:.2
 if(!c.clientWidth||!c.clientHeight)return
 const dpr=is9()?Math.min(1.75,devicePixelRatio||1):1
 if(c.width!==Math.floor(c.clientWidth*dpr)||c.height!==Math.floor(c.clientHeight*dpr)||renderer.getPixelRatio()!==dpr)
  renderer.setDrawingBufferSize(c.clientWidth,c.clientHeight,dpr)
 camera.aspect=c.clientWidth/c.clientHeight
 camera.updateProjectionMatrix()
 let r=Math.max(3.35,3.05/camera.aspect)
 if(is9())viewer.render({i,a,b,detail,az,el,epoch,g,config:config8})
 else{camera.position.set(r*Math.sin(az),.91+el*r,z+r*Math.cos(az));camera.lookAt(0,.91,z)}
 renderer.render(scene,camera)
 $('report').textContent+='\nWebGL · '+renderer.info.render.calls+' appels · '+renderer.info.render.triangles+' triangles' 
}
function tables(){
 const out={
  '01_Rig':[['os','parent','x','y','z','qx','qy','qz','qw'],...rig.map(([n,p],i)=>[n,rig[p]?.[0]||'',...A.rest[i].toArray(),...A.q[i].toArray()])],
  '02_Segments':[['parent','enfant','longueur_m'],...rig.flatMap(([n,p],i)=>p<0?[]:[[rig[p][0],n,A.rest[p].distanceTo(A.rest[i])]])],
  '03_Limites':[['zone','min_deg','max_deg','origine'],['coude',8,145,'hypothèse'],['genou',3,139,'hypothèse']],
  '04_Epaules':[['image','os','qx','qy','qz','qw']],'05_Colonne':[['image','os','qx','qy','qz','qw']],
  '06_Centre':[['image','x','y','z']],'07_Masses':[['de','vers','fraction','rayon_m'],...masses.map(([x,y,m,r],i)=>[x,y,m,radius(A,i,r)])],
  '08_Appuis':[['image','pied','derive_m','hauteur_m']],'09_IK':[['image','chaine','flexion_deg','residu_m']],
  '10_Equilibre':[['image','marge_estimee_m']],'11_Contacts':[['image','capsule_A','capsule_B','profondeur_m']],
  '12_Duo':[['image','acteur','os','x','y','z']],'13_Rotations':[['image','os','qx','qy','qz','qw']],
  '14_Capture':[['image','os','x','y','z']],'15_Session':[['frappe','cote','distance_cm','compensation','duo','a','b','lod'],[F[+$('f').value][0],$('side').value,$('gap').value,$('balance').checked,$('duo').checked,A.skin?.id,B.skin?.id,A.skin?.lod]]
 }
 for(let i=0;i<33;i++){
 let {a,b,h}=sample(i)
 rig.forEach(([n],j)=>{
 let rot=[i,n,...A.bones[j].quaternion.toArray()]
 out['13_Rotations'].push(rot)
 if(/^(clavicle|shoulder)/.test(n))out['04_Epaules'].push(rot)
 if(n.startsWith('spine'))out['05_Colonne'].push(rot)
 if(n.startsWith('foot_'))out['08_Appuis'].push([i,n,a.pts[j].distanceTo(A.rest[j]),a.pts[j].y])
 out['12_Duo'].push([i,'A',n,...a.pts[j].toArray()],[i,'B',n,...b.pts[j].toArray()])
 out['14_Capture'].push([i,n,...a.pts[j].toArray()])
 })
 out['06_Centre'].push([i,...a.C.toArray()]);out['10_Equilibre'].push([i,support(a)])
 for(let k=0;k<4;k++)out['09_IK'].push([i,['bras_r','jambe_r','bras_l','jambe_l'][k],...a.stats.slice(k*2,k*2+2)])
 h.forEach(([x,y,d])=>out['11_Contacts'].push([i,x,y,d]))
 }
 draw();return out
}
function csv(rows){return rows.map(r=>r.join(';')).join('\n')}
$('save').onclick=()=>{
 let out=tables(),menu=document.createElement('p')
 $('links')?.remove();menu.id='links'
 for(let [n,v] of Object.entries(out)){
 let a=document.createElement('a');a.textContent=n+' ';a.download='BIO-'+n+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+csv(v)]));menu.append(a)
 }
 $('save').after(menu)
}
$('cap').onchange=async()=>{
 try{
 let rows=(await $('cap').files[0].text()).trim().split(/\r?\n/).slice(1),map=new Map()
 for(let row of rows){let [i,n,...p]=row.split(';');if(p.length!=3||p.some(x=>!x.trim()||!Number.isFinite(+x)))throw Error();map.set(i+n,V(...p.map(Number)))}
 let W=tables()['14_Capture'].slice(1)
 if(map.size!==W.length||rows.length!==W.length)throw Error()
 let sum=W.reduce((s,[i,n,...p])=>s+map.get(i+n).distanceToSquared(V(...p)),0)
 const bias=V()
 for(let [i,n,...p] of W)if(i===0)bias.add(map.get(i+n)).sub(V(...p))
 bias.divideScalar(rig.length)
 let fit=W.reduce((s,[i,n,...p])=>s+map.get(i+n).distanceToSquared(V(...p).add(bias)),0)
 $('err').value='RMS brut '+(1000*Math.sqrt(sum/W.length)).toFixed(2)+' mm • après translation initiale '+(1000*Math.sqrt(fit/W.length)).toFixed(2)+' mm'
 }catch{$('err').value='CSV incomplet ou incompatible'}
}
const load=studio(renderer,rig)
let pending
for(const id of ids)for(const slot of ['left','right'])$(slot).add(new Option(id,id))
$('left').value='HUM-005';$('right').value='HUM-002'
function reach(){
 if(is10()){viewer.fit();draw();return}
 if(is8()){
  const {g}=segmentAt(rows8,+$('t').value)
  $('gap').value=Math.round(100*((g.arm?A.shape.arm:A.shape.leg)*g.reach+(g.arm?.38:.20)+g.z+g.move))
  invalidate8();draw();return
 }
 const arm=F[+$('f').value][3]==='épaule'
 const range=arm?A.shape.arm:A.shape.leg
 if($('version').value==='7'&&$('hold').value==='free'){
  const extra=arm?.37:.22
  $('gap').value=Math.round(100*(range*.96+extra*B.shape.limb+($('step').value==='in'?.13:$('step').value==='out'?-.11:0)))
  draw();return
 }
 const contact=['coude','genou'].includes(F[+$('f').value][2])?.49:.95
 $('gap').value=Math.round(100*(range*contact+.145*B.shape.torso+A.R(arm?'upperarm_r':'thigh_r').z+B.R('spine_05').z+.06))
 draw()
}
async function choose(file=null,force=false){
 if(is9())stop()
 pending?.abort()
 const controller=pending=new AbortController(),signal=controller.signal
 const lod=+$('lod').value,staged=[]
 $('msg').textContent='Chargement et vérification des deux squelettes…'
 try{
  for(const [actor,id,local] of [[A,$('left').value,file],[B,$('right').value,null]]){
   if(!force&&!local&&actor.skin?.id===id&&actor.skin.lod===lod)continue
   staged.push([actor,await load(id,lod,signal,local)])
  }
  signal.throwIfAborted()
  memo.clear();lastImpact=null;invalidate8()
  for(const [actor,model] of staged)install(actor,model)
  staged.length=0
  $('pair').textContent=A.skin.id+' × '+B.skin.id+' · LOD '+lod
  $('msg').textContent='Portée épaule–poignet · A '+Math.round(100*A.shape.arm)+' cm · B '+Math.round(100*B.shape.arm)+' cm'
  if(is10()){viewer.fit();if($('duo').checked)viewer.clear()}
  draw()
 }catch(e){
  for(const [,model] of staged)dispose(model.scene)
  if(signal.aborted)return
  $('msg').textContent='Sélection refusée · '+e.message
  if(A.skin){$('left').value=A.skin.id;$('right').value=B.skin.id;$('lod').value=A.skin.lod}
 }
}
for(const id of ['left','right','lod'])$(id).onchange=()=>choose()
$('mesh').onchange=()=>{const file=$('mesh').files[0];if(file)choose(file);$('mesh').value=''}
$('resident').onclick=()=>choose(null,true)
$('reach').onclick=reach
F.forEach(([id,n],i)=>$('f').add(new Option(id+' · '+n,i)))
for(let id of ['style','defense','step','release','bones','hold','boundary','version','stress','t','f','gap','side','duo','balance'])$(id).oninput=()=>{$('err').value=''
 if(is9()&&id==='t')stop()
 if(id==='version')mode8()
 else if(is8()&&['step','defense','boundary','duo','gap'].includes(id))reset8()
 draw()}
let timer,drag,cycle=0
function nextGesture(){
 const combo=combos[$('combo').value]
 if(!combo.length||$('version').value!=='7')return
 const [index,side]=combo[cycle++%combo.length]
 $('f').value=index;$('side').value=side
}
$('combo').onchange=()=>{cycle=0;nextGesture();$('t').value=0;draw()}
$('play').onclick=()=>{
 if(timer){stop();if(is9())draw();return}
 if(is8()){play8();return}
 $('play').textContent='Pause'
 let last=performance.now(),frame=+$('t').value
 function tick(now){
  const ms=$('version').value==='7'?duration(F[+$('f').value][3]==='épaule',+$('speed').value):2970
  frame+=Math.min(120,now-last)*33/ms;last=now
  if(frame>=33){frame%=33;nextGesture()}
  if(Math.floor(frame)!==+$('t').value){$('t').value=Math.floor(frame);draw()}
  timer=requestAnimationFrame(tick)
 }
 timer=requestAnimationFrame(tick)
}
$('view').onpointerdown=e=>{drag=e;$('view').setPointerCapture(e.pointerId)}
$('view').onpointermove=e=>{if(drag){az+=(e.clientX-drag.clientX)*.01;el=T.MathUtils.clamp(el+(e.clientY-drag.clientY)*.008,-1,is9()?1.52:1);drag=e;draw()}}
$('view').onpointerup=$('view').onpointercancel=()=>drag=null
viewer=observatory({$,T,A,B,F,byName,scene,camera,profiles,codes,reset8,stop,draw,export8,replay,
  orient:(x,y)=>{az=x;el=y},is9,is10,measure10,clearance10,invalidate8})
setup8();window.onresize=draw;draw();window.lab={reset8,choose,replay,actors:[A,B],ready:choose(),detailed,tables,sample,draw,platform,support,recovery,measure10,clearance10}
$('csvIV').onclick=()=>{
 const rows=[['technique','cote','image','version','mode','marge_m','contacts_bruts','contacts_fin','separation_m','pic_initial_m','pic_final_m','main','compression_m','cisaillement_m','traversees','indetermines','barriere_m','recul_B_m','retrait_effecteur_m','a','b','lod']]
 for(let i=0;i<33;i++){
 let {a,h,before,push,peak,state,detail:d}=sample(i)
 rows.push([F[+$('f').value][0],$('side').value,i,$('version').value,state?.mode||'geste',platform(a).margin,before,h.length,push,peak,Math.max(0,...h.map(x=>x[2])),d?.status,d?.soft,d?.tangent,d?.early,d?.uncertain,d?.bend,d?.recoil,d?.back,A.skin?.id,B.skin?.id,A.skin?.lod])
 }
 draw();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv(rows)]));a.download='CNT-session.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
