import bpy
bpy.ops.wm.open_mainfile(filepath='/Users/faisalmohammed/Documents/but-its-my-skin/art_src/marcus2/a_base.blend')
b=bpy.data.objects['SuperHero_Male']
import collections
bins=collections.defaultdict(lambda:[9,-9,9,-9])
for v in b.data.vertices:
    if v.co.z>1.35:
        k=round(v.co.z*50)/50; r=bins[k]; r[0]=min(r[0],v.co.x); r[1]=max(r[1],v.co.x); r[2]=min(r[2],v.co.y); r[3]=max(r[3],v.co.y)
for k in sorted(bins): r=bins[k]; print('Z',k,'x',round(r[0],3),round(r[1],3),'y',round(r[2],3),round(r[3],3))
