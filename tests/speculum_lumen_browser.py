"""Scoped Officina HTTP mount and actual native LUMEN presentation (no GLB)."""
from argparse import ArgumentParser
from pathlib import Path
import json, os, subprocess
from playwright.sync_api import sync_playwright
parser=ArgumentParser();parser.add_argument('--origins',required=True);parser.add_argument('--chromium',default='/usr/bin/chromium');parser.add_argument('--capture');a=parser.parse_args()
root=Path(__file__).resolve().parents[1]
env={**os.environ,'LUMEN_ORIGINS':str(Path(a.origins).resolve())}
proc=subprocess.Popen(['node',str(root/'tests/speculum-lumen-server.mjs')],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
try:
 url=proc.stdout.readline().strip();assert url.startswith('http://127.0.0.1:')
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':1360,'height':920});errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon.ico' not in m.text else None)
  p.goto(url+'/speculum-lumen.html');p.wait_for_function('window.lumenSpeculum !== undefined',timeout=60000)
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
  assert not errors,errors
  if a.capture:p.screenshot(path=a.capture)
  print(json.dumps({'default':old,'replayExact':True,'sameChanged':same['difference']['changed'],'stoneAfternoon':stone},indent=2))
  br.close()
finally:
 proc.terminate();proc.wait(timeout=15)
