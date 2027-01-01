"""Comparaison de deux révisions Origins sur le même trajet WebGL."""
import argparse, json, os
from statistics import median
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def sample(pw, root, cadence):
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(Path(root).resolve()))) as srv:
        Thread(target=srv.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
            args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-shader-disk-cache'])
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{srv.server_port}/assets/catalog.json')
        page.set_content('<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>')
        result = page.evaluate(Path(__file__).with_suffix('.js').read_text(), cadence)
        browser.close()
        srv.shutdown()
        return result


def summary(run):
    frames = run['frames']
    target = frames[64]
    data = dict(submitMs=target['submit'], links=target['linkProgram'],
                uploads=target['texSubImage2D'], info=target['getProgramInfoLog'],
                approachMaxMs=max(f['submit'] for f in frames[1:64]),
                totalSubmitMs=sum(f['submit'] for f in frames[1:]))
    if 'ready' in target:
        data.update(readbackMs=target['ready'], totalReadbackMs=sum(f['ready'] for f in frames[1:]))
    elif 'interval' in target:
        gaps = [f['interval'] for f in frames[1:-1]]
        data.update(turnIntervalMs=target['interval'], worstIntervalMs=max(gaps),
                    above33=sum(t>1000/30 for t in gaps), spanMs=sum(gaps))
    return {k:round(v, 3) for k,v in data.items()}

def compare(runs, order):
    if not all(r['pixels']==runs[0]['pixels'] and r['draw']==runs[0]['draw'] for r in runs):
        raise RuntimeError('Rendus divergents')
    if len(runs)!=len(order) or not any(r.get('stats') for r in runs):
        raise RuntimeError('Révision ou sonde manquante')
    rows=[summary(r) for r in runs]
    medians=[{k:median(r[k] for r,i in zip(rows,order) if i==which) for k in rows[0]} for which in (0,1)]
    return dict(order=order,imagesCompared=sum(bool(h) for h in runs[0]['pixels']),
                medians=medians,runs=rows,preparation=[r['stats'] for r in runs if r['stats']])

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('roots',nargs=2)
    parser.add_argument('--cadence',action='store_true')
    args=parser.parse_args()
    order=[0,1,1,0,0,1]
    with sync_playwright() as pw:
        runs=[sample(pw,args.roots[i],args.cadence) for i in order]
    print(json.dumps(compare(runs,order),ensure_ascii=False,indent=2))
