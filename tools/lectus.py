"""OFFICINA LECTUS 1.0. Parametric master. Metres, Y up, foot +Z. Python + numpy."""
from math import *
import struct,json,zlib,sys
from pathlib import Path
import numpy as np

def weave():
 # Thread-scale height gradient tiled at 14 cm.
 n=64
 y,x=np.indices((n,n));p=pi/2
 a=np.sin(x*p)*(.5+.32*np.cos(y*p/2))+np.sin(y*p)*(.5-.32*np.cos(x*p/2))
 def chunk(k,data):
  return struct.pack('>I',len(data))+k+data+struct.pack('>I',zlib.crc32(k+data))
 pixels=np.stack([128+16*(a-np.roll(a,1,1)),128+16*(a-np.roll(a,1,0)),np.full_like(a,252)],2).astype('u1')
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',n,n,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in pixels),9))+chunk(b'IEND',b'')
def build(cm,lod,out):
 w=cm/100;A=w/2;data=bytearray()
 g=dict(asset=dict(version='2.0',generator='OFFICINA LECTUS 1.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[dict(source=0)])
 def view(b):
  data.extend(bytes(-len(data)%4));g['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(b)));data.extend(b);return len(g['bufferViews'])-1
 g['images']=[dict(bufferView=view(weave()),mimeType='image/png')]
 def attr(a,t='VEC3',bounds=False):
  a=np.asarray(a,dtype='<u2' if t=='SCALAR' else '<f4')
  d=dict(bufferView=view(a.tobytes()),componentType=5123 if t=='SCALAR' else 5126,count=len(a),type=t)
  if bounds:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  g['accessors'].append(d);return len(g['accessors'])-1
 def fabric(name,c,rough=.89):
  d=dict(name=name,pbrMetallicRoughness=dict(baseColorFactor=[*c,1],roughnessFactor=rough,metallicFactor=0),doubleSided=name=='Housse')
  if name!='Chene':d['normalTexture']=dict(index=0,scale=.65)
  g['materials'].append(d)
 fabric('Lin',(.44,.347,.26));fabric('Percale',(.94,.90,.855));fabric('Housse',(.26,.316,.207) if cm==140 else (.174,.27,.374));fabric('Chene',(.49,.26,.115),.56)
 def mesh(name,mat):
  a=np.asarray(P);idx=np.asarray(F);n=np.zeros_like(a)
  faces=np.cross(a[idx[:,1]]-a[idx[:,0]],a[idx[:,2]]-a[idx[:,0]])
  nz=np.linalg.norm(faces,axis=1)>1e-10;idx=idx[nz];faces=faces[nz]
  for i in range(3):np.add.at(n,idx[:,i],faces)
  n[np.linalg.norm(n,axis=1)<1e-10]=[0,1,0]
  n/=np.maximum(1e-10,np.linalg.norm(n,axis=1)[:,None])
  pr=dict(attributes=dict(POSITION=attr(a,bounds=True),NORMAL=attr(n),TEXCOORD_0=attr(U,'VEC2')),indices=attr(idx.flatten(),'SCALAR'),material=mat)
  g['scenes'][0]['nodes'].append(len(g['nodes']));g['nodes'].append(dict(name=name,mesh=len(g['meshes'])))
  g['meshes'].append(dict(name=name,primitives=[pr]));P.clear();F.clear();U.clear()
 P=[];U=[];F=[]
 def grid(m,n,fn,u,v,flip=False):
  start=len(P)
  for j in range(n+1):
   for i in range(m+1):
    P.append(fn(i/m,j/n));U.append([i/m*u/.14,j/n*v/.14])
    if i and j:
     k=len(P)-1;t=k-m-1
     for tri in [(t-1,t,k),(t-1,k,k-1)]:F.append(tri[::-1] if flip else tri)
 def box(center,dims,r,seams=False):
  half=np.array(dims)/2
  for axis in range(3):
   a,b=(axis+1)%3,(axis+2)%3
   def sweep(i,t):
    f=half[i];p=min(.15,r/(2*f))
    if t<.25:return -f+4*t*r
    if t>.75:return f-(1-t)*4*r
    return (t-.5)*4*(f-r)
   for sign in (-1,1):
    def point(u,v):
     xyz=np.zeros(3);xyz[axis]=sign*half[axis];xyz[a]=sweep(a,u);xyz[b]=sweep(b,v)
     q=np.clip(xyz,r-half,half-r);d=xyz-q;z=q+r*d/np.linalg.norm(d)
     if seams and axis==2:z[2]-=sign*.004*exp(-((abs(z[0])-w*.25)/.014)**2)
     return z+center
    grid(32 if seams and a==0 and lod==0 else 8 if not lod else 4,8 if not lod else 4,point,dims[a],dims[b],sign<0)
 for x in (-A+.076,A-.076):
  for z in (-.94,.92):
   grid(12 if not lod else 6,1,lambda u,v:(x+(.019+.012*v)*sin(tau*u),v*.164,z+(.019+.012*v)*cos(tau*u)),.15,.16)
 mesh('Pieds',3)
 box([0,.222,0],[w+.036,.156,2.035],.044)
 box([0,.555,-1.052],[w+.068,.834,.096],.046,True)
 mesh('Sommier',0)
 box([0,.405,0],[w,.21,2.0],.064)
 mesh('Matelas',1)
 def sp(x,p):return copysign(abs(x)**p,x)
 for x0 in ([-.343,.343] if cm==140 else [0]):
  def pillow(u,v):
   t=tau*u;f=(v-.5)*pi;k=sp(cos(f),.56)
   x=sp(sin(t),.45)*k;z=sp(cos(t),.45)*k
   puff=sp(sin(f),.72)*(.097-.016*sin(18*x+z*4)**4*abs(z)**6-.007*cos(16*z+x)**4*abs(x)**5)
   return x0+x*.325,.612+puff-.024*z+.006*sin(12*x)*z*z,-.724+.237*z+.014*x
  grid(48 if not lod else 20,20 if not lod else 10,pillow,1.76,.61)
 mesh('Oreillers',1)
 def duvet(u,v,fold=False):
  x=(u-.5)*(w+.584);z=-.486+v*(.312 if fold else 1.77)
  edge=max(0,abs(x)-A+.069);end=max(0,z-.925)
  drop=lambda e:sqrt(e*e+.0064)-.08
  X=x if not edge else copysign(A-.069+.129*tanh(edge/.113),x)
  Z=z if not end else .925+.135*tanh(end/.119)
  ripple=.013*sin(12*x+3*z+sin(z*9))+.009*cos(16*z-6*x)+.005*sin(33*x+25*z+2*sin(9*x))+.005*cos(56*z+7*x+3*sin(14*x+2*z))+.003*sin(61*x+11*z+4*cos(12*z))
  pleat=.019*sin(37*z+6*x+8*edge+1.6*sin(8*z+3*x))+.006*sin(71*z+10*edge)
  X+=pleat*min(1,edge*4);Z+=.018*sin(19*x+end*4)*min(1,5*end)+.017*cos(7*x)*max(0,1-v*3)
  y=.596+ripple-hypot(drop(edge),drop(end))+.011*cos(24*x+z)*end
  if fold:
   y+=.029+.014*sin(pi*v)+.02*exp(-((v-.93)/.08)**2)
   Z+=.021*sin(6*x)*v
  return X,y,Z
 m=56 if not lod else 22
 grid(m,58 if not lod else 22,duvet,w+.58,1.77,True)
 grid(m,14 if not lod else 5,lambda u,v:duvet(u,v,True),w+.58,.31,True)
 for j in [0,1]:
  def hem(u,v):
   x,y,z=duvet(u,j,True);X,Y,Z=duvet(u,j*.312/1.77)
   return x,(1-v)*y+v*Y,z*(1-v)+v*Z+(j-.5)*.021*sin(v*pi)
  grid(m,3,hem,w+.58,.05,j==1)
 mesh('Couette',2)
 data.extend(bytes(-len(data)%4));g['buffers']=[dict(byteLength=len(data))]
 js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
 b=struct.pack('<4s4I',b'glTF',2,28+len(js)+len(data),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(data),b'BIN\0')+data
 (out/f'Lit-{cm}-LOD{lod}.glb').write_bytes(b)
if __name__=='__main__':
 out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
 for cm in [90,140]:
  for lod in (0,1):build(cm,lod,out)
