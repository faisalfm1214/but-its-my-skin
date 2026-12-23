# Hands rig: ForeArm/Hand + 3 bones per finger/thumb, one skeleton for both skins. Five actions. Exports hands.glb (ordinary skin) and hands_bloody.glb.
import bpy, os, math
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_hands.blend')
body=bpy.data.objects['hand']; sleeve=bpy.data.objects['sleeve']
ad=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('HandsRig',ad); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb=ad.edit_bones
def bone(name,h,t,parent=None,conn=False):
    b=eb.new(name); b.head=Vector(h); b.tail=Vector(t); b.roll=0
    if parent: b.parent=eb[parent]; b.use_connect=conn
bone('ForeArm.R',(0,0,0),(0,.285,-.004)); bone('Hand.R',(0,.285,-.004),(0,.335,-.008),'ForeArm.R',True)
fingers=(('Index',-.030,.375,.088),('Middle',-.010,.380,.096),('Ring',.010,.376,.090),('Pinky',.029,.368,.072))
for nm,x,y0,L in fingers:
    pts=[(x,y0,-.010)]
    for i in range(3): pts.append((x,y0+sum((.38,.34,.28)[:i+1])*L,-.010-.006*(i+1)**1.5))
    prev='Hand.R'
    for i in range(3): bone(f'{nm}{i+1}.R',pts[i],pts[i+1],prev); prev=f'{nm}{i+1}.R'
T=[(-.036,.312,-.010),(-.058,.340,-.014),(-.072,.372,-.016),(-.080,.402,-.018)]; prev='Hand.R'
for i in range(3): bone(f'Thumb{i+1}.R',T[i],T[i+1],prev); prev=f'Thumb{i+1}.R'
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('weighted groups',len(body.vertex_groups),'unweighted',sum(1 for v in body.data.vertices if not any(g.weight>0 for g in v.groups)))
vg=sleeve.vertex_groups.new(name='ForeArm.R'); vg.add([v.index for v in sleeve.data.vertices],1.0,'REPLACE'); md=sleeve.modifiers.new('Armature','ARMATURE'); md.object=rig; sleeve.parent=rig
# ---- animations ----
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE'); pb=rig.pose.bones
for b in pb: b.rotation_mode='XYZ'
FING=[f'{n}{i}.R' for n in ('Index','Middle','Ring','Pinky') for i in (1,2,3)]
def reset():
    for b in pb: b.rotation_euler=(0,0,0)
def curl(a1,a2,a3,thumb=0):
    for n in ('Index','Middle','Ring','Pinky'):
        for i,a in ((1,a1),(2,a2),(3,a3)): pb[f'{n}{i}.R'].rotation_euler=(math.radians(-a),0,0)
    for i,a in ((1,thumb*.5),(2,thumb*.7),(3,thumb*.8)): pb[f'Thumb{i}.R'].rotation_euler=(math.radians(-a*.5),0,math.radians(-a*1.3))
def key(frame):
    for b in pb: b.keyframe_insert('rotation_euler',frame=frame)
def arm(p=0,r=0,y=0,w=0): pb['ForeArm.R'].rotation_euler=(math.radians(p),math.radians(r),math.radians(y)); pb['Hand.R'].rotation_euler=(math.radians(w),0,0)
def action(name,frames):
    act=bpy.data.actions.new(name); act.use_fake_user=True; rig.animation_data_create(); rig.animation_data.action=act
    for f,fn in frames: reset(); fn(); key(f)
rs=__import__('random').Random(4)
action('idle',[(1,lambda:(curl(10,14,8,10),arm(0,0,0,0))),(24,lambda:(curl(13,17,10,12),arm(.8,.4,.3,1))),(48,lambda:(curl(10,14,8,10),arm(0,0,0,0)))])
action('reach_out',[(1,lambda:(curl(10,14,8,10),arm(0))),(14,lambda:(curl(-6,-4,-2,-10),arm(10,0,-3,-6))),(30,lambda:(curl(-8,-6,-3,-14),arm(14,0,-3,-8)))])
action('pick_up',[(1,lambda:(curl(-4,-3,0,-8),arm(-6))),(10,lambda:(curl(-6,-4,0,-10),arm(-22,0,0,-8))),(20,lambda:(curl(55,60,40,40),arm(-24,0,0,-6))),(36,lambda:(curl(55,60,40,40),arm(10,0,0,4)))])
action('hold_flashlight',[(1,lambda:(curl(70,70,45,45),arm(4,0,0,3))),(24,lambda:(curl(72,72,47,46),arm(4.6,0,.2,3))),(48,lambda:(curl(70,70,45,45),arm(4,0,0,3)))])
def trem(k): 
    def f():
        curl(12+rs.uniform(-4,4),16+rs.uniform(-4,4),10+rs.uniform(-3,3),10); arm(rs.uniform(-2,2),rs.uniform(-2,2),rs.uniform(-2,2),rs.uniform(-2,2))
    return f
action('tremble',[(i*2+1,trem(i)) for i in range(13)]+[(27,lambda:(curl(12,16,10,10),arm(0)))])
reset(); bpy.ops.object.mode_set(mode='OBJECT'); rig.animation_data.action=bpy.data.actions['idle']
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s3_rig.blend')
# posed render file: hold_flashlight at frame 1
bpy.context.scene.frame_set(1); rig.animation_data.action=bpy.data.actions['hold_flashlight']; bpy.context.scene.frame_set(1); bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s3_hold.blend')
bpy.ops.wm.open_mainfile(filepath=OUT+'/s3_rig.blend')
def export(path):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,use_selection=True,export_skins=True,export_animations=True,export_animation_mode='ACTIONS',export_apply=False,export_image_format='AUTO')
export(OUT+'/hands.glb')
bpy.ops.wm.open_mainfile(filepath=OUT+'/s3_rig.blend')
img=bpy.data.images.load(OUT+'/hands_tex_bloody.png')
for m in bpy.data.materials:
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE': n.image=img
export(OUT+'/hands_bloody.glb'); print('EXPORTED')
