import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../multitudo/three/build/three.module.js'
import {refine,study,kneePole,specs,trace9,marker9} from './perfectio.mjs'
import {codes,markers,opposite,referenceMotion} from './fluiditas.mjs'
import {profiles} from './profils.mjs'
const V=(...a)=>new Vector3(...a)
const sides=['l','r']
const cfg=(code,side,A=profiles[0])=>({g:study(code,side),A,B:profiles[2],leadB:opposite(side),hit:0,defense:'brace'})
const frame=(i,c)=>refine(referenceMotion(i,false,c),i,c)
test('IX · 22 définitions et 44 variantes explicites',()=>{
 assert.deepEqual(Object.keys(specs),codes)
 assert.throws(()=>study('F999','l'))
 assert.throws(()=>study('F001','?'))
 for(const code of codes)for(const side of sides){
  const g=study(code,side)
  assert.equal(g.side,side)
  assert.equal(g.lead,g.spec.role==='lead'?side:opposite(side))
  assert.ok(g.start>0&&g.start<g.peak&&g.peak<g.end&&g.end<=32)
  assert.ok(g.reach>0&&g.reach<1)
 }
})
test('IX · symétrie des consignes dans les 18 styles avec appuis déclarés',()=>{
 for(const profile of profiles)for(const code of codes){
  const [a,b]=sides.map(s=>cfg(code,s,profile))
  for(let i=0;i<=32;i+=.5){
   const x=frame(i,a),y=frame(i,b)
   for(const k of ['shift','yaw','shoulder','pivot'])assert.ok(Math.abs(x[k]+y[k])<1e-8,code+k)
   for(const k of ['body','drive','drop','strike','pole'])assert.equal(x[k],y[k])
   const f=x.foot(1),r=y.foot(-1)
   assert.ok(Math.abs(f.x+r.x)<1e-8&&f.z===r.z&&f.lift===r.lift)
   assert.ok(marker9(markers(i,a),x).planted.length)
   if(i===0||i===32)assert.equal(x.strike,0)
   if(i===a.g.peak)assert.equal(x.strike,1)
  }
 }
})
test('IX · le pli du genou reste orienté quand la jambe traverse l’horizontale',()=>{
 for(const side of sides){
  const c=cfg('F040',side),m=frame(c.g.peak,c)
  let prev
  for(let y=-.3;y<=.3;y+=.001){
   const v=V(0,y,1).normalize()
   const p=kneePole(v,side==='l'?1:-1,m,V)
   assert.ok(Math.abs(v.dot(p))<1e-8&&p.y>.94)
   if(prev)assert.ok(prev.distanceTo(p)<.002)
   prev=p
  }
 }
})
test('IX · trajet du membre continu aux deux extrémités, aller et rappel distincts',()=>{
 for(const code of codes){
  const c=cfg(code,'l'),g=c.g
  const o=V(.08,.84,0),a=V(.15,.12,.17),b=V(0,.98,.69)
  const at=i=>trace9(a.clone(),o,b,frame(i,c),1,1,.38,.45)
  for(const [i,t] of [[0,a],[g.start,a],[g.peak,b],[g.end,a],[32,a]])assert.ok(at(i).distanceTo(t)<.00001,code)
  assert.ok(at((g.start+g.peak)/2).distanceTo(at((g.peak+g.end)/2))>.0001,code)
  for(let i=.25;i<=32;i+=.25)assert.ok(at(i).distanceTo(at(i-.25))<.10,code)
 }
})

import {annotationCount} from './observer9.mjs'
test('PERFECTIO et GEOMETRIA comptent une seule fois les avis renseignés',()=>{
 const row={a:'HUM-005',code:codes[0],side:'l',memo:' ',state:'À examiner'}
 const rows=[row,{...row,side:'r',memo:'appui'},{...row,side:'r',state:'À revoir'},
  {...row,version:'10',criteria:{garde:{memo:'main'}}},{...row,version:'10',side:'r'},
  {...row,a:'HUM-002',memo:'test'},{...row,code:'obsolete',memo:'test'}]
 for(const version of ['9','10'])assert.equal(annotationCount(rows,row.a,version,codes),1)
})
