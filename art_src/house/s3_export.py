# Living room export: bake albedo of the static room into one 4096 image; glowing parts stay separate so the game can light and flicker them.
import bpy, os
OUT=os.path.dirname(os.path.abspath(__file__)); DEST=OUT+'/../../public/models/house'; os.makedirs(DEST,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_house.blend'); sc=bpy.context.scene
for o in list(bpy.data.objects):
    if o.type in ('LIGHT','CAMERA'): bpy.data.objects.remove(o)
for nm in [o.name for o in bpy.data.objects if o.type=='EMPTY' and o.name.startswith('prop')]:
    o=bpy.data.objects.get(nm)
    if o is None: continue
    for c in list(o.children_recursive): bpy.data.objects.remove(c)
    bpy.data.objects.remove(o)
GLOW=('bulb','stringlight','lamp_shade','flr_lamp_shade','flame','win_glass','wmoon','wdot')
glow=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith(GLOW)]
static=[o for o in bpy.data.objects if o.type=='MESH' and o not in glow]
# make coordinate-dependent materials survive joining: a 'proc' UV for the rug and paintings, a per-object random colour for the books
for o in static:
    if o.name in ('rug','frame0','frame1'):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.cube_project(cube_size=1.0,scale_to_bounds=True); bpy.ops.object.mode_set(mode='OBJECT')
        o.data.uv_layers.active.name='proc'
        nt=o.data.materials[0].node_tree; uv=nt.nodes.new('ShaderNodeUVMap'); uv.uv_map='proc'
        sp=[n for n in nt.nodes if n.type=='SEPXYZ'][0]
        for l in list(sp.inputs[0].links): nt.links.remove(l)
        nt.links.new(uv.outputs[0],sp.inputs[0])
        if o.name!='rug':
            for n in nt.nodes:
                if n.type=='VALTORGB':
                    for l in list(n.inputs[0].links): nt.links.remove(l)
                    nt.links.new(sp.outputs['Y'],n.inputs[0])
    if o.name.startswith('book'):
        a=o.data.color_attributes.new('rnd','FLOAT_COLOR','POINT'); v=hash(o.name)%1000/1000.0
        for d in a.data: d.color=(v,v,v,1)
bm_=bpy.data.materials['books']; nt=bm_.node_tree; at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='rnd'
rp=[n for n in nt.nodes if n.type=='VALTORGB'][0]
for l in list(rp.inputs[0].links): nt.links.remove(l)
nt.links.new(at.outputs['Fac'],rp.inputs[0])
bpy.ops.object.select_all(action='DESELECT')
for o in static: o.select_set(True)
bpy.context.view_layer.objects.active=static[0]; bpy.ops.object.join(); env=bpy.context.view_layer.objects.active; env.name='house'
env.data.uv_layers.new(name='atlas'); env.data.uv_layers.active=env.data.uv_layers['atlas']
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'
im=bpy.data.images.new('bake',4096,4096)
for m in env.data.materials:
    if not m or not m.use_nodes: continue
    t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.nodes.active=t
bpy.ops.object.select_all(action='DESELECT'); env.select_set(True); bpy.context.view_layer.objects.active=env
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},margin=6)
m=bpy.data.materials.new('house'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; uvn=nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map='atlas'
nt.links.new(uvn.outputs[0],t.inputs[0]); nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
env.data.materials.clear(); env.data.materials.append(m)
bpy.ops.export_scene.gltf(filepath=DEST+'/house.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False,export_image_format='JPEG',export_jpeg_quality=90)
print('EXPORTED',len(env.data.polygons),len(glow))
