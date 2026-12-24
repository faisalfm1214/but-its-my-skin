# Marcus's body, stage 1: rig the approved Marcus with the shared 15-bone skeleton, pose him on his back on uneven rock, bake the pose.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, noise
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/../marcus3/s3_full.blend')
meshes=[o for o in bpy.data.objects if o.type=='MESH']; print('OBJECTS',[o.name for o in meshes])
body=bpy.data.objects['marcus']
ad=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('MarcusRig',ad); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb=ad.edit_bones
def bone(name,h,t,parent=None,conn=False):
    b=eb.new(name); b.head=Vector(h); b.tail=Vector(t)
    if parent: b.parent=eb[parent]; b.use_connect=conn
bone('Hips',(0,0,.93),(0,0,1.12)); bone('Spine',(0,0,1.12),(0,0,1.33),'Hips',True); bone('Chest',(0,0,1.33),(0,0,1.50),'Spine',True)
bone('Neck',(0,.004,1.50),(0,.010,1.60),'Chest',True); bone('Head',(0,.010,1.60),(0,.012,1.80),'Neck',True)
for sd,s in (('L',1),('R',-1)):
    bone('Clavicle.'+sd,(s*.05,0,1.46),(s*.18,0,1.45),'Chest')
    bone('UpperArm.'+sd,(s*.18,0,1.45),(s*.295,0,1.17),'Clavicle.'+sd,True)
    bone('ForeArm.'+sd,(s*.295,0,1.17),(s*.34,0,.925),'UpperArm.'+sd,True)
    bone('Hand.'+sd,(s*.34,0,.925),(s*.36,0,.80),'ForeArm.'+sd,True)
    bone('UpLeg.'+sd,(s*.09,0,.93),(s*.095,0,.50),'Hips')
    bone('Leg.'+sd,(s*.095,0,.50),(s*.095,0,.10),'UpLeg.'+sd,True)
    bone('Foot.'+sd,(s*.095,0,.10),(s*.095,-.14,.04),'Leg.'+sd,True)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('unweighted',sum(1 for v in body.data.vertices if not any(g.weight>0 for g in v.groups)))
for o in meshes:
    if o is body: continue
    z=sum(v.co.z for v in o.data.vertices)/len(o.data.vertices); g='Head' if o.name=='hair' else ('Neck' if o.name=='collar' else ('Hips' if z<1.1 else 'Chest'))
    vg=o.vertex_groups.new(name=g); vg.add([v.index for v in o.data.vertices],1.0,'REPLACE'); md=o.modifiers.new('Armature','ARMATURE'); md.object=rig; o.parent=rig
# ---- pose (world-axis rotations about each bone's head) ----
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE'); pb=rig.pose.bones
def rot(name,axis,deg):
    b=pb[name]; M=b.matrix.copy(); h=M.translation.copy(); R=Matrix.Rotation(math.radians(deg),4,axis)
    b.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@M; bpy.context.view_layer.update()
rot('Spine','Z',8); rot('Chest','Y',4); rot('Neck','Z',18); rot('Head','Z',40); rot('Head','X',-6)
rot('UpperArm.L','Y',-82); rot('ForeArm.L','Y',-28); rot('Hand.L','Y',-12)                 # left arm out along the rock, forearm bent in the plane of the ground
rot('UpperArm.R','Y',24); rot('ForeArm.R','Y',-38); rot('Hand.R','Y',-10)                  # right arm by his side, hand curled in toward the hip
rot('UpLeg.L','Y',-15); rot('Leg.L','Y',-9); rot('Foot.L','Z',-28)                         # legs flat, one splayed, feet fallen outward
rot('UpLeg.R','Y',8); rot('Leg.R','Y',3); rot('Foot.R','Z',32)
bpy.ops.object.mode_set(mode='OBJECT')
# bake the pose into static meshes
for o in meshes:
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):
        if m.type=='ARMATURE':
            o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name)
    o.parent=None
bpy.data.objects.remove(rig)
# lie down on his back: front (-Y) becomes up (+Z), head toward +Y
root=bpy.data.objects.new('root',None); bpy.context.collection.objects.link(root)
for o in meshes: o.parent=root
root.rotation_euler=(math.radians(-90),0,math.radians(-18)); bpy.context.view_layer.update()
zmin=min((o.matrix_world@v.co).z for o in meshes for v in o.data.vertices)
root.location=(0,-.55,-zmin+.012)
# uneven rock: a ragged slab, flat enough to rest on, with a lumpy edge
bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=34,y_segments=34,size=2.4)
for v in bm.verts:
    r=math.hypot(v.co.x*.9,v.co.y*.75); n=noise.noise(Vector((v.co.x*1.6,v.co.y*1.6,1.3)))*.07+noise.noise(Vector((v.co.x*4.5,v.co.y*4.5,3.1)))*.025
    rb=math.hypot(v.co.x,v.co.y-.05); f=min(1,max(.12,(rb-.5)/1.1)); v.co.z=n*f*(1 if r<1.6 else 1+(r-1.6)*1.5)-max(0,r-1.5)**1.6*.55
bm.to_mesh(me:=bpy.data.meshes.new('rock')); bm.free()
for p in me.polygons: p.use_smooth=True
rk=bpy.data.objects.new('rock',me); bpy.context.collection.objects.link(rk)
mt=bpy.data.materials.new('rockgray'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value=(.30,.29,.28,1); b.inputs['Roughness'].default_value=1; rk.data.materials.append(mt)
from mathutils.bvhtree import BVHTree
bpy.context.view_layer.update()
rbv=BVHTree.FromObject(rk,bpy.context.evaluated_depsgraph_get())
gaps=[]
for o in meshes:
    for v in o.data.vertices:
        p=o.matrix_world@v.co; h=rbv.ray_cast(Vector((p.x,p.y,5)),Vector((0,0,-1)))
        if h[0]: gaps.append(p.z-h[0].z)
gaps.sort(); drop=gaps[len(gaps)//10]-.01; root.location.z-=drop; bpy.context.view_layer.update(); print('LOWERED',round(drop,3))
tris=[];verts=[]
for o in meshes:
    base=len(verts); verts+= [tuple(o.matrix_world@v.co) for v in o.data.vertices]; tris+=[tuple(base+i for i in p.vertices) for p in o.data.polygons]
bbv=BVHTree.FromPolygons(verts,tris)
for v in rk.data.vertices:
    h=bbv.ray_cast(Vector((v.co.x,v.co.y,-5)),Vector((0,0,1)))
    if h[0] is not None and h[0].z<v.co.z+.35: v.co.z=min(v.co.z,h[0].z-.006)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_dead.blend'); print('SAVED')
