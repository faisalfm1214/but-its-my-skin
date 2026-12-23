import bpy, math, os, numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
def shot(blend,name,loc,tgt,lens=85):
    bpy.ops.wm.open_mainfile(filepath=OUT+'/'+blend); sc=bpy.context.scene
    try: sc.render.engine='BLENDER_EEVEE'
    except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_x=480; sc.render.resolution_y=480; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.03,0.035,0.05,1); sc.world=w
    for kind,l,e,c in (('SUN',(0,-3,3),1.2,(0.8,0.85,1.0)),('POINT',(-1,-2,tgt[2]+.3),60,(1,.75,.5))):
        d=bpy.data.lights.new(kind,kind); d.energy=e; d.color=c; o=bpy.data.objects.new(kind,d); bpy.context.collection.objects.link(o); o.location=l
        if kind=='SUN': o.rotation_euler=(math.radians(55),0,0)
    cam=bpy.data.cameras.new('c'); cam.lens=lens; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
    co.location=loc; co.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=f'{OUT}/face_{name}.png'; bpy.ops.render.render(write_still=True)
shot('b_final.blend','front',(0,-1.1,1.74),(0,0,1.74))
shot('b_final.blend','side',(-1.1,0,1.74),(0,0,1.74))
shot('b_final_dead.blend','dead',(0,-1.1,1.74),(0,0,1.74))
