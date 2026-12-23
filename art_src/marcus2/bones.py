import bpy
bpy.ops.wm.open_mainfile(filepath='/Users/faisalmohammed/Documents/but-its-my-skin/art_src/marcus2/b_final.blend')
a=bpy.data.objects['Armature']
print('BONES',[b.name for b in a.pose.bones])
