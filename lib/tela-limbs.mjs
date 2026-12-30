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
 const {smoothstep:smooth,lerp}=T.MathUtils
 const sign=suffix==='l'?1:-1
 const clavicle=bones.findIndex(b=>b.name==='clavicle_'+suffix)
 const spine=bones.findIndex(b=>b.name==='spine_03')
 if(arm&&(clavicle<0||spine<0))throw Error('Épaule UAL manquante.')
 // Scale grading from the actual shoulder reach of the two UAL bind poses.
 const broad=smooth(Math.abs(a.p.x),.15,.215)
 function project({side,layer},[u,v]){
  const t=v/600,theta=(u-250)*Math.PI/500
  const p=t<=joint?a.p.clone().lerp(b.p,t/joint):b.p.clone().lerp(c.p,(t-joint)/(1-joint))
  const face=side==='front'?1:-1,z=face*Math.cos(theta),lateral=Math.sin(theta)
  const n=arm?new T.Vector3(0,lateral,z):new T.Vector3(lateral,0,z)
  const margin=ease+layer*.011,hem=smooth(t,.72,1)
  if(arm){
   // A high sleeve cap overlaps the clavicle. Leave clearance beneath
   // the axilla where the arm folds against the side of the trunk.
   const cap=1-smooth(t,0,.26)
   const crown=smooth(lateral,-.92,.93)
   const distal=smooth(t,.24,.68)
   const elbow=1-smooth(Math.abs(t-joint),.01,.17)
   const radius=.066+.019*broad-.011*distal+.006*elbow-.021*hem+.001*look.cuffWidth*hem
   const r=Math.max(.035,radius+margin+(.014+.006*broad)*(1-smooth(t,.23,.47)))
   p.x-=sign*(.01+.045*crown)*cap
   p.y+=lateral*(r+(.018+.001*broad)*cap*crown)-(.009+.007*broad)*(1-hem)*(1-cap)
   p.z+=z*(r+.031*cap)-.006*broad+.009*cap
  }else{
   // Quarter ellipse at the belt, circular cross section at the fork.
   // Preserve the seat depth while merging the two half-rings. Both
   // medial edges end at the same four-way stitch at v=105.
   const waist=1-smooth(t,.058,.175)
   const knee=1-smooth(Math.abs(t-joint),0,.19)
   const upper=1-smooth(t,.19,.47)
   const calf=1-smooth(Math.abs(t-.66),.035,.13)
   const room=.001*(look.ankleWidth*hem+look.kneeRoom*knee)
   const r=Math.max(.042,.082+.025*upper+.011*calf-.025*hem+room+margin)
   const hip=Math.abs(a.p.x)
   const inward=lerp(hip,Math.min(r,hip-.005),smooth(t,.175,.29))
   const phi=(sign>0?u:500-u)*Math.PI/1000
   const nx=sign*Math.sin(phi),nz=face*Math.cos(phi)
   const circleX=p.x+lateral*(lateral*sign<0?inward:r)
   const depth=r+.017*upper+.013*knee+(face<0?.036*upper+.011*calf:0)
   const circleZ=p.z+z*depth+.023*upper-.019*calf-.003*knee
   p.x=lerp(circleX,nx*(.203+margin),1-smooth(t,.091,.175))
   p.z=lerp(circleZ,a.p.z+nz*(.163+margin),waist)+.012*waist*(1-waist)*face*Math.sin(2*phi)
   p.y+=.034*(1-smooth(t,.002,.175))+.03*(1-smooth(t,.14,.34))
   n.lerp(new T.Vector3(nx,0,nz),waist).normalize()
  }
  return {x:p.x,y:p.y,z:p.z,n}
 }
 function weights(point,ids,w){
  const axis=arm?'x':'y'
  const t=(point[axis]-a.p[axis])/(c.p[axis]-a.p[axis])
  if(arm){
   // Split the proximal blend between clavicle on top and thorax below.
   // The distal blend starts before the geometric pivot on the broad rig.
   const root=1-smooth(t,-.16,.205)
   const shoulder=smooth(point.y-a.p.y,-.092,.036)
   const elbow=smooth(t,joint-.150-.026*broad,joint+.150-.026*broad)
   ids.push(a.id,b.id,clavicle,spine)
   w.push(1-root-elbow,elbow,root*shoulder,root*(1-shoulder))
  }else{
   const medial=1-smooth(Math.abs(point.x),0,.135)
   const pelvisWeight=1-smooth(t,-.116,.201+.108*medial)
   const knee=smooth(t,joint-.123,joint+.103)
   const opposite=.5*medial*(1-smooth(t,.175,.315))
   const thigh=1-knee-pelvisWeight
   ids.push(a.id,b.id,pelvis,other)
   w.push(thigh*(1-opposite),knee,pelvisWeight,thigh*opposite)
  }
 }
 return {project,weights,joint}
}
