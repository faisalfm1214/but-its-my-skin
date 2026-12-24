# The car interior, seen from the middle of the back seat. Blender coords: x right, y forward (three -z), z up.
# Game camera (three) pos [0,1.25,.8] look [0,1.12,-9] fov 72  ->  Blender (0,-.8,1.25) looking +Y.
import bpy, bmesh, math, os, sys, random
OUT=os.path.dirname(os.path.abspath(__file__)); DEST=OUT+'/../../public/models/car'; os.makedirs(DEST,exist_ok=True)
MODE=sys.argv[-1] if sys.argv[-1] in ('render','export') else 'render'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
R=random.Random(3)
def mat(name,col,rough=.8,noise=0.0,scale=40,col2=None,stripe=0.0,emit=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if emit is not None:
        b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=2.0; b.inputs['Base Color'].default_value=(*emit,1); return m
    c2=col2 or tuple(max(0,v*.55) for v in col)
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,scale,scale)
    ns=nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.0; ns.inputs['Detail'].default_value=8; ns.inputs['Roughness'].default_value=.7
    nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],ns.inputs['Vector'])
    ramp=nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color=(*c2,1); ramp.color_ramp.elements[1].color=(*col,1)
    ramp.color_ramp.elements[0].position=.35; ramp.color_ramp.elements[1].position=.7
    nt.links.new(ns.outputs['Fac'],ramp.inputs[0])
    if stripe>0:   # woven fabric lines
        sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs[0],sp.inputs[0])
        wv=nt.nodes.new('ShaderNodeTexWave'); wv.wave_type='BANDS'; wv.inputs['Scale'].default_value=scale*.5; wv.inputs['Distortion'].default_value=0
        nt.links.new(tc.outputs['Object'],wv.inputs['Vector'])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[0].default_value=stripe
        nt.links.new(ramp.outputs[0],mx.inputs[6]); dk=nt.nodes.new('ShaderNodeRGB'); dk.outputs[0].default_value=(*c2,1)
        nt.links.new(dk.outputs[0],mx.inputs[7]); nt.links.new(wv.outputs['Fac'],mx.inputs[0])
        nt.links.new(mx.outputs[2],b.inputs['Base Color'])
    else: nt.links.new(ramp.outputs[0],b.inputs['Base Color'])
    return m
M={}
M['fabric']=mat('fabric',(.20,.23,.31),.95,scale=60,stripe=.25)
M['fabric_dk']=mat('fabric_dk',(.13,.15,.20),.95,scale=60,stripe=.2)
M['plastic']=mat('plastic',(.085,.09,.10),.5,scale=90)
M['plastic_lt']=mat('plastic_lt',(.20,.21,.23),.5,scale=50)
M['liner']=mat('liner',(.52,.52,.50),.95,scale=70)
M['floor']=mat('floor',(.07,.07,.075),1.0,scale=120)
M['door']=mat('door',(.11,.115,.13),.6,scale=40)
M['trim']=mat('trim',(.06,.065,.07),.4,scale=30)
M['steel']=mat('steel',(.45,.46,.5),.3,scale=30)
M['leather']=mat('leather',(.05,.05,.055),.55,scale=130)
M['green']=mat('green',(.12,.45,.2),.9,scale=10)
M['strap']=mat('strap',(.03,.03,.035),.9,scale=10)
M['mirror']=mat('mirror',(.005,.005,.006),.2,scale=10)
M['cup']=mat('cup',(.55,.12,.1),.5,scale=10)
M['paper']=mat('paper',(.55,.5,.38),.9,scale=30)
M['bag']=mat('bag',(.28,.2,.12),.9,scale=40)
M['dash_glow']=mat('dash_glow',(0,0,0),emit=(.18,.7,.45)); M['blue']=mat('blue',(0,0,0),emit=(.2,.5,1.0)); M['amber']=mat('amber',(0,0,0),emit=(1.0,.5,.1))
M['dome']=mat('dome',(0,0,0),emit=(.9,.86,.7)); M['glass']=mat('glass',(.03,.04,.06),.1,scale=10)
def newobj(name,bm,mt):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    me.materials.append(M[mt])
    for p in me.polygons: p.use_smooth=False
    return o
def box(name,x,y,z,sx,sy,sz,mt='plastic',rx=0,ry=0,rz=0,bev=.0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co.x*=sx; v.co.y*=sy; v.co.z*=sz
    if bev>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES')
    o=newobj(name,bm,mt); o.location=(x,y,z); o.rotation_euler=(rx,ry,rz); return o
def cyl(name,x,y,z,r,h,mt='plastic',seg=12,r2=None,rx=0,ry=0,rz=0):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    o=newobj(name,bm,mt); o.location=(x,y,z); o.rotation_euler=(rx,ry,rz); return o
def torus(name,x,y,z,R_,r,mt,rx=0,ry=0,rz=0):
    bm=bmesh.new()
    for i in range(16):
        a=i/16*math.tau; a2=(i+1)/16*math.tau
    # build with the operator for simplicity
    bpy.ops.mesh.primitive_torus_add(major_radius=R_,minor_radius=r,major_segments=20,minor_segments=8,location=(x,y,z),rotation=(rx,ry,rz))
    o=bpy.context.active_object; o.name=name; o.data.materials.append(M[mt]); bm.free(); return o
def ball(name,x,y,z,r,mt,sx=1,sy=1,sz=1):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=r)
    for v in bm.verts: v.co.x*=sx; v.co.y*=sy; v.co.z*=sz
    o=newobj(name,bm,mt); o.location=(x,y,z); return o
# ---------------- shell: floor, doors, pillars, roof
box('floor',0,.0,.30,1.8,3.4,.08,'floor')
box('tunnel',0,-.1,.40,.34,2.8,.18,'floor',bev=.04)
for s,sn in ((-1,'L'),(1,'R')):
    x=s*.9
    box(f'door_{sn}',x,-.05,.80,.07,3.1,.9,'door',bev=.02)                       # lower door panel
    box(f'armrest_{sn}',x-s*.07,.15,.98,.1,1.0,.08,'plastic_lt',bev=.03)
    box(f'door_pocket_{sn}',x-s*.05,-.95,.6,.05,.6,.18,'trim')
    box(f'speaker_{sn}',x-s*.045,-.3,.6,.03,.22,.22,'trim')
    box(f'handle_{sn}',x-s*.06,.7,1.0,.04,.34,.05,'steel',bev=.01)
    box(f'sill_{sn}',x,-.05,1.27,.1,3.1,.06,'trim')                                # window sill
    box(f'roof_rail_{sn}',x,-.05,1.82,.12,3.1,.1,'trim')
    box(f'a_pillar_{sn}',x-s*.02,-1.45,1.55,.1,.16,1.15,'trim',rx=.0,ry=0)
    box(f'b_pillar_{sn}',x,.05,1.55,.12,.22,.62,'trim')
    box(f'c_pillar_{sn}',x,1.5,1.55,.12,.3,.62,'trim')
    box(f'visor_{sn}',s*.45,-1.2,1.78,.55,.34,.04,'liner',bev=.01)
    box(f'grab_{sn}',x-s*.06,.1,1.7,.04,.28,.04,'plastic_lt')
box('roof',0,-.05,1.87,1.86,3.1,.06,'liner',bev=.02)
box('dome',0,-.35,1.835,.3,.2,.03,'dome',bev=.01)
box('roof_console',0,-1.2,1.82,.4,.25,.06,'plastic')
box('windshield_top',0,-1.62,1.78,1.8,.1,.1,'trim')
box('rear_window_frame',0,1.7,1.45,1.8,.06,.62,'trim')
# ---------------- dash
box('dash_base',0,-1.3,.80,1.82,.62,.34,'plastic',bev=.05)
box('dash_top',0,-1.36,1.00,1.8,.5,.08,'plastic',rx=-.08,bev=.03)
box('dash_pad',0,-1.1,.97,1.7,.2,.06,'plastic_lt',bev=.02)
box('vent_l',-.18,-1.04,.96,.22,.02,.06,'trim'); box('vent_r',.85-.5,-1.04,.96,.22,.02,.06,'trim'); box('vent_c',.0,-1.04,.96,.22,.02,.06,'trim')
box('cluster_hood',-.5,-1.1,1.06,.46,.16,.18,'trim',bev=.03)
box('cluster',-.5,-1.02,1.03,.34,.02,.1,'dash_glow'); box('cluster_dial1',-.58,-1.0,1.03,.07,.01,.07,'amber'); box('cluster_dial2',-.42,-1.0,1.03,.07,.01,.07,'blue')
box('screen_frame',.0,-1.0,.92,.4,.05,.24,'trim',bev=.02); box('screen',.0,-.975,.92,.34,.01,.18,'dash_glow')
box('hvac',.0,-1.0,.78,.4,.05,.16,'plastic_lt',bev=.02)
for k in range(3): cyl(f'knob{k}',-.13+k*.13,-.96,.78,.028,.04,'steel',rx=math.pi/2)
box('radio_blue',.0,-.97,.86,.05,.01,.025,'blue'); box('led_amber',.7,-.99,.84,.03,.01,.03,'amber'); box('led_blue',-.7,-.99,.84,.03,.01,.03,'blue')
box('glovebox',.5,-1.0,.75,.5,.03,.22,'plastic_lt',bev=.01)
# steering wheel and column (driver on the left)
torus('wheel',-.5,-.88,.98,.19,.022,'leather',rx=math.radians(65))
cyl('hub',-.5,-.88,.98,.05,.05,'plastic',rx=math.radians(65)); box('spoke_a',-.5,-.88,.98,.36,.02,.03,'leather',rx=math.radians(65)); box('spoke_b',-.5,-.88,.91,.03,.02,.14,'leather',rx=math.radians(65))
cyl('column',-.5,-1.0,.88,.04,.3,'trim',rx=math.radians(65)); box('stalk',-.68,-.95,.96,.14,.025,.025,'trim')
# centre console: shifter, cupholders
box('console',0,-.45,.55,.30,1.3,.22,'plastic',bev=.04); box('console_top',0,-.45,.67,.28,1.1,.03,'plastic',bev=.01)
cyl('shift_base',0,-.8,.7,.05,.03,'trim'); cyl('shift',0,-.8,.78,.015,.14,'steel'); ball('shift_knob',0,-.8,.86,.03,'leather')
box('cup_hole_a',0,-.32,.685,.09,.09,.01,'trim'); box('cup_hole_b',0,-.14,.685,.09,.09,.01,'trim')
box('handbrake',.0,-.0,.7,.04,.28,.05,'trim',rx=.15)
# ---------------- front seats (the ones Marcus and Dani sit in; their backs face the camera)
for s,sn in ((-1,'L'),(1,'R')):
    x=s*.5
    box(f'seat_base_{sn}',x,-.75,.55,.5,.62,.14,'fabric',bev=.04)
    box(f'seat_back_{sn}',x,-.42,.95,.5,.14,.66,'fabric',rx=.0,bev=.05)
    box(f'seat_stitch_{sn}',x,-.345,.95,.38,.01,.52,'fabric_dk')
    box(f'headrest_{sn}',x,-.43,1.40,.28,.1,.2,'fabric',bev=.04); cyl(f'post_a_{sn}',x-.07,-.43,1.28,.012,.1,'steel',8); cyl(f'post_b_{sn}',x+.07,-.43,1.28,.012,.1,'steel',8)
    box(f'seat_rail_{sn}',x,-.75,.36,.4,.5,.04,'trim')
    box(f'belt_{sn}',x+s*.12,-.34,1.04,.045,.01,.78,'strap',ry=-s*.25)       # the belt across the seat back (stays in view)
    box(f'buckle_{sn}',x-s*.2,-.55,.62,.05,.1,.04,'steel')
# ---------------- rear bench (behind the camera, only its edge ever shows)
box('bench_base',0,.95,.52,1.7,.7,.16,'fabric',bev=.04); box('bench_back',0,1.35,.95,1.7,.2,.7,'fabric',bev=.05)
for k in (-1,1): box(f'bench_head{k}',k*.55,1.38,1.4,.28,.1,.2,'fabric',bev=.04)
# ---------------- things on the floor and dash: a bag, a cup, trash, a pine air freshener, a phone mount
box('bag',.2,.3,.46,.3,.4,.18,'bag',rz=.2,bev=.05)                    # tote in the footwell between the seats
cyl('cup',-.5,.55,.42,.04,.18,'cup',10)
box('trash',.5,.9,.4,.12,.2,.02,'paper',rz=.5)
cyl('freshener_cord',.3,-1.58,1.74,.004,.1,'strap',4); box('freshener',.3,-1.58,1.62,.08,.01,.14,'green')
box('rearview',0,-1.5,1.63,.5,.04,.14,'mirror',bev=.02); cyl('mirror_arm',0,-1.56,1.72,.015,.1,'trim',6)
# the numbers above were typed in three.js depth (z = -y), so flip the whole car to Blender's forward axis
for o in list(bpy.data.objects):
    o.location.y=-o.location.y; o.rotation_euler.x=-o.rotation_euler.x; o.rotation_euler.z=-o.rotation_euler.z
# ---------------- lighting + camera for the check render
def light(kind,loc,e,col,sz=1.0):
    d=bpy.data.lights.new(kind,kind); d.energy=e; d.color=col
    if kind=='POINT': d.shadow_soft_size=sz
    o=bpy.data.objects.new(kind,d); o.location=loc; sc.collection.objects.link(o); return o
if MODE=='render':
    light('POINT',(0,-.35,1.7),40,(1,.9,.7),.2); light('POINT',(0,-1.0,.9),12,(.3,1,.6),.2); light('POINT',(0,-.5,1.1),60,(.6,.7,1),1.0)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.12,.16,.28,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.2
    cam=bpy.data.cameras.new('cam'); cam.angle=math.radians(72*1.0)   # fov 72 is vertical in three
    cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens=12/math.tan(math.radians(36))
    co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co); co.location=(0,-.8,1.25); co.rotation_euler=(math.radians(90)-math.atan2(1.25-1.12,9.8)*0,0,0); sc.camera=co
    co.rotation_euler=(math.radians(90),0,0)
    sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=960; sc.render.resolution_y=540; sc.render.filepath=OUT+'/car_view.png'
    bpy.ops.render.render(write_still=True)
else:
    objs=[o for o in bpy.data.objects if o.type=='MESH']
    glow=[o for o in objs if M[o.data.materials[0].name].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value>0.5]
    static=[o for o in objs if o not in glow]
    bpy.ops.object.select_all(action='DESELECT')
    for o in static: o.select_set(True)
    bpy.context.view_layer.objects.active=static[0]; bpy.ops.object.join(); env=bpy.context.view_layer.objects.active; env.name='car'
    env.data.uv_layers.new(name='atlas'); env.data.uv_layers.active=env.data.uv_layers['atlas']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
    sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'
    im=bpy.data.images.new('bake',2048,2048)
    for m in env.data.materials:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.nodes.active=t
    bpy.ops.object.select_all(action='DESELECT'); env.select_set(True); bpy.context.view_layer.objects.active=env
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},margin=6)
    m=bpy.data.materials.new('car'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; uvn=nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map='atlas'
    nt.links.new(uvn.outputs[0],t.inputs[0]); nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
    env.data.materials.clear(); env.data.materials.append(m)
    bpy.ops.export_scene.gltf(filepath=DEST+'/car.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False,export_image_format='JPEG',export_jpeg_quality=90)
    print('EXPORTED',len(env.data.polygons),len(glow))
