from playwright.sync_api import sync_playwright
import csv,math,json,argparse
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument("--url",default="http://127.0.0.1:8780/magna/biomechanica/continuitas/")
parser.add_argument("--out",type=Path,default=Path("continuitas-campaign"))
parser.add_argument("--chromium",default=None)
args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chromium,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1400,'height':920},accept_downloads=True)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',e,flush=True)))
 p.goto(args.url)
 p.wait_for_function('continuitas.ready',timeout=120000)
 rows=[];matrix=[]
 for i in range(1,9):
  id=f'HUM-00{i}';p.select_option('#fighter',id);p.wait_for_function('id=>continuitas.ready&&continuitas.actors[1].id===id',arg=id,timeout=120000)
  p.select_option('#profile','kickboxing');p.select_option('#mode','compare')
  res=p.evaluate("""()=>{const x=continuitas;x.pause();x.reset();const B=x.before,A=x.after;const qcopy=P=>P.a.bones.map(b=>b.quaternion.clone());let prev=[qcopy(B),qcopy(A)],lastV=[null,null],angles=[0,0],jumps=[0,0],root=[0,0],trans=[0,0],peakIK=0,floor=0,length=0,same=true,valid=true;const measure=()=>{for(const [i,P] of [B,A].entries()){const qs=qcopy(P),v=qs.map((q,j)=>q.angleTo(prev[i][j])*60);angles[i]=Math.max(angles[i],...v);if(lastV[i]&&P.metrics.transition)jumps[i]=Math.max(jumps[i],...v.map((a,j)=>Math.abs(a-lastV[i][j])));lastV[i]=v;prev[i]=qs;root[i]=Math.max(root[i],P.metrics.rootStep);if(P.metrics.transition)trans[i]=Math.max(trans[i],P.metrics.rootStep);}peakIK=Math.max(peakIK,A.metrics.ikResidual);floor=Math.max(floor,A.metrics.floorPenetration);for(const b of A.a.bones){length=Math.max(length,b.position.distanceTo(A.a.rest[b.name].t));valid&&=b.quaternion.toArray().every(Number.isFinite);}same&&=B.controller.current.clip.meta.id===A.controller.current.clip.meta.id&&Math.abs(B.controller.current.t-A.controller.current.t)<1e-8;};for(const [cmd,n] of [['forward',60],['jab-l',140],['roundhousebody-r',180],['back',90],['left',90]]){x.command(cmd,false);for(let i=0;i<n;i++){x.step(1/60,false);measure();}}const m=x.measured;return {fighter:A.a.id,max_before_m:m.max[0],max_after_m:m.max[1],mean_before_m:m.mean[0],mean_after_m:m.mean[1],windows:m.windows,samples:m.count,same,valid,peakIK_m:peakIK,floor_m:floor,length_m:length,rootStepBefore_m:root[0],rootStepAfter_m:root[1],transitionBefore_m:trans[0],transitionAfter_m:trans[1],peakAngularBefore_rad_s:angles[0],peakAngularAfter_rad_s:angles[1],angularJumpBefore_rad_s:jumps[0],angularJumpAfter_rad_s:jumps[1],changes:A.controller.events.length}}""")
  print(res,flush=True);assert res['same'] and res['valid'] and res['length_m']<1e-8 and res['max_after_m']<res['max_before_m'] and res['transitionAfter_m']<.01;rows.append(res)
  data=p.evaluate("""()=>{const x=continuitas,A=x.after.a,P=x.after;let out=[];for(const c of x.matcher.clips){let valid=true,maxLength=0,hipLo=100,hipHi=-100;for(const t of [0,c.meta.duration*.25,c.meta.apex??c.meta.duration*.5,c.meta.duration*.75,c.meta.duration]){P.raw(c,t);for(const b of A.bones){valid&&=b.quaternion.toArray().every(Number.isFinite)&&b.position.toArray().every(Number.isFinite);maxLength=Math.max(maxLength,b.position.distanceTo(A.rest[b.name].t));}const y=A.B.pelvis.getWorldPosition(A.scene.position.clone()).y;hipLo=Math.min(hipLo,y);hipHi=Math.max(hipHi,y);}out.push({fighter:A.id,clip:c.meta.id,samples:5,valid,maxLocalTranslationError_m:maxLength,hipMin_m:hipLo,hipMax_m:hipHi});}return out;}""")
  assert len(data)==72 and all(d['valid'] and d['maxLocalTranslationError_m']<1e-8 for d in data);matrix.extend(data)
  print(id,'72 captures OK',flush=True)
 with open((args.out/'compare.csv'),'w') as f:w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
 with open((args.out/'matrix.csv'),'w') as f:w=csv.DictWriter(f,fieldnames=matrix[0]);w.writeheader();w.writerows(matrix)
 p.select_option('#profile','mma');p.select_option('#mode','advanced');result=p.evaluate("""()=>{const x=continuitas;x.pause();x.reset();let got=[];for(const a of ['low-squat','lower-to-mat','mat-rest','mat-to-crouch','rise','jab-l'])got.push(x.command(a,false));for(let i=0;i<1600;i++)x.step(1/30,false);return {accepted:got,events:x.after.controller.events.map(e=>e.action),posture:x.after.controller.posture,finite:x.after.a.bones.every(b=>b.quaternion.toArray().every(Number.isFinite))};}""")
 print('POSTURES',result,flush=True);assert all(result['accepted']) and result['finite'] and result['posture']=='standing'
 p.select_option('#mode','raw');p.select_option('#action','mat-rest');p.evaluate('continuitas.seek(1.3)')
 p.select_option('#verdict','rejected');p.fill('#comment','Test de qualification CONTINUITAS');p.click('#save')
 with p.expect_download() as di:p.click('#csv')
 di.value.save_as((args.out/'avis.csv'));assert 'Test de qualification CONTINUITAS' in open((args.out/'avis.csv'),encoding='utf-8-sig').read()
 assert not errors,errors
 b.close()
