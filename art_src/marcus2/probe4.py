import bpy,bmesh
bpy.ops.wm.open_mainfile(filepath='/Users/faisalmohammed/Documents/but-its-my-skin/art_src/marcus2/b_dressed.blend')
ob=bpy.data.objects['marcus']; bm=bmesh.new(); bm.from_mesh(ob.data); cl=bm.faces.layers.int.get('col')
import collections
d=collections.defaultdict(list)
for f in bm.faces:
    for v in f.verts: d[f[cl]].append(v.co.z)
KEYS=['skin','hair','beard','jacket','jacket_dk','shirt','jeans','boot']
for k,v in d.items(): print('COL',k,'zmin',round(min(v),2),'zmax',round(max(v),2),'n',len(v))
