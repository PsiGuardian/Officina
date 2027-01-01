"""Generate Abundantia.glb with the same metre-scale primitives as Marche.glb."""
from pathlib import Path
import runpy,sys
import numpy as np
from math import sin,cos,pi
kit=runpy.run_path(str(Path(__file__).with_name('mercatura-kit.py')))
box,mat,finish,patch,lathe,rng,wood,pine,green,slate,brass,leaf=[kit[k] for k in
 'box mat finish patch lathe rng wood pine green slate brass leaf'.split()]
kit['g']['asset']['generator']='OFFICINA MERCATURA IV'
noise=rng.normal(size=(192,384))
def skin(name,rgb,rough=.74,dots=.0):
 return mat(name,[1]*3,rough,texture=(1+.045*noise-dots*(noise>1.92))[:,:,None]*rgb)
wall=skin('Chaux',[234,220,192])
tile=skin('Terre cuite',[172,100,72])
soil=skin('Peau ocre',[187,141,81],.77,.5)
russet=skin('Conférence',[187,172,67],.55,.59)
tomato=skin('Marmande',[211,48,21],.37,.07)
foliage=[skin('Feuille '+str(i),rgb) for i,rgb in enumerate([[72,106,38],[101,137,45],[55,87,37],[154,188,58]])]
box(slate,[0,-.045,0],[7,.09,7])
for i in range(14):
 for j in range(14):box(tile,[(i-6.5)/2,.005,(j-6.5)/2],[.493,.012,.493])
for side in [-1,1]:
 for z in [-3.4,0,3.4]:box(green,[side*3.4,1.52,z],[.16,3.04,.16])
 box(wall,[side*3.45,1.51,0],[.1,3,7])
 box(wall,[side*2.27,1.51,-3.45],[2.46,3,.1])
 box(green,[side*1.04,1.5,-3.4],[.12,3,.14])
 for i in range(34):
  box(wood,[side*3.45,.54,(i-16.5)*.2],[.137,1.08,.194])
 for i in range(12):box(wood,[side*(1.17+.196*i),.54,-3.45],[.19,1.08,.132])
 for z in [-2.27,0,2.27]:box(green,[-2.85,1,z],[.055,2,.055])
for y in [.21,.8,1.39,1.98]:
 box(pine,[-3.08,y,0],[.56,.055,4.6])
 box(green,[-2.8,y+.035,0],[.03,.095,4.6])
box(wood,[1.48,.46,1.65],[.46,.92,1.02])
box(pine,[1.48,.94,1.65],[.52,.07,1.1])
box(slate,[1.48,1.04,1.65],[.3,.14,.38])
box(slate,[1.48,1.22,1.65],[.05,.26,.4],0,.22)
box(brass,[1.449,1.22,1.65],[.008,.22,.35],0,.22)
finish('Boutique',[0,0,0])
box(slate,[0,3.08,0],[7.24,.15,7.24])
for i in range(-9,10):box(slate,[i*.39,3.17,0],[.022,.05,7.24])
for s in [-1,1]:
 box(green,[0,3.03,s*3.62],[7.32,.24,.08])
 box(green,[s*3.62,3.03,0],[.08,.24,7.22])
 box(brass,[s*1.9,2.82,1.3],[.02,.37,.02])
 box(green,[s*1.9,2.64,1.3],[.36,.1,.36])
finish('Toiture',[0,0,0])
lathe(russet,[(0,.001),(.003,.019),(.018,.035),(.037,.042),(.053,.039),(.076,.024),(.106,.016),(.119,.01),(.12,.001)])
box(wood,[.004,.133,0],[.004,.031,.004],0,-.32)
finish('Poire',[0,1.15,0])
lathe(tomato,[(.004,.001),(.001,.022),(.01,.038),(.034,.051),(.055,.047),(.073,.033),(.075,.019),(.068,.001)])
for i in range(5):
 t=i*2*pi/5
 patch(leaf,[[0,.079,0],[.008*cos(t-1),.077,.008*sin(t-1)],[.034*cos(t),.075,.034*sin(t)],[.008*cos(t+1),.077,.008*sin(t+1)]],[0,1,2,2,3,0])
box(leaf,[0,.085,0],[.004,.024,.004],0,.35)
finish('Tomate',[.2,1.15,0])
lathe(soil,[(.001,.001),(.003,.022),(.014,.036),(.026,.041),(.045,.037),(.058,.024),(.061,.0001)],scale=1.38)
finish('Patate',[.4,1.15,0])
def blade(m,p,t,length,width,rise):
 u=np.array([cos(t),0,sin(t)]);v=np.array([-sin(t),0,cos(t)])
 def vertex(q,s):
  return p+u*length*q+v*width*s*(.08+sin(q*pi)**.65)+[0,rise*q+.13*length*abs(s)+.05*length*sin(14*q+s),0]
 for i in range(4):
  for s in [-1,1]:
   patch(m,[vertex(i/4,0),vertex(i/4,s),vertex((i+1)/4,s),vertex((i+1)/4,0)],[0,1,2,2,3,0])
for i in range(26):blade(foliage[3 if i%3 else 1],[0,.006,0],i*2.4,.102-.003*i,.045,.073+i*.003)
finish('Salade',[.65,1.15,0])
for k in range(2):
 lathe(wood,[(0,.105),(.22,.067),(.8,.055),(1.6,.02),(1.85,.001)])
 for i in range(14):
  t=2.4*i;h=.55+.069*i;r=.58-i*(.013+.015*k)
  u=np.array([cos(t),0,sin(t)])
  p=np.array([0,h,0]);q=p+r*u+[0,.48,0]
  for j in range(5):
   t1=j*2*pi/5;t2=(j+1)*2*pi/5
   a=np.array([cos(t1),0,sin(t1)]);b=np.array([cos(t2),0,sin(t2)])
   patch(wood,[p+.038*a,p+.038*b,q+.012*b,q+.012*a],[0,1,2,2,3,0])
  for j in range(35):
   center=q+rng.normal(0,.122,3)
   blade(foliage[j%3],center,j*2.4,.146,.048,rng.uniform(-.12,.14))
 finish(['Pommier','Poirier'][k],[k*2-1,0,-1])
kit['write'](sys.argv[1])
