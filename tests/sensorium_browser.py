"""Production SENSORIUM UI; real Origins selector, SVG diagnostic map, no GLB."""
from pathlib import Path
import json
import os
import socket
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGINS = os.environ["OFFICINA_ORIGINS"]


def start_server(origin):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env = dict(os.environ)
    env.pop("OFFICINA_ORIGINS", None)
    if origin:
        env["OFFICINA_ORIGINS"] = origin
    child = subprocess.Popen(
        ["node", "serve.mjs", str(port)], cwd=ROOT, env=env,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
    )
    line = child.stdout.readline()
    assert "OFFICINA" in line, (line, child.poll())
    return child, f"http://127.0.0.1:{port}"


def main():
    empty, no_origin = start_server(None)
    child, base = start_server(ORIGINS)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=os.environ.get("CHROMIUM_BIN", "/usr/bin/chromium"),
                headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"],
            )
            context = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
            page = context.new_page()
            errors, glbs = [], []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("request", lambda r: glbs.append(r.url) if ".glb" in r.url.lower() else None)
            try:
                page.goto(no_origin + "/sensorium.html")
                page.wait_for_function("document.querySelector('#connection').textContent.includes('non raccordé')")
                assert page.locator("#create").is_disabled()
                assert page.locator("#import").is_disabled()
                page.goto(base + "/sensorium.html")
                page.wait_for_function("!document.querySelector('#create').disabled")
                assert page.locator("#species option").count() == 17
                page.locator("#species").select_option("sheep")
                page.locator("#faim").fill("10")
                page.locator("#sommeil").fill("85")
                page.locator("#source").select_option("urine")
                page.locator("#create").click()
                page.wait_for_function("document.querySelector('#clock').textContent.includes('0 pas')")
                assert "Aucune" in page.locator("#nativeAction").text_content()
                assert page.locator("#map circle").count() > 0
                page.locator("#batch").click()
                page.wait_for_function("document.querySelector('#clock').textContent.includes('10 pas')")
                page.locator("#batch").click()
                page.wait_for_function("document.querySelector('#clock').textContent.includes('20 pas')")
                assert "Dormir" in page.locator("#nativeAction").text_content()
                nose = page.locator("#bands").text_content()
                assert "3.290e-8" in nose, nose
                signal = page.locator("#signal").text_content()
                page.locator('[data-control="wind-east"]').click()
                page.wait_for_function("document.querySelector('#windLab').textContent.includes('[1, 0, 0]')")
                east = page.locator("#windLab").text_content()
                page.locator('[data-control="wind-west"]').click()
                page.wait_for_function("document.querySelector('#windLab').textContent.includes('[-1, 0, 0]')")
                west = page.locator("#windLab").text_content()
                assert east != west and "5.358e-9" in east and "5.358e-9" in west
                assert page.locator("#bands").text_content() == nose
                assert page.locator("#signal").text_content() == signal
                # Explicit zero-step command, two actual native 5-second lots.
                page.locator('[data-control="weather-rain"]').click()
                page.wait_for_function("document.querySelector('#wind').textContent.includes('rain')")
                page.locator("#batch").click()
                page.wait_for_function("document.querySelector('#clock').textContent.includes('30 pas')")
                page.locator("#batch").click()
                page.wait_for_function("document.querySelector('#clock').textContent.includes('40 pas')")
                with page.expect_download() as downloaded:
                    page.locator("#export").click()
                file = Path(downloaded.value.path())
                artifact = json.loads(file.read_text())
                assert artifact["identity"]["assets"] == [] and artifact["final"]["ticks"] == 40
                page.locator("#import").set_input_files(str(file))
                page.wait_for_function("document.querySelector('#replayStatus').textContent.includes('état final vérifié')")
                assert artifact["final"]["sha256"] in page.locator("#replayStatus").text_content()
                bad = dict(artifact)
                bad["identity"] = dict(artifact["identity"])
                bad["identity"]["config"] = dict(artifact["identity"]["config"], seed=99)
                page.locator("#import").set_input_files({"name":"incompatible.json","mimeType":"application/json","buffer":json.dumps(bad).encode()})
                page.wait_for_function("document.querySelector('#status').textContent.includes('incompatible')")
                assert "40 pas" in page.locator("#clock").text_content()
                page.locator("#matrixRun").click()
                page.wait_for_function("document.querySelectorAll('#matrixRows tbody tr').length===68", timeout=20000)
                assert "pénurie observée" in page.locator("#matrixRows").text_content()
                with page.expect_download() as downloaded:
                    page.locator("#matrixExport").click()
                matrix = json.loads(Path(downloaded.value.path()).read_text())
                assert len(matrix["rows"]) == 68
                page.locator("#matrixRows tbody tr").first.locator("button").click()
                assert page.locator("#species").input_value() == "human"
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.locator("#map").is_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
                assert not glbs and not errors, (glbs, errors)
                print(json.dumps({"ticks":artifact["final"]["ticks"],"sha256":artifact["final"]["sha256"],"nose":nose,"matrix":len(matrix["rows"]),"glbRequests":len(glbs),"errors":errors}))
            finally:
                browser.close()
    finally:
        for proc in (child, empty):
            proc.terminate()
            proc.wait(timeout=10)


if __name__ == "__main__":
    main()
