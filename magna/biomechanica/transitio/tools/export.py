"""Generate compact pose packs from the licensed BVHs; no generated strike trajectories."""
import sys, json, pathlib, hashlib, gzip, base64, numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.signal import find_peaks
from parse_bvh import parse
import argparse
parser=argparse.ArgumentParser(description="Rebuild TRANSITIO source packs")
parser.add_argument("sources",type=pathlib.Path,help="Directory with accad/*.bvh and CMU 14_01.bvh, 79_08.bvh")
parser.add_argument("output",type=pathlib.Path)
parser.add_argument("--template",type=pathlib.Path,default=pathlib.Path(__file__).resolve().parents[2]/"cinematica/high-r.json")
parser.add_argument("--spec",type=pathlib.Path,help="Optional alternate source catalog (same schema)")
args=parser.parse_args()
ROOT=args.sources
OUT=args.output
OUT.mkdir(parents=True,exist_ok=True)
template=json.loads(args.template.read_text())
bones=template['bones']; rest=template['rest']; posnames=template['posnames']
# Add explicitly measured toe ends, hip/shoulder centers and active hand markers for the matcher.
posnames=posnames+['LeftUpLeg','RightUpLeg','LeftArm','RightArm','LeftToeBase_end','RightToeBase_end','LeftHandIndex1','RightHandIndex1']
spec=[]
def add(code, name, label, action, side=None, cls='strike', profiles=('kickboxing','mma'), group='accad'):
 spec.append(dict(id=code,file=name,label=label,action=action,side=side,kind=cls,profiles=list(profiles),sourceGroup=group))
def ar(code, name, label, action, side=None, cls='strike', profiles=('boxe','kickboxing','mma')):
 add(code,'Male2_'+name+'.bvh',label,action,side,cls,profiles)
for n,fr in [('Left','Gauche'),('Right','Droite')]:
 k='l' if n=='Left' else 'r'
 for typ,num,nom in [('Jab',1,'Jab'),('Cross',3,'Direct'),('Hook',5,'Crochet'),('Uppercut',7,'Uppercut'),('BodyHook',9,'Crochet corps'),('BodyCross',13,'Direct corps')]:
  index=num+(k=='r')
  ar(typ.lower()+'-'+k, f'E{index}_{typ}{n}',f'{nom} · {fr}',typ.lower()+'-'+k,n)
 ar('backfist-'+k,f'E{11+(k=="r")}_Backfist{n}',f'Revers · {fr}','backfist-'+k,n,profiles=('kickboxing','mma'))
 for idx,typ,nom in [(8 if k=='l' else 9,'Roundhouse','Circulaire'),(14 if k=='l' else 15,'RoundhouseBody','Circulaire corps'),(10 if k=='l' else 11,'RoundhouseLeading','Circulaire jambe avant'),(17 if k=='l' else 18,'PushKick','Poussée'),(12 if k=='l' else 13,'Crescent','Croissant')]:
  name=f'G{idx}_'+('RoundhouseBody'+n if typ=='RoundhouseBody' else typ+n)
  ar(typ.lower()+'-'+k,name,f'{nom} · {fr}',typ.lower()+'-'+k,n,profiles=('kickboxing','mma'))
 ar('sidekick-'+k, f'G{1 if k=="l" else 3}_SidekickLeading{n}',f'Latéral jambe avant · {fr}','sidekick-'+k,n,profiles=('kickboxing','mma'))
 ar('dodge-'+k,f'E{19 if k=="l" else 20}_Dodge{n}',f'Esquive · {fr}','dodge-'+k,n,'defense')
 ar('duck-'+k,f'E{21 if k=="l" else 22}_Duck{n}',f'Esquive basse · {fr}','duck-'+k,n,'defense')
 ar('block-high-'+k,f'E{11 if k=="l" else 13}_Block{n}High',f'Bloc haut · {fr}','block-high-'+k,n,'defense',profiles=('kickboxing','mma'))
 ar('block-low-'+k,f'E{12 if k=="l" else 14}_Block{n}Low',f'Bloc bas · {fr}','block-low-'+k,n,'defense',profiles=('kickboxing','mma'))
ar('roundhouse-r2','G9_RoundhouseRightT2','Circulaire · droit (variante)','roundhouse-r','Right',profiles=('kickboxing','mma'))
for code,name,label,act,side in [('front','G2_FrontKick','Frontal','front',None),('spin-back','G4_SpinningBackKick','Retourné','spin-back',None),('back-kick','G5_BackKick','Arrière','back-kick',None),('axe','G6_AxeKick','Descendant','axe',None),('double-kick','G16_DoubleKick','Double coup de pied','double-kick',None)]:
 ar(code,name,label,act,side,profiles=('kickboxing','mma'))
# Full captured footwork, no teleporting cycle. Ready-to-crouch is a low stance transfer,
# not a grappling takedown or an MMA specialist recording.
for code,n,l,tag in [('advance','E3_Advance','Avance en garde','forward'),('quick-advance','E4_QuickAdvance','Avance rapide','forward'),('fast-advance','E7_SuperFastAdvance','Avance vive','forward'),('retreat','E5_Retreat','Recul en garde','back'),('quick-retreat','E6_QuickRetreat','Recul rapide','back'),('sidestep-l','E9_SideStepLeft','Pas latéral gauche','left'),('sidestep-r','E10_SideStepRight','Pas latéral droit','right'),('bounce','E8_Bounce','Rebonds en garde','idle'),('switch','D15_SwitchStance','Changement de garde','switch'),('switch-more','D16_SwitchStanceMore','Changements de garde','switch'),('turn-l','E2_TurnAroundLeft','Pivot gauche','turn-left'),('turn-r','E1_TurnAroundRight','Pivot droit','turn-right'),('ready','D1_StandToReady','Mise en garde','ready'),('crouch','D14_ReadyToCrouch','Passage en appuis bas','crouch'),('rise','D13_CrouchToReady','Retour en garde','rise')]:
 kind='locomotion' if tag in ('forward','back','left','right','idle') else 'transition'
 ar(code,n,l,tag,None,kind,profiles=('mma',) if tag in ('crouch','rise') else ('boxe','kickboxing','mma'))
# CMU boxing captures; clips explicitly catalogued as boxing by the lab.
for c,a,b in [('cmu-boxing-a',20,1350),('cmu-boxing-b',1350,2700),('cmu-boxing-c',2700,4050),('cmu-boxing-d',4050,5540)]:
 add(c,'14_01.bvh','Boxe CMU · série '+c[-1].upper(),'boxing-series',None,'sequence',('boxe','kickboxing','mma'),'cmu');spec[-1]['crop']=[a,b]
add('cmu-boxing-79','79_08.bvh','Boxe CMU · série 79','boxing-series',None,'sequence',('boxe','kickboxing','mma'),'cmu');spec[-1]['crop']=[10,441]
# Template used only to define neutral directions. Every clip's time-varying orientations
# are derived from raw BVH FK, with a fixed change-of-basis per limb.
def unit(v):
 z=np.linalg.norm(v,axis=-1,keepdims=True)
 return v/np.maximum(z,1e-8)
def frame(x,y):
 # x = anatomical left, y = anatomical up
 x=unit(x); z=unit(np.cross(x,y)); y=unit(np.cross(z,x))
 return np.stack((x,y,z),axis=-1)
def align(a,b):
 a=unit(np.asarray(a));b=unit(np.asarray(b));d=np.clip(a@b,-1,1);v=np.cross(a,b)
 if d<-0.99999:
  x=np.eye(3)[np.argmin(np.abs(a))];return R.from_rotvec(unit(np.cross(a,x))*np.pi).as_matrix()
 if d>0.99999:return np.eye(3)
 return R.from_rotvec(unit(v)*np.arccos(d)).as_matrix()
def mix_rot(a,b,t):
 qa=R.from_matrix(a).as_quat();qb=R.from_matrix(b).as_quat()
 qb=np.where(np.sum(qa*qb,axis=-1,keepdims=True)<0,-qb,qb)
 return R.from_quat(unit((1-t)*qa+t*qb)).as_matrix()
def extract(s):
 path=(ROOT/'accad'/s['file']) if s['sourceGroup']=='accad' else ROOT/s['file']
 n,p,m,r,dt=parse(path); ix=n.index; a,b=s.get('crop',[0,len(p)-1]);b=min(b,len(p)-1)
 if s['sourceGroup']=='accad' and 'ToSpine' not in n:raise Exception('unexpected')
 leg=np.mean([np.linalg.norm(r[ix(k+'UpLeg')]-r[ix(k+'Leg')])+np.linalg.norm(r[ix(k+'Leg')]-r[ix(k+'Foot')]) for k in ('Left','Right')])
 # Pelvis/shoulder anatomy, not BVH root channel axes, supplies the neutral heading.
 hip=p[:,ix('LeftUpLeg')]-p[:,ix('RightUpLeg')]
 chest=p[:,ix('LeftArm')]-p[:,ix('RightArm')]
 hipmid=(p[:,ix('LeftUpLeg')]+p[:,ix('RightUpLeg')])/2
 chestmid=(p[:,ix('LeftArm')]+p[:,ix('RightArm')])/2
 stand=chestmid-hipmid
 pelvis=frame(hip,stand); torso=frame(chest,stand)
 lateral=unit(hip[a]*np.array([1,0,1]));yaw=np.arctan2(-lateral[2],lateral[0]);facing=R.from_euler('y',yaw).as_matrix();canonical=facing.T
 # Root direction stays physically measured; preserve source yaw deviations and captured turning.
 aliases={'LowerBack':'ToSpine' if 'ToSpine' in n else 'LowerBack','Neck1':'Neck1' if 'Neck1' in n else 'Neck'}
 for k in ['Left','Right']: aliases[k+'HandIndex1']=k+'HandIndex1' if k+'HandIndex1' in n else k+'Hand_end'
 def get(k):return ix(aliases.get(k,k))
 sourceqs=[]
 for k in bones:
  if k=='Hips':raw=pelvis
  elif k=='LowerBack':raw=mix_rot(pelvis,torso,.25)
  elif k=='Spine':raw=mix_rot(pelvis,torso,.50)
  elif k=='Spine1':raw=torso
  elif k in ('Neck','Neck1','Head'):
   # Preserve actual pitch and yaw of the head, by a stable neck-to-head anatomical frame.
   axis=p[:,get('Head')]-p[:,get('Neck')]
   if np.median(np.linalg.norm(axis,axis=1))<.1:axis=stand
   raw=frame(chest,axis)
   if k=='Head':
    src=get(k); C=m[a,src].T@raw[a]; raw=m[:,src]@C
  else:
   side='Left' if k.startswith('Left') else 'Right';suffix=k[len(side):]
   child={'UpLeg':'Leg','Leg':'Foot','Foot':'ToeBase','ToeBase':'ToeBase_end','Shoulder':'Arm','Arm':'ForeArm','ForeArm':'Hand','Hand':'HandIndex1'}.get(suffix)
   i=get(k)
   if child:
    c=get(side+child)
    # Template rest used by XI binds. Toe ends are not bound, fall back to foot axis.
    u=np.array(rest.get(side+child,rest[side+'ToeBase']))-np.array(rest.get(k,rest[side+'Foot']))
    if np.linalg.norm(u)<1e-8: u=np.array([0,0,1.])
    v=p[a,c]-p[a,i]
    if np.linalg.norm(v)<1e-8: v= m[a,i]@u
    # In initial guard, choose the minimal anatomically-forward twist; then keep captured twists.
    q0=facing@align(u,facing.T@v)
    raw=m[:,i]@(m[a,i].T@q0)
   else:raw=m[:,i]
  sourceqs.append(R.from_matrix(canonical@raw).as_quat())
 qs=np.stack(sourceqs,axis=1)
 stride=max(1,round((1/dt)/30)); frames=np.arange(a,b+1,stride)
 # Root-relative position plus absolute captured ground level relative to initial pelvis.
 origin=p[a,get('Hips')].copy()
 point=np.stack([p[:,get(k)] for k in posnames],axis=1)
 rel=((point-origin)@canonical.T)/leg
 floor=float(np.percentile(np.minimum(rel[a:b+1,posnames.index('LeftToeBase_end'),1],rel[a:b+1,posnames.index('RightToeBase_end'),1]),5))
 # Contact estimates: toe/heel height & horizontal speed in source space; no inferred force.
 points=rel[frames]
 # Determine strike apex based on active limb relative to pelvis. For solo captures only.
 side=s['side']
 isKick= s['sourceGroup']=='accad' and s['file'].startswith('Male2_G')
 if s['kind']=='strike':
  if side is None:
   aleft=np.max(rel[a:b+1,posnames.index('LeftFoot'),1]-rel[a:b+1,posnames.index('Hips'),1])
   aright=np.max(rel[a:b+1,posnames.index('RightFoot'),1]-rel[a:b+1,posnames.index('Hips'),1]);side='Left' if aleft>=aright else 'Right'
  part=side+('Foot' if isKick else 'Hand')
  y=rel[a:b+1,posnames.index(part)]-rel[a:b+1,posnames.index('Hips')]
  if isKick: apex=int(np.argmax(y[:,1]))+a
  else:
   sh=rel[a:b+1,posnames.index(side+'Arm')]; hand=rel[a:b+1,posnames.index(part)]
   apex=int(np.argmax(np.linalg.norm(hand-sh,axis=1)))+a
  # Preserve approach: permitted selection begins no later than 0.55 s before the apex.
  entry=max(0,(apex-a)*dt-.80); entryEnd=max(entry,min((apex-a)*dt-.48,entry+.27))
  finish=min((b-a)*dt,max((apex-a)*dt+.76,entryEnd+.9))
 else:apex=None;entry=0.;entryEnd=min(.18,(b-a)*dt*.2);finish=(b-a)*dt
 if s['kind']=='locomotion':entryEnd=max(0,finish-.60)
 # q sign canonicalization between consecutive samples for reproducible SLERP.
 q=qs[frames].copy()
 for j in range(1,len(q)):
  q[j,np.sum(q[j-1]*q[j],axis=1)<0]*=-1
 meta={k:v for k,v in s.items() if k not in ('crop',)}
 meta.update(source='ACCAD Male 2' if s['sourceGroup']=='accad' else 'CMU '+s['file'].split('.')[0],license='CC BY 3.0' if s['sourceGroup']=='accad' else 'CMU terms',sourceHz=round(1/dt),dt=dt*stride,first=int(frames[0]),last=int(frames[-1]),n=len(frames),duration=float((frames[-1]-a)*dt),apex=None if apex is None else float((apex-a)*dt),side=side,limb='leg' if isKick else 'arm' if s['kind']=='strike' else None,entry=entry,entryEnd=entryEnd,finish=min(finish,float((frames[-1]-a)*dt)),floor=floor,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
 return dict(meta=meta,bones=bones,posnames=posnames,rest=rest,poses=q.round(5).reshape(len(frames),-1).tolist(),points=points.round(5).reshape(len(frames),-1).tolist())
if args.spec is not None:
 spec=json.loads(args.spec.read_text())
packs={};allmeta=[]
for s in spec:
 try:c=extract(s)
 except FileNotFoundError as e: raise RuntimeError('Source absente '+s['file']) from e
 # Pack by role; portable, gzip+base64 keeps each git blob well below limits.
 if s['sourceGroup']=='cmu': name='boxing'
 elif c['meta']['kind']=='locomotion' or c['meta']['kind']=='transition':name='movement'
 elif c['meta']['kind']=='defense':name='defense'
 elif c['meta']['limb']=='leg':name='kicks'
 else:name='punches'
 packs.setdefault(name,[]).append(c);allmeta.append(c['meta'])
 print(s['id'],c['meta']['n'],round(c['meta']['duration'],2),round(c['meta']['apex'] or 0,2))
# Retain the full recorded recovery and split compressed packs deterministically.
new=[]
def enc(xs):
 return json.dumps(dict(codec="gzip+base64",count=len(xs),data=base64.b64encode(gzip.compress(json.dumps(xs,separators=(",",":"),ensure_ascii=False,allow_nan=False).encode(),mtime=0)).decode()),separators=(",",":"))
for name,clips in packs.items():
 group=[]; n=0
 for c in clips:
  c["meta"]["finish"]=c["meta"]["duration"]
  if group and len(enc(group+[c]))>410000:
   k=name+"-"+str(n);(OUT/(k+".json")).write_text(enc(group));new.append(dict(id=k,count=len(group)));group=[];n+=1
  group.append(c)
 if group:
  k=name+"-"+str(n);(OUT/(k+".json")).write_text(enc(group));new.append(dict(id=k,count=len(group)))
(OUT/"catalog.json").write_text(json.dumps(dict(schema=1,packs=new,clips=allmeta),ensure_ascii=False,indent=2))
print("exported",len(allmeta),"clips",sum(m["n"] for m in allmeta),"frames")
