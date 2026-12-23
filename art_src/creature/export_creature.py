import bpy, os
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s3_rig.blend')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+'/creature.glb',export_format='GLB',export_yup=True,use_selection=True,export_skins=True,export_apply=False,export_image_format='AUTO')
print('EXPORTED')
