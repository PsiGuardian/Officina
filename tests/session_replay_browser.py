"""Production Pediludium controls and actual local native HTTP engine.
The missing catalog GLBs are replaced ONLY by a fixture visual initializer;
physics, sessions, input handlers, export/import and UI are production code.
"""
from pathlib import Path
import os,json,subprocess,time,socket
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
ORIGINS=os.environ['OFFICINA_ORIGINS']
with socket.socket() as sock:
 sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
child=subprocess.Popen(['node','serve.mjs',str(port)],cwd=ROOT,env={**os.environ,'OFFICINA_ORIGINS':ORIGINS},stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
HOOK="""
requestAnimationFrame(tick);
guard(async()=>{
 const r=await fetch('./football-manifest.json');manifest=await r.json();
 const data=await api({op:'create',avatar:'male'});session=data.id;state=data.state;activeAvatar='male';
 avatar=new T.Group();avatar.add(new T.Mesh(new T.BoxGeometry(.4,1.7,.4),new T.MeshBasicMaterial({color:0xaaaaaa})));scene.add(avatar);
 mixer=new T.AnimationMixer(avatar);clips=['Idle_Loop','Walk_Loop','Sprint_Loop'].map(n=>new T.AnimationClip(n,1,[]));ball=new T.Group();ball.add(new T.Mesh(new T.SphereGeometry(.11),new T.MeshBasicMaterial({color:0xffddaa})));scene.add(ball);
 ready=true;pauseSession();sync(0);status('Fixture visuelle synthétique · moteur natif réel');
})();
"""
try:
 line=child.stdout.readline();assert 'OFFICINA' in line,line
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
  context=browser.new_context(viewport={'width':1024,'height':768},accept_downloads=True)
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  js=(ROOT/'football.mjs').read_text();assert 'requestAnimationFrame(tick);guard(init)();' in js
  page.route('**/football.mjs',lambda r:r.fulfill(status=200,content_type='text/javascript',body=js.replace('requestAnimationFrame(tick);guard(init)();',HOOK)))
  page.goto(base+'/football.html');page.wait_for_function('document.querySelector("#status").textContent.includes("moteur natif réel")')
  def state():return json.loads(page.locator('#state').text_content())
  assert state()['pas']==0
  page.keyboard.down('KeyW');page.locator('#step').click();page.wait_for_function('JSON.parse(document.querySelector("#state").textContent).pas===1');page.keyboard.up('KeyW')
  page.wait_for_timeout(250);assert state()['pas']==1
  page.locator('#step').click();page.wait_for_function('JSON.parse(document.querySelector("#state").textContent).pas===2')
  with page.expect_download() as downloaded: page.locator('#export-session').click()
  archive=Path(downloaded.value.path());artifact=json.loads(archive.read_text());assert artifact['final']['ticks']==2 and len(artifact['inputs'])==2
  page.locator('#step').click();page.wait_for_function('JSON.parse(document.querySelector("#state").textContent).pas===3')
  page.locator('#session-file').set_input_files(str(archive));page.wait_for_function('document.querySelector("#replay-status").textContent.includes("état final identique")')
  assert state()['pas']==2
  page.locator('#step').click();page.wait_for_function('JSON.parse(document.querySelector("#state").textContent).pas===3')
  altered=json.loads(archive.read_text());altered['identity']['assets'][0]['sha256']='f'*64
  page.locator('#session-file').set_input_files({'name':'incompatible.json','mimeType':'application/json','buffer':json.dumps(altered).encode()})
  page.wait_for_function('document.querySelector("#status").textContent.includes("incompatible")');assert state()['pas']==3
  page.locator('#sync-session').click();page.wait_for_function('document.querySelector("#status").textContent.includes("synchronisé")');assert state()['pas']==3
  # The guard logs the declared incompatible file; it must not raise a page event.
  assert not errors,errors
  print('ITERATIO Chromium : pas unique, pause, export 2 pas, reprise, refus empreinte, synchronisation ; moteur Origins réel, affichage fixture synthétique.')
  browser.close()
finally:
 child.terminate();child.wait(timeout=10)
