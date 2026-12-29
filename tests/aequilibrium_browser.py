"""Real AEQUILIBRIUM SPECULUM UI and authenticated private GLBs."""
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
  requests=[];page=browser.new_page(viewport={'width':1400,'height':900},accept_downloads=True);errors=[];page.on('request',lambda r:requests.append(r.url) if '/speculum-assets/' in r.url else None);page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(base+'/speculum.html',timeout=120000);page.wait_for_function("document.querySelector('#load').disabled===false && document.querySelector('#clip').options.length>0",timeout=120000)
  page.locator('#pair').select_option('sex');page.locator('#leftMode').select_option('shell');page.locator('#rightMode').select_option('shell');page.locator('#leftBank').select_option('native');page.locator('#rightBank').select_option('native');page.locator('#load').click();page.wait_for_function("!document.querySelector('#load').disabled",timeout=120000)
  assert page.locator('#aeq-run').is_disabled();page.wait_for_timeout(150);rawMetrics=json.loads(page.locator('#metrics').inner_text());assetCount=len(requests);page.locator('#measured-feet').check();page.locator('#load').click();page.wait_for_function("!document.querySelector('#load').disabled",timeout=120000);page.wait_for_timeout(150);measuredMetrics=json.loads(page.locator('#metrics').inner_text());assert len(requests)==assetCount and [x['drawCalls'] for x in rawMetrics['views']]==[x['drawCalls'] for x in measuredMetrics['views']];assert not page.locator('#aeq-run').is_disabled(),page.locator('#status').inner_text()
  page.locator('#clip').select_option('Walk_Loop');page.locator('#aeq-native-select').check();page.locator('#step-align').click();page.wait_for_timeout(300)
  aligned=page.locator('#status').inner_text();assert 'CALCEUS' in aligned and page.locator('#step-align').is_checked(),aligned;print('ALIGN',aligned,flush=True)
  page.locator('#axes').check();page.locator('#balance').check();ins=json.loads(page.locator('#inspection').inner_text());assert all(x['bone']['limits'] is None and x['balance'] and len(x['bone']['localAxes'])==3 for x in ins) and all(x['landmarks']['source'].startswith('CALCEUS') for x in ins)
  page.locator('#phase').evaluate("(el)=>{el.value='.32';el.dispatchEvent(new Event('input',{bubbles:true}))}");before=json.loads(page.locator('#inspection').inner_text());page.locator('#aeq-reference').click();ref=json.loads(page.locator('#result').inner_text());assert len(ref)==2 and all(r['source'] and r['weight']==1 for r in ref);assert ref[0]['clip']=='Walk_Formal_Loop' and ref[1]['clip']=='Walk_Loop'
  if os.environ.get('AEQ_CAPTURE_DIR'):
   out=Path(os.environ['AEQ_CAPTURE_DIR']);out.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(out/'real-reference.png'))
  page.locator('#aeq-rate').select_option('rail');page.locator('#aeq-sprint').check();page.locator('#aeq-run').click();page.wait_for_function("document.querySelector('#status').textContent.includes('parcours mesurés') && !document.querySelector('#aeq-run').disabled",timeout=240000)
  page.locator('#aeq-trial').select_option('2');page.locator('#aeq-side').select_option('1');summary=json.loads(page.locator('#aeq-summary').inner_text());assert summary['matchedHeelSteps']>0
  with page.expect_download() as downloaded:page.locator('#report').click()
  report=json.loads(Path(downloaded.value.path()).read_text());assert all(abs(x-y)<1e-6 for a,b in zip(before,report['inspection']) for x,y in zip(a['bone']['positionM'],b['bone']['positionM']));a=report['measurements']['aequilibrium']
  assert a['schema']=='officina-aequilibrium/2' and len(a['rows'])==2
  for x in a['rows']:
   assert len(x['trials'])==4
   for t in x['trials']:
    assert len(t['frames'])>=100 and t['summary']['distanceM']>0
    assert all(abs(sum(w['weight'] for w in f['weights'])-1)<1e-8 for f in t['frames'])
    assert any(f['speedMps']==0 and f['weights'][1]['weight']==1 for f in t['frames'][60:70])
    assert any(f['speedMps']>0 and f['weights'][0]['weight']==1 for f in t['frames'][80:])
    assert t['summary']['contactWitnesses']>0 and t['summary']['matchedHeelSteps']>0;assert abs(t['summary']['measuredCyclesPerS']-t['cyclesPerS'])<1e-8 and t['summary']['cadenceSamples']>30;assert t['summary']['maxPelvisCorrectionM']<1e-8;assert t['summary']['lockedHeelSamples']>0
  print('TRACE',json.dumps({'elapsed':a['elapsedMs'],'rows':[{'id':x['id'],'trials':[{'requested':t['requestedMps'],'rate':t['rate'],'cycles':t['cyclesPerS'],'summary':t['summary']} for t in x['trials']]} for x in a['rows']]}),flush=True)
  with tempfile.TemporaryDirectory() as tmp:
   f=Path(tmp)/'report.json';f.write_text(json.dumps(report));page.locator('#aeq-file').set_input_files(str(f));page.wait_for_function("document.querySelector('#status').textContent.includes('empreinte confirmée') && !document.querySelector('#aeq-run').disabled",timeout=240000)
   with page.expect_download() as dl:page.locator('#report').click()
   replay=json.loads(Path(dl.value.path()).read_text())['measurements']['aequilibrium'];assert replay['evidenceSha256']==a['evidenceSha256']
   report['measurements']['aequilibrium']['identity']['actors'][0]['geometry']='0'*64;f.write_text(json.dumps(report));page.locator('#aeq-file').set_input_files(str(f));page.wait_for_function("document.querySelector('#status').textContent.includes('incompatible')",timeout=10000)
  if os.environ.get('AEQ_CAPTURE_DIR'):
   out=Path(os.environ['AEQ_CAPTURE_DIR']);out.mkdir(parents=True,exist_ok=True);page.locator('#aeq-summary').scroll_into_view_if_needed();page.screenshot(path=str(out/'real-gait.png'))
  page.locator('#fixture').click();page.wait_for_function("document.querySelector('#head0').textContent.includes('SYNTHÉTIQUE')",timeout=120000);assert page.locator('#aeq-run').is_disabled()
  unexpected=[x for x in errors if 'Rapport AEQUILIBRIUM incompatible' not in x];assert not unexpected,unexpected
  print(json.dumps({'chromium':browser.version,'alignment':aligned,'landmarks':[x['landmarks'] for x in ins],'clips':[r['clip'] for r in ref],'referenceMaxDeltaM':[max(s['deltaM'] or 0 for s in r['source']) for r in ref],'resourceMetrics':[rawMetrics,measuredMetrics],'assetRequests':assetCount,'hash':a['evidenceSha256'],'errors':unexpected}),flush=True);browser.close()
finally:
 server.terminate()
 try:server.wait(timeout=5)
 except subprocess.TimeoutExpired:server.kill();server.wait()
