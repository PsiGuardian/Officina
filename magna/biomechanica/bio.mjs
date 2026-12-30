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
function solve(a,s,arm,target){
 const [x,y,z]=(arm?['upperarm','lowerarm','hand']:['thigh','calf','foot']).map(n=>a.D[n+s])
 const o=pos(x),l=o.distanceTo(pos(y)),r=pos(y).distanceTo(pos(z)),d=target.clone().sub(o),len=d.length(),v=d.normalize()
 const min=arm?8:3,max=arm?145:139,reach=angle=>Math.sqrt(l*l+r*r+2*l*r*Math.cos(angle/deg))
 const h=T.MathUtils.clamp(len,reach(max),reach(min)),k=(l*l-r*r+h*h)/(2*h)
 const pole=(arm?V(s=='_r'?-.6:.6,-1,-.38):V(s=='_r'?-.18:.18,.14,1)).applyQuaternion(a.root.quaternion)
 pole.addScaledVector(v,-pole.dot(v)).normalize()
 aim(x,y,o.clone().addScaledVector(v,k).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-k*k))))
 aim(y,z,o.clone().addScaledVector(v,h))
 return [Math.acos(T.MathUtils.clamp((h*h-l*l-r*r)/(2*l*r),-1,1))*deg,pos(z).distanceTo(target)]
}
function pose(a,i,partner=false,iv=true,state=null,ctl=null){
 let [id,n,surf,origin,x,y,u,v]=F[+$('f').value],arm=origin=='épaule',sg=$('side').value=='r'?-1:1
 let t=Math.min(i/16,(32-i)/16),w=t*t*(3-2*t),p=partner?0:w,turn=-sg*p*(arm?.32:.54)
 const m=ctl?.config?motion(i,arm,sg,partner,ctl.config):null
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
  a.root.position.set(m.shift*k*($('balance').checked?1:0),-(m.drop+.032)*k,partner?+$('gap').value/100-m.body-m.drive:m.body+m.drive)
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
   rotate(b,V(1,0,0),(partner?-1:1)*(.13+.05*m.gather-.19*m.recoil)/5)
   rotate(b,V(0,0,1),(-sg*.22*m.slip+(arm?0:-sg*.28*p))/5)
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
   target.copy(head).add(V(dir*side*.108*scale,(side>0?-.022:0)-m.style.chin*scale,dir*(m.style.hand+(side>0?.065:0))*scale))
  }else{
   const foot=m.foot(side)
   pivot=(active&&!arm?0:m.pivot*(arm?(active?1:.24):1))
   target.set(dir*side*m.style.width*a.shape.lower,anchor.y-.032*a.shape.lower+foot.lift,(partner?+$('gap').value/100:0)+dir*foot.z*a.shape.lower)
   const ball=a.R('toe2-1'+s).sub(a.R(end)).applyQuaternion(a.root.quaternion)
   target.add(ball).sub(ball.clone().applyAxisAngle(Y,pivot))
  }
  if(active&&arm===isArm){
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
 if(isArm&&ctl&&!(active&&ctl.lock)&&$('hold').value==='free'){
  // Garde fermée. La flexion des phalanges suit les axes locaux HUMANUM.
  for(const finger of ['index','middle','ring','pinky'])for(let k=1;k<=3;k++)
   a.D[finger+'_0'+k+s].rotateX(-[0,1.18,1.45,.92][k]*(!m?1:.88+.12*p))
  const thumb=k=>a.D['thumb_0'+k+s]
  aim(thumb(1),thumb(2),pos(a.D['index_02'+s]))
  aim(thumb(2),thumb(3),pos(a.D['middle_02'+s]))
 }
 stats.push(...solve(a,s,isArm,target))
 if(m&&isArm){
  const direction=pos(a.D[end]).sub(pos(a.D['lowerarm'+s])).normalize()
  aim(a.D[end],a.D['middle_01'+s],pos(a.D[end]).add(direction))
 }
 if(!isArm)a.D[end].quaternion.premultiply(a.D[end].parent.getWorldQuaternion(Q()).invert().multiply(a.root.quaternion).multiply(a.D[end].parent.userData.bind))
 if(m&&!isArm){
  const b=a.D[end]
  b.rotateOnAxis(Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()),pivot)
  if(active&&!arm)b.rotateX(.55*p)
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
function sample(i,iv=$('version').value!=='3',five=['5','7'].includes($('version').value)){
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
 const key=[A.skin?.id,B.skin?.id,A.skin?.lod,...['version','style','defense','step','gap','f','side','stress','boundary','hold'].map(k=>$(k).value),...['release','duo','balance'].map(k=>$(k).checked)].join('/')
 if(key!==signature){memo.clear();signature=key}
 const pair=[A,B]
 if(!memo.has(i)){
  const result=sample(i)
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
function draw(){
 const mot=$('version').value==='7'
 $('controls').hidden=!mot
 let i=+$('t').value,{a,b,h,before,push,state,detail}=replay(i),g=+$('gap').value/100
 $('phase').textContent=F[+$('f').value][1]+' · '+(i<4?'Garde':i<10?'Transfert':i<16?'Accélération':i===16?'Extension':i<29?'Retour':'Garde')+(detail?.config?.hit?' · Contact à l’extension':'')
 if($('bones').checked||!A.skin)line(A,a);else A.dot.position.copy(a.C).setY(.01)
 if($('bones').checked||!B.skin)line(B,b);else B.dot.position.copy(b.C).setY(.01)
 sync(A,true,$('bones').checked);sync(B,$('duo').checked,$('bones').checked)

 hits.geometry.dispose();hits.geometry=new T.BufferGeometry().setFromPoints(h.map(x=>x[3]))
 $('frame').value=i+' / 32';$('dist').value=g.toFixed(2)+' m'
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
 if(detail)$('report').textContent+='\nMain · '+detail.status+'   •   balayages traversants '+detail.early+'   •   compression estimée '+Math.round(detail.soft*1000)+' mm   •   flexion barrière '+Math.round(detail.bend*1000)+' mm'
 let c=$('view'),z=B.root.visible?g/2:.2
 renderer.setSize(c.clientWidth,c.clientHeight,false);camera.aspect=c.clientWidth/c.clientHeight;camera.updateProjectionMatrix()
 let r=Math.max(3.35,3.05/camera.aspect)
 camera.position.set(r*Math.sin(az),.91+el*r,z+r*Math.cos(az));camera.lookAt(0,.91,z);renderer.render(scene,camera)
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
  memo.clear();lastImpact=null
  for(const [actor,model] of staged)install(actor,model)
  staged.length=0
  $('pair').textContent=A.skin.id+' × '+B.skin.id+' · LOD '+lod
  $('msg').textContent='Portée épaule–poignet · A '+Math.round(100*A.shape.arm)+' cm · B '+Math.round(100*B.shape.arm)+' cm'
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
for(let id of ['style','defense','step','release','bones','hold','boundary','version','stress','t','f','gap','side','duo','balance'])$(id).oninput=()=>{$('err').value='';draw()}
let timer,drag,cycle=0
function nextGesture(){
 const combo=combos[$('combo').value]
 if(!combo.length||$('version').value!=='7')return
 const [index,side]=combo[cycle++%combo.length]
 $('f').value=index;$('side').value=side
}
$('combo').onchange=()=>{cycle=0;nextGesture();$('t').value=0;draw()}
$('play').onclick=()=>{
 if(timer){cancelAnimationFrame(timer);timer=null;$('play').textContent='Lecture';return}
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
$('view').onpointermove=e=>{if(drag){az+=(e.clientX-drag.clientX)*.01;el=T.MathUtils.clamp(el+(e.clientY-drag.clientY)*.008,-1,1);drag=e;draw()}}
$('view').onpointerup=$('view').onpointercancel=()=>drag=null
window.onresize=draw;draw();window.lab={replay,actors:[A,B],ready:choose(),detailed,tables,sample,draw,platform,support,recovery}
$('csvIV').onclick=()=>{
 const rows=[['technique','cote','image','version','mode','marge_m','contacts_bruts','contacts_fin','separation_m','pic_initial_m','pic_final_m','main','compression_m','cisaillement_m','traversees','indetermines','barriere_m','recul_B_m','retrait_effecteur_m','a','b','lod']]
 for(let i=0;i<33;i++){
 let {a,h,before,push,peak,state,detail:d}=sample(i)
 rows.push([F[+$('f').value][0],$('side').value,i,$('version').value,state?.mode||'geste',platform(a).margin,before,h.length,push,peak,Math.max(0,...h.map(x=>x[2])),d?.status,d?.soft,d?.tangent,d?.early,d?.uncertain,d?.bend,d?.recoil,d?.back,A.skin?.id,B.skin?.id,A.skin?.lod])
 }
 draw();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv(rows)]));a.download='CNT-session.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
