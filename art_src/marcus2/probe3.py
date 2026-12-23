import bpy
bpy.ops.wm.open_mainfile(filepath='/Users/faisalmohammed/Documents/but-its-my-skin/art_src/marcus2/b_dressed.blend')
for o in bpy.data.objects:
    print('OBJ', o.name, o.type, o.parent.name if o.parent else None, o.hide_render, o.location[:], o.rotation_euler[:], o.scale[:])
    if o.type=='MESH': print('  tris', sum(len(p.vertices)-2 for p in o.data.polygons), [m.name for m in o.data.materials], [m.type for m in o.modifiers])
