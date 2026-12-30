// OFFICINA · diagnostics are view state. Raw colours are retained for GLB
// transfer, including when a diagnostic is visible at export time.
const scales={
 strain:[.22,'Allongement','22 %'],compression:[.35,'Compression','35 %'],
 penetration:[.01,'Pénétration des appuis','10 mm'],fold:[.004,'Relief du pli','4 mm']
}
export function heat(kit,channel){
 const fields=kit?.dynamics()?.fields,spec=kit?.tela()
 const scale=Object.hasOwn(scales,channel)?scales[channel]:null
 if(!kit||!spec)return ''
 let offset=0,peak=-1,worst=0
 for(const {mesh,slot} of kit.exportables()){
  if(!slot.startsWith('custom_'))continue
  const i=Number(slot.slice(7)),panel=spec.panels[i],g=mesh.geometry
  const c=g.attributes.color
  if(!scale||!fields?.[channel]){
   if(g.userData.adhColor){
    c.copyArray(g.userData.adhColor.array);c.needsUpdate=true
    delete g.userData.adhColor
   }
   continue
  }
  g.userData.adhColor??=c.clone()
  for(let j=0;j<c.count;j++){
   const id=j<panel.count?j:panel.attach[j-panel.count]
   const value=fields[channel][offset+id]
   if(value>peak){peak=value;worst=i}
   // Linear-light ramp: cold blue, turquoise, yellow and hot red.
   const t=Math.min(1,Math.max(0,value/scale[0]))
   c.setXYZ(j,.03+.97*Math.min(1,Math.max(0,3*t-1)),.065+.82*(1-Math.abs(2*t-1)),.075+.74*Math.max(0,1-2*t))
  }
  c.needsUpdate=true
  offset+=panel.count
 }
 if(!scale)return ''
 const measure=peak<0?'lecture requise':'pièce '+(worst+1)+' · pic '+(scale[0]>.1?(peak*100).toFixed(1)+' %':(peak*1000).toFixed(2)+' mm')
 return scale[1]+' · rouge dès '+scale[2]+' · '+measure
}

// The region is expressed in pattern coordinates, so a change of mannequin
// or mesh density keeps the edit on the same piece of fabric.
export function allowance(piece,u,v){
 let value=0
 for(const [x,y,mm] of piece.relief??[]){
  const q=((x-u)**2+(y-v)**2)/(105*105)
  if(q<1)value+=mm*(1-q)**2
 }
 return Math.min(24,value)/1000
}

export function localCuts(look,spec,input,hits){
 if(!look.coutura||!spec)return []
 const regions=new Map(),meshes=new Map(input.meshes.map(o=>[o.id,o]))
 for(const hit of hits){
  if(hit.kind!=='segment')continue
  const m=meshes.get(hit.a.mesh),i=m?.panel,p=spec.panels[i]
  if(!p||m.slot!=='top'||look.coutura.pieces[i].relief?.length>=8)continue
  let u=0,v=0
  for(let j=0;j<3;j++){
   const id=m.indices[3*hit.a.triangle+j],k=id<p.count?id:p.attach[id-p.count]
   u+=p.uv[2*k]/3;v+=p.uv[2*k+1]/3
  }
  if(!Number.isFinite(u+v))continue
  const key=i+'/'+Math.floor(u/100)+'/'+Math.floor(v/100)
  const row=regions.get(key)??{i,u:0,v:0,weight:0}
  const [a,b]=hit.vertices
  const length=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  row.u+=u*length;row.v+=v*length;row.weight+=length
  regions.set(key,row)
 }
 const sorted=[...regions.values()].filter(r=>r.weight>0).sort((a,b)=>b.weight-a.weight)
 const chosen=sorted.filter((r,i)=>sorted.findIndex(t=>t.i===r.i)===i).slice(0,2)
 if(!chosen.length)return []
 return [4,9,16].map(mm=>{
  const cut=structuredClone(look)
  for(const {i,u,v,weight} of chosen){
   const piece=cut.coutura.pieces[i]
   piece.relief??=[]
   piece.relief.push([Math.round(u/weight),Math.round(v/weight),mm])
  }
  return cut
 })
}

export function snapshot(s){
 if(!s?.enabled||!s.fields)return null
 const {maxGap,maxStretch,maxPenetration,maxFold,cpuMs,steps,surface,support}=s
 return {maxGap,maxStretch,maxPenetration,maxFold,cpuMs,steps,support,
  body:surface.body,self:surface.self,layers:surface.interLayer,crossings:surface.crossings,
  residual:surface.maxResidual,limited:surface.truncated||s.truncated||!!support?.limited}
}
