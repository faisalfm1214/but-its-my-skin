# The player's bedroom (scene 'house'). Blender x right, y = -three z, z up. Game camera (three) pos [0,1.6,2.2] look [0,.55,-1.4] fov 55.
# Static room is baked to one atlas; each packable item stays a separate object named pack_<id> so the game can hide it.
import os, math
HERE=os.path.dirname(os.path.abspath(__file__))
exec(open(HERE+'/../car/build_car.py').read().split('# ---------------- shell')[0].replace("OUT=os.path.dirname(os.path.abspath(__file__)); DEST=OUT+'/../../public/models/car'","OUT=HERE; DEST=OUT+'/../../public/models/bedroom'"))
def flat(name,col,emit=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=1
    if emit: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=1.0
    M[name]=m
M['wall']=mat('wall',(.16,.17,.25),.95,scale=14); M['boards']=mat('boards',(.16,.085,.045),.8,scale=5,stripe=.5); M['wood']=mat('wood',(.20,.10,.045),.7,scale=9,stripe=.3)
M['door']=mat('door2',(.13,.07,.035),.7,scale=6); M['blanket']=mat('blanket',(.24,.045,.06),.95,scale=22,stripe=.2); M['sheet']=mat('sheet',(.42,.42,.46),.95,scale=30)
M['curtain']=mat('curtain',(.20,.03,.05),.95,scale=30,stripe=.3); M['rugm']=mat('rugm',(.05,.11,.13),1.0,scale=50); M['frame']=mat('frame',(.34,.30,.22),.8,scale=30)
M['night']=mat('night',(.035,.05,.12),.5,scale=3); M['pine']=mat('pine',(.008,.018,.02),1.0,scale=30); M['b1']=mat('b1',(.28,.05,.04),.9,scale=20); M['b2']=mat('b2',(.06,.14,.10),.9,scale=20); M['b3']=mat('b3',(.30,.20,.06),.9,scale=20)
flat('lampshade',(.95,.62,.25),True); flat('moon',(.6,.68,.85),True)
def cone(name,x,y,z,r,h,mt,seg=6): return cyl(name,x,y,z+h/2,r,h,mt,seg,0.0)
# ---------------- room
box('floor',0,.6,-.05,6.0,4.6,.1,'boards'); box('wall_back',0,2.85,1.5,6.0,.1,3.0,'wall'); box('wall_l',-2.95,.6,1.5,.1,4.6,3.0,'wall'); box('wall_r',2.95,.6,1.5,.1,4.6,3.0,'wall'); box('ceil',0,.6,3.05,6.0,4.6,.1,'wall')
box('skirt',0,2.78,.07,5.9,.05,.14,'wood')
# bed against the back wall, left
box('bed_frame',-1.85,2.2,.24,2.0,1.15,.22,'wood',bev=.02); box('mattress',-1.85,2.2,.42,1.92,1.08,.18,'sheet',bev=.05); box('cover',-1.62,2.19,.50,1.5,1.13,.09,'blanket',bev=.04)
box('pillow',-2.55,2.35,.57,.42,.6,.14,'sheet',bev=.06); box('headboard',-2.86,2.2,.6,.08,1.2,.9,'wood',bev=.02)
for x in (-2.75,-.95): box(f'leg{x}',x,1.68,.07,.09,.09,.14,'wood')
box('poster_f',-2.0,2.78,1.75,.66,.04,.82,'frame'); box('poster',-2.0,2.755,1.75,.54,.02,.70,'night'); cone('pm',-2.0,2.73,1.5,.2,.36,'pine',3)
# window with curtains
wx=-.15
flat('sky',(.34,.42,.50),True); box('win_back',wx,2.79,1.72,1.1,.02,1.05,'sky')
for k,(dx,h) in enumerate(((-.38,.55),(-.1,.42),(.2,.6),(.42,.38))): cone(f'tree{k}',wx+dx,2.76,1.2,.15,h,'pine')
for dx,w_,dz,h_ in ((0,1.22,2.27,.07),(0,1.34,1.17,.09),(-.58,.07,1.72,1.12),(.58,.07,1.72,1.12),(0,.04,1.72,1.05),(0,1.12,1.76,.04)): box(f'wf{dx}{dz}',wx+dx,2.74,dz,w_,.08,h_,'frame')
box('rod',wx,2.70,2.42,1.95,.04,.04,'trim')
for s in (-1,1):
    for k in range(3): box(f'cur{s}{k}',wx+s*(.68+k*.09),2.70-(k%2)*.04,1.55,.1,.09,1.75,'curtain',bev=.02)
# shelf with books and a small clock
box('shelf',1.2,2.68,1.98,.95,.24,.05,'wood')
for k,(mt,h) in enumerate((('b1',.27),('b2',.23),('b3',.3),('b1',.22),('b2',.28))): box(f'book{k}',.84+k*.085,2.68,2.0+h/2,.07,.17,h,mt)
cyl('clk',1.52,2.68,2.11,.1,.08,'frame',12,rx=math.pi/2); cyl('clk_face',1.52,2.635,2.11,.075,.01,'sheet',12,rx=math.pi/2)
# front door on the right of the back wall
box('door_frame',2.35,2.78,1.08,1.05,.06,2.18,'trim'); box('door_leaf',2.35,2.74,1.05,.9,.06,2.08,'door')
for dz in (.55,1.5): box(f'panel{dz}',2.35,2.70,dz,.62,.02,.7,'wood',bev=.01)
ball('knob',2.02,2.66,1.02,.04,'b3')
# desk and lamp
box('desk_top',1.3,2.35,.74,1.15,.62,.06,'wood',bev=.01)
for x in (.78,1.82):
    for y in (2.1,2.6): box(f'dleg{x}{y}',x,y,.36,.07,.07,.72,'wood')
box('drawer',1.3,2.08,.64,.5,.04,.14,'door'); cyl('lamp_stem',1.68,2.42,.93,.022,.32,'trim',8); cyl('lamp_foot',1.68,2.42,.785,.09,.03,'trim',10); cyl('lampshade',1.68,2.42,1.14,.17,.2,'lampshade',12,.09)
box('rug',.05,1.05,.008,2.3,1.6,.016,'rugm',bev=.006)
# ---------------- backpack, open on the rug
box('pack_body',.05,1.25,.27,.46,.32,.52,'bag',bev=.1); box('pack_flap',.05,1.14,.52,.4,.3,.07,'b3',rx=-.5,bev=.03); box('pack_pocket',.05,1.07,.18,.32,.08,.22,'b3',bev=.03)
for s in (-1,1): box(f'pstrap{s}',.05+s*.14,1.06,.33,.045,.03,.4,'strap')
# ---------------- packable items: flat colours, one object each
flat('steel_i',(.36,.38,.42)); flat('black_i',(.03,.03,.035)); flat('red_i',(.55,.04,.03)); flat('white_i',(.75,.74,.7)); flat('cream_i',(.62,.54,.34)); flat('green_i',(.07,.26,.12))
flat('rope_i',(.55,.36,.14)); flat('blue_i',(.05,.2,.42)); flat('yellow_i',(.7,.45,.05)); flat('teal_i',(.04,.22,.2))
items={}
def item(name,parts):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name='pack_'+name; o.data.name=o.name; items[o.name]=o
# flashlight lying on the desk
item('flashlight',[cyl('f1',.98,2.2,.81,.045,.26,'steel_i',10,ry=math.pi/2),cyl('f2',1.14,2.2,.81,.066,.08,'steel_i',10,ry=math.pi/2),cyl('f3',1.185,2.2,.81,.052,.012,'cream_i',10,ry=math.pi/2),box('f4',.94,2.16,.855,.05,.03,.02,'red_i')])
# map on the bed
item('map',[box('m1',-1.45,1.86,.575,.46,.34,.018,'cream_i',rz=.25),box('m2',-1.49,1.87,.588,.13,.30,.006,'green_i',rz=.25),box('m3',-1.34,1.89,.588,.03,.25,.006,'blue_i',rz=-.2),box('m4',-1.56,1.80,.592,.05,.05,.004,'red_i',rz=.25)])
# first aid kit on the floor by the bed
item('first_aid_kit',[box('a1',-1.12,1.05,.12,.38,.24,.22,'red_i',bev=.03),box('a2',-1.12,.925,.12,.16,.012,.05,'white_i'),box('a3',-1.12,.923,.12,.05,.012,.16,'white_i'),box('a4',-1.12,1.05,.25,.16,.04,.04,'black_i')])
# rope coil on the floor, left of the pack
item('rope',[torus(f'r{k}',-.62,.72,.04+k*.035,.17-k*.012,.028,'rope_i') for k in range(4)])
# water bottle on the desk
item('water_bottle',[cyl('w1',1.42,2.14,.92,.058,.28,'blue_i',12),cyl('w2',1.42,2.14,1.085,.028,.05,'black_i',10),cyl('w3',1.42,2.14,.92,.061,.07,'white_i',12)])
# matches on the floor, right of the pack
item('matches',[box('t1',.66,.82,.04,.2,.13,.06,'yellow_i',rz=-.3,bev=.008),box('t2',.66,.82,.073,.14,.09,.006,'red_i',rz=-.3),cyl('t3',.82,.74,.018,.008,.15,'cream_i',6,ry=math.pi/2,rz=.7),ball('t4',.875,.79,.018,.016,'red_i')])
# sleeping bag rolled on the floor, right
item('sleeping_bag',[cyl('s1',1.25,1.15,.18,.18,.62,'teal_i',14,ry=math.pi/2,rz=.25),torus('s2',1.1,1.112,.18,.183,.016,'black_i',ry=math.pi/2,rz=.25),torus('s3',1.4,1.19,.18,.183,.016,'black_i',ry=math.pi/2,rz=.25)])
def light(kind,loc,e,col,sz=1.0):
    d=bpy.data.lights.new(kind,kind); d.energy=e; d.color=col; d.shadow_soft_size=sz
    o=bpy.data.objects.new(kind,d); o.location=loc; sc.collection.objects.link(o)
if MODE=='render':
    light('POINT',(1.65,2.2,1.2),45,(1,.68,.35),.2); light('POINT',(0,-.3,2.3),90,(.6,.68,1),.8); light('POINT',(-1.6,1.2,2.0),30,(.6,.65,1),.5)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.1,1)
    cam=bpy.data.cameras.new('cam'); cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens=12/math.tan(math.radians(27.5))
    co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co); co.location=(0,-2.2,1.6); co.rotation_euler=(math.radians(90)-math.atan2(1.6-.55,3.6),0,0); sc.camera=co
    sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=960; sc.render.resolution_y=540; sc.render.filepath=OUT+'/bedroom_view.png'
    bpy.ops.render.render(write_still=True)
else:
    keep=set(items.values())
    static=[o for o in bpy.data.objects if o.type=='MESH' and o not in keep and o.name not in ('lampshade','win_back')]
    bpy.ops.object.select_all(action='DESELECT')
    for o in static: o.select_set(True)
    bpy.context.view_layer.objects.active=static[0]; bpy.ops.object.join(); env=bpy.context.view_layer.objects.active; env.name='bedroom'
    env.data.uv_layers.new(name='atlas'); env.data.uv_layers.active=env.data.uv_layers['atlas']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
    sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'
    im=bpy.data.images.new('bake',2048,2048)
    for m in env.data.materials:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.nodes.active=t
    bpy.ops.object.select_all(action='DESELECT'); env.select_set(True); bpy.context.view_layer.objects.active=env
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},margin=6)
    m=bpy.data.materials.new('bedroom'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; uvn=nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map='atlas'
    nt.links.new(uvn.outputs[0],t.inputs[0]); nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
    env.data.materials.clear(); env.data.materials.append(m)
    bpy.ops.export_scene.gltf(filepath=DEST+'/bedroom.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False,export_image_format='JPEG',export_jpeg_quality=90)
    print('EXPORTED',len(env.data.polygons),sorted(items))
