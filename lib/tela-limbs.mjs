import * as T from 'three'

export const zones={torso:'Buste',arm_l:'Manche G',arm_r:'Manche D',leg_l:'Jambe G',leg_r:'Jambe D'}

// The chart runs from attachment to cuff. Both half-shells use the
// same transverse coordinate. The editor retains the two flanks.
export function pairOfLimbs(kind){
 const arm=kind==='arm',pieces=[],seams=[]
 for(const suffix of ['l','r']){
  const start=pieces.length
  for(const side of ['front','back']){
   pieces.push({zone:kind+'_'+suffix,side,layer:0,color:arm?'#346d73':'#344766',trim:'none',logo:null,
    points:arm?[[0,62,220,16],[500,0],[500,564],[0,564]]:
     suffix==='l'?[[0,0],[500,0],[500,596],[0,596],[0,105]]:[[0,0],[500,0],[500,105],[500,596],[0,596]]})
  }
  for(const edge of arm||suffix==='l'?[1,3]:[2,4])seams.push([start,edge,start+1,edge,false])
 }
 // Join both legs from waist to crotch on the front and back.
 if(!arm)for(const i of [0,1])seams.push([i,4,i+2,1,true])
 return {pieces,seams}
}

export function limbFrame(ref,zone,look){
 const arm=zone.startsWith('arm'),suffix=zone.slice(-1)
 const {bones,boneInverses}=ref.skeleton
 const chain=(arm?['upperarm','lowerarm','hand']:['thigh','calf','foot']).map(label=>{
  const id=bones.findIndex(b=>b.name===label+'_'+suffix)
  if(id<0)throw Error('Articulation UAL manquante · '+label)
  return {id,p:new T.Vector3().setFromMatrixPosition(boneInverses[id].clone().invert())}
 })
 const [a,b,c]=chain
 const pelvis=bones.findIndex(b=>b.name==='pelvis')
 if(pelvis<0)throw Error('Bassin UAL manquant.')
 const other=arm?0:bones.findIndex(b=>b.name==='thigh_'+(suffix==='l'?'r':'l'))
 if(other<0)throw Error('Cuisse UAL manquante.')
 const span=a.p.distanceTo(b.p)+b.p.distanceTo(c.p)
 const joint=a.p.distanceTo(b.p)/span
 const long=arm?!['tank','tee','v'].includes(look.top)||look.jacket!=='off':!['short','bermuda'].includes(look.lower)
 const ease=.001*(look.ease+(arm?look.sleeve:look.leg))+(long?.021:.008)
 const smooth=T.MathUtils.smoothstep
 function project({side,layer},[u,v]){
  const t=v/600,theta=(u-250)*Math.PI/500
  const p=t<=joint?a.p.clone().lerp(b.p,t/joint):b.p.clone().lerp(c.p,(t-joint)/(1-joint))
  const z=(side==='front'?1:-1)*Math.cos(theta),lateral=Math.sin(theta)
  const n=arm?new T.Vector3(0,lateral,z):new T.Vector3(lateral,0,z)
  const bend=smooth(t,joint-.16,joint+.17)
  const hem=smooth(t,.72,1)
  const radius=arm?.088-.024*bend-.019*hem+.001*look.cuffWidth*hem:
   .117-.037*smooth(t,.08,.47)-.022*hem+.001*(look.ankleWidth*hem+look.kneeRoom*(1-smooth(Math.abs(t-joint),0,.23)))
  const r=Math.max(.035,radius+ease+layer*.011)
  p.addScaledVector(n,r)
  if(!arm){
   const sign=suffix==='l'?1:-1
   // Leave the inner thigh on its own side of the sagittal plane.
   if(n.x*sign<0)p.x=sign*(Math.abs(a.p.x)+n.x*sign*Math.min(r,Math.abs(a.p.x)-.003*smooth(t,.175,.22)))
   // Quarter-ellipse at the waist, closing to two half-cylinders at the fork.
   const waist=1-smooth(t,.015,.175)
   if(waist>0){
    const phi=(sign>0?u:500-u)*Math.PI/1000
    const nx=sign*Math.sin(phi),nz=(side==='front'?1:-1)*Math.cos(phi)
    p.x=T.MathUtils.lerp(p.x,nx*(.225+ease+.011*layer),waist)
    p.z=T.MathUtils.lerp(p.z,a.p.z+nz*(.157+ease+.011*layer),waist)
    p.y+=.064*waist
    n.lerp(new T.Vector3(nx,0,nz),waist).normalize()
   }
  }
  return {x:p.x,y:p.y,z:p.z,n}
 }
 function weights(point,ids,w){
  const axis=arm?'x':'y'
  const t=(point[axis]-a.p[axis])/(c.p[axis]-a.p[axis])
  const mix=smooth(t,joint-.145,joint+.145)
  // Share the two thighs symmetrically at the fork, then taper out
  // the contralateral bone to recover independent strides below it.
  const hip=arm?0:1-smooth(t,-.055,.265)
  const opposite=arm?0:.5*(1-smooth(Math.abs(point.x),.008,.132))*(1-smooth(t,.175,.34))
  const thigh=1-mix-hip
  ids.push(a.id,b.id,pelvis,other)
  w.push(thigh*(1-opposite),mix,hip,thigh*opposite)
 }
 return {project,weights,joint}
}
