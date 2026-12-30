// Pure, unit-tested geometry for fixed-length limbs, continuity and distance policies.
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,s)=>a.map(v=>v*s);
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a);
export const unit=a=>norm(a)>1e-10?scale(a,1/norm(a)):[0,0,0];
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function hermite(offset,velocity,elapsed,duration){
 const u=clamp(elapsed/duration,0,1),h00=(1+2*u)*(1-u)**2,h10=u*(1-u)**2;
 return add(scale(offset,h00),scale(velocity,duration*h10));
}
// Analytic two-link solution. Preserve current knee-plane; report unreachable targets.
export function twoLink(hip,knee,ankle,target,limits={min:0.03,max:Math.PI-.015}){
 const l1=norm(sub(knee,hip)),l2=norm(sub(ankle,knee));
 if(l1<1e-6||l2<1e-6)return null;
 const direction=sub(target,hip),length=norm(direction),axis=length>1e-8?unit(direction):unit(sub(ankle,hip));
 const distanceFor=theta=>Math.sqrt(Math.max(0,l1*l1+l2*l2-2*l1*l2*Math.cos(theta)));
 const distance=clamp(length,Math.max(1e-5,distanceFor(limits.min)),distanceFor(limits.max));
 const along=(l1*l1-l2*l2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const pole=sub(knee,hip),perp=sub(pole,scale(axis,dot(pole,axis)));
 let bend=unit(perp);
 if(norm(bend)<.5){
  const fallback=Math.abs(axis[1])<.9?[0,1,0]:[0,0,1];bend=unit(sub(fallback,scale(axis,dot(fallback,axis))));
 }
 const end=add(hip,scale(axis,distance)),mid=add(add(hip,scale(axis,along)),scale(bend,height));
 return {knee:mid,ankle:end,unreachable:norm(sub(end,target)),lengths:[l1,l2],angle:Math.acos(clamp((l1*l1+l2*l2-distance*distance)/(2*l1*l2),-1,1))};
}
export function point(c,t,name){
 const k=c.posnames.indexOf(name)*3;if(k<0)return null;
 const x=clamp(t/c.meta.dt,0,c.meta.n-1),i=Math.floor(x),j=Math.min(i+1,c.meta.n-1),u=x-i;
 return c.points[i].slice(k,k+3).map((v,n)=>v+(c.points[j][k+n]-v)*u);
}
// Only measured motion already in the corpus. Range is a virtual rehearsal cue, not hit validation.
export function reachEnvelope(c){
 const m=c.meta;if(m.kind!=='strike'||!m.side)return null;
 const part=m.side+(m.limb==='leg'?'Foot':'Hand'),t=m.apex??m.duration*.5;
 const a=point(c,t,part),root=point(c,t,'Hips');if(!a||!root)return null;
 const v=sub(a,root),r=Math.hypot(v[0],v[2]);
 return {normalizedReach:r,normalizedElevation:v[1],time:t,lower:Math.max(.15,r-.13),upper:r+.13};
}
export function distanceIntent(distance,interval,hysteresis=.045){
 if(!Number.isFinite(distance)||!interval||distance<0)return 'idle';
 if(distance>interval.upper+hysteresis)return 'forward';
 if(distance<interval.lower-hysteresis)return 'back';
 return 'idle';
}
export const postureFrom=c=>c.meta.postureFrom??(c.meta.action==='rise'?'crouched':'standing');
export const postureTo=c=>c.meta.postureTo??(c.meta.action==='crouch'?'crouched':'standing');
