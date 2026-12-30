"""Run against the two local servers. Uses a fresh, disposable Chromium profile."""
import argparse
import json
from playwright.sync_api import sync_playwright, expect

def run(browser, url, studio):
    page = browser.new_page(viewport={"width": 780, "height": 470}, has_touch=True)
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 and
            any(k in r.url for k in ("/karting", "/kart-", "/src/karting/")) else None)
    page.on("dialog", lambda d: d.accept())
    page.goto(url, wait_until="domcontentloaded")
    if not studio:
        page.locator("#mapOnly").check()
        page.locator("#menuScreen [data-chapter=karting]").click()
    scope = page.locator("#studio" if studio else "dialog[open]")
    def find(name):
        return scope.locator("#" + name)
    expect(find("start")).to_be_visible(timeout=90000)
    find("count").fill("2")
    find("count").press("Tab")
    find("sound").click()
    expect(find("sound")).to_have_attribute("aria-pressed", "true", timeout=10000)
    find("sound").click()
    if studio:
        find("bench").click()
        expect(find("msg")).to_contain_text("0–30", timeout=60000)
        find("data").click()
    find("start").click()
    page.keyboard.down("ArrowUp")
    expect(find("velocity")).not_to_have_text("0", timeout=120000)
    expect(find("review")).to_be_enabled(timeout=40000)
    page.wait_for_timeout(1200)
    page.keyboard.up("ArrowUp")
    page.keyboard.press("p")
    expect(find("pause")).to_have_text("Reprendre", timeout=15000)
    find("camera").select_option("helmet")
    expect(find("review")).to_be_enabled(timeout=20000)
    find("review").click()
    expect(find("heading")).to_have_text("Replay", timeout=15000)
    find("live").click()
    with page.expect_download() as downloaded:
        find("export").click()
    data = json.loads(downloaded.value.path().read_text())
    assert data["samples"] and data["rateHz"] == 20
    if studio:
        assert data["bench"]["brake40m"] > 0
    find("setup").click()
    page.set_viewport_size({"width": 390, "height": 844})
    find("auto").click()
    find("start").click()
    find("exit").click()
    expect(scope).to_have_count(0, timeout=30000)
    assert not errors, errors
    print("OFFICINA" if studio else "Origins", len(data["samples"]), "samples")
    page.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--chromium")
    parser.add_argument("--officina", default="http://127.0.0.1:8780/karting.html")
    parser.add_argument("--origins", default="http://127.0.0.1:8000/")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        try:
            run(browser, args.officina, True)
            run(browser, args.origins, False)
        finally:
            browser.close()
