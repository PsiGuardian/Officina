"""Tests the live OFFICINA port against an Origins checkout with verified SHA256SUMS."""
import argparse
import json
from playwright.sync_api import sync_playwright, expect


def report(page):
    with page.expect_download() as download:
        page.locator("#save").click()
    data = json.loads(download.value.path().read_text())
    assert len(data["source"]) == 64
    return data


def club(page, url):
    page.goto(url + "?atelier=club")
    rows = page.locator("#fleet tr")
    expect(rows).to_have_count(20, timeout=30000)
    result = page.locator("#result")
    page.locator("#distance").fill("8")
    page.locator("#race").click()
    expect(result).to_have_attribute("data-ok", "false")
    page.locator("#distance").fill("2")
    page.locator("#race").click()
    expect(result).to_have_attribute("data-ok", "true")
    page.locator("#reset").click()
    page.locator("#book").click()
    page.locator("#lift").click()
    expect(result).to_have_attribute("data-ok", "false")
    page.locator("#help").click()
    page.locator("#lift").click()
    page.locator("#step").click()
    page.locator("#interrupt").click()
    expect(rows.first).to_contain_text("Réservé")
    page.locator("#lift").click()
    for _ in range(5):
        page.locator("#step").click()
    data = report(page)
    assert data["club"]["fleet"][0]["status"] == "stolen"
    assert data["now"] == 6 and data["log"][-1]["done"]
    page.locator("#release").click()
    expect(rows.first).to_contain_text("Libre")
    print("Club · invitation, refus, location, interruption, portage et restitution", flush=True)


def equipment(page, url):
    page.goto(url + "?atelier=equipement")
    asset = page.locator("#asset")
    expect(asset).to_contain_text("suit-m", timeout=60000)
    page.locator("#driver").select_option("1")
    expect(asset).to_contain_text("suit-f")
    page.locator("#steer").fill("95")
    page.locator("#throttle").fill("90")
    page.locator("#suit").fill("#3275c4")
    page.locator("#helmet").fill("#ab1343")
    page.locator("#visor").check()
    data = report(page)
    assert data["humanum"] == "HUM-002" and data["visorOpen"] and data["nativeFace"]
    assert data["suitColor"] == "#3275c4" and data["helmetColor"] == "#ab1343"
    assert data["pose"]["steer"] > 0 and data["pose"]["throttle"] == .9
    for target in ("hands", "feet"):
        assert all(isinstance(v, (int, float)) for v in data["contactsM"][target])
    page.locator("#driver").select_option("4")
    expect(asset).to_contain_text("suit-m", timeout=60000)
    assert report(page)["nativeFace"]
    for lod in ("0", "1", "2"):
        page.locator("#lod").select_option(lod)
        expect(asset).to_contain_text("LOD " + lod, timeout=30000)
        for piece in ("suit", "gloves", "boots", "helmet"):
            page.locator("#piece").select_option(piece)
            expect(asset).to_contain_text(piece)
            page.locator("[data-angle=side]").click()
    page.locator("#lod").select_option("0")
    page.locator("#piece").select_option("carry")
    expect(asset).to_contain_text("Portage", timeout=60000)
    page.locator("#carryTime").fill("2.5")
    expect(page.locator("#carryContacts")).to_contain_text("Portage")
    data = report(page)
    assert data["piece"] == "carry" and data["elapsed"] == 2.5
    assert len(data["contactsM"]["carriers"]) == 2
    assert all(h["error"] < .035 for c in data["contactsM"]["carriers"] for h in c["hands"])
    page.locator("#carryPlay").click()
    expect(page.locator("#carryContacts")).to_contain_text("Terminé", timeout=12000)
    page.locator("#piece").select_option("helmet")
    expect(asset).to_contain_text("helmet")
    page.set_viewport_size({"width": 390, "height": 844})
    expect(page.locator("canvas")).to_be_visible()
    assert page.locator(".imm").evaluate("el=>el.scrollWidth===el.clientWidth")
    image = page.locator("canvas")
    before = image.screenshot()
    page.locator("#visor").uncheck()
    assert before != image.screenshot()
    print("Équipement · gabarits, contacts, couleurs, visière, 3 LOD et mobile", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--chromium")
    parser.add_argument("--officina", default="http://127.0.0.1:8780/karting.html")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        try:
            page = browser.new_page(viewport={"width": 1200, "height": 800})
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("response", lambda r: errors.append(r.url) if
                    r.status >= 400 and "/karting-source/" in r.url else None)
            club(page, args.officina)
            equipment(page, args.officina)
            assert not errors, errors
        finally:
            browser.close()
