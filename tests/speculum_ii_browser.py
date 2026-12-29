"""Production Officina pages, actual native Origins/HYDROS; explicitly labelled synthetic views."""
from pathlib import Path
import os,json,subprocess,socket,math
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
ORIGINS=os.environ["OFFICINA_ORIGINS"]
with socket.socket() as sock:
    sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
base=f"http://127.0.0.1:{port}"
child=subprocess.Popen(["node","serve.mjs",str(port)],cwd=ROOT,env={**os.environ,"OFFICINA_ORIGINS":ORIGINS},stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
try:
    line=child.stdout.readline();assert "OFFICINA" in line,line
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN","/usr/bin/chromium"),headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"])
        context=browser.new_context(viewport={"width":1280,"height":900},accept_downloads=True)
        page=context.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(base+"/speculum.html")
        page.locator("#fixture").click(timeout=15000)
        page.wait_for_function('document.querySelector("#status").textContent.includes("FIXTURE SYNTHÉTIQUE")')
        page.locator("#axes").check();page.locator("#balance").check()
        def inspection():return json.loads(page.locator("#inspection").text_content())
        rows=inspection();assert all(r["fixture"] and r["bone"]["limits"] is None and r["balance"] for r in rows),rows
        assert all(r["bone"]["name"]=="foot_l" for r in rows),rows
        page.locator("#step-align").check()
        page.wait_for_function('document.querySelector("#status").textContent.includes("Repères de pas visuels synchronisés")')
        rows=inspection();assert all(abs(r["clipPhase"]-r["landmarks"]["left"])<1e-8 for r in rows),rows
        assert rows[0]["clipPhase"]!=rows[1]["clipPhase"],rows
        page.locator("#phase").evaluate("el=>{el.value=.5;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        rows=inspection();assert all(abs(r["clipPhase"]-r["landmarks"]["right"])<1e-8 for r in rows),rows
        page.locator("#front").click();page.locator("#camera-lock").check()
        page.locator("#tone").select_option("linear")
        page.locator("#ambient").evaluate("el=>{el.value=1.5;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        page.locator("#exposure").evaluate("el=>{el.value=1.25;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        with page.expect_download() as downloaded:page.locator("#report").click()
        archive=Path(downloaded.value.path());report=json.loads(archive.read_text())
        assert report["fixture"] and report["assets"]==[] and report["comparisonView"]["locked"] and report["comparisonView"]["ambient"]==1.5 and report["comparisonView"]["exposure"]==1.25,report
        assert report["phaseMode"]=="repères visuels"
        with page.expect_download() as downloaded:page.locator("#capture").click()
        png=Path(downloaded.value.path()).read_bytes();assert png[:8]==b"\x89PNG\r\n\x1a\n" and len(png)>10000
        page.locator("#ambient").evaluate("el=>{el.value=3;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        page.locator("#view-file").set_input_files(str(archive))
        page.wait_for_function('document.querySelector("#status").textContent.includes("Cadrage et éclairage restaurés")')
        assert page.locator("#ambient").input_value()=="1.5"
        bad=json.loads(archive.read_text());bad["comparisonView"]["exposure"]=100
        page.locator("#view-file").set_input_files({"name":"bad.json","mimeType":"application/json","buffer":json.dumps(bad).encode()})
        page.wait_for_function('document.querySelector("#status").textContent.includes("incompatible")')
        assert page.locator("#exposure").input_value()=="1.25"
        print("SPECULUM: axes, masse/appuis proxy, repères synchronisés, éclairage/caméra restaurés, PNG",len(png))
        page.goto(base+"/technica.html")
        page.locator("#witness").click(timeout=15000)
        page.wait_for_function('document.querySelector("#status").textContent.includes("impact HYDROS réel")')
        contact=json.loads(page.locator("#contact").text_content());assert contact["source"].startswith("HYDROS") and contact["actualShoeGapM"] is None and contact["impulseNs"][2]>1
        page.locator("#phase").evaluate("el=>{el.value=.5;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        force=json.loads(page.locator("#force").text_content());assert math.isclose(force["gravityN"][1],-4.2183) and force["aeroN"] is None,force
        assert "Aucun impact" in page.locator("#contact").text_content()
        page.locator("#phase").evaluate("el=>{el.value=0;el.dispatchEvent(new Event('input',{bubbles:true}));}")
        assert "Aucun impact" in page.locator("#contact").text_content()
        page.locator("#contact-jump").click();assert json.loads(page.locator("#contact").text_content())["impulseNs"]==contact["impulseNs"]
        print("TECHNICA: témoin HYDROS réel, normale/contact/impulsion et force échantillonnée, avant impact inconnu")
        requests=[];page.on("request",lambda req:requests.append(req.url))
        page.goto(base+"/football.html?bare=1")
        page.wait_for_function('document.querySelector("#status").textContent.includes("affichage synthétique")')
        def state():return json.loads(page.locator("#state").text_content())
        assert state()["pas"]==0 and "aucun GLB/ville chargé" in page.locator("#assets").text_content()
        page.keyboard.down("KeyW");page.locator("#step").click();page.wait_for_function('JSON.parse(document.querySelector("#state").textContent).pas===1');page.keyboard.up("KeyW")
        assert not any(".glb" in x for x in requests),requests
        with page.expect_download() as download:page.locator("#export-session").click()
        session=Path(download.value.path());artifact=json.loads(session.read_text());assert artifact["view"]["visualMode"]=="bare" and artifact["final"]["ticks"]==1
        page.locator("#step").click();page.wait_for_function('JSON.parse(document.querySelector("#state").textContent).pas===2')
        page.locator("#session-file").set_input_files(str(session));page.wait_for_function('document.querySelector("#replay-status").textContent.includes("état final identique")')
        assert state()["pas"]==1 and not errors,errors
        print("PEDILUDIUM: 0 GLB demandé, pas natif, export et reprise réels sans injection")
        browser.close()
finally:
    child.terminate();child.wait(timeout=10)
