# Cave environments, export: bake the procedural albedo of the static rock/ground/trees into one image per scene, export .glb
import bpy, os, sys
OUT=os.path.dirname(os.path.abspath(__file__)); DEST=OUT+'/../../public/models/caves'; os.makedirs(DEST,exist_ok=True)
STATIC=('rockface','passage','tunnel','chamber','side_tunnel','rock','boulder','stalactite','stalagmite','ground','outside','tree','canopy')
def is_static(n): return any(n.startswith(p) for p in STATIC)
for name in ('entrance','cave','deeper','exit'):
    bpy.ops.wm.open_mainfile(filepath=OUT+f'/s2_{name}.blend'); sc=bpy.context.scene
    bpy.ops.object.select_all(action='DESELECT')
    keep=[]
    for o in list(bpy.data.objects):
        if o.type=='MESH' and (o.name.startswith('shaft') or o.name.startswith('streak')): bpy.data.objects.remove(o); continue
        if o.type in ('LIGHT','CAMERA'): bpy.data.objects.remove(o); continue
        if o.type=='MESH' and is_static(o.name): keep.append(o)
        elif o.type=='MESH' and (o.name.startswith(('blood','drip','trail','leaf','glow','moon','eye'))): pass
        else: bpy.data.objects.remove(o)       # Marcus, his rig and empties
    for o in keep: o.select_set(True)
    bpy.context.view_layer.objects.active=keep[0]; bpy.ops.object.join(); env=bpy.context.view_layer.objects.active; env.name=f'cave_{name}'
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'
    im=bpy.data.images.new('bake',2048,2048)
    for m in env.data.materials:
        nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.nodes.active=t
    bpy.ops.object.select_all(action='DESELECT'); env.select_set(True); bpy.context.view_layer.objects.active=env
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},margin=6)
    im.filepath_raw=f'{DEST}/{name}_tex.png'; im.file_format='PNG'; im.save()
    m=bpy.data.materials.new('cave_'+name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im
    nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
    env.data.materials.clear(); env.data.materials.append(m)
    bpy.ops.export_scene.gltf(filepath=f'{DEST}/{name}.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False)
    print('EXPORTED',name,len(env.data.polygons))
