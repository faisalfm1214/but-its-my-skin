# Step A: import the Quaternius (CC0) male base, drop extras, decimate with the head and hands protected.
import bpy, math, os
OUT=os.path.dirname(os.path.abspath(__file__))
SRC="/Users/faisalmohammed/Downloads/Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
for n in ('Icosphere','Eyebrows','Eyes'):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n],do_unlink=True)
body=bpy.data.objects['SuperHero_Male']; arm=bpy.data.objects['Armature']
print('verts',len(body.data.vertices))
# split at the neck: the head gets its own, much higher decimate ratio so the face keeps its shape
import bmesh
bm=bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=0.0005,plane_co=(0,0,1.50),plane_no=(0,0,1))
bm.faces.ensure_lookup_table()
for f in bm.faces: f.tag = f.calc_center_median().z>1.50
def piece(name,keep_head):
    b=bm.copy(); b.faces.ensure_lookup_table()
    bmesh.ops.delete(b,geom=[f for f in b.faces if f.tag!=keep_head],context='FACES')
    m=bpy.data.meshes.new(name); b.to_mesh(m); b.free()
    for mat in body.data.materials: m.materials.append(mat)
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    for g in body.vertex_groups: o.vertex_groups.new(name=g.name)
    return o
# copy weights via data transfer is overkill: rebuild pieces from the bmesh directly keeps deform layer, so rebuild groups by name order
hp=piece('head_p',True); bp=piece('body_p',False)
def decimate(o,ratio):
    dm=o.modifiers.new('dec','DECIMATE'); dm.decimate_type='COLLAPSE'; dm.ratio=ratio; dm.use_collapse_triangulate=True
    dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev)
    old=o.data; o.data=me; o.modifiers.remove(dm); bpy.data.meshes.remove(old)
print('PIECES',sum(len(p.vertices)-2 for p in hp.data.polygons),sum(len(p.vertices)-2 for p in bp.data.polygons))
decimate(hp,float(os.environ.get('HR','0.5'))); decimate(bp,float(os.environ.get('BR','0.12')))
bpy.data.objects.remove(body,do_unlink=True)
for o in (hp,bp): o.parent=arm
for o in bpy.data.objects: o.select_set(False)
hp.select_set(True); bp.select_set(True); bpy.context.view_layer.objects.active=bp
bpy.ops.object.join(); body=bpy.context.active_object; body.name='SuperHero_Male'
bm2=bmesh.new(); bm2.from_mesh(body.data); bmesh.ops.remove_doubles(bm2,verts=bm2.verts[:],dist=0.006); bm2.to_mesh(body.data); bm2.free()
for m in list(body.modifiers): body.modifiers.remove(m)
am=body.modifiers.new('Armature','ARMATURE'); am.object=arm
tris=sum(len(p.vertices)-2 for p in body.data.polygons)
zs=[v.co.z for v in body.data.vertices]
print('TRIS',tris,'height',round(max(zs)-min(zs),3),'groups',len(body.vertex_groups),'mods',[m.type for m in body.modifiers])
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/a_base.blend')
