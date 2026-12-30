from process import *
import hashlib
out=ROOT
out.mkdir(exist_ok=True)
bones=['Hips','LowerBack','Spine','Spine1','Neck','Neck1','Head']+[s+n for s in ('Left','Right') for n in ('UpLeg','Leg','Foot','ToeBase','Shoulder','Arm','ForeArm','Hand','HandIndex1')]
# source windows, deliberate crop to omit the initial calibration; native timestamps
spec=[
 ('high-r','135_07',35,230,120,'Right','Circulaire haut · droit'),
 ('high-l','135_07',365,555,443,'Left','Circulaire haut · gauche'),
 ('front-r','135_04',303,438,376,'Right','Frontal · droit'),
 ('front-l','135_04',510,663,584,'Left','Frontal · gauche'),
 ('side-r','135_11',535,737,609,'Right','Latéral · droit'),
 ('side-l','135_11',1780,1968,1852,'Left','Latéral · gauche'),
 ('sequence','135_07',35,555,None,None,'Circulaires en déplacement'),
 ('retreat','76_01',10,None,None,None,'Recul et reprise · capture 76'),
 ('feints','76_02',10,None,None,None,'Déplacement et feintes · capture 76'),
 ('guard','76_04',165,315,None,None,'Garde défensive · capture 76'),
]
manifest=[]
for code,src,a,b,apex,side,label in spec:
  path=ROOT/(src+'.bvh'); n,p,m,rest,dt=parse(path); ix=n.index
  b=min(b or len(p)-1,len(p)-1)
  # Normalisation de la direction sans modifier les angles et le temps enregistrés.
  origin=p[a,ix('Hips')].copy()
  if apex:
    direction=p[apex,ix(side+'Foot')]-origin
  else:direction=m[a,ix('Hips'),:,2]
  angle=np.arctan2(direction[0],direction[2]); canonical=R.from_euler('y',-angle).as_matrix()
  leg=np.mean([np.linalg.norm(rest[ix(s+'UpLeg')]-rest[ix(s+'Leg')])+np.linalg.norm(rest[ix(s+'Leg')]-rest[ix(s+'Foot')]) for s in ('Left','Right')])
  frames=np.arange(a,b+1,2); rel=((p[frames]-origin)@canonical.T)/leg
  qs=R.from_matrix((canonical@m[frames][:,[ix(i) for i in bones]]).reshape(-1,3,3)).as_quat().reshape(len(frames),len(bones),4)
  # Ground correction uses actual per-foot motion; Y relative to start for root and ankle positions.
  posnames=['Hips','LeftFoot','LeftToeBase','RightFoot','RightToeBase','LeftLeg','RightLeg','Head','LeftHand','RightHand']
  srcmeta=dict(id=code,label=label,source=src,sourceHz=round(1/dt),dt=dt*2,first=a,last=int(frames[-1]),apex=None if apex is None else (apex-a)*dt,side=side,n=len(frames),duration=float((frames[-1]-a)*dt),sha256=hashlib.sha256(path.read_bytes()).hexdigest())
  payload=dict(meta=srcmeta,bones=bones,posnames=posnames,rest={i:(rest[ix(i)]/leg).round(6).tolist() for i in n if not i.endswith('_end')},poses=qs.round(5).reshape(len(frames),-1).tolist(),points=rel[:,[ix(i) for i in posnames]].round(5).reshape(len(frames),-1).tolist())
  (out/(code+'.json')).write_text(json.dumps(payload,separators=(',',':'),ensure_ascii=False))
  manifest.append(srcmeta)
  print(code,len(frames),round(srcmeta['duration'],2))
(out/'clips.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
