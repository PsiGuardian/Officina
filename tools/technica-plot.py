"""Render the measured TECHNICA trajectory report. Requires matplotlib."""
import json
import sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
source=sys.argv[1] if len(sys.argv)>1 else 'docs/technica-audit.json'
output=sys.argv[2] if len(sys.argv)>2 else 'docs/technica-trajectories.png'
trials=[r for r in json.load(open(source))['trials'] if 'trajectory' in r]
fig,axes=plt.subplots(1,2,figsize=(11,4.7),layout='constrained')
names={'shot':'Tir','pass':'Passe','lob':'Lob','curve':'Enroulé','inside':'Crochet int.','outside':'Crochet ext.','stepover':'Passement'}
for r in trials:
    positions=[p['ball'] for p in r['trajectory']]
    x0,_,z0=positions[0]
    axes[0].plot([x[0]-x0 for x in positions],[x[2]-z0 for x in positions],label=names[r['gesture']],linewidth=2,marker='o' if r['gesture']=='stepover' else None,markevery=[0])
    axes[1].plot([p['t'] for p in r['trajectory']],[p['ball'][1] for p in r['trajectory']],label=names[r['gesture']],linewidth=2)
axes[0].set(xlabel='Déplacement latéral (m)',ylabel='Déplacement avant (m)',title='Trajectoires au sol',aspect='equal')
axes[1].set(xlabel='Temps (s)',ylabel='Hauteur du centre (m)',title='Élévation du ballon')
for ax in axes:
    ax.grid(alpha=.22)
    ax.spines[['top','right']].set_visible(False)
axes[0].legend(fontsize=8,loc='best')
fig.suptitle('OFFICINA · TECHNICA | Rig masculin, pied droit, puissance maximale',fontsize=13,fontweight='bold')
fig.savefig(output,dpi=150)
