import bpy, os
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_dead.blend')
for n in ('ground','log'):
    o=bpy.data.objects.get(n)
    if o: bpy.data.objects.remove(o)
for o in bpy.data.objects:
    if o.type=='MESH': o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+'/dani_dead.glb',export_format='GLB',export_yup=True,use_selection=True,export_apply=False,export_image_format='AUTO')
print('EXPORTED',[o.name for o in bpy.data.objects if o.type=='MESH'])
