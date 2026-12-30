import * as T from 'three'

// Pattern coordinates for the two Origins T poses. The third coordinate is
// the signed depth of the source surface, retained during pattern editing.
export const fullPatterns=new WeakMap()
export const grades={
 bustSize:['Tour de buste (%)',93,107,100],midSize:['Tour de taille (%)',92,108,100],hipSize:['Bassin (%)',94,106,100],
 neckline:['Col (mm)',0,34,0],frontDrop:['Devant (mm)',0,55,0],backDrop:['Dos (mm)',0,70,0],
 flare:['Évasement (mm)',0,32,0],cuffWidth:['Poignets (mm)',-5,20,0],
 kneeRoom:['Genoux (mm)',-4,18,0],ankleWidth:['Bas de jambe (mm)',-6,24,0],
 waistBand:['Ceinture (mm)',15,65,33],soleRise:['Semelle (mm)',0,8,0],
 thickness:['Doublure GLB (mm)',0,4,0]
}
export const standard=Object.fromEntries(Object.entries(grades).map(([k,a])=>[k,a[3]]))
const smooth=T.MathUtils.smoothstep
const mm=x=>Math.round(x*1000)
const vertexKey=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join('/')

// Measure horizontal sections of the stock suit in its bind frame.
// Sum the lengths of distinct triangle cuts, excluding distant arms.
export function anatomy(form,m){
 const sections={}
 for(const [region,ref,y] of [['chest','torso',m.neck-.19],['waist','torso',m.waist+.17],['hips','thighs',m.waist-.041]]){
  const g=form.refs[ref].geometry,p=g.attributes.position
  const plane=new T.Plane(new T.Vector3(0,1,0),-y)
  const edges=new Set(),box=new T.Box3()
  let contour=0
  for(let i=0;i<g.index.count;i+=3){
   const points=[]
   for(let j=0;j<3;j++){
    const a=g.index.getX(i+j),b=g.index.getX(i+(j+1)%3)
    if((p.getY(a)<y)===(p.getY(b)<y))continue
    const line=new T.Line3(...[a,b].map(k=>new T.Vector3().fromBufferAttribute(p,k)))
    const v=plane.intersectLine(line,new T.Vector3())
    if(v&&Math.abs(v.x)<.235)points.push(v)
   }
   if(points.length!==2)continue
   const id=points.map(v=>[v.x,v.z].map(x=>Math.round(x*1e6)).join('/')).sort().join('|')
   if(edges.has(id))continue
   edges.add(id)
   contour+=points[0].distanceTo(points[1])
   for(const v of points)box.expandByPoint(v)
  }
  const size=box.getSize(new T.Vector3())
  sections[region]={y:mm(y),width:mm(size.x),depth:mm(size.z),contour:mm(contour),segments:edges.size}
 }
 return sections
}

const titles={front:'Devant',back:'Dos',left:'Manche G',right:'Manche D',
 leftFront:'Jambe G · devant',leftBack:'Jambe G · dos',rightFront:'Jambe D · devant',rightBack:'Jambe D · dos'}
function classify(x,y,z,m,lower){
 const left=x>0
 if(lower)return (left?'left':'right')+(z>-.043?'Front':'Back')
 if(y>m.neck-.23&&Math.abs(x)>m.shoulder+.04)return left?'left':'right'
 return z>-.038?'front':'back'
}

// A seam is an edge shared by two different panels. Duplicate UV vertices
// and edge returns are joined by position in the immutable pattern only.
export function pattern(g,p,m){
 const lower=g.userData.garment.slot==='lower',n=g.userData.garment.outerCount
 const nodes=new Map(),vertices=[],panels=new Map(),edges=new Map()
 for(let i=0;i<p.count;i++){
  const key=vertexKey(p,i)
  if(!nodes.has(key))nodes.set(key,{key,indices:[],owners:new Set()})
  const node=nodes.get(key)
  node.indices.push(i);vertices.push(node)
 }
 const index=fullPatterns.get(g)??g.index
 for(let i=0;i<index.count;i+=3){
  const tri=[index.getX(i),index.getX(i+1),index.getX(i+2)]
  if(tri.some(j=>j>=n))continue
  const center=axis=>tri.reduce((sum,j)=>sum+p.getComponent(j,axis),0)/3
  const name=classify(center(0),center(1),center(2),m,lower)
  if(!panels.has(name))panels.set(name,{name,title:titles[name],faces:[],outline:[]})
  const panel=panels.get(name)
  panel.faces.push(tri)
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3]
   vertices[a].owners.add(name)
   const id=[vertices[a].key,vertices[b].key].sort().join('|')
   if(!edges.has(id))edges.set(id,{a,b,owners:new Set(),count:0})
   const e=edges.get(id)
   e.count++;e.owners.add(name)
  }
 }
 const seams=[]
 for(const e of edges.values()){
  e.sewn=e.owners.size>1
  if(e.sewn)seams.push(e)
  if(e.sewn||e.count===1)for(const k of e.owners)panels.get(k).outline.push(e)
 }
 const extent=new T.Box3().setFromBufferAttribute(p)
 return {lower,panels:[...panels.values()],seams,nodes:[...nodes.values()],extent}
}

export function shape(p,m,r){
 if(r.bustSize===100&&r.midSize===100&&r.hipSize===100)return
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),x=p.getX(i),z=p.getZ(i)
  if(y<m.waist-.25||y>m.neck)continue
  const hips=(r.hipSize-100)*(1-smooth(Math.abs(y-m.waist+.04),.025,.18))
  const middle=(r.midSize-100)*(1-smooth(Math.abs(y-m.waist-.17),0,.18))
  const chest=(r.bustSize-100)*(1-smooth(Math.abs(y-m.neck+.19),.02,.16))
  const scale=1+(hips+middle+chest)*.01*(1-smooth(Math.abs(x),.205,.265))
  p.setXYZ(i,x*scale,y,(z+.035)*scale-.035)
 }
}

export function resizeForm(form,m){
 const stock=[form.refs.torso,form.refs.thighs].map(({geometry:g})=>[g,g.attributes.position.array.slice()])
 let last=''
 return r=>{
  const key=[r.bustSize,r.midSize,r.hipSize].join('/')
  if(last===key)return
  for(const [g,source] of stock){
   const p=g.attributes.position
   p.array.set(source);shape(p,m,r);p.needsUpdate=true
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  }
  form.sections=anatomy(form,m)
  last=key
 }
}

export function assemble(plan,p,m,r){
 if(!r.neckline&&!r.frontDrop&&!r.backDrop&&!r.flare&&!r.cuffWidth&&!r.kneeRoom&&!r.ankleWidth)return
 const maxX=plan.extent.max.x,minY=plan.extent.min.y
 for(const node of plan.nodes){
  const i=node.indices[0],x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x)
  let u=x,v=y,depth=z
  if(plan.lower){
   const knee=1-smooth(Math.abs(y-m.knee),.015,.145)
   const ankle=1-smooth(y,minY,minY+.17)
   const spread=.001*(r.kneeRoom*knee+r.ankleWidth*ankle)
   const cx=.112*side
   u+=(x-cx)*spread/.095;depth+=(z+.046)*spread/.095
  }else{
   const hem=1-smooth(y,minY+.022,minY+.23)
   const front=smooth(z,-.11,.05)
   // Blend both drafted edges to a single stitch line at the sides.
   const seam=node.owners.has('front')&&node.owners.has('back')
   const drop=seam?.0005*(r.frontDrop+r.backDrop):.001*(r.frontDrop*front+r.backDrop*(1-front))
   const neck=smooth(y,m.neck-.1,m.neck+.022)*(1-smooth(Math.abs(x),.024,.108))
   v-=drop*hem+r.neckline*.001*neck*front
   u+=x*hem*r.flare*.001/.22
   depth+=(z+.04)*hem*r.flare*.001/.22
   const cuff=smooth(Math.abs(x),Math.max(m.shoulder+.02,maxX-.125),maxX)
   v+=(y-m.neck+.066)*cuff*r.cuffWidth*.001/.08
   depth+=(z+.055)*cuff*r.cuffWidth*.001/.08
  }
  for(const j of node.indices)p.setXYZ(j,u,v,depth)
 }
}

export function panelSVG(plan,g){
 const p=g.attributes.position
 const outlines=plan.panels.map((panel,k)=>{
  const box=new T.Box2()
  const xy=i=>new T.Vector2(p.getX(i)*1000,-p.getY(i)*1000)
  for(const f of panel.faces)for(const i of f)box.expandByPoint(xy(i))
  const {x:w,y:h}=box.getSize(new T.Vector2())
  const scale=Math.min(164/Math.max(1,w),138/Math.max(1,h))
  function point(i){
   const v=xy(i).sub(box.min).multiplyScalar(scale)
   return v.x.toFixed(2)+' '+v.y.toFixed(2)
  }
  const faces=panel.faces.map(t=>'M'+t.map(point).join('L')+'Z').join('')
  const paths=sewn=>panel.outline.filter(e=>e.sewn===sewn).map(e=>'M'+point(e.a)+'L'+point(e.b)).join('')
  return `<g transform="translate(${k%2*200} ${Math.floor(k/2)*206})"><rect x="3" y="3" width="194" height="200" rx="8" fill="#12242d"/><text x="12" y="22">${panel.title}</text><g transform="translate(${100-w*scale/2} ${103-h*scale/2})"><path d="${faces}" fill="#34625f" stroke="#34625f" stroke-width=".65"/><path d="${paths(false)}" stroke="#d7eee5"/><path d="${paths(true)}" stroke="#f8b969" stroke-width="2" fill="none"/></g><text x="12" y="193" font-size="12">${Math.round(w)} × ${Math.round(h)} mm</text></g>`
 })
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Panneaux projetés et coutures" viewBox="0 0 400 ${206*Math.ceil(outlines.length/2)}" fill="#e1efea" font-family="sans-serif" font-size="14">${outlines.join('')}</svg>`
}
