# Lake shore export: bake albedo (no baked haze; the game supplies fog) into one 4096 image, export public/models/lake/lake.glb
import bpy, os
OUT=os.path.dirname(os.path.abspath(__file__)); DEST=OUT+'/../../public/models/lake'; os.makedirs(DEST,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_lake.blend'); sc=bpy.context.scene
for o in list(bpy.data.objects):
    if o.type in ('LIGHT','CAMERA'): bpy.data.objects.remove(o)
for nm in [o.name for o in bpy.data.objects if False]:
    o=bpy.data.objects.get(nm)
    if o is None: continue
    for c in list(o.children_recursive): bpy.data.objects.remove(c)
    bpy.data.objects.remove(o)
for nm in [o.name for o in bpy.data.objects if o.type=='ARMATURE']: bpy.data.objects.remove(bpy.data.objects[nm])
for m in bpy.data.materials:
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type=='MAP_RANGE' and any(l.from_node.type=='CAMERA' for i in n.inputs for l in i.links): n.inputs[4].default_value=0   # haze off
bpy.data.objects.remove(bpy.data.objects['halo'])
static=[o for o in bpy.data.objects if o.type=='MESH' and o.name not in ('water','moon')]
bpy.ops.object.select_all(action='DESELECT')
for o in static: o.select_set(True)
bpy.context.view_layer.objects.active=static[0]; bpy.ops.object.join(); env=bpy.context.view_layer.objects.active; env.name='lake'
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'
im=bpy.data.images.new('bake',4096,4096)
for m in env.data.materials:
    nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.nodes.active=t
bpy.ops.object.select_all(action='DESELECT'); env.select_set(True); bpy.context.view_layer.objects.active=env
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},margin=6)
m=bpy.data.materials.new('lake'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im
nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
env.data.materials.clear(); env.data.materials.append(m)
bpy.ops.export_scene.gltf(filepath=DEST+'/lake.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False,export_image_format='JPEG',export_jpeg_quality=88)
print('EXPORTED',len(env.data.polygons))
