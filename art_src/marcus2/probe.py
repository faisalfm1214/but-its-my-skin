import bpy
bpy.ops.wm.open_mainfile(filepath='/Users/faisalmohammed/Documents/but-its-my-skin/art_src/marcus2/a_base.blend')
b=bpy.data.objects['SuperHero_Male']; a=bpy.data.objects['Armature']
print('BODY world',[round(x,3) for x in b.matrix_world.to_euler()],tuple(round(x,3) for x in b.scale),tuple(round(x,3) for x in b.matrix_world.translation))
print('ARM world',[round(x,3) for x in a.matrix_world.to_euler()],tuple(round(x,3) for x in a.scale),'parent of body:',b.parent.name if b.parent else None)
names={g.index:g.name for g in b.vertex_groups}
def dom(v):
    best=None;bw=0
    for g in v.groups:
        if g.weight>bw: bw=g.weight;best=names[g.group]
    return best
import collections
zr=collections.defaultdict(list); xr=collections.defaultdict(list)
for v in b.data.vertices:
    d=dom(v); w=b.matrix_world@v.co; zr[d].append(w.z); xr[d].append(w.x)
for k in ('Head','neck_01','spine_03','hand_l','foot_l','pelvis','thigh_l','upperarm_l','lowerarm_l'):
    if k in zr: print(k,'z',round(min(zr[k]),3),round(max(zr[k]),3),'x',round(min(xr[k]),3),round(max(xr[k]),3),'n',len(zr[k]))
xs=[(b.matrix_world@v.co).x for v in b.data.vertices]; print('x span',round(min(xs),3),round(max(xs),3))
ys=[(b.matrix_world@v.co).y for v in b.data.vertices]; print('y span',round(min(ys),3),round(max(ys),3))
print('mods',[m.type for m in b.modifiers])
