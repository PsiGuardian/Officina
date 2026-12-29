"""SPECULUM real imported GLB, game scale, anatomical audit and asset rejection."""
from pathlib import Path
import os,json,subprocess,socket,math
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
        page.locator('#load').click()
        page.wait_for_function('document.querySelector("#status").textContent.includes("trois GLB vérifiés")||document.querySelector("#status").dataset.error==="true"',timeout=90000)
        assert 'trois GLB vérifiés' in page.locator('#status').text_content(),page.locator('#status').text_content()
        rows=json.loads(page.locator('#inspection').text_content())
        assert not any(r['fixture'] for r in rows) and {round(r['scale']['displayHeightM'],2) for r in rows}=={1.66,1.76},rows
        assert all(r['scale']['verifiedBytes']>4000000 and abs(r['scale']['floorY'])<1e-5 for r in rows),rows
        page.locator('#clip').select_option('Walk_Loop')
        page.locator('#phase').evaluate("el=>{el.value=.37;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        page.locator('#anatomy').click();summary=json.loads(page.locator('#result').text_content())
        assert all(r['skin']['valid'] and r['summary']['samples']==61 and not r['neutral']['missing'] for r in summary['rows']),summary
        assert page.locator('#phase').input_value()=='.37' or float(page.locator('#phase').input_value())==.37
        with page.expect_download() as downloaded:page.locator('#report').click()
        report=json.loads(Path(downloaded.value.path()).read_text())
        assert report['fixture'] is False and len(report['assets'])==3 and len(report['measurements']['anatomy']['rows'][0]['cycle'])==61
        assert all(a['scale']['fitMode'].startswith('Origins fitModel') for a in report['actors'])
        with page.expect_download() as downloaded:page.locator('#capture').click()
        png=Path(downloaded.value.path()).read_bytes();assert png[:8]==b'\x89PNG\r\n\x1a\n' and len(png)>10000
        page.locator('#pair').select_option('female');page.locator('#load').click()
        page.wait_for_function('document.querySelector("#status").textContent.includes("trois GLB vérifiés")&&document.querySelector("#head1").textContent.includes("Femme")',timeout=90000)
        page.locator('#anatomy').click();same=json.loads(page.locator('#result').text_content())
        assert same['comparison']['maxPelvisDeltaM']>1e-5 and same['comparison']['maxPelvisDeltaM']<.2,same
        assert same['rows'][1]['naturalitas']['source']=='Walk_Loop' and same['rows'][0]['naturalitas'] is None,same
        page.locator('#clip').select_option('Jog_Fwd_Loop');page.locator('#anatomy').click();jog=json.loads(page.locator('#result').text_content());assert jog['rows'][1]['actualClip']=='Jog_Fwd_Female_Loop' and jog['rows'][0]['actualClip']=='Jog_Fwd_Loop',jog
        page.locator('#game-scale').uncheck();page.locator('#load').click()
        page.wait_for_function('document.querySelector("#status").textContent.includes("échelle source")',timeout=90000)
        authored=json.loads(page.locator('#inspection').text_content());assert all(r['scale']['fitMode']=='GLB source' and r['scale']['displayHeightM']>1.66 for r in authored),authored
        bad=context.new_page()
        def tamper(route):
            response=route.fetch();buf=bytearray(response.body());buf[-1]^=1
            route.fulfill(response=response,body=bytes(buf))
        bad.route('**/speculum-assets/humans-superhero-female-fullbody.glb',tamper)
        bad.goto(base+'/speculum.html');bad.locator('#load').click()
        bad.wait_for_function('document.querySelector("#status").textContent.includes("SHA-256 incorrect")',timeout=90000)
        assert bad.locator('#report').is_disabled()
        assert not errors,errors
        football=context.new_page();footballErrors=[];football.on('pageerror',lambda e:footballErrors.append(str(e)))
        football.goto(base+'/football.html')
        football.wait_for_function('document.querySelector("#status").textContent.includes("terrain GLB original")||document.querySelector("#status").dataset.error==="true"',timeout=90000)
        assert 'terrain GLB original' in football.locator('#status').text_content(),football.locator('#status').text_content()
        assert 'Quartier GLB + ballon GLB' in football.locator('#assets').text_content()
        football.keyboard.down('KeyW');football.locator('#step').click();football.wait_for_function('JSON.parse(document.querySelector("#state").textContent).pas>=1');football.keyboard.up('KeyW')
        assert not footballErrors,footballErrors
        print(json.dumps({'actors':[{ 'id':r['id'],'scale':r['scale'],'skinVertices':r['skin']['vertices'],'summary':r['summary'],'pelvisM':r['neutral']['pelvisM']} for r in summary['rows']], 'comparison':same['comparison'],'sourceHeightM':authored[0]['scale']['displayHeightM'],'pngBytes':len(png),'blockedTamperedAsset':True,'footballRealGLB':True,'footballTick':json.loads(football.locator('#state').text_content())['pas'],'pageErrors':errors+footballErrors}))
        browser.close()
finally:
    child.terminate();child.wait(timeout=10)
