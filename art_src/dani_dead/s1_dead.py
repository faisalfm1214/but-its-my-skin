# Dani's body, stage 1: the rigged Dani posed limp, upper body raised against a log, beanie fallen on the ground beside her. Pose is baked to static meshes.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, noise
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/../dani/s3_rig.blend')
rig=bpy.data.objects['DaniRig']; meshes=[o for o in bpy.data.objects if o.type=='MESH']
beanie=bpy.data.objects['beanie']; cuff=bpy.data.objects['cuff']
# the beanie leaves her head: unbind it before posing
for o in (beanie,cuff):
    for m in list(o.modifiers): o.modifiers.remove(m)
    o.vertex_groups.clear(); o.parent=None
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE'); pb=rig.pose.bones
def rot(name,axis,deg):
    b=pb[name]; M=b.matrix.copy(); h=M.translation.copy(); R=Matrix.Rotation(math.radians(deg),4,axis)
    b.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@M; bpy.context.view_layer.update()
rot('Spine','X',68); rot('Chest','X',14); rot('Chest','Y',5)                          # upper body lifted off the ground
rot('Neck','X',-18); rot('Head','X',-22); rot('Head','Y',24); rot('Head','Z',20)      # head falls back and to one side
rot('UpperArm.L','Y',-14); rot('UpperArm.L','X',-6); rot('ForeArm.L','X',-12)         # left arm hangs, slightly out
rot('UpperArm.R','X',-30); rot('UpperArm.R','Y',14); rot('ForeArm.R','X',-55); rot('Hand.R','Y',-12)   # right hand rests in her lap
rot('UpLeg.L','Y',-7); rot('Leg.L','Y',-4); rot('Foot.L','Z',-25)
rot('UpLeg.R','Y',5); rot('Leg.R','X',6); rot('Foot.R','Z',28)
bpy.ops.object.mode_set(mode='OBJECT')
body_meshes=[o for o in meshes if o not in (beanie,cuff)]
for o in body_meshes:
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):
        if m.type=='ARMATURE': o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name)
    o.parent=None
bpy.data.objects.remove(rig)
# lay her down on her back
root=bpy.data.objects.new('root',None); bpy.context.collection.objects.link(root)
for o in body_meshes: o.parent=root
root.rotation_euler=(math.radians(-90),0,math.radians(12)); bpy.context.view_layer.update()
def wv(o): return [o.matrix_world@v.co for v in o.data.vertices]
allv=[p for o in body_meshes for p in wv(o)]
zs=sorted(p.z for p in allv); zlow=zs[int(len(zs)*.10)]; root.location.z=-zlow+.03; bpy.context.view_layer.update()
allv=[p for o in body_meshes for p in wv(o)]
# the log under her shoulder blades
ymid=sum(p.y for p in allv)/len(allv)
ymn=min(p.y for p in allv); ymx=max(p.y for p in allv); print('YRANGE',round(ymn,2),round(ymx,2))
back=[p for p in allv if ymn+.55*(ymx-ymn)<p.y<ymn+.80*(ymx-ymn)]; zb=sorted(p.z for p in back)[len(back)//8]; yb=sum(p.y for p in back)/len(back)
R=.20
bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=14,radius1=R,radius2=R*.92,depth=1.5,matrix=Matrix.Rotation(math.radians(90),4,'Y'))
for v in bm.verts: v.co+=Vector((noise.noise(v.co*3)*.015,noise.noise(v.co*3+Vector((5,0,0)))*.015,noise.noise(v.co*3+Vector((0,5,0)))*.015))
m=bpy.data.meshes.new('log'); bm.to_mesh(m); bm.free()
for p in m.polygons: p.use_smooth=True
lg=bpy.data.objects.new('log',m); lg.location=(allv[0].x*0+sum(p.x for p in allv)/len(allv)-.05,yb,zb+.015-R); lg.rotation_euler=(0,0,math.radians(8))
# the beanie on the ground beside her head
cx=sum(v.co.x for v in beanie.data.vertices)/len(beanie.data.vertices); cy=sum(v.co.y for v in beanie.data.vertices)/len(beanie.data.vertices); cz=sum(v.co.z for v in beanie.data.vertices)/len(beanie.data.vertices)
head=[p for p in allv if p.y>ymn+.88*(ymx-ymn)]; hx_=sum(p.x for p in head)/len(head); hy_=sum(p.y for p in head)/len(head)
for o in (beanie,cuff):
    o.data.transform(Matrix.Translation((-cx,-cy,-cz)))
    o.location=(hx_+.40,hy_-.05,.085); o.rotation_euler=(math.radians(72),0,math.radians(-25))
# grassy ground stand-in
bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=24,y_segments=24,size=2.4)
for v in bm.verts: v.co.z=noise.noise(Vector((v.co.x*1.4,v.co.y*1.4,2.0)))*.04-.01
m=bpy.data.meshes.new('ground'); bm.to_mesh(m); bm.free()
for p in m.polygons: p.use_smooth=True
gd=bpy.data.objects.new('ground',m); bpy.context.collection.objects.link(gd)
for nm,col in (('logbark',(.16,.12,.09,1)),('grass',(.12,.16,.08,1))):
    mt=bpy.data.materials.new(nm); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value=col; b.inputs['Roughness'].default_value=1
    if nm=='grass': gd.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_dead.blend'); print('SAVED')
