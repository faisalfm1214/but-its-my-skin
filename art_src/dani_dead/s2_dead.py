# Dani's body, stage 2: put the dead texture on the posed body.
import bpy, os
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_dead.blend')
im=bpy.data.images.load(OUT+'/../dani/dani_dead_tex.png'); im.colorspace_settings.name='sRGB'
for m in bpy.data.materials:
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE' and m.name=='dani_mat': n.image=im
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_dead.blend'); print('SAVED')
