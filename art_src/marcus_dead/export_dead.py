import bpy, os
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_dead.blend')
bpy.data.objects.remove(bpy.data.objects['rock'])   # the rock is a stand-in for the cave floor, not part of the body
for o in bpy.data.objects:
    if o.type=='MESH': o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+'/marcus_dead.glb',export_format='GLB',export_yup=True,use_selection=True,export_apply=False,export_image_format='AUTO')
print('EXPORTED')
