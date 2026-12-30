"""Generate paired CMU reference metadata with shared-frame root trajectories.
Run the existing transitio/tools/export.py with corpus/spec.json first.
No raw BVHs distributed. CMU terms and capture IDs in catalog.
"""
import json,sys,pathlib,hashlib,numpy as np
from scipy.spatial.transform import Rotation as R
ROOT=pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'transitio/tools'))
from parse_bvh import parse
sources=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2])
pairs=[('cmu-resistance','18_05','19_05','Traction du bras et résistance','Interaction humaine, non technique de combat'),
       ('cmu-assistance','22_01','23_01','Relèvement assisté depuis une assise','Interaction humaine, assise de référence non modélisée')]
data=[]
for id,a,b,label,scope in pairs:
    samples=[parse(sources/(k+'.bvh')) for k in (a,b)]
    assert len(samples[0][1])==len(samples[1][1]) and samples[0][4]==samples[1][4]
    stride=max(1,round(1/samples[0][4]/30))
    roots=[];yaws=[];legs=[];toes=[]
    for n,p,m,r,dt in samples:
        ix=n.index
        roots.append(p[:,ix('Hips')])
        h=p[0,ix('LeftUpLeg')]-p[0,ix('RightUpLeg')]
        yaws.append(float(np.arctan2(-h[2],h[0])))
        legs.append(np.mean([np.linalg.norm(r[ix(k+'UpLeg')]-r[ix(k+'Leg')])+np.linalg.norm(r[ix(k+'Leg')]-r[ix(k+'Foot')]) for k in ['Left','Right']]))
        toes.extend([p[:,ix(k+'ToeBase_end'),1] for k in ('Left','Right')])
    ref=np.mean([r[0] for r in roots],axis=0);ref[1]=np.percentile(np.concatenate(toes),10)
    norm=np.mean(legs);tracks=[((r[::stride]-ref)/norm).round(6).tolist() for r in roots]
    data.append(dict(id=id,label=label,scope=scope,clips=['ref-'+a.replace('_','-'),'ref-'+b.replace('_','-')],sourceTrials=[a,b],
      sourceHashes=[hashlib.sha256((sources/(k+'.bvh')).read_bytes()).hexdigest() for k in (a,b)],sourceHz=round(1/samples[0][4]),dt=samples[0][4]*stride,
      n=len(tracks[0]),initialYaw=yaws,rootTracks=tracks,sourceCoordinateSystem='BVH common axes, shared origin and mean source leg length; relative root tracks preserved, no calibration of exact skin contact',sourceLegLengths=legs,sourceFloor=float(ref[1]),license='CMU terms',sharedTime=True))
(out/'pairs.json').write_text(json.dumps({'schema':1,'pairs':data},ensure_ascii=False,separators=(',',':')))
