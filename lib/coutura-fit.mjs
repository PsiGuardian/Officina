import * as T from 'three'
import {allowance} from './adhaesio.mjs'
import {limbFrame} from './tela-limbs.mjs'
import {relaxTextile} from '../vendor/frameworks/hydros/cd6ca5615643c53e01bc6ffb913a182594e33cc7/textile.js'
import {chart,stitches} from './coutura-cut.mjs'

const {smoothstep,lerp,clamp}=T.MathUtils

// UAL-only torso chart. The marks at 0 and 500 meet at the side seams.
// Each side sees the same horizontal axis, including on the back panel.
function wrap(form,m,look){
 const {chest,waist,hips}=form.sections
 const ease=(look.ease+look.gap+12+(look.jacket==='off'?0:24))*.001
 // Match the native flared hem in SARTORIA, including its non-anatomical
 // radius. A contour estimated from the bare waist alone clips the shirt.
 const profiles=[
  [0,m.shoulder+.018,.136,-.04],
  [175,chest.width*.0005+.019,Math.max(.168,chest.depth*.0005+.036),m.shoulder<.18?.014:-.001],
  [321,waist.width*.0005+.022,Math.max(.142,waist.depth*.0005+.034),.004],
  [521,Math.max(.219,hips.width*.0005+.012),Math.max(.168,hips.depth*.0005+.050),-.037]
 ]
 return ({side,layer},[u,v])=>{
  const k=v<165?0:v<365?1:2,a=profiles[k],b=profiles[k+1]
  const t=smoothstep(v,a[0],b[0]),mix=i=>lerp(a[i],b[i],t)
  const margin=ease+layer*.014
  const shoulder=Math.sin(Math.PI*.5*clamp(v/90,0,1))
  const angle=(u-250)*Math.PI/500
  const X=Math.sin(angle),Z=(side==='front'?1:-1)*Math.cos(angle)
  const back=side==='back'?.043*(1-smoothstep(v,245,399)):0
  const x=X*(mix(1)+margin),z=mix(3)+Z*(mix(2)+margin+back)*shoulder*(1+.28*X*X)
  const y=lerp(m.neck+.059+layer*.014,m.waist-.052,v/600)-.012*X*X*(1-smoothstep(v,0,135))
  const n=new T.Vector3(X,1-shoulder,Z*shoulder).normalize()
  return {x,y,z,n}
 }
}

// Interpolate over native UAL trunk bones in the bind pose. Equal
// positions on either side of a stitch receive identical skin weights.
function spineWeights(ref){
 const {bones,boneInverses}=ref.skeleton
 const chain=['pelvis','spine_01','spine_02','spine_03'].map(name=>{
  const id=bones.findIndex(b=>b.name===name)
  if(id<0)throw Error('Colonne UAL incompatible.')
  const y=boneInverses[id].clone().invert().elements[13]
  return {id,y:y+.048}
 })
 return (y,j,w)=>{
  let k=1
  while(k<3&&y>chain[k].y)k++
  // Cubic B-spline over four vertebrae avoids concentrating rotation
  // on the one row crossing a short spinal segment.
  const a=chain[k-1],b=chain[k],t=clamp((y-a.y)/(b.y-a.y),0,1),u=1-t
  j.push(chain[Math.max(0,k-2)].id,a.id,b.id,chain[Math.min(3,k+1)].id)
  w.push(u**3/6,(4-6*t*t+3*t**3)/6,(4-6*u*u+3*u**3)/6,t**3/6)
 }
}

// Display details use the actual fitted triangles. Their colors survive
// vertex-only transfer to the renderer. No external textures or scripts.
function finish(panel,xyz,faces,rgb){
 const {piece:p,vertices:v,triangles:f}=panel
 if(p.trim==='none'&&!p.logo)return
 const side=p.side==='front'?1:-1
 const box=new T.Box2().setFromPoints(v.map(([x,y])=>new T.Vector2(x,y)))
 const cx=box.getCenter(new T.Vector2()).x,top=box.min.y
 const {x:width,y:height}=box.getSize(new T.Vector2())
 const color=new T.Color(p.color),accent=color.clone().multiplyScalar(.53),gold=new T.Color('#e6c286')
 const at=(x,y)=>{
  for(let i=0;i<f.length;i+=3){
   const a=f[i],b=f[i+1],c=f[i+2]
   const [ax,ay]=v[a],[bx,by]=v[b],[cx,cy]=v[c]
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   if(Math.abs(det)<1e-8)continue
   const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det
   const w=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det
   if(u< -1e-5||w< -1e-5||u+w>1.00001)continue
   const point=[0,1,2].map(d=>u*xyz[3*a+d]+w*xyz[3*b+d]+(1-u-w)*xyz[3*c+d]+(d===2?side*.003:0))
   point.anchor=u>=w&&u>=1-u-w?a:w>=1-u-w?b:c
   return point
  }
 }
 function patch(x,y,w,h,tint,round=false){
  const vs=round?Array.from({length:10},(_,i)=>at(x+w*Math.cos(i*Math.PI/5),y+h*Math.sin(i*Math.PI/5))):
   [at(x,y),at(x+w,y),at(x+w,y+h),at(x,y+h)]
  if(vs.some(a=>!a))return
  const start=xyz.length/3
  for(const a of vs){panel.attach.push(a.anchor);xyz.push(...a);rgb.push(tint.r,tint.g,tint.b)}
  for(let i=2;i<vs.length;i++)faces.push(start,start+i-1,start+i)
 }
 if(p.trim==='buttons')for(let i=0;i<6;i++)patch(cx,top+height*(.22+i*.136),6,7,gold,true)
 if(p.trim==='zip')for(let i=0;i<50;i++)patch(cx-4,top+height*i/50,8,height/50,i%2?gold:accent)
 if(p.trim==='pocket'){
  const x=cx+width*.07,y=top+height*.48
  for(let i=0;i<6;i++)for(let j=0;j<6;j++)patch(x+i*width*.038,y+j*height*.034,width*.038,height*.034,j?accent:gold)
 }
 if(p.logo){
  const size=Math.min(90,width*.29,height*.36)/16
  for(let i=0;i<256;i++){
   const k=i*4,alpha=p.logo[k+3]/255
   if(!alpha)continue
   const ink=new T.Color().setRGB(p.logo[k]/255,p.logo[k+1]/255,p.logo[k+2]/255,T.SRGBColorSpace)
   patch(cx-width*.17+(i%16-8)*size,top+height*.32+((i>>4)-8)*size,size,size,color.clone().lerp(ink,alpha))
  }
 }
}

// Sample the garment actually being worn. Index its outer shell by
// horizontal bands, excluding the outstretched sleeves of the bind pose.
// Build local supporting planes only. HYDROS projects the constraints.
function supports(meshes,m){
 const bins=new Map(),cell=.04
 for(const mesh of meshes){
  const g=mesh.geometry,p=g.attributes.position
  for(let i=0;i<g.userData.garment.outerCount;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(y<m.waist-.1||y>m.neck+.075||Math.abs(x)>(y>m.neck-.18?m.shoulder+.008:.27))continue
   const k=Math.floor(y/cell)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(x,y,z)
  }
 }
 return ({x,y,z,n},layer)=>{
  let push=0
  const k=Math.floor(y/cell)
  for(let b=k-2;b<=k+2;b++){
   const a=bins.get(b)
   if(!a)continue
   for(let j=0;j<a.length;j+=3){
    const dx=a[j]-x,dy=a[j+1]-y,dz=a[j+2]-z
    const h=dx*n.x+dy*n.y+dz*n.z
    if(h<-.05||h>.05)continue
    const tangent=dx*dx+dy*dy+dz*dz-h*h
    if(tangent<.0036)push=Math.max(push,(h+.012+.014*layer)*(1-tangent/.0036)**2)
   }
  }
  return Math.min(push,.04)
 }
}

function sew(design,form,m,r,under){
 const panels=[],positions=[],triangles=[],pins=[],planes=[],seams=[]
 const project=wrap(form,m,r),lift=supports(under,m)
 for(const piece of design.pieces){
  const {vertices,triangles:f}=chart(piece),start=positions.length/3
  if(start+vertices.length>32000)throw Error('Patron trop dense. Simplifiez quelques contours.')
  const frame=piece.zone?limbFrame(form.refs.torso,piece.zone,r):null
  const normals=[]
  panels.push({piece,start,vertices,triangles:f,frame,normals,attach:[]})
  const minY=Math.min(...vertices.map(v=>v[1]))
  for(const uv of vertices){
   const i=positions.length/3,point=(frame?.project??project)(piece,uv),{x,y,z,n}=point
   normals.push(Math.round(n.x*1000)||0,Math.round(n.y*1000)||0,Math.round(n.z*1000)||0)
   const clearance=(frame?0:lift(point,piece.layer))+allowance(piece,uv[0],uv[1])
   // Grade before pinning. An anchor inside the support cannot be
   // recovered by the subsequent relaxation.
   const target=[x+n.x*clearance,y+n.y*clearance,z+n.z*clearance]
   positions.push(...target)
   // Keep belt and neckline pins. The fork and sleeve crowns follow
   // their welded seams within the solver's bounded skin envelope.
   if(!piece.zone?.startsWith('arm_')&&uv[1]<=minY+1)pins.push(i)
   planes.push(i,n.x,n.y,n.z,n.x*x+n.y*y+n.z*z+clearance)
  }
  for(const i of f)triangles.push(start+i)
 }
 const stitch=(i,edge,j)=>panels[i].start+(edge*stitches+j)%(panels[i].piece.points.length*stitches)
 for(const [a,i,b,j,reverse] of design.seams){
  for(let s=0;s<=stitches;s++)seams.push(stitch(a,i,s),stitch(b,j,reverse?stitches-s:s))
 }
 // One bounded relaxation per edit, independent of display frame rate.
 const constraints={rest:positions,triangles,pins,seams,iterations:8,stiffness:r.topFabric==='leather'?.84:.58}
 let fit=relaxTextile({...constraints,positions,planes,dt:r.fall*.00017})
 // A second pass uses samples from fitted lower layers as additional
 // supports. Skip it for single-layer work and never integrate time twice.
 const layers=[...new Set(design.pieces.map(p=>p.layer))].sort()
 if(layers.length>1){
  const limit=planes.slice(),p=fit.positions
  for(const layer of layers.slice(1)){
   const inner=panels.filter(row=>row.piece.layer<layer).map(row=>{
    const a=3*row.start,b=a+3*row.vertices.length
    const position=new T.BufferAttribute(p.subarray(a,b),3)
    return {geometry:{attributes:{position},userData:{garment:{outerCount:position.count}}}}
   })
   const support=supports(inner,m)
   for(const row of panels)if(row.piece.layer===layer){
    for(let i=row.start;i<row.start+row.vertices.length;i++){
     const n=new T.Vector3().fromArray(planes,5*i+1)
     const x=p[3*i],y=p[3*i+1],z=p[3*i+2]
     const push=support({x,y,z,n},0)
     if(push>0)limit[5*i+4]=Math.max(limit[5*i+4],n.x*x+n.y*y+n.z*z+push)
    }
   }
  }
  fit=relaxTextile({...constraints,positions:p,planes:limit,dt:0})
 }
 return {panels,fit,seams,pins}
}

export function fittings(form,measures,piece,createTela){
 const ref=form.refs.torso
 let last='',rows=[],report=null,motion=null,spec=null,enabled=true
 function clear(){
  for(const {mesh} of rows){
   mesh.removeFromParent()
   mesh.geometry.dispose()
   mesh.material.dispose()
  }
  rows=[];report=null;last='';motion=null;spec=null
 }
 function apply(r,under,sources){
  if(!r.coutura){if(rows.length)clear();return}
  const key=JSON.stringify([r.coutura,r.bustSize,r.midSize,r.hipSize,r.ease,r.gap,r.jacket,r.topFabric,r.lowerFabric,r.folds,r.fall,r.top,r.chest,r.sleeve,r.belt,r.length,r.neckline,r.flare,r.backDrop,r.frontDrop,r.cuffWidth,r.lower,r.leg,r.ankleWidth,r.kneeRoom])
  if(key===last)return
  const {panels,fit,seams,pins}=sew(r.coutura,form,measures,r,under)
  const weights=spineWeights(ref)
  clear()
  const legsOnly=panels.every(p=>p.piece.zone?.startsWith('leg_'))
  spec={version:1,folds:Math.min(1,r.folds/140),seams,pins,fabric:legsOnly?r.lowerFabric:r.topFabric,panels:[]}
  for(const panel of panels){
   const {start,vertices,triangles,piece:p}=panel
   const xyz=Array.from(fit.positions.slice(3*start,3*(start+vertices.length)))
   const faces=triangles.slice(),rgb=[],j=[],w=[],c=new T.Color(p.color)
   for(let i=0;i<vertices.length;i++)rgb.push(c.r,c.g,c.b)
   finish(panel,xyz,faces,rgb)
   for(let i=0;i<xyz.length;i+=3){
    if(panel.frame)panel.frame.weights({x:xyz[i],y:xyz[i+1]},j,w)
    else weights(xyz[i+1],j,w)
   }
   spec.panels.push({zone:p.zone??'torso',joint:panel.frame?.joint??0,layer:p.layer,count:vertices.length,
    normals:panel.normals,attach:panel.attach,uv:vertices.flatMap(a=>a.map(x=>Math.max(0,Math.min(600,Math.round(100*x)/100))))})
   // The right sleeve runs toward negative X. Its chart winding is
   // reversed relative to the left sleeve and the vertical panels.
   if((p.side==='front')!==(p.zone==='arm_r'))for(let i=0;i<faces.length;i+=3)[faces[i+1],faces[i+2]]=[faces[i+2],faces[i+1]]
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(j,4))
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
   g.setIndex(faces);g.computeVertexNormals()
   const mat=new T.MeshStandardMaterial({roughness:.84,vertexColors:true,side:T.DoubleSide})
   const slot='custom_'+rows.length
   const mesh=piece(ref,g,mat,slot)
   mesh.userData.sartoriaZone='custom'
   mesh.userData.adhPanel=rows.length
   mesh.userData.telaZone=p.zone??'torso'
   mesh.userData.telaLayer=p.layer
   rows.push({slot,mesh})
  }
  const gaps=r.coutura.seams.map((_,k)=>{
   let gap=0
   for(let i=0;i<=stitches;i++){
    const index=2*(k*(stitches+1)+i)
    const a=new T.Vector3().fromArray(fit.positions,3*seams[index])
    const b=new T.Vector3().fromArray(fit.positions,3*seams[index+1])
    gap=Math.max(gap,a.distanceTo(b))
   }
   return gap
  })
  report={gaps,vertices:fit.positions.length/3,stitches:seams.length/2,gap:fit.maxGap,strain:fit.maxStrain,penetration:fit.maxPenetration}
  if(report.vertices>6400){
   spec=null
   report.limit='Plus de 6 400 sommets · animation squelettique seule.'
  }else if(createTela){
   motion=createTela(rows,spec,sources)
   if(!enabled)motion.enable(false)
  }
  last=key
 }
 return {apply,clear,rows:()=>rows,report:()=>report,tela:()=>spec,
  state:()=>motion?.state,enable(v){enabled=v;motion?.enable(v)},tick(dt){motion?.tick(dt)}}
}
