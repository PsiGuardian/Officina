import {createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
const assets=JSON.parse(read(new URL('assets.json',import.meta.url)))
for(const row of Object.values(assets)){
 const hash=createHash('sha256')
 let bytes=0
 for(const file of row.parts){
  const b=read(new URL(file,import.meta.url));hash.update(b);bytes+=b.length
 }
 if(bytes!==row.bytes||hash.digest('hex')!==row.sha256)throw Error(row.path)
 console.log('OK',row.path,bytes)
}
