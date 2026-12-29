import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const game=process.env.OFFICINA_ORIGINS
for(const lite of ['0','1'])test('Raccordement local · AUTONOMIA='+lite,async t=>{
 const socket=createServer().listen(0,'127.0.0.1')
 await once(socket,'listening')
 const {port}=socket.address()
 socket.close()
 const child=spawn(process.execPath,['serve.mjs',String(port)],{env:{...process.env,OFFICINA_ORIGINS:lite==='0'?'/absent':'',OFFICINA_AUTONOMIA:lite},stdio:['ignore','pipe','inherit']})
 t.after(()=>child.kill())
 await once(child.stdout,'data')
 const origin='http://127.0.0.1:'+port
 const post=(directory,from=origin)=>fetch(origin+'/raccord',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify({directory})})
 assert.equal((await (await fetch(origin+'/raccord')).json()).linked,false)
 assert.equal((await post('/absent','https://example.org')).status,403)
 assert.equal((await post('/absent')).status,422)
 if(!game)return
 const connected=await post(resolve(game))
 assert.equal(connected.status,200,await connected.text())
 assert.equal((await post('/absent')).status,409)
 for(const [rev,digest] of Object.entries({
 '788c14304afb6856d247fddb4338be610d327615':'0ce69aba41c1dd62f9c18a02ccb6f9221a79a19c8aacfc583715f6c0b0994068',
 'c1dc4cf7b29b97619a2dc758883387a9a89a8e32':'585c02a539e226af504242d1e365521c16b0232dcbc5fad4a1099bd862cf4f2e'})){
  const response=await fetch(origin+'/vendor/frameworks/hydros/'+rev+'/porous-relief.js')
  assert.equal(response.status,200)
  assert.equal(createHash('sha256').update(new Uint8Array(await response.arrayBuffer())).digest('hex'),digest)
 }
 assert.equal((await fetch(origin+'/speculum-manifest.json')).status,200)
 assert.equal((await fetch(origin+'/vendor/frameworks/hydros/unknown/porous-relief.js')).status,404)
})
