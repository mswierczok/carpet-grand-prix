"""Optional documentation chart; requires Python + matplotlib, not used by the game."""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
matplotlib.rcParams['svg.hashsalt']='cgp-run-progression-v1'
s=json.loads(Path('docs/roguelite-progression/summary.json').read_text())
fig,axs=plt.subplots(2,2,figsize=(13,9),constrained_layout=True)
for t in s['tracks']:
    xs=[1,2,3,4]
    axs[0,0].plot(xs,[t['baseline']['qMedian']-t['levels'][str(l)]['qMedian'] for l in xs],marker='o',label=t['id'])
    axs[0,1].plot(xs,[t['baseline']['raceMean']-t['levels'][str(l)]['raceMean'] for l in xs],marker='o',label=t['id'])
axs[0,0].set(title='Qualifying: gleiche Strecke, höhere Stufe',ylabel='Vorsprung zum bisherigen Q-Median (s)',xlabel='Gegenprobe: Gegnerstufe',xticks=[1,2,3,4])
axs[0,1].set(title='Rennen: gleiche Strecke, höhere Stufe',ylabel='Vorsprung der mittleren KI-Zielzeit (s)',xlabel='Gegenprobe: Gegnerstufe',xticks=[1,2,3,4])
xs=list(range(len(s['tracks']))); labels=[t['id'] for t in s['tracks']]
for ax,key,title,label in [(axs[1,0],'aiSpan','Tatsächliche Run-Stufen: KI-Feldspanne','Letzte minus erste KI-Zielzeit (s)'),(axs[1,1],'alone','Tatsächliche Run-Stufen: Alleinfahrt','Mittlerer KI-Zeitanteil ohne Gegner <30 m (%)')]:
    scale=100 if key=='alone' else 1
    ax.bar([x-.2 for x in xs],[t['baseline'][key]*scale for t in s['tracks']],width=.4,label='Bisherig')
    ax.bar([x+.2 for x in xs],[t['levels'][str(t['level'])][key]*scale for t in s['tracks']],width=.4,label='Run-Stufe')
    ax.set(title=title,ylabel=label,xticks=xs,xticklabels=labels); ax.tick_params(axis='x',rotation=35); ax.legend()
for ax in axs.flat: ax.grid(axis='y',alpha=.25)
axs[0,0].legend(ncol=2,fontsize=8)
fig.suptitle('111 native Messwochenenden · Experte, zwei Seeds in der Hauptmatrix\nGegenproben ändern die Strecke nicht; Bahrain verwendet im Run ausschließlich Stufe 1.',fontsize=12)
fig.savefig('docs/roguelite-progression/comparison.png',dpi=150)
svg=Path('docs/roguelite-progression/comparison.svg')
fig.savefig(svg,metadata={'Date':None})
svg.write_text(''.join(line.rstrip()+'\n' for line in svg.read_text().splitlines()))
