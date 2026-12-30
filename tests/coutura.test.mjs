import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {example,cut} from '../lib/coutura-editor.mjs'
import {validate,chart} from '../lib/coutura-cut.mjs'
import {gameLink} from '../lib/coutura-link.mjs'
import {recipe,looks} from '../lib/vestiarium.mjs'

test('COU · conservation des contours, motif et coutures après sérialisation',()=>{
 const d=example()
 const p=d.pieces[0]
 p.logo=Array(1024).fill(127)
 cut(d,0,0,5)
 const r={...looks.Fjord,coutura:d}
 const saved=recipe(JSON.parse(JSON.stringify(r)))
 assert.deepEqual(saved,r)
 p.points[0][0]=42
 assert.notEqual(saved.coutura.pieces[0].points[0][0],42)
 for(const p of saved.coutura.pieces){
  const {vertices,triangles}=chart(p)
  assert.ok(triangles.length&&triangles.every(i=>i>=0&&i<vertices.length))
 }
})
test('COU · rejet des contours croisés, attaches doubles et données hors limites',()=>{
 for(const bad of [
  d=>d.seams.push(d.seams[0]),d=>d.seams[0][0]=-1,d=>d.seams[0][1]=100,
  d=>d.pieces[0].points=[[0,0],[150,150],[0,150],[150,0]],
  d=>d.pieces[0].layer=3,d=>d.pieces[0].color='<image/>',d=>d.pieces[0].logo=Array(1024).fill(-1),
  d=>d.pieces[0].points[1][0]=Infinity,d=>d.pieces[0].points[0][2]=-1
 ]){
  const d=example();bad(d)
  assert.throws(()=>validate(d))
 }
})
test('COU · session Origins locale exclusivement',()=>{
 const atelier='0'.repeat(32)
 const q=(origin,sex='F')=>new URLSearchParams({origins:origin,atelier,sex})
 assert.deepEqual(gameLink(q('http://127.0.0.1:8760')),{origin:'http://127.0.0.1:8760',atelier,sex:'F'})
 for(const u of ['https://example.com','file:///tmp','http://localhost@evil.test','http://localhost/path','null'])assert.equal(gameLink(q(u)),null)
 assert.equal(gameLink(q('http://localhost','X')),null)
 assert.equal(gameLink('?joueur=1'),null)
})
test('COU · sources sélectives identiques aux versions épinglées',()=>{
 for(const row of readFileSync(new URL('../vendor/COUTURA.sha256',import.meta.url),'utf8').trim().split('\n')){
  const [sha,path]=row.split('  ')
  const bytes=readFileSync(new URL('../'+path,import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha)
 }
})
