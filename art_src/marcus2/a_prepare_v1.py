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
# protect head, neck, hands: weight 1 there, 0 elsewhere
keep=body.vertex_groups.new(name='KEEP')
names={g.index:g.name for g in body.vertex_groups}
for v in body.data.vertices:
    w=0.0
    for g in v.groups:
        n=names[g.group].lower()
        if n in('head','neck_01') or n.startswith(('hand','index','middle','ring','pinky','thumb')): w+=g.weight
    if w>0: keep.add([v.index],min(1.0,w),'REPLACE')
for m in list(body.modifiers):
    body.modifiers.remove(m)
dm=body.modifiers.new('dec','DECIMATE'); dm.decimate_type='COLLAPSE'; dm.ratio=float(os.environ.get('RATIO','0.08'));  dm.use_collapse_triangulate=True
bpy.context.view_layer.objects.active=body
for o in bpy.data.objects: o.select_set(False)
body.select_set(True)
# apply on the evaluated mesh without breaking the armature link
dg=bpy.context.evaluated_depsgraph_get(); ev=body.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev)
old=body.data; body.data=me; bpy.data.meshes.remove(old)
body.modifiers.clear() if False else None
for m in list(body.modifiers):
    if m.type=='DECIMATE': body.modifiers.remove(m)
tris=sum(len(p.vertices)-2 for p in body.data.polygons)
zs=[v.co.z for v in body.data.vertices]
print('TRIS',tris,'height',round(max(zs)-min(zs),3),'groups',len(body.vertex_groups),'mods',[m.type for m in body.modifiers])
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/a_base.blend')
