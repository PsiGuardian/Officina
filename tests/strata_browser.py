"""SPECULUM actual layers, material restoration and visibility.
OFFICINA_ORIGINS=/verified/Origins CHROMIUM_BIN=/path/to/chromium python tests/strata_browser.py
"""
from pathlib import Path
import os,json,subprocess,socket,hashlib
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
ORIGINS=os.environ['OFFICINA_ORIGINS']
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
child=subprocess.Popen(['node','serve.mjs',str(port)],cwd=ROOT,env={**os.environ,'OFFICINA_ORIGINS':ORIGINS},stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
try:
    line=child.stdout.readline();assert 'OFFICINA' in line,line
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        context=browser.new_context(viewport={'width':1280,'height':900},accept_downloads=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base+'/speculum.html')
        page.wait_for_function('document.querySelector("#status").textContent.includes("trois GLB vérifiés")',timeout=90000)
        page.locator('#leftMode').select_option('layers');page.locator('#rightMode').select_option('layers');page.locator('#load').click()
        page.wait_for_function('document.querySelector("#head0").textContent.includes("STRATA")&&document.querySelector("#head1").textContent.includes("STRATA")&&document.querySelector("#status").textContent.includes("trois GLB vérifiés")',timeout=90000)
        page.locator('#clip').select_option('Walk_Loop')
        page.locator('#phase').evaluate("el=>{el.value=.37;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        read=lambda:json.loads(page.locator('#inspection').text_content())
        def capture():
            with page.expect_download() as downloaded:page.locator('#capture').click()
            data=Path(downloaded.value.path()).read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n';return hashlib.sha256(data).hexdigest(),len(data)
        def layer(rows,slot):return [next(q for q in r['layers'] if q['slot']==slot) for r in rows]
        first=read()
        assert all(q['visible'] and q['source'] is None and q['generatedLayer']=='outer' and q['hems']>0 for q in layer(first,'outer'))
        assert all(q['adapted']['normal'] and q['source']['normal'] is None and q['adapted']['roughness']==.93 and q['source']['roughness']==.96 for q in layer(first,'top'))
        original_worn=capture()
        page.locator('#layers input[value="outer"]').uncheck()
        assert all(not q['visible'] for q in layer(read(),'outer'));single=capture();assert single[0]!=original_worn[0]
        page.locator('#layers input[value="outer"]').check();assert capture()==original_worn
        page.locator('#source-material').check();source=read()
        assert all(q['sourceMaterial'] and q['current']==q['source'] for q in layer(source,'top'));assert all(not q['sourceMaterial'] and q['current']==q['adapted'] for q in layer(source,'outer'))
        raw=capture();assert raw[0]!=original_worn[0]
        page.locator('#source-material').uncheck();assert capture()==original_worn
        with page.expect_download() as downloaded:page.locator('#report').click()
        report=json.loads(Path(downloaded.value.path()).read_text())
        assert not report['fixture'] and report['sourceMaterial'] is False and len(report['assets'])==3 and report['phase']==.37
        assert all(q['mode']=='layers' for q in report['actors'])
        page.locator('#fixture').click();page.wait_for_function('document.querySelector("#head0").textContent.includes("SYNTHÉTIQUE")')
        assert all(not r['layers'] for r in read())
        assert not errors,errors
        print(json.dumps({'chromium':browser.version,'phase':report['phase'],'layers':layer(first,'outer'),'top':layer(first,'top'),'pairedHash':original_worn[0],'singleHash':single[0],'sourceHash':raw[0],'pngBytes':original_worn[1],'exactRestoration':True,'fixtureNoLayers':True,'pageErrors':errors}))
        browser.close()
finally:
    child.terminate();child.wait(timeout=10)
