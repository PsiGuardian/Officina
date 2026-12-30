import * as T from 'three'
export function square(canvas,w,h){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 renderer.setSize(w,h,false)
 const camera=new T.PerspectiveCamera(42,w/h,.04,150)
 const scene=new T.Scene()
 scene.background=new T.Color(0xb7d2dc)
 scene.add(new T.HemisphereLight(0xfff9f2,0xc0ad9c,1.65))
 const sun=new T.DirectionalLight(0xffeadb,2.4)
 sun.position.set(-4,7,5);scene.add(sun)
 const edge=new T.DirectionalLight(0xaccaff,1.5)
 edge.position.set(1,2,-4);scene.add(edge)
 const slab=(x,y,z,w,h,d,c)=>{
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}))
  o.position.set(x,y,z);scene.add(o);return o
 }
 slab(0,-.12,-6,72,.24,60,0xbfb8ab)
 const grid=new T.GridHelper(60,30,0x948677,0xafa596)
 grid.position.set(0,.002,-6);scene.add(grid)
 for(let x=-28;x<=28;x+=4)slab(x,2,-22,3.98,4,1,0x697f82)
 const wall={x:-10,z:2,width:10,height:4.7}
 const screen=slab(wall.x,wall.height/2,wall.z,wall.width,wall.height,.18,0x436669)
 camera.position.set(0,7.8,31);camera.lookAt(0,1,-7)
 return {renderer,scene,camera,screen,wall}
}
