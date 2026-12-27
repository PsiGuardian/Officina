"""Orthographic geometry diagnostics. Requires Pillow and NumPy."""
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
root=Path(sys.argv[1] if len(sys.argv)>1 else 'inspection-output')
im=Image.new('RGB',(3200,1840),'#101c27')
d=ImageDraw.Draw(im)
def text(x,y,label,size=14,color='#dfeaf1'):
 d.text((x*2,y*2),label,font=ImageFont.truetype('DejaVuSans.ttf',size*2),fill=color)
text(24,16,'OFFICINA    /    Anatomie et mouvement',26)
audit=json.loads((root/'audit.json').read_text())
clips=', '.join(dict.fromkeys(a['clip'] for a in audit['actors']))
text(24,57,f"Origins {audit['origins']}    •    Géométrie sans textures    /    Haut en bleu, pantalon en vert, chaussures en ocre    /    {clips}",16)
colors={'top':[86,163,233],'lower':[74,182,155],'shoes':[235,172,80]}
for i,label in enumerate(['Source','Coques','Habits seuls','Squelette','Pas · 0 %','25 %','50 %','75 %']):text(52+i*195,100,label,16)
for row,sex in enumerate(['female','male']):
 frames=json.loads((root/(sex+'.local.json')).read_text())
 text(25,126+row*390,['Avatar féminin','Avatar masculin'][row],15,'#edc586')
 for col,k in enumerate([0,1,1,0,2,3,4,5]):
  f=frames[k];x=115+195*col;y=319+390*row
  pts=np.concatenate([np.array(m['points'])[m['index']] for m in f['meshes']])
  mid=(pts.max(0)+pts.min(0))/2;scale=min(181/np.ptp(pts[:,0]),326/np.ptp(pts[:,1]))
  def project(p):return ((p[0]-mid[0])*scale*2+x*2,y*2-(p[1]-mid[1])*scale*2)
  if col!=3:
   faces=[]
   for m in f['meshes']:
    if col==2 and m['slot'] not in colors:continue
    tri=np.array(m['points'])[m['index']].reshape(-1,3,3)
    normal=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    light=.51+.49*np.abs(normal@[-.42,.51,.75])/(np.linalg.norm(normal,axis=1)+1e-12)
    rgb=light[:,None]*colors.get(m['slot'],[199,204,215])
    faces.extend(zip(tri[:,:,2].mean(1),tri,rgb.astype(int)))
   for _,t,c in sorted(faces,key=lambda v:v[0]):d.polygon([project(p) for p in t],fill=tuple(c))
  if col>=3:
   for a,b in f['bones']:
    u,v=project(a),project(b);d.line([u,v],fill='#ffd280',width=3)
    d.ellipse((v[0]-3,v[1]-3,v[0]+3,v[1]+3),fill='#fff0c0')
text(24,895,'Chaque vue est recentrée et ajustée au cadre. Les phases suivent le temps du clip, sans correction de contact au sol.',14)
im.resize((1600,920),Image.Resampling.LANCZOS).save(root/'inspection.png')
