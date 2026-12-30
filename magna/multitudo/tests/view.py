from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import json,os,base64,statistics
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
out=Path('results');out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 page=br.new_page()
 errors=[]
 def log(msg):
  if msg.type=='error':errors.append(msg.text);print(msg.text[:600],flush=True)
 page.on('console',log)
 page.on('pageerror',lambda e:print(e,flush=True))
 page.set_viewport_size(dict(width=920,height=680))
 page.set_default_timeout(200000)
 page.goto(url+'index.html')
 for zoom,marker in [(0,'LOD'),(100,'Maître'),(0,'LOD')]:
  page.evaluate("""v=>{const el=document.querySelector('#zoom');el.value=v;el.dispatchEvent(new Event('input'))}""",zoom)
  page.wait_for_function("""m=>{const t=document.querySelector('#metrics').textContent;return m==='LOD'?!t.includes('Maître')&&t.includes('LOD'):t.includes('Maître')}""",arg=marker)
  print(page.locator('#metrics').text_content(),flush=True)
  page.wait_for_timeout(1450)
  if zoom:page.screenshot(path='results/portrait.png')
  else:page.screenshot(path='results/atelier.png')
  assert not errors,errors[:1]
 br.close()
