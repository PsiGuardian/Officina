from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,json,argparse
parser=argparse.ArgumentParser()
parser.add_argument("--url",default="http://127.0.0.1:8780/magna/biomechanica/continuitas/")
parser.add_argument("--out",type=Path,default=Path("continuitas-video-frames"))
parser.add_argument("--chromium",default=None)
args=parser.parse_args();out=args.out;out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chromium,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1580,'height':1000},device_scale_factor=1)
 p.on('pageerror',lambda e: print('PAGE ERROR',e,flush=True))
 p.goto(args.url)
 p.wait_for_function('continuitas.ready',timeout=120000)
 p.evaluate("""()=>{let x=continuitas;x.pause();x.reset();const c=document.querySelector('#view');c.style.width='1280px';c.style.height='560px';c.style.maxWidth='none';window.renderRecord=(label,idx,ground=false)=>{x.render();const c=document.querySelector('#view'),out=document.createElement('canvas');out.width=1280;out.height=720;const d=out.getContext('2d');d.fillStyle='#0b1520';d.fillRect(0,0,1280,720);d.drawImage(c,0,84,1280,560);d.fillStyle='#365364';d.fillRect(639,84,2,560);d.fillStyle='#86e7d2';d.font='bold 27px system-ui';d.fillText('PUGILATUS MAGNA XIII · CONTINUITAS',24,35);d.font='16px system-ui';d.fillStyle='#c2d6df';d.fillText('HUM-005 · mêmes données enregistrées · mêmes caméra et modèle',24,63);d.fillStyle='#0b1520e8';d.fillRect(12,96,310,64);d.fillRect(652,96,310,64);d.fillStyle='#d5e5e9';d.font='bold 20px system-ui';d.fillText('TRANSITIO XII',24,120);d.fillStyle='#86e7d2';d.fillText('CONTINUITAS XIII',664,120);d.fillStyle='#c2d6df';d.font='16px system-ui';d.fillText(label,24,146);d.fillText(label,664,146);d.fillStyle='#132838';d.fillRect(12,652,620,54);d.fillRect(648,652,620,54);d.font='16px system-ui';d.fillStyle='#c2d6df';if(!ground){d.fillText('Dérive max. commune · appuis source',24,671);d.fillText('Dérive max. commune · appuis source',660,671);d.font='bold 23px system-ui';d.fillStyle='#edbcb0';d.fillText((x.measured.max[0]*100).toFixed(1)+' cm',24,696);d.fillStyle='#86e7d2';d.fillText((x.measured.max[1]*100).toFixed(1)+' cm',660,696);}else{d.fillText('Adaptation initiale · sol limité aux pieds',24,682);d.fillText('Adaptation XIII · points corporels de sol',660,682);}return out.toDataURL('image/jpeg',.91).split(',')[1]};}""")
 p.wait_for_timeout(200)
 n=0
 schedule={0:'forward',20:'jab-l',66:'roundhousebody-r',126:'back',156:'left'}
 for i in range(188):
  if i in schedule:p.evaluate('a=>continuitas.command(a,false)',schedule[i])
  data=p.evaluate("""i=>{const x=continuitas;x.step(.05,false);const c=x.after.controller.current;return renderRecord(c.clip.meta.label+' · '+c.t.toFixed(2)+' s',i)}""",i)
  (out/f'{n:04}.jpg').write_bytes(base64.b64decode(data));n+=1
  if i%40==0:print('compare',i,flush=True)
 # Ground capture demonstration: identical capture, same virtual camera; no claim of MMA bout.
 p.select_option('#profile','mma');p.select_option('#mode','raw')
 for cid,start,duration in [('lower-to-mat',1.0,2.4),('mat-rest',.2,1.3),('mat-to-crouch',.4,2.2)]:
  p.select_option('#action',cid)
  for i in range(round(duration*20)):
   data=p.evaluate("""arg=>{const x=continuitas;x.seek(arg.t);const c=x.matcher.byId.get(arg.id);return renderRecord(c.meta.label+' · '+arg.t.toFixed(2)+' s',0,true)}""",{'id':cid,'t':start+i*.05})
   (out/f'{n:04}.jpg').write_bytes(base64.b64decode(data));n+=1
  print('ground',cid,n,flush=True)
 b.close()
 print('frames',n,flush=True)
