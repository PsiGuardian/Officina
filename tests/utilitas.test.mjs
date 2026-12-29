import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createPort} from '../lib/utilitas-port.mjs'
test('banc natif • session isolée, commandes et refus',{skip:!process.env.OFFICINA_ORIGINS},async()=>{
 const root=process.env.OFFICINA_ORIGINS
 const catalog=JSON.parse(readFileSync(join(root,'assets/catalog.json')))
 const {id,sha256}=catalog.models.find(m=>m.id==='props-carrot')
 const port=createPort(root,catalog)
 try{
  await assert.rejects(port.send({id,sha256:'bad'}))
  const {session}=await port.send({id,sha256})
  await assert.rejects(port.send({session:'invalid',action:'catalog_take'}))
  assert.ok((await port.send({session,action:'catalog_take'})).confirmed)
  assert.ok((await port.send({session,action:'catalog_eat'})).confirmed)
  assert.ok((await port.send({session,action:'catalog_eat'})).error)
 }finally{port.close()}
})
