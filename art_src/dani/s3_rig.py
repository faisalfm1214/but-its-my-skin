# Dani, rig: the same 15-bone humanoid skeleton and names as the creature. Body auto-weighted, shells bound to single bones.
import bpy, os, math
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_dani.blend')
body=bpy.data.objects['dani']; shells={n:bpy.data.objects[n] for n in ('beanie','cuff','hair','collar','ponytail')}
ad=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('DaniRig',ad); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb=ad.edit_bones
def bone(name,h,t,parent=None,conn=False):
    b=eb.new(name); b.head=Vector(h); b.tail=Vector(t)
    if parent: b.parent=eb[parent]; b.use_connect=conn
bone('Hips',(0,0,.90),(0,0,1.06)); bone('Spine',(0,0,1.06),(0,0,1.24),'Hips',True); bone('Chest',(0,0,1.24),(0,0,1.38),'Spine',True)
bone('Neck',(0,.004,1.38),(0,.010,1.47),'Chest',True); bone('Head',(0,.010,1.47),(0,.012,1.68),'Neck',True)
for sd,s in (('L',1),('R',-1)):
    bone('Clavicle.'+sd,(s*.03,0,1.34),(s*.14,0,1.345),'Chest')
    bone('UpperArm.'+sd,(s*.14,0,1.345),(s*.255,0,1.09),'Clavicle.'+sd,True)
    bone('ForeArm.'+sd,(s*.255,0,1.09),(s*.295,0,.86),'UpperArm.'+sd,True)
    bone('Hand.'+sd,(s*.295,0,.86),(s*.312,0,.72),'ForeArm.'+sd,True)
    bone('UpLeg.'+sd,(s*.078,0,.88),(s*.082,0,.47),'Hips')
    bone('Leg.'+sd,(s*.082,0,.47),(s*.084,0,.08),'UpLeg.'+sd,True)
    bone('Foot.'+sd,(s*.084,0,.08),(s*.084,-.12,.04),'Leg.'+sd,True)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
try: bpy.ops.object.parent_set(type='ARMATURE_AUTO')
except Exception as ex: print('AUTO failed',ex)
unw=sum(1 for v in body.data.vertices if not any(g.weight>0 for g in v.groups))
print('body groups',len(body.vertex_groups),'unweighted',unw,'of',len(body.data.vertices))
if unw>0 or len(body.vertex_groups)==0:
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.parent_set(type='ARMATURE_ENVELOPE'); print('envelope; unweighted',sum(1 for v in body.data.vertices if not any(g.weight>0 for g in v.groups)))
def bind(o,g):
    vg=o.vertex_groups.new(name=g); vg.add([v.index for v in o.data.vertices],1.0,'REPLACE')
    md=o.modifiers.new('Armature','ARMATURE'); md.object=rig; o.parent=rig
for n in ('beanie','cuff','hair','ponytail'): bind(shells[n],'Head')
bind(shells['collar'],'Neck')
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s3_rig.blend')
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE'); pb=rig.pose.bones
def rot(n,x=0,y=0,z=0): pb[n].rotation_mode='XYZ'; pb[n].rotation_euler=(math.radians(x),math.radians(y),math.radians(z))
rot('UpperArm.L',0,0,-70); rot('ForeArm.L',-60); rot('UpperArm.R',-40,0,20); rot('UpLeg.L',-35); rot('Leg.L',50); rot('Spine',-12); rot('Head',-15,0,25)
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s3_rig_posed.blend')
bpy.ops.wm.open_mainfile(filepath=OUT+'/s3_rig.blend'); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+'/dani.glb',export_format='GLB',export_yup=True,use_selection=True,export_skins=True,export_apply=False,export_image_format='AUTO')
print('EXPORTED')
