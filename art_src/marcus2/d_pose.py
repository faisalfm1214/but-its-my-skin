# Dead Marcus: pose the rig, bake the pose into a static mesh, lay him on the ground. No gore: dark stain, closed eyes, grey skin.
import bpy, math, os
from mathutils import Matrix, Vector
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/b_final_dead.blend')
arm=bpy.data.objects['Armature']; ob=bpy.data.objects['marcus']
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='POSE')
P=arm.pose.bones
def rot(name,axis,deg):
    pb=P[name]; head=arm.matrix_world@pb.head
    R=Matrix.Rotation(math.radians(deg),4,axis)
    T=Matrix.Translation(head)@R@Matrix.Translation(-head)
    pb.matrix=T@pb.matrix; bpy.context.view_layer.update()
# arms: one dropped at the side, one flung out and bent
rot('upperarm_l','Y',72); rot('lowerarm_l','Z',-18)
rot('upperarm_r','Y',-40); rot('lowerarm_r','Z',30)
# legs: one splayed, one knee drawn up
rot('thigh_l','Y',-14); rot('foot_l','X',-12)
rot('thigh_r','X',-48); rot('calf_r','X',68); rot('thigh_r','Y',10)
# spine slumps, head lolls to the side
rot('spine_02','Z',12); rot('neck_01','Z',-20); rot('Head','Y',16); rot('Head','X',10)
bpy.ops.object.mode_set(mode='OBJECT')
# bake pose
bpy.context.view_layer.objects.active=ob
dg=bpy.context.evaluated_depsgraph_get(); ev=ob.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev)
mats=list(ob.data.materials); old=ob.data; ob.data=me
for m in list(ob.modifiers): ob.modifiers.remove(m)
ob.vertex_groups.clear(); ob.parent=None; ob.matrix_world=Matrix.Identity(4)
bpy.data.objects.remove(arm,do_unlink=True)
# lie on his back, head toward +Y
me.transform(Matrix.Rotation(math.radians(-90),4,'X')); me.update()
zs=[v.co.z for v in me.vertices]; me.transform(Matrix.Translation((0,0,-min(zs)))); me.update()
# gentle upright check
for p in me.polygons: p.use_smooth=True
ob.name='marcus_dead'
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/d_dead_posed.blend')
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+'/marcus_dead.glb',export_format='GLB',export_yup=True,use_selection=True)
print('DEADTRIS',sum(len(p.vertices)-2 for p in me.polygons),'bounds',[round(min(v.co[i] for v in me.vertices),2) for i in range(3)],[round(max(v.co[i] for v in me.vertices),2) for i in range(3)])
