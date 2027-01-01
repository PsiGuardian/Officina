"""Rebuild the six independent metre-scale meshes from the approved reference plates.
Usage: python tools/mercatura-kit.py path/to/Marche.glb (NumPy, Pillow).
"""
import io,json,struct,sys
from math import sin,cos,pi
from pathlib import Path
import numpy as np
from PIL import Image

rng=np.random.default_rng(427)
g=dict(asset={'version':'2.0','generator':'OFFICINA MERCATURA I'},scene=0,
 scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[])
data=bytearray()
def push(group,o):
 g[group].append(o)
 return len(g[group])-1
def view(b):
 while len(data)%4:data.append(0)
 k=push('bufferViews',dict(buffer=0,byteOffset=len(data),byteLength=len(b)))
 data.extend(b)
 return k
def accessor(a,kind):
 a=np.asarray(a,dtype='<u2' if kind=='SCALAR' else '<f4')
 d=dict(bufferView=view(a.tobytes()),componentType=5123 if kind=='SCALAR' else 5126,count=len(a),type=kind)
 if kind=='VEC3':d.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
 return push('accessors',d)
def mat(name,rgb,rough=.65,metal=0,texture=None):
 opts=dict(baseColorFactor=[*rgb,1],roughnessFactor=rough,metallicFactor=metal)
 if texture is not None:
  f=io.BytesIO()
  Image.fromarray(np.clip(texture,0,255).astype('uint8')).save(f,'JPEG',quality=86)
  t=push('images',dict(bufferView=view(f.getvalue()),mimeType='image/jpeg'))
  opts['baseColorTexture']=dict(index=push('textures',dict(source=t)))
 return push('materials',dict(name=name,pbrMetallicRoughness=opts,doubleSided=True))
y,x=np.mgrid[0:192,0:384]
n=rng.normal(size=x.shape)
grain=y+.017*x+1.6*np.sin(x/47+y/31)+6*np.exp(-((x-135)**2/1100+(y-130)**2/200))
value=1+.09*np.sin(grain*2.7)+.05*np.cos(grain*.52)+.1*n-.2*(np.sin(grain*.52)>.94)
wood=mat('Chêne', [1]*3,texture=value[:,:,None]*[181,132,85])
pine=mat('Pin',[1]*3,texture=value[:,:,None]*[218,184,145])
green=mat('Vert bouteille',[.016,.087,.054],.56)
linen=mat('Écru',[.9,.78,.55],.9)
slate=mat('Ardoise',[.025,.028,.026])
brass=mat('Laiton',[.63,.37,.09],.34,.72)
red=np.sin(x*.15+np.sin(.08*y))*.3+.45+.2*np.sin(x*.03)+.1*n
apple=mat('Gala',[1]*3,.34,texture=np.stack([193+n*15,45+95*red+90*(n>2.3),27+red*36],axis=2))
orange=mat('Racine',[1]*3,.65,texture=(1+.06*n-.17*(np.cos(y*.55+np.sin(x/15))>.94))[:,:,None]*[241,99,15])
leaf=mat('Cosse',[.23,.43,.037],.48)
parts={}
def patch(m,points,faces,uv=None,norm=None):
 pos,no,tex,tri=parts.setdefault(m,([],[],[],[]))
 base=len(pos);q=np.array(points)
 if norm is None:
  v=np.cross(q[1]-q[0],q[2]-q[0]);norm=[v/np.linalg.norm(v)]*len(q)
 pos.extend(q);no.extend(norm)
 tex.extend(uv if uv is not None else [(0,0),(1,0),(1,1),(0,1)])
 tri.extend(base+i for i in faces)
def finish(name,offset):
 primitives=[]
 for m,(p,n,t,i) in parts.items():
  primitives.append(dict(attributes=dict(POSITION=accessor(p,'VEC3'),NORMAL=accessor(n,'VEC3'),TEXCOORD_0=accessor(t,'VEC2')),indices=accessor(i,'SCALAR'),material=m))
 mesh=push('meshes',dict(name=name,primitives=primitives))
 g['scenes'][0]['nodes'].append(push('nodes',dict(name=name,mesh=mesh,translation=offset)))
 parts.clear()
def box(m,p,size,rx=0,rz=0):
 a=np.array([[cos(rz),-sin(rz),0],[sin(rz),cos(rz),0],[0,0,1]])@np.array([[1,0,0],[0,cos(rx),-sin(rx)],[0,sin(rx),cos(rx)]])
 u,v,w=(a@np.diag(np.array(size)/2)).T
 for l,h,d in [(u,v,w),(v,w,u),(w,u,v)]:
  for s in [-1,1]:
   o=p+d*s
   start=float(rng.random()*.38)
   tex=[(0,start),(.99,start),(.99,start+.57),(0,start+.57)]
   if np.linalg.norm(h)>np.linalg.norm(l):tex=[tex[k] for k in [0,3,2,1]]
   patch(m,[o-s*l-h,o+s*l-h,o+s*l+h,o-s*l+h],[0,1,2,2,3,0],tex)
def lathe(material,profile,horizontal=False,scale=1):
 pts=[];norm=[];uv=[];idx=[];steps=24
 for i,(y,r) in enumerate(profile):
  a,b=profile[max(0,i-1)],profile[min(len(profile)-1,i+1)]
  for k in range(steps+1):
   t=2*pi*k/steps;u=cos(t);v=sin(t)
   h=1+.028*sin(5*t+i*.25) if not horizontal else 1+.06*sin(i*1.55)
   p=[r*h*u,y,r*h*v*scale];n=[u*(b[0]-a[0]),a[1]-b[1],v*(b[0]-a[0])/scale]
   if horizontal:p=[y,p[0]+.021,p[2]];n=[n[1],n[0],n[2]]
   pts.append(p);norm.append(n/np.linalg.norm(n));uv.append((k/steps,i/(len(profile)-1)))
   if k<steps and i:
    l=i*(steps+1)+k;j=l-steps-1
    face=[j,l,l+1,j,l+1,j+1]
    idx.extend(face[::-1] if horizontal else face)
 patch(material,pts,idx,uv,norm)
def write(path):
 while len(data)%4:data.append(0)
 g['buffers']=[dict(byteLength=len(data))]
 doc=json.dumps(g,separators=(',',':'),allow_nan=False).encode()
 doc+=b' '*(-len(doc)%4)
 Path(path).write_bytes(struct.pack('<4sIIII',b'glTF',2,len(doc)+len(data)+28,len(doc),0x4e4f534a)+doc+struct.pack('<II',len(data),0x004e4942)+data)
if __name__=='__main__':
 for sign in [-1,1]:
  for side in [-1,1]:
   box(wood,[1.49*sign,1.12,.8*side],[.105,2.24,.105])
   box(wood,[1.49*sign,2.03,.62*side],[.08,.54,.07],side*.77)
   box(brass,[1.49*sign,1.99,.86*side],[.033,.033,.014])
  box(wood,[0,2.21,sign*.8],[3.1,.09,.085])
  for i in range(13):
   x=(i-6)*.26;m=green if i%2==0 else linen
   box(m,[x,2.42,sign*.515],[.2601,.027,1.144],sign*.45)
   z=sign*1.03
   edge=[(x+.13*cos(t),2.16-.11*sin(t),z) for t in np.linspace(0,pi,13)]
   patch(m,[(x,2.186,z),*edge],[k for j in range(1,13) for k in [0,j,j+1]],[(0,0)]*14)
   z0,z1=(i-6.5)*2.06/13,(i-5.5)*2.06/13
   top=lambda z:2.667-abs(z)*.483
   x0=1.688*sign
   edge=[(x0,(top(z0)+top(z1))*.5-.014,(z0+z1)/2)]
   for t in np.linspace(0,pi,13):
    z=(z0+z1)/2+(z1-z0)*cos(t)/2
    edge.append((x0,top(z)-.14-.067*sin(t),z))
   # A vertical skirt follows the roof continuously, including its ridge.
   for a,b in zip(edge[1:-1],edge[2:]):
    patch(m,[a,b,(x0,top(b[2]),b[2]),(x0,top(a[2]),a[2])],[0,1,2,2,3,0])
  box(wood,[sign*1.44,.49,.33],[.07,.98,1.08])
 for i in range(21):box(wood,[(i-10)*.135,.49,.835],[.131,.91,.055])
 for i in range(8):box(wood,[0,.962+i*.022,.82-i*.14],[2.86,.05,.137],.156)
 box(green,[0,.098,.87],[3.08,.17,.052])
 box(brass,[0,.53,.88],[1.09,.55,.022])
 box(slate,[0,.53,.895],[1.045,.502,.018])
 for sign in [-1,1]:
  for side in [-1,1]:
   box(brass,[.49*sign,.53+.207*side,.91],[.023,.023,.016])
   box(wood,[1.49*sign,2.38,.415*side],[.089,.087,.96],.45*side)
 for y0 in [.16,.55,.91]:box(wood,[0,y0,-.52],[2.87,.046,.64])
 for x0 in [-1.4,0,1.4]:box(wood,[x0,.5,-.51],[.048,.86,.61])
 finish('Etal',[0,0,0])
 for i in range(5):box(pine,[0,.01,(i-2)*.078],[.6,.02,.075])
 for s in [-1,1]:
  for n in [-1,1]:box(pine,[s*.257,.128,n*.157],[.042,.25,.043])
  for k in range(3):
   box(pine,[0,.054+.073*k,s*.19],[.6,.063,.018])
   box(pine,[s*.29,.054+.073*k,0],[.018,.063,.36])
   for n in [-1,1]:box(slate,[n*.257,.054+.073*k,s*.2],[.005,.005,.003])
 finish('Cagette',[-.7,1.08,.33])
 box(green,[0,.006,0],[.4,.012,.27])
 for s in [-1,1]:
  for y0 in [.02,.084,.148,.213]:
   box(green,[0,y0,s*.135],[.41,.016,.014])
   box(green,[s*.2,y0,0],[.016,.016,.27])
  for i in range(-9,10):box(green,[i*.021,.11,s*.135],[.011,.2,.01])
  for i in range(-6,7):box(green,[s*.2,.11,i*.021],[.01,.2,.011])
  for n in [-1,1]:box(slate,[n*.049,.28,s*.146],[.014,.18,.011],0,n*.39)
  box(slate,[s*.015,.362,0],[.018,.015,.305])
 finish('Panier',[.85,1.07,.28])
 lathe(apple,[(.008,.0001),(.001,.013),(.003,.022),(.014,.032),(.032,.039),(.051,.042),(.065,.039),(.074,.029),(.076,.02),(.072,.01),(.064,.0001)])
 box(wood,[.002,.077,0],[.003,.026,.003],0,-.23)
 finish('Pomme',[0,1.08,.26])
 lathe(orange,[(i*.01-.09,.00025+.022*(i/17)**.72) for i in range(18)]+[(.088,.016),(.09,.0001)],True)
 for i in [-1,0,1]:box(leaf,[.101,.021+i*.005,0],[.03,.004,.004],0,i*.16)
 finish('Carotte',[.2,1.08,.26])
 lathe(leaf,[(i*.006-.054,.00015+.014*sin(pi*i/18)**.65) for i in range(19)],True,.63)
 box(leaf,[.058,.023,0],[.014,.003,.003],0,.3)
 finish('Pois',[.43,1.08,.26])
 write(sys.argv[1])
