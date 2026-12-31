// Periodic cubic tracks for in-place gait. The GLB and the original mixer
// actions stay untouched. Cache once per authored or retargeted clip.
const cache=new WeakMap();
const LINEAR=2301; // Three.InterpolateLinear
export const isGait=clip=>/(?:^|[_ .-])(walk|walking|marche|jog|jogging|run|running|course|sprint)(?:$|[_ .-])/i.test(clip?.naturalitas?.source??clip?.name??'');
function periodic(track,duration){
 const {times,values}=track,n=times.length-1,k=track.getValueSize();
 const quat=track.name.endsWith('.quaternion')&&k===4;
 if(n<4||(!quat&&!(k===3&&track.name.endsWith('.position')))||times[0]!==0||
    Math.abs(times[n]-duration)>1e-5||track.getInterpolation()!==LINEAR)return track;
 const data=Float64Array.from(values);
 function dot(a,b){let v=0;for(let j=0;j<k;j++)v+=data[a+j]*data[b+j];return v;}
 for(let i=1;i<=n;i++){
  if(!(times[i]>times[i-1]))return track;
  if(quat&&dot((i-1)*k,i*k)<0)for(let j=0;j<k;j++)data[i*k+j]*=-1;
 }
 // Reject large discontinuities, including root motion and noncyclic takes.
 let gap=0;
 for(let j=0;j<k;j++)gap+=(data[j]-data[n*k+j])**2;
 if(!Number.isFinite(gap)||gap>(quat ? .04 : .0025))return track;
 for(let j=0;j<k;j++)data[j]=data[n*k+j]=(data[j]+data[n*k+j])/2;
 const out=track.clone(),v=out.values,tangent=new Float64Array(v.length);
 for(let i=0;i<n;i++){
  const prev=(i+n-1)%n,next=(i+1)%n;
  const left=times[i||n]-times[i?i-1:n-1],right=times[i+1]-times[i];
  // Short, symmetric filter around each foot exchange. Fade to zero
  // outside the contact window. Weight by time for nonuniform keys.
  const blend=.5*Math.max(0,1-Math.min(i,n-i,Math.abs(i-n/2))/2.5);
  let length=0;
  for(let j=0;j<k;j++){
   const avg=(right*data[prev*k+j]+left*data[next*k+j])/(left+right);
   const x=data[i*k+j]*(1-blend)+blend*avg;
   v[i*k+j]=x;length+=x*x;
  }
  if(quat){
   if(length<1e-10)return track;
   for(let j=0;j<k;j++)v[i*k+j]/=Math.sqrt(length);
  }
 }
 v.set(v.subarray(0,k),n*k);
 for(let i=0;i<n;i++){
  const prev=(i+n-1)%n,next=(i+1)%n;
  const span=times[i+1]-(i?times[i-1]:times[n-1]-duration);
  for(let j=0;j<k;j++)tangent[i*k+j]=(v[next*k+j]-v[prev*k+j])/span;
 }
 tangent.set(tangent.subarray(0,k),n*k);
 // Retain Three's interval search, endpoint behaviour and mixer buffers.
 const create=out.createInterpolant;
 out.createInterpolant=function(buffer){
  const sampler=create.call(this,buffer);
  sampler.interpolate_=function(i,t0,t,t1){
   const h=t1-t0,u=(t-t0)/h,b=u*u*(3-2*u),c=h*u*(1-u)*(1-u),d=h*u*u*(u-1);
   const result=this.resultBuffer;
   let norm=0;
   for(let j=0;j<k;j++){
    const r=i*k+j,l=r-k;
    const x=v[l]+b*(v[r]-v[l])+c*tangent[l]+d*tangent[r];
    result[j]=x;norm+=x*x;
   }
   if(quat){const inv=1/Math.sqrt(norm);for(let j=0;j<k;j++)result[j]*=inv;}
   return result;
  };
  return sampler;
 };
 return out;
}
export function gaitLoop(clip,assigned=false){
 if(!clip||(!assigned&&!isGait(clip)))return clip;
 if(cache.has(clip))return cache.get(clip);
 const tracks=clip.tracks.map(t=>periodic(t,clip.duration));
 if(tracks.every((t,i)=>t===clip.tracks[i])){cache.set(clip,clip);return clip;}
 const result=new clip.constructor(clip.name,clip.duration,tracks,clip.blendMode);
 if(clip.naturalitas)result.naturalitas=clip.naturalitas;
 cache.set(clip,result);cache.set(result,result);
 return result;
}
