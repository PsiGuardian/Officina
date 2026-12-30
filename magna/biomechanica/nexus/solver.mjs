// NEXUS XV: renderer-only paired articulated contact constraints.
// PUGNA controls scoring, collision centres, timers and permissions. This solver controls pose only.
import * as T from 'three';
import {floorSamples} from '../continuitas/player.mjs';
const V=(...x)=>new T.Vector3(...x),Q=()=>new T.Quaternion(),Y=V(0,1,0),pos=b=>b.getWorldPosition(V()),clamp=T.MathUtils.clamp;
const S=['_l','_r'],smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const groundModes=['closed','open','half','side','mount','back'];
export const modes=Object.freeze(['clinch','underhook','overhook',...groundModes,'pass','escape','reverse','throw','sweep','sprawl','rise']);
const chain=(s,type)=>type==='arm'?['upperarm'+s,'lowerarm'+s,'hand'+s]:['thigh'+s,'calf'+s,'foot'+s];
const update=A=>A.scene.updateWorldMatrix(true,true);
const scale=A=>A.length/.80;
function worldRotate(b,q){b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q)).normalize();b.updateWorldMatrix(false,true);}
function aim(b,child,target){const a=pos(b),u=pos(child).sub(a),v=target.clone().sub(a);if(u.lengthSq()<1e-10||v.lengthSq()<1e-10)return;
 const q=Q().setFromUnitVectors(u.normalize(),v.normalize());worldRotate(b,q.multiply(b.getWorldQuaternion(Q())));}
function translate(A,d){const p=A.scene.parent;const origin=pos(A.scene);A.scene.position.copy(p?p.worldToLocal(origin.add(d)):origin.add(d));update(A);}
function alignBody(A,hip,up,forward){
 const z=forward.clone().normalize(),x=up.clone().cross(z).normalize(),y=z.clone().cross(x).normalize();
 if(x.lengthSq()<.5)return;
 const q=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
 const parent=A.scene.parent;A.scene.quaternion.copy(parent?parent.getWorldQuaternion(Q()).invert().multiply(q):q);
 update(A);translate(A,hip.clone().sub(pos(A.B.pelvis)));
}
function reset(A){A.bones.forEach(b=>{b.position.copy(A.rest[b.name].t);b.quaternion.copy(A.rest[b.name].local)});update(A)}
function point(A,name){return pos(A.B[name]);}
function gripFingers(A,s,weight=.65){for(const finger of ['index','middle','ring','pinky'])for(let k=1;k<=3;k++){
 const b=A.B[finger+'_0'+k+s];if(b)b.quaternion.copy(A.rest[b.name].local).multiply(Q().setFromAxisAngle(V(1,0,0),-[0,.85,1.05,.60][k]*weight));
 }update(A);}
export function solveLimb(A,s,type,target,pole,tipDirection=null){
 const [a,b,c]=chain(s,type).map(n=>A.B[n]),h=pos(a),k=pos(b),e=pos(c),l1=h.distanceTo(k),l2=k.distanceTo(e);
 if(l1<1e-6||l2<1e-6)return {residual:Infinity,minAngle:0};
 const delta=target.clone().sub(h),mag=delta.length(),axis=mag>1e-7?delta.divideScalar(mag):e.clone().sub(h).normalize();
 const min=type==='arm'?.15:.19,max=Math.PI-.055;
 const reach=theta=>Math.sqrt(Math.max(0,l1*l1+l2*l2-2*l1*l2*Math.cos(theta)));
 const d=clamp(mag,Math.max(1e-5,reach(min)),reach(max));
 const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const bend=pole.clone().sub(h);bend.addScaledVector(axis,-bend.dot(axis));
 if(bend.lengthSq()<1e-7){bend.copy(k).sub(h);bend.addScaledVector(axis,-bend.dot(axis));}
 if(bend.lengthSq()<1e-7){bend.set(Math.abs(axis.y)<.8?0:1,Math.abs(axis.y)<.8?1:0,0);bend.addScaledVector(axis,-bend.dot(axis));}
 bend.normalize();
 const mid=h.clone().addScaledVector(axis,along).addScaledVector(bend,height),end=h.clone().addScaledVector(axis,d);
 aim(a,b,mid);aim(b,c,end);
 if(tipDirection){const tip=A.B[(type==='arm'?'middle_01':'toe2-1')+s];if(tip)aim(c,tip,pos(c).add(tipDirection));}
 update(A);return {residual:pos(c).distanceTo(target),minAngle:Math.acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1))};
}
function kneePost(A,s,forward,lateral,floor){
 const [h,k,f]=chain(s,'leg').map(n=>A.B[n]),p=pos(h),l1=p.distanceTo(pos(k)),l2=pos(k).distanceTo(pos(f));
 const y=floor+.067*scale(A),dy=clamp(p.y-y,0,l1*.98),horizontal=Math.sqrt(Math.max(0,l1*l1-dy*dy));
 const dir=forward.clone().addScaledVector(lateral,s==='_l'?.24:-.24).normalize();
 const knee=p.clone().addScaledVector(dir,horizontal);knee.y=p.y-dy;aim(h,k,knee);
 const kp=pos(k),end=kp.clone().addScaledVector(forward,-Math.sqrt(Math.max(0,l2*l2-.025*.025))).add(V(0,.025,0));aim(k,f,end);
 const toe=A.B['toe2-1'+s];if(toe)aim(f,toe,pos(f).addScaledVector(forward,-1));update(A);
}
export function identify(state){
 if(!state?.fighters||state.fighters.length!==2||['ended','count','reset'].includes(state.phase))return null;
 const p=state.nexusPreview;
 if(p==='rise')return null;
 if(p&&modes.includes(p)){const top=state.ground?.top??state.clinch?.owner??0;return {mode:p,position:groundModes.includes(p)?p:(p==='pass'?'half':p==='escape'?'open':p==='reverse'?'half':null),top,preview:true}}
 if(state.ground&&groundModes.includes(state.ground.position)){
  const top=state.ground.top,move=state.fighters[1-top]?.move,upper=state.fighters[top]?.move;
  const position=state.ground.position==='closed'&&move==='escape'?'open':state.ground.position;
  return {mode:move==='escape'?'escape':move==='reverse'?'reverse':upper==='pass'?'pass':position,position,top,preview:false};
 }
 const a=state.fighters[0],b=state.fighters[1],distance=Math.hypot(a.x-b.x,a.z-b.z);
 if(state.clinch)return {mode:'clinch',position:null,top:state.clinch.owner??0,preview:false};
 const i=state.fighters.findIndex(f=>['throw','sweep','sprawl','clinch','catch'].includes(f.move));
 if(i>=0&&distance<.92)return {mode:state.fighters[i].move==='catch'?'clinch':state.fighters[i].move,position:null,top:i,preview:false};
 return null;
}
function basis(players,top){
 const bottom=1-top,F=pos(players[top].frame).sub(pos(players[bottom].frame));F.y=0;if(F.lengthSq()<1e-6)F.set(0,0,1);F.normalize();
 const L=Y.clone().cross(F).normalize(),floor=Math.min(...players.map(p=>pos(p.frame).y));
 const center=pos(players[top].frame).add(pos(players[bottom].frame)).multiplyScalar(.5);center.y=floor;
 return {F,L,floor,center,top,bottom};
}
const at=(c,F,L,x,y,z)=>c.clone().addScaledVector(L,x).add(V(0,y,0)).addScaledVector(F,z);
function layout(players,ctx,state){
 const E=basis(players,ctx.top),{F,L,floor,center,top,bottom}=E,B=players[bottom].a,A=players[top].a,k=scale(B),j=scale(A),q=(k+j)*.5;
 const bottomHip=at(center,F,L,0,.17*k,-.12*q),kind=ctx.position;
 let topHip=at(bottomHip,F,L,0,.30*j,.48*q),bottomUp=F.clone().negate(),bottomFwd=Y.clone(),topUp=Y.clone().addScaledVector(F,-.65).normalize(),topFwd=F.clone().negate();
 if(kind==='half')topHip=at(bottomHip,F,L,.23*q,.27*j,.27*q);
 if(kind==='mount')topHip=at(bottomHip,F,L,0,.31*j,-.12*q);
 if(kind==='side'){
  topHip=at(bottomHip,F,L,.39*q,.20*j,-.25*q);
  topUp=L.clone().negate().addScaledVector(Y,.22).normalize();topFwd=Y.clone().negate().addScaledVector(L,-.22).normalize();
 }
 if(kind==='back'){
  bottomHip.y=floor+.25*k;bottomHip.addScaledVector(F,-.15*q);
  bottomUp=Y.clone().addScaledVector(F,.16).normalize();bottomFwd=F.clone().negate();
  topHip=at(bottomHip,F,L,0,.04*j,.35*q);topUp=Y.clone().addScaledVector(F,-.17).normalize();topFwd=F.clone().negate();
 }
 const active=state.fighters[ctx.mode==='escape'||ctx.mode==='reverse'?bottom:top],phase=Math.sin(Math.PI*clamp(active?.progress??0,0,1));
 if(ctx.mode==='pass')topHip.addScaledVector(L,.09*q*phase);
 if(ctx.mode==='escape'||ctx.mode==='reverse'){bottomHip.addScaledVector(L,.065*q*phase);bottomUp.addScaledVector(L,.16*phase).normalize();}
 // Do not change the authoritative origins; local roots align the rendered pair only.
 reset(B);alignBody(B,bottomHip,bottomUp,bottomFwd);
 reset(A);alignBody(A,topHip,topUp,topFwd);
 for(const side of S){
  const sg=side==='_l'?1:-1;let foot,pole;
  if(kind==='closed'){foot=at(topHip,F,L,-sg*.060*q,-.12*j+(sg>0?.05:0)*k,.19*q);pole=at(bottomHip,F,L,sg*.41*k,.53*k,.23*k);}
  else if(kind==='open'){foot=at(topHip,F,L,sg*.29*q,-.24*j,-.04*q);pole=at(bottomHip,F,L,sg*.37*k,.47*k,.12*k);}
  else if(kind==='half'){foot=at(bottomHip,F,L,sg*.22*k,sg>0?.14*k:-.06*k,.49*k);pole=at(bottomHip,F,L,sg*.29*k,.39*k,.12*k);}
  else if(kind==='back'){foot=at(bottomHip,F,L,-sg*.23*k,-.17*k,-.60*k);pole=at(bottomHip,F,L,-sg*.26*k,.22*k,-.25*k);}
  else{foot=at(bottomHip,F,L,sg*.24*k,-.07*k,.53*k);pole=at(bottomHip,F,L,sg*.34*k,.47*k,.18*k);}
  solveLimb(B,side,'leg',foot,pole,kind==='back'?F.clone().negate():F.clone());
  if(kind==='back'){
   const f=at(bottomHip,F,L,-sg*.31*q,-.17*k,-.24*k),p=at(topHip,F,L,-sg*.43*j,.19*j,-.22*j);
   solveLimb(A,side,'leg',f,p,F.clone().negate());
  }else if(kind==='side'){
   const f=at(topHip,F,L,.41*j,-.24*j,sg*.25*j),p=at(topHip,F,L,.31*j,-.21*j,sg*.38*j);
   solveLimb(A,side,'leg',f,p,L);
  }else kneePost(A,side,topFwd.clone().setY(0).normalize(),L.clone().negate(),floor);
 }
 return E;
}
// Capsule geometry: approximate soft-tissue volumes, scaled by individual segment length;
// no mesh collision, injury, force or adjudication is inferred from this.
const defs=[['pelvis','spine_03',.105,'core'],['spine_03','spine_05',.126,'core'],['spine_05','neck_02',.085,'core'],['head','head',.093,'core']];
for(const s of S)defs.push(['upperarm'+s,'lowerarm'+s,.047,'arm',s],['lowerarm'+s,'hand'+s,.038,'arm',s],['hand'+s,'middle_01'+s,.046,'arm',s],['thigh'+s,'calf'+s,.077,'leg',s],['calf'+s,'foot'+s,.052,'leg',s],['foot'+s,'toe2-1'+s,.035,'leg',s]);
export function capsules(A){return defs.map(([a,b,r,type,side],idx)=>({id:idx,a:point(A,a),b:point(A,b),r:r*scale(A),type,side,name:a}));}
export function closest(a,b,c,d){
 const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c),aa=u.dot(u),bb=u.dot(v),cc=v.dot(v),dd=u.dot(w),ee=v.dot(w),eps=1e-10;
 let s=0,t=0;
 if(aa<=eps&&cc<=eps)return {p:a.clone(),q:c.clone(),s,t,distance:a.distanceTo(c)};
 if(aa<=eps){t=clamp(ee/cc,0,1)}
 else if(cc<=eps){s=clamp(-dd/aa,0,1)}
 else{const D=aa*cc-bb*bb;s=D>eps?clamp((bb*ee-cc*dd)/D,0,1):0;t=(bb*s+ee)/cc;if(t<0){t=0;s=clamp(-dd/aa,0,1)}else if(t>1){t=1;s=clamp((bb-dd)/aa,0,1)}}
 const p=a.clone().addScaledVector(u,s),q=c.clone().addScaledVector(v,t);return {p,q,s,t,distance:p.distanceTo(q)};
}
export function collisions(A,B){
 const a=capsules(A),b=capsules(B),hits=[];
 for(const x of a)for(const y of b){const h=closest(x.a,x.b,y.a,y.b);const depth=x.r+y.r-h.distance;if(depth>0){const normal=h.p.clone().sub(h.q);if(normal.lengthSq()<1e-10)normal.copy(point(A,'pelvis')).sub(point(B,'pelvis'));if(normal.lengthSq()<1e-10)normal.set(1,0,0);hits.push({x,y,depth,normal:normal.normalize(),p:h.p,q:h.q});}}
 return hits.sort((x,y)=>y.depth-x.depth);
}
export function measurePair(players){
 const A=players[0].a,B=players[1].a,h=collisions(A,B);
 return {penetration:h[0]?.depth??0,totalPenetration:h.reduce((s,x)=>s+x.depth,0),overlaps:h.length,
  corePenetration:Math.max(0,...h.filter(x=>x.x.type==='core'&&x.y.type==='core').map(x=>x.depth)),
  floor:Math.max(...players.map(p=>Math.max(0,pos(p.frame).y-Math.min(...floorSamples(p.a,true).map(x=>x.y))))),
  visualOffset:Math.max(...players.map(p=>{const a=point(p.a,'pelvis'),b=pos(p.frame);return Math.hypot(a.x-b.x,a.z-b.z)}))};
}
function standingLayout(players,ctx,state,E){
 const {F,L,floor,top,bottom}=E;
 for(const i of [top,bottom]){
  const A=players[i].a,k=scale(A),f=state.fighters[i],forward=F.clone().multiplyScalar(i===top?-1:1),lateral=Y.clone().cross(forward).normalize();
  const active=i===top,phase=Math.sin(Math.PI*clamp(f.progress??0,0,1)),variant=ctx.mode;
  const level=variant==='sprawl'&&active?.13:variant==='throw'&&active?.09:variant==='sweep'&&active?.035:.035;
  const lean=(variant==='sprawl'&&active?.38:variant==='throw'&&active?.25:.14)*(.4+.6*phase);
  const hip=pos(players[i].frame).add(V(0,A.rest.pelvis.pos.y-level*k,0));
  hip.addScaledVector(forward,variant==='sprawl'&&active?-.08*k:0);
  reset(A);alignBody(A,hip,Y.clone().addScaledVector(forward,lean).normalize(),forward);
  for(const s of S){
   const sg=s==='_l'?1:-1,lead=(f.stance==='right'?'_r':'_l')===s;
   const target=hip.clone().addScaledVector(lateral,sg*.16*k).addScaledVector(forward,(lead?.17:-.17)*k);
   target.y=floor+.075*k;const knee=point(A,'thigh'+s).addScaledVector(forward,.30*k).addScaledVector(lateral,sg*.10*k);
   if(variant==='sprawl'&&active)target.addScaledVector(forward,-.15*k*phase);
   if(variant==='sweep'&&active&&lead)target.addScaledVector(lateral,sg*.07*k*phase);
   solveLimb(A,s,'leg',target,knee,forward);
  }
  floorCorrect(A,floor);
 }
 return E;
}
function surfaceContact(own,partner,side,boneA,boneB,u=.5,offset=null){
 const a=point(partner,boneA),b=point(partner,boneB),center=a.clone().lerp(b,u),dir=offset?.clone()??point(own,'upperarm'+side).sub(center),axis=b.clone().sub(a);
 if(axis.lengthSq()>1e-8){axis.normalize();dir.addScaledVector(axis,-dir.dot(axis));}
 if(dir.lengthSq()<1e-7)dir.set(0,1,0);dir.normalize();
 const r=(boneA.startsWith('upperarm')?.047:boneA.startsWith('lowerarm')?.038:.115)*scale(partner);
 return {target:center.addScaledVector(dir,r+.055*scale(own)),direction:dir.negate(),partnerBone:boneA};
}
function grips(players,ctx,E){
 const {F,L,floor,top,bottom}=E,A=players[top].a,B=players[bottom].a,items=[];
 for(const side of S){
  const sg=side==='_l'?1:-1,other=side==='_l'?'_r':'_l';
  if(ctx.position){
   // Reciprocal visual grip: bottom hand to opposing upper arm, top hand either posted on mat
   // or on the outer trunk. A projected target is never a new combat action.
   const nearer=['_l','_r'].sort((s,t)=>point(B,'upperarm'+side).distanceTo(point(A,'lowerarm'+s))-point(B,'upperarm'+side).distanceTo(point(A,'lowerarm'+t)))[0];
   // Choose the closest point of the forearm instead of always reaching for the wrist.
   const start=point(A,'lowerarm'+nearer),axis=point(A,'hand'+nearer).sub(start);
   const u=clamp(point(B,'upperarm'+side).sub(start).dot(axis)/Math.max(1e-9,axis.lengthSq()),.08,.92);
   const g=surfaceContact(B,A,side,'lowerarm'+nearer,'hand'+nearer,u);
   items.push({A:B,side,...g,pole:point(B,'upperarm'+side).addScaledVector(L,sg*.30).add(V(0,.15,0)),label:'grip-arm'});
   if(ctx.position==='side'||ctx.position==='mount'||ctx.mode==='pass'){
    const shoulder=point(A,'upperarm'+side);const h=shoulder.clone().addScaledVector(L,-sg*.10*scale(A)).addScaledVector(F,-.08*scale(A));h.y=floor+.065*scale(A);
    items.push({A,side,target:h,direction:F.clone().negate(),pole:point(A,'upperarm'+side).addScaledVector(L,-sg*.28).add(V(0,.10,0)),label:'mat-post'});
   }else{
    const g2=surfaceContact(A,B,side,'pelvis','spine_03',.48,L.clone().multiplyScalar(-sg).addScaledVector(Y,.7));
    items.push({A,side,...g2,pole:point(A,'upperarm'+side).addScaledVector(L,-sg*.24).add(V(0,-.17,0)),label:'trunk-contact'});
   }
  }else{
   // Standing clinch; owner and defender receive complementary grip slots.
   for(const [P,O,owner] of [[A,B,true],[B,A,false]]){
    const under=ctx.mode==='overhook'?!owner:ctx.mode==='underhook'?owner:(side==='_l'?owner:!owner);
    const near=['_l','_r'].sort((s,t)=>point(P,'upperarm'+side).distanceTo(point(O,'upperarm'+s))-point(P,'upperarm'+side).distanceTo(point(O,'upperarm'+t)))[0];
    const target=ctx.mode==='throw'&&owner?surfaceContact(P,O,side,'spine_03','spine_05',.5):ctx.mode==='sprawl'&&owner?surfaceContact(P,O,side,'upperarm'+near,'lowerarm'+near,.25):surfaceContact(P,O,side,'upperarm'+near,'lowerarm'+near,under?.20:.56);
    const elbow=point(P,'upperarm'+side).add(V(0,under?-.24:.12,0)).addScaledVector(L,sg*(owner?-1:1)*.23);
    items.push({A:P,side,...target,pole:elbow,label:under?'underhook':'overhook'});
   }
  }
 }
 return items;
}
function floorCorrect(A,y){
 const v=Math.min(...floorSamples(A,true).map(p=>p.y));if(v<y)translate(A,V(0,y-v,0));
}
function collisionCorrect(players,ctx,E,maxIterations){
 const A=players[0].a,B=players[1].a;
 for(let step=0;step<maxIterations;step++){
  const h=collisions(A,B);if(!h.length||h[0].depth<.004)break;
  // Re-evaluate the highest contacts each pass. The root is never a physics coordinate.
  for(const z of h.slice(0,3)){
   const candidates=[[A,z.x,z.normal,0],[B,z.y,z.normal.clone().negate(),1]].filter(x=>x[1].type!=='core');
   if(candidates.length){
    const [P,seg,n]=candidates.find(x=>x[1].type==='arm')??candidates[0];
    const c=chain(seg.side,seg.type),end=point(P,c[2]),middle=point(P,c[1]);
    const d=Math.min(.09,z.depth*.85);
    solveLimb(P,seg.side,seg.type,end.addScaledVector(n,d),middle.addScaledVector(n,d*.65));
   }else if(ctx.position){
    const P=players[ctx.top].a,n=ctx.top===0?z.normal:z.normal.clone().negate();
    if(n.y<0)n.y=0;if(n.lengthSq()<1e-6)n.copy(Y);n.normalize();
    translate(P,n.multiplyScalar(Math.min(.055,z.depth*.7)));
   }else{
    // Do not split standing clinch roots to resolve a visual proxy.
    continue;
   }
  }
  for(const p of players)floorCorrect(p.a,pos(p.frame).y);
 }
}
function snap(A){return {position:A.scene.position.clone(),q:A.scene.quaternion.clone(),bones:A.bones.map(b=>b.quaternion.clone())};}
function mix(A,old,u){A.scene.position.lerpVectors(old.position,A.scene.position,u);A.scene.quaternion.copy(old.q.clone().slerp(A.scene.quaternion,u));A.bones.forEach((b,i)=>b.quaternion.copy(old.bones[i].clone().slerp(b.quaternion,u)));update(A);}
export class NexusPair{
 constructor(players,{iterations=4,enabled=true}={}){if(players.length!==2||players.some(p=>!p.a?.B))throw Error('NEXUS exige deux HUMANUM');this.players=players;this.iterations=iterations;this.enabled=enabled;this.last=null;this.key='';this.transition=null;this.metrics={};}
 step(s,dt){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const P=this.players,ctx=this.enabled?identify(s):null;
  const key=ctx?ctx.position+'-'+ctx.mode+'-'+ctx.top:'';
  if(key!==this.key){this.transition=this.last?{from:this.last,elapsed:0,duration:ctx?.position ? .30:.19}:null;this.key=key}
  const before=ctx?measurePair(P):null;let grip=[],E=null;
  if(ctx){
   E=ctx.position?layout(P,ctx,s):standingLayout(P,ctx,s,basis(P,ctx.top));
   // All targets are computed from the same paired pose before either actor is corrected.
   for(let round=0;round<2;round++){
    grip=grips(P,ctx,E);for(const g of grip){solveLimb(g.A,g.side,'arm',g.target,g.pole,g.direction);if(g.label!=='mat-post')gripFingers(g.A,g.side)}
   }
   for(const p of P)floorCorrect(p.a,pos(p.frame).y);
   collisionCorrect(P,ctx,E,this.iterations);
   if(ctx.position){
    // Share horizontal error equally. A common translation retains every relative
    // contact, the floor height and the two authoritative gameplay origins.
    const delta=E.center.clone().sub(point(P[0].a,'pelvis').lerp(point(P[1].a,'pelvis'),.5));
    delta.y=0;
    for(const p of P)translate(p.a,delta);
   }
  }
  if(this.transition){const t=this.transition;t.elapsed+=dt;const alpha=smooth(t.elapsed/t.duration);P.forEach((p,i)=>mix(p.a,t.from[i],alpha));if(alpha>=1)this.transition=null;}
  if(ctx||this.transition)for(const p of P)floorCorrect(p.a,pos(p.frame).y);
  if(ctx&&this.transition&&this.iterations>0){
   const initial=measurePair(P);
   if(initial.penetration>before.penetration+.001){
    const backup=P.map(p=>snap(p.a));
    collisionCorrect(P,ctx,E,1);
    const candidate=measurePair(P);
    if(candidate.penetration>=initial.penetration||candidate.corePenetration>initial.corePenetration+1e-6)
     P.forEach((p,i)=>mix(p.a,backup[i],0));
   }
  }
  // Re-evaluate the moving partner AFTER collision correction and blending.
  // Never report a lock during entry or count an unreachable wrist as a grip.
  if(ctx)grip=grips(P,ctx,E);
  const after=ctx?measurePair(P):null;
  const errors=grip.map(g=>point(g.A,'hand'+g.side).distanceTo(g.target));
  this.metrics={active:!!ctx,mode:ctx?.mode??'standing',position:ctx?.position??null,top:ctx?.top??null,transition:!!this.transition,
   before,after,contacts:grip.map((g,i)=>({actor:g.A.id,side:g.side,kind:g.label,residual:errors[i],status:this.transition?'transition':errors[i]>.05?'miss':'near'})),
   contactResidual:Math.max(0,...errors),contactsWithin50mm:this.transition?0:errors.filter(x=>x<=.05).length,iterations:ctx?this.iterations:0,source:'procedural articulated targets; not grappling mocap'};
  this.last=P.map(p=>snap(p.a));return this.metrics;
 }
 reset(){this.last=null;this.key='';this.transition=null;this.metrics={}}
}

// Signed clearance at the sampled pose. Never feeds back into the 120 Hz verdict.
export function witness(players,s,event){
 const {i,move,zone,result,actionId}=event,f=s.fighters[i],player=players[i];
 if(!player||!players[1-i]||!actionId||actionId!==f.actionId||move!==f.move||
    s.ground||s.clinch||s.phase!=='fight'||player.metrics.mode!=='action')return null;
 const id=player.metrics.id,side=id.endsWith('-r')?'_r':id.endsWith('-l')?'_l':null;
 if(!side||!['head','body','thigh'].includes(zone))return null;
 const kick=move.endsWith('kick'),knee=move==='knee',elbow=move==='elbow';
 const actor=player.a;
 const start=point(actor,(knee||kick?'calf':elbow?'lowerarm':'hand')+side);
 const end=kick?point(actor,'toe2-1'+side):knee||elbow?start:point(actor,'middle_01'+side);
 const radius=(kick||knee||elbow) ? .055*scale(actor):s.rules.gloveRadiusM;
 let gap=Infinity,site=null;
 for(const c of capsules(players[1-i].a)){
  const defense=result==='block'||result==='parry';
  if(defense?c.type!==(zone==='thigh'?'leg':'arm'):
    zone==='head'?c.name!=='head':zone==='body'?!['pelvis','spine_03'].includes(c.name):!c.name.startsWith('thigh'))continue;
  const d=closest(start,end,c.a,c.b).distance-radius-c.r;
  if(d<gap){gap=d;site=c.name}
 }
 return site?{actionId,move,zone,result,clip:id,site,gapM:gap,eventTick:event.tick,sampleTick:s.tick}:null;
}
