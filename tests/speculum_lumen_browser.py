"""Scoped Officina HTTP mount and actual native LUMEN presentation with GLB, HDRI and post-processing."""
from argparse import ArgumentParser
from pathlib import Path
import json, os, subprocess
from playwright.sync_api import sync_playwright
parser=ArgumentParser();parser.add_argument('--origins',required=True);parser.add_argument('--chromium',default='/usr/bin/chromium');parser.add_argument('--capture');parser.add_argument('--production-port',type=int);parser.add_argument('--glb',default='magna/multitudo/models/HUM-005-LOD4.glb');a=parser.parse_args()
root=Path(__file__).resolve().parents[1]
env={**os.environ,'LUMEN_ORIGINS':str(Path(a.origins).resolve())}
command=['node',str(root/'tests/speculum-lumen-server.mjs')]
if a.production_port:
 env['OFFICINA_ORIGINS']=env['LUMEN_ORIGINS']
 command=['node',str(root/'serve.mjs'),str(a.production_port)]
proc=subprocess.Popen(command,cwd=root,env=env,stdout=subprocess.PIPE,text=True)
try:
 url=proc.stdout.readline().strip().split(' ')[-1];assert url.startswith('http://127.0.0.1:')
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':1360,'height':920});errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon.ico' not in m.text else None)
  p.goto(url+'/speculum-lumen.html');p.wait_for_function('window.lumenSpeculum !== undefined || document.getElementById("status").textContent.includes("indisponible")',timeout=15000);assert p.evaluate('!!window.lumenSpeculum'),[p.inner_text('#status'),errors]
  p.click('#run');p.wait_for_function('window.lumenSpeculum.report() !== null',timeout=90000);old=p.evaluate('window.lumenSpeculum.report()')
  assert old['webgl2']
  assert old['difference']['changed']>0 and old['a']['draws']==old['b']['draws'] and old['a']['triangles']==old['b']['triangles']
  with p.expect_download() as DL:p.click('#export')
  downloaded=json.loads(Path(DL.value.path()).read_text());assert downloaded['a']['imageSha256']==old['a']['imageSha256']
  p.select_option('#surface','timber');p.set_input_files('#file',{'name':'capture.json','mimeType':'application/json','buffer':json.dumps(downloaded).encode()})
  p.wait_for_function('window.lumenSpeculum.report() !== null');again=p.evaluate('window.lumenSpeculum.report()')
  assert again['a']['imageSha256']==old['a']['imageSha256'] and again['b']['imageSha256']==old['b']['imageSha256']
  p.select_option('#b','low');same=p.evaluate('window.lumenSpeculum.run()');assert same['difference']['changed']==0
  p.select_option('#b','high');p.select_option('#surface','stone');p.fill('#minute','960');stone=p.evaluate('window.lumenSpeculum.run()');assert stone['difference']['changed']>0 and stone['solar']['x']!=old['solar']['x']
  p.select_option('#b-profile','ultra');p.select_option('#b-grade','cinema');p.select_option('#b-sky','sky')
  p.fill('#b-rough','0.3');p.fill('#b-metal','0.55');p.fill('#b-emission','2.1');p.fill('#b-bloom','1.75')
  ultra=p.evaluate('window.lumenSpeculum.run()')
  assert ultra['b']['render']['status']=='hdr' and ultra['b']['render']['steps']>0 and ultra['b']['sky']['active'],[errors,ultra['b']]
  assert ultra['b']['draws']>ultra['a']['draws'] and ultra['difference']['changed']>0
  p.click('#swap');p.wait_for_function('window.lumenSpeculum.report() !== null',timeout=90000)
  swap=p.evaluate('window.lumenSpeculum.report()')
  assert swap['a']['imageSha256']==ultra['b']['imageSha256'] and swap['b']['imageSha256']==ultra['a']['imageSha256']
  p.click('#reset')
  sample=b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 8 +X 16\n'+bytes([2,2,0,16,144,240,144,180,144,120,144,129])*8
  p.set_input_files('#hdr',{'name':'sample.hdr','mimeType':'image/vnd.radiance','buffer':sample})
  p.wait_for_function("document.querySelector('#b-sky').value==='hdr'")
  radiance=p.evaluate('window.lumenSpeculum.run()')
  assert radiance['b']['sky']['source']=='radiance' and radiance['b']['sky']['active'] and radiance['difference']['changed']>0
  p.click('#reset')
  p.set_input_files('#model',str(root/a.glb))
  p.wait_for_function("!document.querySelector('#glb').disabled",timeout=60000)
  assert p.is_visible('#object'),[p.inner_text('#status'),errors]
  p.select_option('#view','portrait')
  p.select_option('#b-profile','ultra');p.select_option('#b-grade','cinema');p.select_option('#b-sky','sky')
  model=p.evaluate('window.lumenSpeculum.run()')
  assert model['glb']['pbr']>0 and model['difference']['changed']>0 and model['b']['triangles']>28
  assert p.evaluate("window.lumenSpeculum.replay({...window.lumenSpeculum.report(),config:{...window.lumenSpeculum.report().config,asset:'0'.repeat(64)}}).then(()=>false,()=>true)")
  p.set_viewport_size({'width':375,'height':800})
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  p.set_viewport_size({'width':1360,'height':920})
  assert not errors,errors
  if a.capture:p.screenshot(path=a.capture)
  print(json.dumps({'default':old,'replayExact':True,'sameChanged':same['difference']['changed'],'stoneAfternoon':stone,'ultra':ultra,'hdr':radiance,'glb':model,'swapExact':True},indent=2))
  br.close()
finally:
 proc.terminate();proc.wait(timeout=15)
