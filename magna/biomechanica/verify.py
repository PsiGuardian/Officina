"""Depuis une copie locale du dépôt avec les GLB et Playwright installés."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':1100,'height':750})
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('console',lambda m: errors.append(m.text[:160]) if m.type=='error' else None)
 page.goto(f'http://127.0.0.1:{server.server_port}/magna/biomechanica/?version=7')
 page.evaluate('lab.ready')
 print(page.locator('#msg').inner_text(),flush=True)
 assert page.locator('#pair').inner_text()=='HUM-005 × HUM-002 · LOD 2',errors
 if os.getenv('SNAPSHOT'):page.screenshot(path=os.environ['SNAPSHOT'])
 print('VII',page.evaluate("""()=>{
  const el=id=>document.getElementById(id)
  const set=(f,side,gap)=>{el('f').value=f;el('side').value=side;el('gap').value=gap}
  const run=fn=>{const t=performance.now();for(let i=0;i<33;i++)fn(i);return (performance.now()-t)/33}
  set(31,'r',103)
  const before=performance.now(),cold=run(lab.replay),warm=run(lab.replay)
  const margin=lab.platform(lab.sample(16).a).margin
  const rest=lab.sample(0).a.pts
  const end=lab.sample(32).a.pts
  const drift=Math.max(...rest.map((p,j)=>p.distanceTo(end[j])))
  if(drift>1e-5)throw Error('Retour en garde '+drift)
  for(const style of ['boxing','kick','mma','sanda']){
   el('style').value=style
   for(const [f,s,step,defense] of [[0,'l','in','brace'],[1,'r','out','slip'],[31,'l','stay','back']]){
    set(f,s,98);el('step').value=step;el('defense').value=defense
    for(const i of [0,8,16,20,32]){
     const fresh=lab.sample(i),stored=lab.replay(i)
     for(const actor of ['a','b'])if(stored[actor].pts.some((p,j)=>!Number.isFinite(p.length())||p.distanceTo(fresh[actor].pts[j])>1e-6))throw Error('Pose divergente')
    }
   }
  }
  el('style').value='boxing';el('step').value='stay';el('defense').value='brace'
  set(0,'l',165)
  if(lab.sample(20).detail.config.hit!==0)throw Error('Impact à distance')
  set(0,'l',84)
  const hit=lab.sample(20).detail.config.hit
  if(!hit)throw Error('Contact attendu')
  set(0,'r',84)
  return {cold,warm,drift,margin,hit}
 }"""),flush=True)
 page.select_option('#combo','oneTwo')
 page.evaluate("document.getElementById('t').value=32;document.getElementById('play').click()")
 page.wait_for_function("document.getElementById('f').value==='1'")
 page.evaluate("document.getElementById('play').click()")
 page.select_option('#combo','single')
 page.evaluate("document.getElementById('f').value=0;document.getElementById('side').value='r';document.getElementById('t').value=16")
 def duel(a,b,lod):
  names=['HUM-00'+str(a),'HUM-00'+str(b)]
  page.evaluate("""([a,b,lod])=>{
    document.querySelector('#left').value=a
    document.querySelector('#right').value=b
    document.querySelector('#lod').value=lod
    document.querySelector('#lod').dispatchEvent(new Event('change'))
  }""",names+[lod])
  page.wait_for_function("!document.querySelector('#msg').textContent.startsWith('Chargement')",timeout=60000)
  assert page.locator('#pair').inner_text()==' × '.join(names)+' · LOD '+str(lod),(page.locator('#msg').inner_text(),errors)
  result=page.evaluate("""()=>lab.actors.map(a=>{
    let meshes=0,textures=0
    a.skin.scene.traverse(o=>{if(o.isSkinnedMesh){meshes++;if(o.material.map)textures++}})
    const mismatch=a.bones.filter((b,j)=>b.getWorldPosition(b.position.clone()).distanceTo(a.skin.bones[j].getWorldPosition(b.position.clone()))>1e-4)
    return [a.skin.id,a.bones.length,meshes,textures,mismatch.length,a.shape.arm]
  })""")
  print(lod,result,flush=True)
  for j,row in enumerate(result):
   assert row[0]==names[j] and row[1]==163 and row[2]>0 and row[3]>0 and row[4]==0 and 0.3<row[5]<1
  assert not errors,errors
 for a,b in [(1,8),(2,7),(3,6),(4,5)]:duel(a,b,2)
 page.evaluate("document.getElementById('hold').value='under';document.getElementById('reach').click()")
 for mode in ['under','grip']:
  states=page.evaluate("""mode=>{
   const el=id=>document.getElementById(id)
   el('hold').value=mode;el('release').checked=true
   return [0,12,16,19,24,32].map(i=>{
    const v=lab.sample(i)
    if(!v.a.pts.concat(v.b.pts).every(p=>Number.isFinite(p.length())))throw Error('Pose invalide')
    return v.detail.status
   })
  }""",mode)
  print(mode,states,flush=True)
  assert 'établi' in states and 'dégagement' in states and states[-1]=='relâché'
 page.evaluate('''()=>{
  const el=id=>document.getElementById(id)
  el('hold').value='free'
  for(const side of ['r','l'])for(const i of [0,8,16,24,32]){
   el('side').value=side
   for(const v of ['3','4','5','7']){
    el('version').value=v
    const {a,b,h}=lab.sample(i)
    if(!a.pts.concat(b.pts).every(p=>Number.isFinite(p.length()))||h.some(c=>!Number.isFinite(c[2])))throw Error('Pose invalide')
   }
  }
 }''')
 page.uncheck('#duo')
 assert page.evaluate('!lab.actors[1].root.visible && !lab.sample(12).h.length')
 page.check('#duo')
 for lod in [4,3,1,0]:duel(5,2,lod)
 duel(1,1,3)
 assert page.evaluate('lab.actors[0].skin.bones[0]!==lab.actors[1].skin.bones[0]')
 page.set_input_files('#mesh',{'name':'bad.glb','mimeType':'model/gltf-binary','buffer':b'bad'})
 page.wait_for_function("document.querySelector('#msg').textContent.includes('refusée')")
 assert page.evaluate("lab.actors.every(a=>a.skin.id==='HUM-001')")
 assert not errors, errors
 browser.close()
server.shutdown()
