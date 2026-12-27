"""Render a diagnostic centroid map (not a WebGL screenshot).
Usage: python tools/textura-plate.py REPORT.json OUTPUT.png [CLIP] [PHASE]
Requires NumPy and matplotlib; uses the local audit output, not the GLBs.
"""
import json,sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

report=json.load(open(sys.argv[1],encoding='utf-8'))
clip=sys.argv[3] if len(sys.argv)>3 else 'A_TPose'
phase=float(sys.argv[4]) if len(sys.argv)>4 else 0
fig,axes=plt.subplots(2,2,figsize=(10,8),facecolor='#111923',layout='constrained')
fig.suptitle(f'OFFICINA  /  TEXTURA — {clip}, {phase:.0%}',color='#e3eaf0',fontsize=17,fontweight='bold')
for i,sex in enumerate(['female','male']):
 row=next(r for r in report['rows'] if r['sex']==sex and r['clip']==clip and r['phase']==phase)
 points=np.array([p[:3] for p in report['restFaceMap'][sex]['lower']])
 garment={a:n for a,n in row['slots']['lower']['faceCounts']}
 body={}
 for a,_,b,_ in row['medialSourceCrossings']['contacts']:
  body[a]=body.get(a,0)+1;body[b]=body.get(b,0)+1
 for j,(counts,title,pairs) in enumerate([(garment,'Coque / corps source',len(row['slots']['lower']['contacts'])),(body,'Corps source / corps source',len(row['medialSourceCrossings']['contacts']))]):
  ax=axes[i,j];ax.set_facecolor('#17232e')
  ax.scatter(points[:,0]*1000,points[:,1]*1000,s=2,color='#607687',alpha=.6,linewidths=0)
  if counts:
   ids=list(counts);p=points[ids];ax.scatter(p[:,0]*1000,p[:,1]*1000,s=[4+3*np.log2(1+counts[k]) for k in ids],color='#ff9259',alpha=.9,linewidths=0)
  ax.set(xlim=(-235,235),ylim=(50,1100),aspect='equal',xlabel='x (mm)',ylabel='y (mm)')
  ax.set_title(f"{'Féminin' if i==0 else 'Masculin'} · {title}\n{len(counts)} faces · {pairs} paires",color='#e3eaf0',fontsize=12)
  ax.tick_params(colors='#aab8c5',labelsize=9);ax.xaxis.label.set_color('#aab8c5');ax.yaxis.label.set_color('#aab8c5')
  ax.grid(color='#334453',alpha=.35);[v.set_color('#405362') for v in ax.spines.values()]
fig.legend(handles=[Line2D([0],[0],marker='o',color='none',markerfacecolor='#607687',label='Triangle source (centroïde)'),Line2D([0],[0],marker='o',color='none',markerfacecolor='#ff9259',label='Face affectée')],loc='outside lower center',ncols=2,labelcolor='#e3eaf0',frameon=False)
fig.savefig(sys.argv[2],dpi=150)
