import * as T from 'three'

// One indexed draw for both feet. Sections run from heel to toe in bind metres.
export function footwear(shoes,piece){
 const geometry=new T.BufferGeometry()
 const sole=piece(shoes,geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),'sole')
 const centers=['l','r'].map(side=>Math.abs(shoes.skeleton.bones.find(b=>b.name==='foot_'+side).getWorldPosition(new T.Vector3()).x))
 let last=''
 return r=>{
  sole.visible=r.shoes!=='none'
  const key=r.shoes+r.shoeColor+r.shoeFit+':'+r.soleRise
  if(!sole.visible||key===last)return
  const sport=r.shoes==='street',boot=r.shoes==='boots',open=r.shoes==='sandals'
  const upper=new T.Color(r.shoeColor),trim=upper.clone().multiplyScalar(.52)
  const foam=new T.Color(sport?'#f4ecda':open?'#bd8b56':'#473730'),rubber=new T.Color('#211e22')
  const pos=[],idx=[],colors=[],joints=[],weights=[]
  const sections=[[-.169,.007,.084],[-.159,.041,.117],[-.135,.059,.126],[-.09,.064,.136],[-.049,.062,.141],[-.023,.063,.125],[.01,.068,.103],[.043,.074,.078],[.075,.076,.065],[.107,.071,.058],[.135,.055,.05],[.15,.032,.04],[.155,.005,.033]]
  for(const [sign,side] of [[1,'l'],[-1,'r']]){
   const bone=name=>shoes.skeleton.bones.findIndex(b=>b.name===name+'_'+side)
   const ankle=bone('foot'),ball=bone('ball')
   if(ankle<0||ball<0)throw Error('Articulation du pied absente')
   const center=centers[sign===1?0:1]
   function vertex(x,y,z,c){
    const t=T.MathUtils.smoothstep(z,.016,.099)
    const margin=r.shoeFit*.001
    pos.push(x*(1+margin/.073)+sign*(center+.012*t),y+margin*T.MathUtils.smoothstep(y,.012,.09)+r.soleRise*.001*T.MathUtils.smoothstep(y,-.018,.012),z*(1+margin/.16))
    colors.push(c.r,c.g,c.b);joints.push(ankle,ball,0,0);weights.push(1-t,t,0,0)
   }
   function strip(rows,n,color){
    const start=pos.length/3
    for(const [i,row] of rows.entries()){
     for(let j=0;j<n;j++){
      vertex(...row[j],color)
      if(!i)continue
      const a=start+i*n+j,b=start+i*n+(j+1)%n
      idx.push(a-n,b-n,b,a-n,b,a)
     }
    }
    for(const base of [start,start+(rows.length-1)*n])for(let j=1;j<n-1;j++)idx.push(base,base+j,base+j+1)
   }
   function soleLayer(y,h,w,c){
    strip(sections.map(([z,x])=>{
     const lift=Math.max(0,z-.096)*.19
     return [[-x*w,y+lift,z],[x*w,y+lift,z],[x*w,h+lift,z],[-x*w,h+lift,z]]
    }),4,c)
   }
   function cord(a,b,radius,c){
    const line=new T.LineCurve3(new T.Vector3(...a),new T.Vector3(...b))
    const tube=new T.TubeGeometry(line,1,radius,7,false),p=tube.attributes.position,start=pos.length/3
    for(let i=0;i<p.count;i++)vertex(p.getX(i),p.getY(i),p.getZ(i),c)
    for(const i of tube.index.array)idx.push(i+start)
    tube.dispose()
   }
   soleLayer(-.018,-.009,1.04,rubber)
   soleLayer(-.009,open?.002:.014,1.05,foam)
   for(const [z,w] of sections.slice(2,10))cord([-w*.87,-.018,z],[w*.87,-.018,z],.003,rubber)
   if(open){
    for(const [z,h] of [[.078,.075],[-.019,.117]]){
     for(const s of [-1,1])cord([s*.066,.002,z],[s*.036,h,z],.012,upper)
     cord([-.036,h,z],[.036,h,z],.012,upper)
    }
    continue
   }
   const height=([z,w,h])=>h+(boot&&z<-.03?.074:0)
   strip(sections.map(row=>{
    const [z,w]=row,h=height(row)
    return Array.from({length:20},(_,i)=>{
     const a=i*Math.PI/10
     return [Math.sin(a)*w,(.011+h)/2+(h-.011)*.5*Math.cos(a),z]
    })
   }),20,upper)
   const tongue=sections.slice(4,8)
   for(let i=1;i<tongue.length;i++){
    const a=tongue[i-1],b=tongue[i]
    for(const s of [-1,1]){
     const point=(row,side)=>[side*.024,height(row)-.001,row[0]]
     cord(point(a,s),point(b,s),.007,trim)
     cord(point(a,s),point(b,-s),sport?.0036:.0025,sport?foam:rubber)
     cord([s*.024,height(a),a[0]],[s*.024,height(a)+.007,a[0]],.005,foam)
    }
   }
   for(const s of [-1,1]){
    cord([s*.058,height(sections[2])-.03,-.13],[s*.033,height(sections[4])-.007,-.049],.007,trim)
    cord([s*.06,.035,-.086],[s*.073,.034,.064],sport?.006:.002,sport?foam:trim)
   }
   for(let j=0;j<10;j++){
    const p=a=>[.074*Math.sin(a),.024+.041*Math.cos(a),.078]
    cord(p(j*.314-Math.PI/2),p((j+1)*.314-Math.PI/2),.002,trim)
   }
  }
  geometry.dispose()
  for(const [key,data,n] of [['position',pos,3],['color',colors,3],['skinIndex',joints,4],['skinWeight',weights,4]]){
   const Attribute=key==='skinIndex'?T.Uint16BufferAttribute:T.Float32BufferAttribute
   geometry.setAttribute(key,new Attribute(data,n))
  }
  geometry.deleteAttribute('normal');geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere()
  sole.material.roughness=sport?.79:.46
  last=key
 }
}
