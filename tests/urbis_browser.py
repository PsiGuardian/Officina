"""URB-17 · Compare the verified Origins shaders and traffic decisions in WebGL2."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--url',default='http://127.0.0.1:8780/')
parser.add_argument('--chromium')
parser.add_argument('--captures',type=Path)
opts=parser.parse_args()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=opts.chromium,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1200,'height':990})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' or 'GL_INVALID' in m.text else None)
    page.goto(opts.url.rstrip('/')+'/urbis.html')
    print(page.locator('#source').inner_text(),flush=True)
    page.locator('#bench').wait_for(timeout=15000)
    def capture(name):
        if opts.captures:
            page.screenshot(path=opts.captures/(name+'.png'),full_page=True)
        return page.locator('#sky').screenshot()
    def change(id,value):
        page.locator('#'+id).evaluate('(el,val)=>{el.value=val;el.dispatchEvent(new Event("input"))}',str(value))
    day=capture('urbis-day')
    assert '6 pas' in page.locator('#detail').inner_text()
    page.click('#compare')
    assert capture('urbis-ref')!=day
    page.click('#compare')
    assert day==capture('urbis-return')
    change('minute',1080)
    dusk=capture('urbis-dusk')
    change('minute',0)
    night=capture('urbis-night')
    assert len(set((day,dusk,night)))==3
    change('minute',610)
    change('weather','rain')
    assert capture('urbis-rain')!=day
    for case in ['opposing','masked','junction','moving','pedestrian','free']:
        page.select_option('#case',case)
        assert page.get_attribute('#verdict','data-clear')==str(case=='free').lower(),case
    change('distance',40)
    assert page.get_attribute('#verdict','data-clear')=='false'
    with page.expect_download() as grab:
        page.click('#export')
    payload=json.loads(grab.value.path().read_text())
    assert payload['traffic']['plan']['reason']=='visibility' and payload['light']['info']['hdr']
    page.set_viewport_size({'width':375,'height':790})
    page.wait_for_function('document.querySelector("#detail").textContent.includes("légère")')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    capture('urbis-mobile')
    print(payload,flush=True)
    assert not errors,errors
    browser.close()
