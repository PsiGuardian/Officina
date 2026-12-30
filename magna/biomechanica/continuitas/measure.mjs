// Independent audit: source-contact windows common to both renderings, not solver flags.
// Both feet must be near the floor at acquisition. A window ends on source release.
export class PairedContactMeasure{
 constructor(){this.reset();}
 reset(){this.ref=[null,null];this.max=[0,0];this.sum=[0,0];this.count=0;this.windows=0;this.current=[0,0];}
 update(source,before,after){
  this.current=[0,0];
  for(let i=0;i<2;i++){
   const a=before[i],b=after[i];
   if(!source[i]){this.ref[i]=null;continue;}
   if(!this.ref[i]&&a.y<.115&&b.y<.115){this.ref[i]=[a.clone(),b.clone()];this.windows++;}
   if(this.ref[i]){
    const ds=[Math.hypot(a.x-this.ref[i][0].x,a.z-this.ref[i][0].z),Math.hypot(b.x-this.ref[i][1].x,b.z-this.ref[i][1].z)];
    this.count++;for(let k=0;k<2;k++){this.max[k]=Math.max(this.max[k],ds[k]);this.sum[k]+=ds[k];this.current[k]=Math.max(this.current[k],ds[k]);}
   }
  }
  return this.current;
 }
 get mean(){return this.sum.map(v=>v/Math.max(1,this.count));}
}
