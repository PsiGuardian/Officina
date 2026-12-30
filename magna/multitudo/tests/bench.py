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
 page.goto(url+'lab.html')
 page.evaluate("async()=>{window.run=await (await import('./tests/bench.mjs')).setup()}")
 rows=[]
 for j,n in enumerate([10,25,50,100,250]):
  for classic in ([False,True] if j%2==0 else [True,False]):
   r=page.evaluate('a=>window.run(...a)',[n,classic])
   assert not errors,errors[0][:600]
   (out/f"{n}-{'base' if classic else 'gpu'}.png").write_bytes(base64.b64decode(r.pop('image').split(',')[1]))
   r['median']={k:statistics.median(s[k] for s in r['samples']) for k in ['ms','update','calls','triangles','solves','submitted','occluded']}
   print(n,classic,r['median'],flush=True)
   rows.append(r)
   (out/'measurements.json').write_text(json.dumps(dict(browser=br.version,renderer='SwiftShader WebGL 2',size=[640,360],rows=rows),indent=2))
 br.close()
