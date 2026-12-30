import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {limbFrame,pairOfLimbs} from '../lib/tela-limbs.mjs'
import {sample,stitches} from '../lib/coutura-cut.mjs'
import {looks} from '../lib/vestiarium.mjs'

// Rounded UAL bind positions in metres. No model or game installation required.
function reference(broad){
 const bones=[],boneInverses=[]
 function add(name,x,y,z){
  bones.push({name})
  boneInverses.push(new T.Matrix4().makeTranslation(-x,-y,-z))
 }
 add('pelvis',0,.94,-.045)
 add('spine_03',0,1.30,0)
 for(const side of ['l','r']){
  const k=side==='l'?1:-1
  add('clavicle_'+side,.03*k,1.46,0)
  add('upperarm_'+side,(broad?.212:.152)*k,1.44,-.055)
  add('lowerarm_'+side,(broad?.463:.392)*k,1.44,-.065)
  add('hand_'+side,(broad?.706:.641)*k,1.44,-.055)
  add('thigh_'+side,k*.112,.95,-.045)
  add('calf_'+side,k*.112,.54,-.036)
  add('foot_'+side,k*.112,.08,-.088)
 }
 return {skeleton:{bones,boneInverses}}
}

function influences(ref,frame,point){
 const j=[],w=[]
 frame.weights(point,j,w)
 assert.equal(j.length,4)
 assert.equal(w.length,4)
 assert.ok(w.every(n=>n>=0&&n<=1))
 assert.ok(Math.abs(w.reduce((s,n)=>s+n,0)-1)<1e-8)
 const byName={}
 j.forEach((id,k)=>{if(w[k]>1e-8)byName[ref.skeleton.bones[id].name]=w[k]})
 return byName
}

for(const broad of [true,false]){
 const ref=reference(broad)
 test('ADH-05/06 · calotte, coude et poignet, profil '+(broad?'M':'F'),()=>{
  const frame=limbFrame(ref,'arm_l',looks.Quotidien)
  const point=(u,t)=>frame.project({side:'front',layer:0},[u,600*t])
  const cap=point(500,0)
  assert.ok(cap.x<(broad?.212:.152)&&cap.y>1.5)
  assert.ok(influences(ref,frame,cap).clavicle_l>.75)
  assert.ok(influences(ref,frame,point(0,0)).spine_03>.4)
  const elbow=influences(ref,frame,point(250,frame.joint))
  assert.ok(elbow.upperarm_l>.2&&elbow.lowerarm_l>.2)
  assert.equal(influences(ref,frame,point(250,.91)).lowerarm_l,1)
 })
 test('ADH-07/08 · symétrie des coutures pondérées et indépendance des genoux, profil '+(broad?'M':'F'),()=>{
  for(const look of [looks.Quotidien,{...looks.Quotidien,lower:'short',leg:-7,ease:0}]){
   for(const kind of ['arm','leg']){
    const {pieces,seams}=pairOfLimbs(kind)
    const frames=pieces.map(p=>limbFrame(ref,p.zone,look))
    for(const [a,i,b,j,reverse] of seams)for(let k=0;k<=stitches;k++){
     const at=(panel,edge,t)=>frames[panel].project(pieces[panel],sample(pieces[panel].points,edge,t))
     const p=at(a,i,k/stitches),q=at(b,j,reverse?1-k/stitches:k/stitches)
     assert.ok(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<1e-8)
     assert.ok(Math.abs(p.n.length()-1)<1e-8)
     const first=influences(ref,frames[a],p),second=influences(ref,frames[b],q)
     for(const name of new Set([...Object.keys(first),...Object.keys(second)]))
      assert.ok(Math.abs((first[name]??0)-(second[name]??0))<1e-8)
    }
    if(kind==='leg'){
     const frame=frames[0],p=frame.project(pieces[0],[250,frame.joint*600])
     const knee=influences(ref,frame,p)
     assert.ok(knee.thigh_l>.2&&knee.calf_l>.2)
     assert.equal(knee.thigh_r,undefined)
    }
   }
  }
 })
}
