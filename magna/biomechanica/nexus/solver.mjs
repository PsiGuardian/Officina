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
// Layout, aim and mix propagate world matrices before querying the pair.
function point(A,name){const b=A.B[name];return b.matrixWorld?V().setFromMatrixPosition(b.matrixWorld):pos(b);}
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
 return {residual:pos(c).distanceTo(target),minAngle:Math.acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1))};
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
// GrappleMap · https://github.com/Eelis/GrappleMap/tree/032c8f91809786b7b784852abd07cf3e10c0ea35
// GrappleMap.txt, public domain per LICENSE. Drawn poses, not measured motion.
// [source line (1-based), top, bottom]. Each record contains spine elevation
// and left/right elbow directions in the shoulder frame. Decode millimetres
// per persistence.cpp, order per players.hpp. X = left minus right shoulder,
// Y = hip midpoint to shoulder midpoint orthogonalized to X, Z = X cross Y.
const references={
 side:[1,[-0.002,[0.355,-0.492,0.795],[-0.26,0.034,0.965]],[-0.076,[0.619,-0.779,-0.102],[-0.556,-0.082,0.827]]],
 back:[19,[0.931,[0.121,-0.695,0.709],[-0.416,-0.806,0.421]],[0.539,[0.232,-0.954,0.187],[-0.499,-0.522,0.692]]],
 open:[43,[0.749,[0.265,-0.83,0.49],[-0.068,-0.9,0.43]],[-0.013,[0.651,-0.744,-0.15],[-0.766,-0.636,-0.092]]],
 half:[61,[0.63,[0.362,-0.886,0.291],[-0.807,-0.562,0.179]],[0.604,[0.347,-0.929,-0.129],[-0.317,-0.828,0.463]]],
 clinch:[325,[0.809,[0.609,-0.106,0.786],[-0.376,-0.578,0.724]],[0.849,[0.778,-0.134,0.614],[-0.31,-0.911,0.274]]],
 closed:[295,[0.194,[0.922,-0.3,0.246],[-0.507,-0.193,0.84]],[-0.055,[0.139,-0.987,0.074],[-0.386,-0.92,-0.065]]],
 pass:[211,[0.241,[-0.24,-0.964,0.115],[-0.624,-0.781,-0.017]],[-0.003,[0.023,-1.0,0.001],[-0.335,-0.877,0.345]]],
 reverse:[217,[0.415,[0.011,-0.389,0.921],[-0.181,-0.884,0.431]],[0.967,[0.217,-0.933,0.286],[-0.064,-0.886,0.459]]],
 sprawl:[133,[0.052,[0.592,0.374,0.714],[-0.848,-0.167,0.504]],[0.649,[-0.055,0.078,0.995],[-0.448,-0.583,0.677]]],
 mount:[899,[0.1,[0.731,0.33,0.597],[-0.625,0.362,0.691]],[-0.072,[0.516,-0.828,-0.219],[-0.412,-0.886,-0.212]]],
 throw:[480,[0.903,[0.363,-0.791,0.493],[-0.578,-0.439,0.688]],[0.826,[-0.124,0.192,0.974],[-0.328,-0.563,0.759]]],
 escape:[49,[0.915,[0.238,-0.45,0.861],[-0.124,-0.638,0.76]],[0.876,[0.4,-0.45,0.799],[-0.674,-0.478,0.563]]],
};
const reference=ctx=>references[ctx.mode]??(ctx.mode==='sweep'?references.throw:references.clinch);
function elbowPole(A,side,record){
 const left=point(A,'upperarm_l'),right=point(A,'upperarm_r');
 const x=left.clone().sub(right).normalize();
 const up=left.clone().lerp(right,.5).sub(point(A,'thigh_l').lerp(point(A,'thigh_r'),.5));
 const z=x.clone().cross(up).normalize(),y=z.clone().cross(x);
 const [a,b,c]=record[side==='_l'?1:2];
 return (side==='_l'?left:right).addScaledVector(x,a*.32).addScaledVector(y,b*.32).addScaledVector(z,c*.32);
}
function layout(players,ctx,state){
 const E=basis(players,ctx.top),{F,L,floor,center,top,bottom}=E,B=players[bottom].a,A=players[top].a,k=scale(B),j=scale(A),q=(k+j)*.5;
 const bottomHip=at(center,F,L,0,.17*k,-.12*q),kind=ctx.position;
 let topHip=at(bottomHip,F,L,0,.30*j,.48*q),bottomUp=F.clone().negate(),bottomFwd=Y.clone(),topUp=Y.clone().addScaledVector(F,-.65).normalize(),topFwd=F.clone().negate();
 if(kind==='half')topHip=at(bottomHip,F,L,.13*q,.29*j,.26*q);
 if(kind==='mount')topHip=at(bottomHip,F,L,0,.26*j,.025*q);
 if(kind==='side'){
  topHip=at(bottomHip,F,L,.34*q,.28*j,-.35*q);
  topUp=L.clone().negate().addScaledVector(Y,.03).normalize();topFwd=Y.clone().negate().addScaledVector(L,-.22).normalize();
 }
 if(kind==='back'){
  bottomHip.y=floor+.25*k;bottomHip.addScaledVector(F,-.15*q);
  bottomUp=Y.clone().addScaledVector(F,.16).normalize();bottomFwd=F.clone().negate();
  topHip=at(bottomHip,F,L,0,.04*j,.35*q);topUp=Y.clone().addScaledVector(F,-.17).normalize();topFwd=F.clone().negate();
 }
 if(kind!=='back'&&kind!=='side'){
  // Keep the shoulder within reach of a mat post or the opposite torso.
  const posted=kind==='mount'||ctx.mode==='pass';
  const rise=clamp(reference(ctx)[1][0],.04,posted ? .06 : .32);
  topUp=F.clone().multiplyScalar(-Math.sqrt(1-rise*rise)).addScaledVector(Y,rise);
  topFwd=Y.clone().multiplyScalar(-1).addScaledVector(F,-rise).normalize();
 }
 const active=state.fighters[ctx.mode==='escape'||ctx.mode==='reverse'?bottom:top],phase=Math.sin(Math.PI*clamp(active?.progress??0,0,1));
 if(ctx.mode==='pass')topHip.addScaledVector(L,.09*q*phase);
 if(ctx.mode==='escape'||ctx.mode==='reverse'){bottomHip.addScaledVector(L,.065*q*phase);bottomUp.addScaledVector(L,.16*phase).normalize();}
 // Do not change the authoritative origins; local roots align the rendered pair only.
 reset(B);alignBody(B,bottomHip,bottomUp,bottomFwd);
 reset(A);alignBody(A,topHip,topUp,topFwd);
 for(const side of S){
  const sg=side==='_l'?1:-1;let foot,pole;
  if(kind==='closed'){foot=at(topHip,F,L,-sg*.060*q,-.12*j+(sg>0?.05:0)*k,.19*q);pole=at(bottomHip,F,L,sg*.52*k,.48*k,.23*k);}
  else if(kind==='open'){foot=at(topHip,F,L,sg*.29*q,-.24*j,-.04*q);pole=at(bottomHip,F,L,sg*.55*k,.36*k,.18*k);}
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
 // The palm lies along the target capsule. Pointing fingers down the
 // inward normal drives the metacarpals through the partner.
 const shoulder=point(own,'upperarm'+side);
 if(axis.lengthSq()>1e-8){
  axis.normalize();
  if(!offset){
   const t=clamp(shoulder.clone().sub(a).dot(axis),0,b.distanceTo(a));
   center.lerp(a.clone().addScaledVector(axis,t),.45);
   dir.copy(shoulder).sub(center);
  }
  dir.addScaledVector(axis,-dir.dot(axis));
 }
 if(dir.lengthSq()<1e-7)dir.set(0,1,0);dir.normalize();
 const r=(boneA.startsWith('upperarm')?.047:boneA.startsWith('lowerarm')?.038:boneA==='pelvis'?.105:.126)*scale(partner);
 const target=center.addScaledVector(dir,r+.046*scale(own));
 const palm=axis.dot(target.clone().sub(shoulder))<0?axis.negate():axis;
 return {target,direction:palm,partnerBone:boneA};
}
// A contact can slide along the same anatomical surface while the pair moves.
// Retain the reference anchor whenever it is reachable. If it is outside
// the arm's reach, choose the closest point of the same ribcage capsule.
function reachableTrunk(A,B,side,preferred){
 const shoulder=point(A,'upperarm'+side),elbow=point(A,'lowerarm'+side);
 const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(point(A,'hand'+side));
 if(shoulder.distanceTo(preferred.target)<=reach*.985)return preferred;
 const a=point(B,'spine_03'),b=point(B,'spine_05'),axis=b.clone().sub(a);
 const u=clamp(shoulder.clone().sub(a).dot(axis)/Math.max(axis.lengthSq(),1e-9),.08,.92);
 return surfaceContact(A,B,side,'spine_03','spine_05',u);
}
// Choose a real mat support outside the partner's torso projection. The
// search scores the whole shoulder-to-palm path, not just its end point.
function matSupport(A,B,side,E){
 const {F,L,floor}=E,sg=side==='_l'?1:-1;
 const shoulder=point(A,'upperarm'+side),elbow=point(A,'lowerarm'+side);
 const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(point(A,'hand'+side));
 const y=floor+.065*scale(A);
 const maxSpan=Math.sqrt(Math.max(0,(reach*.985)**2-(shoulder.y-y)**2));
 const span=Math.min(.225*scale(A),maxSpan),preferred=shoulder.clone().addScaledVector(L,-sg*.85*span).addScaledVector(F,-.527*span);preferred.y=y;
 const body=capsules(B).filter(c=>c.type==='core'||c.type==='leg');
 let best=preferred,score=Infinity;
 for(const r of [span,Math.min(maxSpan,.34*scale(A)),maxSpan]){
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4,dir=L.clone().multiplyScalar(-sg*Math.cos(angle)).addScaledVector(F,Math.sin(angle));
   const h=shoulder.clone().addScaledVector(dir,r);h.y=y;
   let cost=h.distanceTo(preferred)*.15;
   for(const c of body){
    const d=closest(shoulder,h,c.a,c.b).distance;
    cost+=Math.max(0,c.r+.045*scale(A)-d)*2;
    cost+=Math.max(0,c.r+.046*scale(A)-closest(h,h,c.a,c.b).distance)*3;
   }
   if(cost<score){score=cost;best=h;}
  }
 }
 return best;
}
function grips(players,ctx,E){
 const {F,L,floor,top,bottom}=E,A=players[top].a,B=players[bottom].a,items=[];
 for(const side of S){
  const sg=side==='_l'?1:-1;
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
    const h=matSupport(A,B,side,E);
    items.push({A,side,target:h,direction:F.clone().negate(),pole:point(A,'upperarm'+side).addScaledVector(L,-sg*.28).add(V(0,.10,0)),label:'mat-post'});
   }else{
    const g2=reachableTrunk(A,B,side,surfaceContact(A,B,side,'spine_03','spine_05',.38,L.clone().multiplyScalar(-sg).addScaledVector(Y,.7)));
    items.push({A,side,...g2,pole:point(A,'upperarm'+side).addScaledVector(L,-sg*.24).add(V(0,-.17,0)),label:'trunk-contact'});
   }
  }else{
   // Standing clinch; owner and defender receive complementary grip slots.
   for(const [P,O,owner] of [[A,B,true],[B,A,false]]){
    const under=ctx.mode==='overhook'?!owner:ctx.mode==='underhook'?owner:(side==='_l'?owner:!owner);
    const near=['_l','_r'].sort((s,t)=>point(P,'upperarm'+side).distanceTo(point(O,'upperarm'+s))-point(P,'upperarm'+side).distanceTo(point(O,'upperarm'+t)))[0];
    const target=ctx.mode==='throw'&&owner?surfaceContact(P,O,side,'spine_03','spine_05',.5):ctx.mode==='sprawl'&&owner?surfaceContact(P,O,side,'upperarm'+near,'lowerarm'+near,.25):surfaceContact(P,O,side,'upperarm'+near,'lowerarm'+near,under?.22:.48);
    const elbow=point(P,'upperarm'+side).add(V(0,under?-.32:.29,0)).addScaledVector(L,sg*(owner?-1:1)*.23);
    items.push({A:P,side,...target,pole:elbow,label:under?'underhook':'overhook'});
   }
  }
 }
 const ref=reference(ctx);
 for(const g of items){
  const gm=elbowPole(g.A,g.side,ref[g.A===A?1:2]);
  g.pole.lerp(gm,ctx.position ? .55 : .18);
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
// Deflect elbows around fixed wrists, and free the legs from arm contacts.
// Refit moving targets after each pass. Do not trade a missed grip for a lower peak.
function refinePair(P,ctx,E,passes){
 const A=P[0].a,B=P[1].a;
 for(let pass=0;pass<passes;pass++){
  const hits=collisions(A,B);
  if(!hits.length||hits[0].depth<.015)break;
  const backups=P.map(p=>snap(p.a));
  const pushes=new Map();
  for(const hit of hits.slice(0,8)){
   for(const [actor,seg,k] of [[A,hit.x,1],[B,hit.y,-1]]){
    if(seg.type==='core'||(!ctx.position&&seg.type==='leg'))continue;
    const joint=actor.B[chain(seg.side,seg.type)[1]];
    if(!pushes.has(joint))pushes.set(joint,V());
    pushes.get(joint).addScaledVector(hit.normal,k*hit.depth);
   }
  }
  for(const actor of [A,B])for(const side of S){
   const push=pushes.get(actor.B['calf'+side]);
   if(push)solveLimb(actor,side,'leg',point(actor,'foot'+side),point(actor,'calf'+side).add(push.clampLength(0,.12)));
  }
  const poles=grips(P,ctx,E).map(({A,side})=>{
   const elbow=A.B['lowerarm'+side],push=pushes.get(elbow);
   return push?pos(elbow).add(push.clampLength(0,.12)):pos(elbow);
  });
  for(let n=0;n<(ctx.position?2:3);n++)grips(P,ctx,E).forEach((g,i)=>solveLimb(g.A,g.side,'arm',g.target,poles[i],g.direction));
  for(const p of P)floorCorrect(p.a,pos(p.frame).y);
  const next=collisions(A,B);
  if((next[0]?.depth??0)>=hits[0].depth||grips(P,ctx,E).some(g=>point(g.A,'hand'+g.side).distanceTo(g.target)>.025)){
   P.forEach((p,i)=>mix(p.a,backups[i],0));break;
  }
 }
}
// Rotate and centre the whole paired pose rigidly: no contact or bone length
// changes. Align the horizontal pelvis-to-pelvis axis with the logical pair.
function alignPair(P,E,ctx){
 const a=point(P[E.top].a,'pelvis'),b=point(P[E.bottom].a,'pelvis');
 const axis=a.clone().sub(b).setY(0),center=a.clone().lerp(b,.5);
 if(axis.lengthSq()>1e-6&&ctx.position!=='mount'){
  const yaw=Math.atan2(axis.clone().normalize().cross(E.F).y,axis.clone().normalize().dot(E.F));
  const q=Q().setFromAxisAngle(Y,yaw);
  for(const p of P){
   const A=p.a,hip=point(A,'pelvis'),dest=hip.clone().sub(center).applyQuaternion(q).add(center);
   worldRotate(A.scene,q.clone().multiply(A.scene.getWorldQuaternion(Q())));
   translate(A,dest.sub(point(A,'pelvis')));
  }
  E.F.applyQuaternion(q);E.L.applyQuaternion(q);
 }
 const delta=E.center.clone().sub(point(P[0].a,'pelvis').lerp(point(P[1].a,'pelvis'),.5)).setY(0);
 for(const p of P)translate(p.a,delta);
}
function gripError(P,ctx,E){return Math.max(0,...grips(P,ctx,E).map(g=>point(g.A,'hand'+g.side).distanceTo(g.target)));}
function projectGrips(P,ctx,E,rounds){
 for(let n=0;n<rounds;n++){
  for(const g of grips(P,ctx,E)){
   // Preserve the interpolated bend when possible. The partner's current
   // articulated surface is used, never a world-space anchor from another frame.
   const pole=point(g.A,'lowerarm'+g.side).lerp(g.pole,.30);
   solveLimb(g.A,g.side,'arm',g.target,pole,g.direction);
  }
  if(gripError(P,ctx,E)<.006)break;
 }
}
// If two mutually moving targets exceed anatomical reach, use the minimum
// bounded horizontal whole-body correction. Keep the pair centre fixed and
// reject any correction that increases collision or pelvis error substantially.
function closeReach(P,ctx,E){
 for(let pass=0;pass<3;pass++){
  const initial=gripError(P,ctx,E);if(initial<=.025)break;
  const before=measurePair(P),saved=P.map(p=>snap(p.a));
  const d=V();
  for(const g of grips(P,ctx,E)){
   if(g.label==='mat-post')continue;
   const h=point(g.A,'upperarm'+g.side),e=point(g.A,'hand'+g.side);
   const v=g.target.clone().sub(e);if(v.length()<.015)continue;
   d.addScaledVector(v,g.A===P[0].a?1:-1);
  }
  d.setY(0).multiplyScalar(.20).clampLength(0,.045);
  if(d.lengthSq()<1e-8)break;
  translate(P[0].a,d);translate(P[1].a,d.clone().negate());
  projectGrips(P,ctx,E,4);
  const after=measurePair(P);
  if(gripError(P,ctx,E)>=initial-.001||after.penetration>before.penetration+.005||after.visualOffset>before.visualOffset+.025){
   P.forEach((p,i)=>mix(p.a,saved[i],0));break;
  }
 }
}
// Recovery of the shared body geometry when a surface is still out of reach.
// Test both translation and torso rotation about the actual pelvis. No bone
// length changes or contact-target clamping are permitted.
function recoverReach(P,ctx,E){
 for(let pass=0;pass<4;pass++){
  const initial=gripError(P,ctx,E);if(initial<=.035)break;
  const before=measurePair(P),saved=P.map(p=>snap(p.a));
  let best=initial,chosen=null;
  for(const g of grips(P,ctx,E).filter(g=>point(g.A,'hand'+g.side).distanceTo(g.target)>.035)){
   const A=g.A,B=P.find(p=>p.a!==A).a;
   const error=g.target.clone().sub(point(A,'hand'+g.side));
   const h=point(A,'pelvis'),shoulder=point(A,'upperarm'+g.side);
   const from=shoulder.clone().sub(h).normalize(),to=g.target.clone().sub(h).normalize();
   const rotation=Q().setFromUnitVectors(from,to);
   for(const kind of [0,1,2,3]){
    P.forEach((p,i)=>mix(p.a,saved[i],0));
    if(kind===0||kind===1){
     const delta=error.clone().clampLength(0,kind===0?.12:.23);
     const horizontal=delta.clone().setY(0).multiplyScalar(.5);
     translate(A,horizontal.clone().add(V(0,delta.y,0)));translate(B,horizontal.negate());
    }else{
     const q=Q().slerp(rotation,kind===2?.18:.36);
     worldRotate(A.scene,q.multiply(A.scene.getWorldQuaternion(Q())));
     translate(A,h.clone().sub(point(A,'pelvis')));
    }
    for(const p of P)floorCorrect(p.a,pos(p.frame).y);
    projectGrips(P,ctx,E,4);
    for(const p of P)floorCorrect(p.a,pos(p.frame).y);
    const m=measurePair(P),e=gripError(P,ctx,E);
    if(e<best-.001&&m.penetration<=Math.max(.06,before.penetration+.018)&&m.corePenetration<=Math.max(.018,before.corePenetration+.005)&&m.visualOffset<=before.visualOffset+.045){
     best=e;chosen=P.map(p=>snap(p.a));
    }
   }
  }
  P.forEach((p,i)=>mix(p.a,(chosen??saved)[i],0));
  if(!chosen)break;
 }
}
// Search alternative knee/foot and elbow bends while preserving segment length.
// Accept a candidate only when it reduces measured overlap and does not
// sacrifice the current reachable grip. Capsules are conservative proxies.
function clearanceSearch(P,ctx,E,passes){
 const A=P[0].a,B=P[1].a;
 const quality=()=>{const h=collisions(A,B);return {h,cost:(h[0]?.depth??0)*3+h.reduce((v,k)=>v+k.depth*k.depth*6,0),error:gripError(P,ctx,E)}};
 let best=quality();
 for(let pass=0;pass<passes&&best.h[0]?.depth>.018;pass++){
  const choices=best.h.slice(0,2).flatMap(h=>[[A,h.x,h.normal,h],[B,h.y,h.normal.clone().negate(),h]]);
  let accepted=false;
  for(const [actor,seg,normal,h] of choices){
   if(seg.type==='core'||(!ctx.position&&seg.type==='leg'))continue;
   const c=chain(seg.side,seg.type),end=point(actor,c[2]),mid=point(actor,c[1]);
   const original=P.map(p=>snap(p.a));
   let saved=null,nextBest=best;
   for(const d of [normal,Y.clone(),E.L.clone(),E.L.clone().negate()]){
    P.forEach((p,i)=>mix(p.a,original[i],0));
    const shift=d.clone().multiplyScalar(clamp(h.depth*1.6,.035,.16));
    solveLimb(actor,seg.side,seg.type,end.clone().addScaledVector(shift,seg.type==='leg'?.8:0),mid.clone().add(shift));
    for(const p of P)floorCorrect(p.a,pos(p.frame).y);
    projectGrips(P,ctx,E,2);
    for(const p of P)floorCorrect(p.a,pos(p.frame).y);
    const candidate=quality();
    if(candidate.cost<nextBest.cost-1e-5&&(candidate.h[0]?.depth??0)<=(best.h[0]?.depth??0)+.002&&candidate.error<=Math.max(.025,best.error+.003)){
     nextBest=candidate;saved=P.map(p=>snap(p.a));
    }
   }
   P.forEach((p,i)=>mix(p.a,(saved??original)[i],0));
   if(saved){best=nextBest;accepted=true;break;}
  }
  if(!accepted)break;
 }
}
// A second stage resolves collisions that a single limb cannot avoid. Move
// the paired bodies only within a bounded neighbourhood of the reference,
// then restore the leg supports and reproject the live contact surfaces.
function adjustGround(P,ctx,E,passes=2){
 if(!ctx.position)return;
 const A=P[ctx.top].a,B=P[1-ctx.top].a;
 const quality=()=>{const m=measurePair(P);return {m,e:gripError(P,ctx,E),cost:m.penetration*2+m.totalPenetration*.25+m.corePenetration*2+m.visualOffset*.35}};
 let best=quality();
 for(let pass=0;pass<passes;pass++){
  if(best.m.penetration<.035&&best.m.visualOffset<.09)break;
  const old=P.map(p=>snap(p.a));
  const topError=pos(P[ctx.top].frame).sub(point(A,'pelvis')).setY(0);
  const bottomError=pos(P[1-ctx.top].frame).sub(point(B,'pelvis')).setY(0);
  const align=topError.sub(bottomError).multiplyScalar(.5).clampLength(0,.085);
  const hit=collisions(P[0].a,P[1].a)[0];
  const normal=hit?hit.normal.clone().multiplyScalar(ctx.top===0?1:-1):V();
  const candidates=[
   [align,V()],[align.clone().multiplyScalar(.5),V()],
   [V(),V(0,.055,0)],[V(),V(0,.105,0)],
   [normal.clone().setY(0).clampLength(0,.055),V(0,.035,0)],
   [normal.clone().setY(0).clampLength(0,.085),V(0,.07,0)],
   [align.clone().multiplyScalar(.7),V(0,.065,0)]
  ];
  let next=best,saved=null;
  for(const [d,vertical] of candidates){
   if(d.lengthSq()+vertical.lengthSq()<1e-8)continue;
   P.forEach((p,i)=>mix(p.a,old[i],0));
   const feet=[A,B].map(a=>S.map(side=>({side,end:point(a,'foot'+side),pole:point(a,'calf'+side)})));
   translate(A,d.clone().add(vertical));translate(B,d.clone().negate());
   for(const [i,a] of [A,B].entries())for(const f of feet[i]){
    solveLimb(a,f.side,'leg',f.end,f.pole);
   }
   for(const p of P)floorCorrect(p.a,pos(p.frame).y);
   projectGrips(P,ctx,E,3);
   for(const p of P)floorCorrect(p.a,pos(p.frame).y);
   const v=quality();
   if(v.e<=Math.max(.035,best.e+.002)&&v.m.penetration<=Math.max(.018,best.m.penetration+.002)&&v.m.corePenetration<=Math.max(.005,best.m.corePenetration+.002)&&v.m.visualOffset<=best.m.visualOffset+.005&&v.cost<next.cost-.002){
    next=v;saved=P.map(p=>snap(p.a));
   }
  }
  P.forEach((p,i)=>mix(p.a,(saved??old)[i],0));
  if(!saved)break;best=next;
 }
}
function snap(A){return {position:A.scene.position.clone(),hip:A.scene.parent.worldToLocal(point(A,'pelvis')),q:A.scene.quaternion.clone(),bones:A.bones.map(b=>b.quaternion.clone())};}
function mix(A,old,u){
 // The scene origin is near the feet; blending it during a fall rotates
 // the hips around a metre-long lever. Blend the actual pelvis instead.
 const hip=A.scene.parent.worldToLocal(point(A,'pelvis')).lerp(old.hip,1-u);
 A.scene.position.lerpVectors(old.position,A.scene.position,u);
 A.scene.quaternion.copy(old.q.clone().slerp(A.scene.quaternion,u));
 A.bones.forEach((b,i)=>b.quaternion.copy(old.bones[i].clone().slerp(b.quaternion,u)));update(A);
 translate(A,A.scene.parent.localToWorld(hip).sub(point(A,'pelvis')));
}
export class NexusPair{
 constructor(players,{iterations=4,enabled=true}={}){if(players.length!==2||players.some(p=>!p.a?.B))throw Error('NEXUS exige deux HUMANUM');this.players=players;this.iterations=iterations;this.enabled=enabled;this.last=null;this.key='';this.transition=null;this.metrics={};this.cachedKey=null;}
 step(s,dt){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const P=this.players,ctx=this.enabled?identify(s):null;
  const key=ctx?ctx.position+'-'+ctx.mode+'-'+ctx.top:'';
  if(key!==this.key){this.transition=this.last?{from:this.last,elapsed:0,duration:ctx?.position ? .30:.19}:null;this.key=key}
  const before=ctx?measurePair(P):null;let grip=[],E=null;
  // Static ground holds are deterministic. Reuse the local articulated pose
  // only when the two world frames and all pose-driving inputs are identical.
  // Never reuse a result across a transition, gameplay change or morph swap.
  const signature=ctx?JSON.stringify([key,this.iterations,s.fighters.map(f=>[f.stance,f.progress]),P.map(p=>{p.frame.updateWorldMatrix(true,false);return p.frame.matrixWorld.elements})]):null;
  if(ctx&&!this.transition&&this.last&&signature===this.cachedKey){
   P.forEach((p,i)=>mix(p.a,this.last[i],0));
   this.metrics={...this.metrics,before,after:measurePair(P),cacheHit:true};
   return this.metrics;
  }

  if(ctx){
   E=ctx.position?layout(P,ctx,s):standingLayout(P,ctx,s,basis(P,ctx.top));
   // All targets are computed from the same paired pose before either actor is corrected.
   for(let round=0;round<2;round++){
    grip=grips(P,ctx,E);for(const g of grip){solveLimb(g.A,g.side,'arm',g.target,g.pole,g.direction);if(g.label!=='mat-post')gripFingers(g.A,g.side)}
   }
   for(const p of P)floorCorrect(p.a,pos(p.frame).y);
   collisionCorrect(P,ctx,E,this.iterations);
   // The partner moved during collision resolution. Re-solve both arms in
   // role order, then re-evaluate the actual anchors on the final skeleton.
   for(let round=0;round<(ctx.position?2:5);round++){
    for(const g of grips(P,ctx,E))solveLimb(g.A,g.side,'arm',g.target,g.pole,g.direction);
   }
   refinePair(P,ctx,E,Math.min(3,this.iterations));
   if(ctx.position)alignPair(P,E,ctx);
   if(this.iterations>0)clearanceSearch(P,ctx,E,Math.min(3,this.iterations));

  }
  if(this.transition){const t=this.transition;t.elapsed+=dt;const alpha=smooth(t.elapsed/t.duration);P.forEach((p,i)=>mix(p.a,t.from[i],alpha));if(alpha>=1)this.transition=null;}
  if(ctx||this.transition)for(const p of P)floorCorrect(p.a,pos(p.frame).y);
  if(ctx&&this.transition&&this.iterations>0){
   projectGrips(P,ctx,E,5);
   closeReach(P,ctx,E);
   recoverReach(P,ctx,E);
   clearanceSearch(P,ctx,E,Math.min(3,this.iterations));
   for(const p of P)floorCorrect(p.a,pos(p.frame).y);
  }
  if(ctx?.position&&this.iterations>0){
   adjustGround(P,ctx,E,2);
   clearanceSearch(P,ctx,E,1);
  }
  // Re-evaluate the moving partner AFTER collision correction and blending.
  // Never report a lock during entry or count an unreachable wrist as a grip.
  if(ctx)grip=grips(P,ctx,E);
  const after=ctx?measurePair(P):null;
  const errors=grip.map(g=>point(g.A,'hand'+g.side).distanceTo(g.target));
  this.metrics={active:!!ctx,mode:ctx?.mode??'standing',position:ctx?.position??null,top:ctx?.top??null,transition:!!this.transition,
   before,after,grappleMapLine:ctx?reference(ctx)[0]:null,contacts:grip.map((g,i)=>({actor:g.A.id,side:g.side,kind:g.label,residual:errors[i],status:this.transition?'transition':errors[i]>.05?'miss':'near'})),
   contactResidual:Math.max(0,...errors),contactsWithin50mm:this.transition?0:errors.filter(x=>x<=.05).length,reachableContacts:errors.filter(x=>x<=.05).length,iterations:ctx?this.iterations:0,source:'GrappleMap pose constraints + HUMANUM IK (no mocap)'};
  this.cachedKey=ctx&&!this.transition?signature:null;
  this.last=P.map(p=>snap(p.a));return this.metrics;
 }
 reset(){this.last=null;this.key='';this.transition=null;this.metrics={};this.cachedKey=null;}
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
