"""Rejeu WebGL en solo. OUTPUT désigne le fichier CSV. DUO=1 ajoute B à 110 cm.
QUICK=1 sélectionne HUM-005 seul. BASE=1 effectue le comparatif VIII.
"""
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
import csv,os
from playwright.sync_api import sync_playwright
from verify8 import LocalHandler,ROOT

inspect = r"""async ([id,base,duo])=>{
 const el=k=>document.getElementById(k)
 const {study}=await import('./perfectio.mjs')
 const {codes}=await import('./fluiditas.mjs')
 const rows=[]
 const check=(v,m)=>{if(!v)throw Error(id+' '+m)}
 el('left').value=id
 el('right').value='HUM-00'+(9-Number(id.at(-1)))
 if(lab.actors[0].skin?.id!==id||lab.actors[1].skin?.id!==el('right').value)await lab.choose()
 check(lab.actors[0].skin?.id===id&&lab.actors[0].skin?.bones.length===163,'GLB A')
 check(lab.actors[1].skin?.id===el('right').value,'GLB B')
 const ids=Object.fromEntries(window.bioData[0].map(([n],i)=>[n,i]))
 for(const code of codes)for(const side of ['l','r']){
  const g=study(code,side),style=code.startsWith('F06')?'S03-04':g.arm?'S01-04':'S02-01'
  el('duo').checked=duo;el('gap').value=110
  el('pair9').checked=duo;el('gap9').value=110
  el('gesture9').value=code;el('side9').value=side;el('style9').value=style
  lab.reset8()
  if(duo&&!base){
   const fit=lab.measure10().fit
   el('gap9').value=el('gap').value=Math.round(fit.distance*100)
   lab.reset8()
  }
  const row={acteur:id,geste:code,cote:side,avant:g.lead,style,partenaire:duo?el('right').value:'',poses:0,defauts:0,alertes:'',derive_mm:0,ik_mm:0,contact_mm:0,pas_genou_mm:0,pas_coude_mm:0,pas_extremite_mm:0,flexion_sommet:0,genou_moins_cheville_mm:'',impact:0,marge_min_mm:1e6,distance_cm:duo?+el('gap').value:'',surface_apex_mm:'',retrait_mm:0}
  const issues=new Set()
  let prev=null
  for(let i=0;i<33;i++){
   const {a,detail:{reference:r,quality:q,back,gap10}}=lab.replay(i)
   check(r.code===code&&r.side===side&&r.lead===g.lead,code+' mauvais côté')
   check(a.pts.every(p=>Number.isFinite(p.lengthSq())),code+' points invalides')
   row.poses++
   row.retrait_mm=Math.max(row.retrait_mm,1000*(back||0))
   if(!q.ok){row.defauts++;q.issues.forEach(x=>issues.add(x))}
   if(r.hit)row.impact=1
   for(const [k,v] of [['derive_mm',q.drift],['ik_mm',q.residual],['contact_mm',q.overlap]])row[k]=Math.max(row[k],1000*v)
   if(q.margin!==null)row.marge_min_mm=Math.min(row.marge_min_mm,1000*q.margin)
   if(prev)for(const [k,n] of [['genou','calf'],['coude','lowerarm'],['extremite',g.arm?'hand':'foot']]){
    const j=ids[n+'_'+side],key='pas_'+k+'_mm'
    row[key]=Math.max(row[key],a.pts[j].distanceTo(prev[j])*1000)
   }
   if(i===g.peak){
    if(duo&&!base)row.surface_apex_mm=gap10*1000
    row.flexion_sommet=a.stats[(side==='l'?4:0)+(g.arm?0:2)]
    if(!g.arm)row.genou_moins_cheville_mm=1000*(a.pts[ids['calf_'+side]].y-a.pts[ids['foot_'+side]].y)
   }
   prev=a.pts
  }
  row.alertes=[...issues].join(' • ')
  for(const key in row)if(typeof row[key]==='number')row[key]=+row[key].toFixed(4)
  rows.push(row)
 }
 check(rows.length===44,'répertoire incomplet')
 return rows
}"""
def main():
 base=os.getenv('BASE')=='1'
 duo=os.getenv('DUO')=='1'
 with ThreadingHTTPServer(('127.0.0.1',0),partial(LocalHandler,directory=str(ROOT))) as http, sync_playwright() as pw:
  Thread(target=http.serve_forever,daemon=True).start()
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=b.new_page(viewport={'width':1270,'height':865})
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{http.server_port}/magna/biomechanica/?version={9 if base else 10}')
  p.evaluate('lab.ready')
  writer=None
  errs=0
  with open(os.environ['OUTPUT'],'w',encoding='utf-8',newline='') as f:
   for j in ([5] if os.getenv('QUICK')=='1' else range(1,9)):
    rows=p.evaluate(inspect,[f'HUM-{j:03}',base,duo])
    if not writer:
     writer=csv.DictWriter(f,fieldnames=rows[0])
     writer.writeheader()
    writer.writerows(rows);f.flush()
    n=sum(x['defauts'] for x in rows)
    errs+=n
    print(j,len(rows),'études',sum(x['poses'] for x in rows),'poses',n,'alertes',max(x['pas_genou_mm'] for x in rows),'mm genou',flush=True)
  b.close()
  http.shutdown()
  if errors:raise RuntimeError(errors)
  print(f'{errs} alertes de pose à examiner (non validées)')
if __name__=='__main__':main()
