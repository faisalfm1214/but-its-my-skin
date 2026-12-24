import bpy, math, os
MODELS=os.path.dirname(os.path.abspath(__file__))+'/../../public/models/marcus/'
from mathutils import Vector, Euler
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=MODELS+'marcus.glb')
objs={o.name:o for o in bpy.data.objects if o.type=='MESH'}
body=objs['marcus']
arm_d=bpy.data.armatures.new('rig'); rig=bpy.data.objects.new('rig',arm_d); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
def bone(n,h,t,par=None):
    b=arm_d.edit_bones.new(n); b.head=h; b.tail=t
    if par: b.parent=arm_d.edit_bones[par]; b.use_connect=False
    return b
bone('Hips',(0,0,.95),(0,0,1.1)); bone('Spine',(0,0,1.1),(0,0,1.3),'Hips'); bone('Neck',(0,0,1.5),(0,0,1.62),'Spine'); bone('Head',(0,0,1.62),(0,0,1.8),'Neck')
for s,sg in (('L',1),('R',-1)):
    bone('UpLeg'+s,(sg*.09,0,.95),(sg*.09,0,.5),'Hips'); bone('Leg'+s,(sg*.09,0,.5),(sg*.09,0,.08),'UpLeg'+s)
    bone('Clav'+s,(sg*.03,0,1.45),(sg*.2,0,1.42),'Spine')
    bone('UpperArm'+s,(sg*.22,0,1.42),(sg*.3,0,1.12),'Clav'+s); bone('ForeArm'+s,(sg*.3,0,1.12),(sg*.33,0,.86),'UpperArm'+s)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for nm,bn in (('hair','Head'),('collar','Spine'),('hem','Hips')):
    o=objs[nm]; o.parent=rig; o.parent_type='BONE'; o.parent_bone=bn
    o.matrix_parent_inverse=(rig.matrix_world@Matrix_inv) if False else o.matrix_parent_inverse
# bone-parenting with tail-relative offset: easier to bind by vertex group instead
for nm,bn in (('hair','Head'),('collar','Spine'),('hem','Hips')):
    o=objs[nm]; o.parent=None; vg=o.vertex_groups.new(name=bn); vg.add(list(range(len(o.data.vertices))),1.0,'REPLACE')
    o.parent=rig; md=o.modifiers.new('a','ARMATURE'); md.object=rig
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE')
P=rig.pose.bones
def rot(n,x): P[n].rotation_mode='XYZ'; P[n].rotation_euler=(math.radians(x),0,0)
for s in 'LR':
    rot('UpLeg'+s,90); rot('Leg'+s,-90); rot('UpperArm'+s,25); rot('ForeArm'+s,35)
rig.location.z=-0.42
rot('Spine',4); rot('Head',-4)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.context.view_layer.update()
# flip sign test: print the foot (lowest vertices) and knee heights after posing
dg=bpy.context.evaluated_depsgraph_get(); ev=body.evaluated_get(dg); me=ev.to_mesh()
zs=[ (body.matrix_world@v.co) for v in me.vertices]
print('MIN',[round(min(v[i] for v in zs),2) for i in range(3)],'MAX',[round(max(v[i] for v in zs),2) for i in range(3)])
# bake the pose into plain meshes (like drive.py): the game ignored the armature pose and showed him standing in the floor
from mathutils import Matrix
dg=bpy.context.evaluated_depsgraph_get(); baked=[]
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev); me.transform(o.matrix_world); baked.append((o,me))
for o,me in baked: o.modifiers.clear(); o.parent=None; o.matrix_world=Matrix(); o.vertex_groups.clear(); o.data=me
bpy.data.objects.remove(rig)
bpy.ops.object.select_all(action='DESELECT')
for o,_ in baked: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=MODELS+'marcus_sit.glb',export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False)
print('OK')
