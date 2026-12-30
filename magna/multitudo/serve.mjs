import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {extname} from 'node:path'
const types={'.html':'text/html;charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.png':'image/png','.wasm':'application/wasm','.glb':'model/gltf-binary'}
const server=createServer((req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
  if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..')||!['GET','HEAD'].includes(req.method))throw Error()
  const source=['humanum/corpus.mjs','humanum/Humanum-Feminin.glb'].includes(path)?'../'+path:path==='incarnatio/'?'incarnatio/index.html':path
  const file=fileURLToPath(new URL(source,import.meta.url))
  const st=statSync(file)
  if(!st.isFile())throw Error()
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Content-Length':st.size})
  if(req.method==='HEAD')res.end()
  else createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 }catch{res.writeHead(404);res.end()}
})
server.listen(Number(process.env.PORT||8760),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
