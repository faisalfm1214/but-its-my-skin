# Marcus at the wheel: a static pose baked from marcus.glb -> public/models/marcus/marcus_drive.glb
# (separate from sit.py so the living-room model stays as it is). He faces -Y here, +Z in the game.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix
MODELS=os.path.dirname(os.path.abspath(__file__))+'/../../public/models/marcus/'
DROP=.42                              # same seat drop as sit.py, so both models share one origin
WHEEL=Vector((0,-.31,.68)); R=.19     # wheel centre in his space; matches build_car.py with him at three (-.5,.30,-.62)
UP=Vector((0,-math.cos(math.radians(65)),math.sin(math.radians(65)))); FACE=Vector((0,UP.z,-UP.y))   # rim plane up, and the normal toward him
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=MODELS+'marcus.glb')
objs={o.name:o for o in bpy.data.objects if o.type=='MESH'}; body=objs['marcus']
bm=bmesh.new(); bm.from_mesh(body.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bm.to_mesh(body.data); bm.free()   # glTF splits verts at seams; weld or the shoulders tear
arm_d=bpy.data.armatures.new('rig'); rig=bpy.data.objects.new('rig',arm_d); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
def bone(n,h,t,par=None):
    b=arm_d.edit_bones.new(n); b.head=h; b.tail=t
    if par: b.parent=arm_d.edit_bones[par]
bone('Hips',(0,0,.95),(0,0,1.1)); bone('Spine',(0,0,1.1),(0,0,1.45),'Hips'); bone('Neck',(0,0,1.5),(0,0,1.62),'Spine'); bone('Head',(0,0,1.62),(0,0,1.8),'Neck')
for s,g in (('L',1),('R',-1)):
    bone('UpLeg'+s,(g*.09,0,.95),(g*.09,0,.5),'Hips'); bone('Leg'+s,(g*.09,0,.5),(g*.09,0,.08),'UpLeg'+s); bone('Foot'+s,(g*.09,0,.08),(g*.1,-.13,.02),'Leg'+s)
    bone('Clav'+s,(g*.03,0,1.45),(g*.2,0,1.42),'Spine')
    bone('UpperArm'+s,(g*.22,0,1.42),(g*.3,0,1.12),'Clav'+s); bone('ForeArm'+s,(g*.3,0,1.12),(g*.34,0,.95),'UpperArm'+s); bone('Hand'+s,(g*.34,0,.95),(g*.36,0,.8),'ForeArm'+s)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for nm,bn in (('hair','Head'),('collar','Spine'),('hem','Hips')):
    o=objs[nm]; vg=o.vertex_groups.new(name=bn); vg.add(list(range(len(o.data.vertices))),1.0,'REPLACE')
    o.parent=rig; o.modifiers.new('a','ARMATURE').object=rig
P=rig.pose.bones; D=Vector((0,0,DROP))
def aim(n,d):                          # swing a bone about its own head until it points along d
    bpy.context.view_layer.update(); b=P[n]; q=(b.tail-b.head).rotation_difference(Vector(d)); h=b.head.copy()
    b.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@b.matrix; bpy.context.view_layer.update()
for s,g in (('L',1),('R',-1)):
    aim('UpLeg'+s,(g*.2,-.80,-.42)); aim('Leg'+s,(0,-.30,-.95)); aim('Foot'+s,(0,-1,-.15))
    grip=WHEEL+R*(math.cos(math.radians(15))*g*Vector((1,0,0))+math.sin(math.radians(15))*UP)+D
    hand=Vector((-g*.25,-.55,.8)).normalized()               # fingers over the rim, up and inward
    wrist=grip-hand*.075+FACE*.03
    sh=P['UpperArm'+s].head.copy(); L1=P['UpperArm'+s].length; L2=P['ForeArm'+s].length
    v=wrist-sh; d=min(v.length,(L1+L2)*.995); n=v.normalized(); a=(L1*L1-L2*L2+d*d)/(2*d)
    pole=Vector((g*.6,.15,-1)); pole=(pole-n*pole.dot(n)).normalized(); elbow=sh+n*a+pole*math.sqrt(max(0,L1*L1-a*a))
    print(s,'reach',round(v.length,3),'of',round(L1+L2,3))
    aim('UpperArm'+s,elbow-sh); aim('ForeArm'+s,wrist-P['ForeArm'+s].head); aim('Hand'+s,hand)
aim('Neck',(0,-.03,1))
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='OBJECT')
# bake the pose into plain meshes: no skeleton to ship or animate
dg=bpy.context.evaluated_depsgraph_get(); baked=[]
for o in list(objs.values()):
    ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev); me.transform(Matrix.Translation(-D)@o.matrix_world); baked.append((o,me))
for o,me in baked: o.modifiers.clear(); o.parent=None; o.matrix_world=Matrix(); o.vertex_groups.clear(); o.data=me
bpy.data.objects.remove(rig)
bpy.ops.object.select_all(action='DESELECT')
for o in objs.values(): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=MODELS+'marcus_drive.glb',export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False)
print('OK tris',sum(len(p.vertices)-2 for o in objs.values() for p in o.data.polygons))
