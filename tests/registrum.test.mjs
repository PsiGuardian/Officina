import test from 'node:test'
import assert from 'node:assert/strict'
import {base} from '../glb-index.js'
import {draw,loaded,request,row,event} from '../glb-meter.js'
test('179 identités distinctes',()=>{
 assert.equal(base.length,179)
 for(const key of ['id','sha256','file'])assert.equal(new Set(base.map(x=>x[key])).size,179)
})
test('inspection, jeu et atelier restent séparés',()=>{
 const id='props-carrot'
 event(id,'eat','auto');event(id,'take','player');event(id,'grab','tests')
 const r=row(id);assert.deepEqual([r.auto,r.player,r.tests],[1,1,1])
 for(let i=0;i<60;i++)event(id,'grab','tests')
 assert.equal(r.events.length,30)
})
test('mesure ponctuelle et restauration même après erreur',()=>{
 const old=()=>{},geometry={attributes:{position:{count:6,array:new Float32Array(18)}},drawRange:{count:Infinity}}
 const n={isMesh:true,geometry,onAfterRender:old},scene={traverse:f=>f(n)},cam={}
 loaded('test',{scene},2);request()
 draw(scene,cam,()=>{n.onAfterRender(null,null,cam,geometry);n.onAfterRender(null,null,{},geometry)})
 assert.equal(row('test').tris,2);assert.equal(row('test').bytes,72)
 assert.equal(n.onAfterRender,old);assert.equal(row('test').player,0)
 request();assert.throws(()=>draw(scene,cam,()=>{throw Error('interruption')}));assert.equal(n.onAfterRender,old)
})
test('historique • réexport sans doublon et rétention bornée',async()=>{
 const {archive,history}=await import('../utilitas-ui.js')
 const cache=new Map()
 globalThis.localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}
 try{
  for(let i=0;i<16;i++)archive([],i,'Origins')
  archive([],15,'Origins')
  assert.equal(history().length,12)
  assert.equal(history()[0].session,4)
 }finally{delete globalThis.localStorage}
})
test('géométrie • positions identiques puis différentes',async()=>{
 const {shape}=await import('../utilitas-ui.js')
 const make=value=>{
  const json=JSON.stringify({meshes:[{primitives:[{attributes:{POSITION:0}}]}],accessors:[{componentType:5126,type:'VEC3',count:1,bufferView:0}],bufferViews:[{buffer:0,byteLength:12}]})
  const h=new Uint32Array([0x46546c67,2,40+json.length,json.length,0x4e4f534a])
  return new Blob([h,json,new Uint32Array([12,0x004e4942]),new Float32Array([0,value,1])])
 }
 assert.equal(await shape(make(1)),await shape(make(1)))
 assert.notEqual(await shape(make(1)),await shape(make(2)))
})
