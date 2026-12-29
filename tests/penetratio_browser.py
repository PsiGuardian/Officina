"""Real SPECULUM UI, exact private GLBs and two explicit origins mounts.
Set PENETRATIO_FIXTURE_SERVER=1 only to omit unrelated game services; actual
SPECULUM route implementation and browser page are unchanged.
"""
import os,json,socket,subprocess,time,tempfile,urllib.request,urllib.error
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
assert os.environ.get('OFFICINA_ORIGINS') and os.environ.get('OFFICINA_ORIGINS_BASELINE'),'two private origins roots required'
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
server=subprocess.Popen(['node',str(ROOT/('tests/penetratio-fixture-server.mjs' if os.environ.get('PENETRATIO_FIXTURE_SERVER') else 'serve.mjs')),str(port)],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for _ in range(100):
  try:
   with urllib.request.urlopen(base+'/speculum-manifest.json',timeout=.5) as r:current=json.load(r)
   break
  except OSError:time.sleep(.05)
 else:raise RuntimeError('server unavailable')
 with urllib.request.urlopen(base+'/speculum-baseline-manifest.json') as r:baseline=json.load(r)
 assert current['renderIdentity']['sha256']!=baseline['renderIdentity']['sha256']
 assert current['models']==baseline['models']
 for path in ['/speculum-baseline-assets/not-admitted.glb','/speculum-baseline-adapters/world.js','/speculum-adapters/world.js']:
  try:urllib.request.urlopen(base+path);raise AssertionError(path)
  except urllib.error.HTTPError as e:assert e.code==404
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=browser.new_page(viewport={'width':1400,'height':900},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(base+'/speculum.html',timeout=120000);page.wait_for_function("document.querySelector('#load').disabled===false && document.querySelector('#clip').options.length>0",timeout=120000)
  page.locator('#pair').select_option('male');page.locator('#baseline').check();page.locator('#leftMode').select_option('layers');page.locator('#rightMode').select_option('layers');page.locator('#leftBank').select_option('native');page.locator('#rightBank').select_option('native');page.locator('#load').click();page.wait_for_function("!document.querySelector('#load').disabled && document.querySelector('#head0').textContent.includes('BASE')",timeout=120000)
  assert 'PickUp_Table' in page.locator('#clip').locator('option').all_text_contents()
  page.locator('#clip').select_option('PickUp_Table');page.locator('#pen-region').select_option('collar');page.locator('#phase').evaluate("(el)=>{el.value='.52';el.dispatchEvent(new Event('input',{bubbles:true}))}")
  page.locator('#pen-scan').click();page.wait_for_function("document.querySelector('#status').textContent.includes('instant(s) mesurés') && !document.querySelector('#pen-scan').disabled",timeout=180000)
  first=json.loads(page.locator('#result').inner_text());assert first['phase']==.52 and all(a['exactTests']>0 for a in first['actors'])
  assert any(q['segment']>0 for a in first['actors'] for q in a['pairs']),'real defect not found'
  assert first['comparison']['sameTopology'] is True,first['comparison']
  assert page.locator('#pen-hit option').count()>1;page.locator('#pen-hit').select_option(index=1);hit=json.loads(page.locator('#result').inner_text());assert hit['dimension'] in (1,2) and len(hit['a']['vertices'])==3 and len(hit['b']['vertices'])==3
  page.locator('#pen-focus').click();page.wait_for_timeout(300)
  if os.environ.get('PENETRATIO_CAPTURE_DIR'):
   out=Path(os.environ['PENETRATIO_CAPTURE_DIR']);out.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(out/'real-hit.png'),timeout=120000)
  page.locator('#pen-scan').click();page.wait_for_function("document.querySelector('#status').textContent.includes('instant(s) mesurés') && !document.querySelector('#pen-scan').disabled",timeout=180000)
  assert json.loads(page.locator('#result').inner_text())['cacheHit'] is True
  page.locator('#pen-cadence').select_option('5');page.locator('#pen-scan').click();page.wait_for_function("document.querySelector('#pen-frame').options.length===5 && !document.querySelector('#pen-scan').disabled",timeout=300000)
  page.locator('#pen-frame').select_option('3');assert abs(json.loads(page.locator('#result').inner_text())['phase']-.75)<1e-8
  with page.expect_download() as downloaded:page.locator('#report').click()
  report=json.loads(Path(downloaded.value.path()).read_text());artifact=report['measurements']['penetration']
  assert artifact['schema']=='officina-penetratio/1' and len(artifact['frames'])==5 and artifact['discrete'] and artifact['identity']['scene']=='SPECULUM/penetration'
  assert artifact['identity']['actors'][0]['source']['renderIdentity']['sha256']==baseline['renderIdentity']['sha256']
  assert artifact['identity']['actors'][1]['source']['renderIdentity']['sha256']==current['renderIdentity']['sha256']
  assert artifact['identity']['actors'][0]['geometrySha256']!=artifact['identity']['actors'][1]['geometrySha256']
  page.locator('#phase').evaluate("(el)=>{el.value='.14';el.dispatchEvent(new Event('input',{bubbles:true}))}");assert page.locator('#pen-hit').is_disabled()
  with tempfile.TemporaryDirectory() as tmp:
   f=Path(tmp)/'report.json';f.write_text(json.dumps(report));page.locator('#pen-file').set_input_files(str(f));page.wait_for_function("document.querySelector('#status').textContent.includes('empreinte confirmée') && !document.querySelector('#pen-scan').disabled",timeout=300000)
   with page.expect_download() as dl:page.locator('#report').click()
   replay=json.loads(Path(dl.value.path()).read_text())['measurements']['penetration'];assert replay['evidenceSha256']==artifact['evidenceSha256']
   report['measurements']['penetration']['identity']['actors'][0]['geometrySha256']='0'*64;f.write_text(json.dumps(report));page.locator('#pen-file').set_input_files(str(f));page.wait_for_function("document.querySelector('#status').textContent.includes('Rapport incompatible')",timeout=10000)
  page.locator('#pair').select_option('female');page.locator('#load').click();page.wait_for_function("!document.querySelector('#load').disabled && document.querySelector('#head0').textContent.includes('Femme')",timeout=120000)
  page.locator('#clip').select_option('PickUp_Table');page.locator('#pen-region').select_option('cuff');page.locator('#pen-cadence').select_option('1');page.locator('#phase').evaluate("(el)=>{el.value='.52';el.dispatchEvent(new Event('input',{bubbles:true}))}")
  page.locator('#pen-scan').click();page.wait_for_function("document.querySelector('#status').textContent.includes('instant(s) mesurés') && !document.querySelector('#pen-scan').disabled",timeout=180000)
  female=json.loads(page.locator('#result').inner_text());assert all(a['exactTests']>0 for a in female['actors']) and female['comparison']['sameTopology']
  page.locator('#fixture').click();page.wait_for_function("document.querySelector('#head0').textContent.includes('SYNTHÉTIQUE')",timeout=120000);assert page.locator('#pen-scan').is_disabled()
  with page.expect_download() as dl:page.locator('#report').click()
  fixture=json.loads(Path(dl.value.path()).read_text());assert 'penetration' not in fixture['measurements'] and fixture['fixture']
  # The intentionally incompatible import is an explicit user-visible error;
  # page errors / unintended resource failures must remain absent.
  unexpected=[x for x in errors if 'Rapport incompatible' not in x]
  assert not unexpected,unexpected
  print(json.dumps({'chromium':browser.version,'first':first,'female':female,'hit':hit,'frames':len(artifact['frames']),'reloadFingerprint':replay['evidenceSha256'],'cacheHit':True,'emptyFixture':True,'sourceIdentities':[baseline['renderIdentity']['sha256'],current['renderIdentity']['sha256']],'errors':unexpected},ensure_ascii=False),flush=True);browser.close()
finally:
 server.terminate()
 try:server.wait(timeout=5)
 except subprocess.TimeoutExpired:server.kill();server.wait()
