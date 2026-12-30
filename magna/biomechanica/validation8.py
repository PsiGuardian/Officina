"""Contrôles WebGL des gestes isolés, des contacts et des changements de style."""
import os, csv
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
from verify8 import LocalHandler, ROOT

TEST = r"""async ()=>{
  const el=k=>document.getElementById(k)
  const {codes}=await import('./fluiditas.mjs')
  const rows=[]
  function run(tech,lead,distance,feint=false,defense='brace'){
    const id=tech.startsWith('F03')?'S02-01':tech.startsWith('F06')?'S03-04':'S01-04'
    for(const [k,v] of Object.entries({styleA:id,styleB:'S01-03',leadA:lead,leadB:'l',series:'single',tech8:tech,side8:lead,gap:distance,defense}))el(k).value=v
    el('feint8').checked=feint
    lab.reset8()
    const out={tech,lead,distance,feint,defense,issues:0,drift_mm:0,overlap_mm:0,ik_mm:0,margin_mm:Infinity,first:-1,kind:'aucun'}
    const poses=[]
    for(let i=0;i<33;i++){
      const frame=lab.replay(i),d=frame.detail,q=d.quality
      if(!q.ok)out.issues++
      if(d.reference.hit&&out.first<0){out.first=i;out.kind=d.status}
      if((distance===165||feint)&&d.reference.hit)throw Error('Réaction indue')
      if(feint&&d.reference.progress>.32)throw Error('Amorce complète')
      if(!frame.a.pts.every(p=>Number.isFinite(p.lengthSq())))throw Error('Coordonnées illisibles')
      out.drift_mm=Math.max(out.drift_mm,1000*q.drift)
      out.overlap_mm=Math.max(out.overlap_mm,1000*q.overlap)
      out.ik_mm=Math.max(out.ik_mm,1000*q.residual)
      if(q.margin!==null)out.margin_mm=Math.min(out.margin_mm,1000*q.margin)
      poses.push(frame)
    }
    const a=lab.sample(15),b=poses[15]
    for(const actor of ['a','b'])if(a[actor].pts.some((v,j)=>v.distanceTo(b[actor].pts[j])>1e-6))throw Error('Relecture divergente')
    rows.push(out)
  }
  for(const code of codes)for(const lead of ['l','r']){
    run(code,lead,165)
    run(code,lead,100,true)
    run(code,lead,95)
  }
  for(const defense of ['back','slip','brace'])for(const gap of [90,100,110,120])run('F001','l',gap,false,defense)
  if(!rows.some(r=>r.kind==='garde')||!rows.some(r=>r.kind==='cible'))throw Error('Réactions non exercées')
  return rows
}"""

def main():
    with ThreadingHTTPServer(('127.0.0.1',0),partial(LocalHandler,directory=str(ROOT))) as http, sync_playwright() as pw:
        Thread(target=http.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p=b.new_page(viewport={'width':1100,'height':800})
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(f'http://127.0.0.1:{http.server_port}/magna/biomechanica/?version=8')
        p.evaluate('lab.ready')
        assert p.locator('#pair').inner_text()=='HUM-005 × HUM-002 · LOD 2'
        results=p.evaluate(TEST)
        if os.getenv('OUTPUT'):
            with open(os.environ['OUTPUT'],'w',newline='',encoding='utf-8') as file:
                writer=csv.DictWriter(file,fieldnames=results[0])
                writer.writeheader()
                writer.writerows(results)
        for group in ('distance','amorce','duel'):
            rows=[r for r in results if ('distance' if r['distance']==165 else 'amorce' if r['feint'] else 'duel')==group]
            print(group,len(rows)*33,'poses, défauts',sum(r['issues'] for r in rows),'maximum en mm',
                  {k:round(max(r[k] for r in rows),3) for k in ('ik_mm','drift_mm','overlap_mm')},flush=True)
        p.evaluate("""()=>{const el=k=>document.getElementById(k)
          el('styleA').value='S01-01';el('target8').value='S02-01';el('series').value='chain'
          el('gap').value=135;lab.reset8();lab.draw();el('t').value=60;el('switch8').click()
        }""")
        p.wait_for_function("document.getElementById('styleA').value==='S02-01'",timeout=90000)
        p.wait_for_function("document.getElementById('play').textContent==='Lecture'",timeout=90000)
        assert p.locator('#t').input_value()=='96'
        with p.expect_download() as info:
            p.evaluate("document.getElementById('csv8').click()")
        data=Path(info.value.path()).read_text(encoding='utf-8-sig').splitlines()
        assert len(data)==98 and data[1].startswith('HUM-005;HUM-002;S02-01;')
        p.set_viewport_size({'width':375,'height':810})
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        print('Changement en cours de lecture, export et largeur mobile OK')
        b.close()
        http.shutdown()

if __name__=='__main__':
    main()
