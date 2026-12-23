# Creature, rig: humanoid skeleton, body auto-weighted, small parts bound to single bones. Exports GLB.
import bpy, os, math
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_texture.blend')
body=bpy.data.objects['creature']; parts={n:bpy.data.objects[n] for n in ('crown','horns','teeth','nails')}
arm_d=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('CreatureRig',arm_d); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
eb=arm_d.edit_bones
def bone(name,h,t,parent=None,conn=False):
    b=eb.new(name); b.head=Vector(h); b.tail=Vector(t)
    if parent: b.parent=eb[parent]; b.use_connect=conn
    return b
LO=.012
bone('Hips',(0,.03,1.02+LO),(0,.015,1.21+LO))
bone('Spine',(0,.015,1.21+LO),(0,0,1.45+LO),'Hips',True)
bone('Chest',(0,0,1.45+LO),(0,-.06,1.75+LO),'Spine',True)
bone('Neck',(0,-.06,1.75+LO),(0,-.108,1.88+LO),'Chest',True)
bone('Head',(0,-.108,1.88+LO),(0,-.115,2.10+LO),'Neck',True)
for sd,s in (('L',1),('R',-1)):
    bone('Clavicle.'+sd,(s*.04,-.065,1.745+LO),(s*.175,-.055,1.725+LO),'Chest')
    bone('UpperArm.'+sd,(s*.175,-.055,1.725+LO),(s*.235,-.04,1.30+LO),'Clavicle.'+sd,True)
    bone('ForeArm.'+sd,(s*.235,-.04,1.30+LO),(s*.270,-.02,.74+LO),'UpperArm.'+sd,True)
    bone('Hand.'+sd,(s*.270,-.02,.74+LO),(s*.285,-.03,.46+LO),'ForeArm.'+sd,True)
    bone('UpLeg.'+sd,(s*.095,.03,.99+LO),(s*.100,-.015,.56+LO),'Hips')
    bone('Leg.'+sd,(s*.100,-.015,.56+LO),(s*.100,.02,.09+LO),'UpLeg.'+sd,True)
    bone('Foot.'+sd,(s*.100,.02,.09+LO),(s*.100,-.13,.035+LO),'Leg.'+sd,True)
bpy.ops.object.mode_set(mode='OBJECT')
# body: automatic weights, then check for unweighted vertices
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
try: bpy.ops.object.parent_set(type='ARMATURE_AUTO')
except Exception as ex: print('AUTO failed',ex)
unw=sum(1 for v in body.data.vertices if not any(g.weight>0 for g in v.groups))
print('body groups',len(body.vertex_groups),'unweighted verts',unw,'of',len(body.data.vertices))
if unw>0 or len(body.vertex_groups)==0:
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.parent_set(type='ARMATURE_ENVELOPE')
    print('envelope fallback; unweighted now',sum(1 for v in body.data.vertices if not any(g.weight>0 for g in v.groups)))
# small parts: single-bone binding through a vertex group + armature modifier
def bind(o,groupfn):
    for v in o.data.vertices:
        gname=groupfn(v.co)
        vg=o.vertex_groups.get(gname) or o.vertex_groups.new(name=gname); vg.add([v.index],1.0,'REPLACE')
    md=o.modifiers.new('Armature','ARMATURE'); md.object=rig; o.parent=rig
for n in ('crown','horns','teeth'): bind(parts[n],lambda co:'Head')
bind(parts['nails'],lambda co:'Hand.L' if co.x>0 else 'Hand.R')
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s3_rig.blend')
# test pose
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE')
pb=rig.pose.bones
pb['UpperArm.L'].rotation_mode='XYZ'; pb['UpperArm.L'].rotation_euler=(0,0,math.radians(-70))
pb['ForeArm.L'].rotation_mode='XYZ'; pb['ForeArm.L'].rotation_euler=(math.radians(-60),0,0)
pb['UpperArm.R'].rotation_mode='XYZ'; pb['UpperArm.R'].rotation_euler=(math.radians(-40),0,math.radians(20))
pb['UpLeg.L'].rotation_mode='XYZ'; pb['UpLeg.L'].rotation_euler=(math.radians(-35),0,0); pb['Leg.L'].rotation_mode='XYZ'; pb['Leg.L'].rotation_euler=(math.radians(50),0,0)
pb['Spine'].rotation_mode='XYZ'; pb['Spine'].rotation_euler=(math.radians(-12),0,0)
pb['Head'].rotation_mode='XYZ'; pb['Head'].rotation_euler=(math.radians(-15),math.radians(0),math.radians(25))
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s3_rig_posed.blend')
