import re, json, pathlib, numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.signal import find_peaks
ROOT=pathlib.Path(__file__).parent
def parse(path):
  a,b=path.read_text().split('MOTION'); tokens=re.findall(r'[^\s{}]+|[{}]',a); i=1; names=[]; parents=[]; offsets=[]; channels=[]
  def joint(parent):
    nonlocal i
    kind=tokens[i]; i+=1
    name=tokens[i];i+=1
    assert tokens[i]=='{';i+=1
    j=len(names);names.append(name if kind!='End' else names[parent]+'_end');parents.append(parent)
    assert tokens[i]=='OFFSET';i+=1;offsets.append([float(x) for x in tokens[i:i+3]]);i+=3
    c=[]
    if tokens[i]=='CHANNELS':
      i+=1;n=int(tokens[i]);i+=1;c=tokens[i:i+n];i+=n
    channels.append(c)
    while tokens[i]!='}':joint(j)
    i+=1
  joint(-1)
  data=np.loadtxt(b.strip().splitlines()[2:]);dt=float(re.search(r'Frame Time:\s*([\d.]+)',b)[1])
  N=len(data);p=np.zeros((N,len(names),3));m=np.zeros((N,len(names),3,3));rest=np.zeros((len(names),3));idx=0
  for j,par in enumerate(parents):
    offset=np.array(offsets[j]);rot=[k for k,c in enumerate(channels[j]) if c.endswith('rotation')];tr=[k for k,c in enumerate(channels[j]) if c.endswith('position')]
    angles=data[:,idx+np.array(rot)] if rot else None
    local=R.from_euler(''.join(channels[j][k][0] for k in rot),angles,degrees=True).as_matrix() if rot else np.broadcast_to(np.eye(3),(N,3,3))
    v=np.broadcast_to(offset,(N,3)).copy()
    for k in tr:v[:, 'XYZ'.index(channels[j][k][0])]+=data[:,idx+k]
    idx+=len(channels[j])
    p[:,j]=p[:,par]+np.einsum('nij,nj->ni',m[:,par],v) if par>=0 else v
    m[:,j]=m[:,par]@local if par>=0 else local
    rest[j]=offset+(rest[par] if par>=0 else 0)
  return names, p,m,rest,dt
if __name__=='__main__':
 for path in sorted(ROOT.glob('*.bvh')):
  n,p,m,r,dt=parse(path); ix=n.index;leg=np.linalg.norm(r[ix('LeftUpLeg')]-r[ix('LeftLeg')])+np.linalg.norm(r[ix('LeftLeg')]-r[ix('LeftFoot')])
  g=np.percentile(np.minimum(p[:,ix('LeftToeBase_end'),1],p[:,ix('RightToeBase_end'),1]),5)
  print(path.name,'frames',len(p),'dt',dt,'leg',leg,'ground',g,'head',np.median(p[:,ix('Head'),1])-g)
  for s in ['Left','Right']:
   q=p[:,ix(s+'Foot'),1]-g; peaks,_=find_peaks(q,distance=80,prominence=leg*.25)
   print(s,[(int(k),round(q[k]/leg,2),round(q[k]/(np.median(p[:,ix('Head'),1])-g),2)) for k in peaks])
