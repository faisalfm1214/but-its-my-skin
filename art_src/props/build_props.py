# Props: backpack.glb (red-brown pack, ~1 m tall origin at ground) and logs.glb (log_a/log_b/log_c, lengths 2.4/1.8/1.2 m, lying along X). Blender z-up; glTF exporter converts.
import bpy, bmesh, math, os, random
from mathutils import Vector, noise
OUT=os.path.dirname(os.path.abspath(__file__)); DEST=OUT+'/../../public/models/props'; os.makedirs(DEST,exist_ok=True)
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,col,rough=1.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=0; return m
def obj(name,bm,m,loc=(0,0,0),rot=(0,0,0)):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=False
    me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; return o
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def rbox(sx,sy,sz,taper=1.0,bulge=0.0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=1,use_grid_fill=True)
    for v in bm.verts:
        c=v.co.copy(); n=c.normalized(); k=1+bulge*(1-abs(c.z)*1.2)
        v.co=Vector((c.x*sx*k*(1-(c.z+.5)*(1-taper)),c.y*sy*k,c.z*sz))
        v.co+=n*0
    return bm
def build_backpack():
    clear(); body=mat('pk_body',(.20,.06,.045)); dark=mat('pk_dark',(.035,.035,.04)); strap=mat('pk_strap',(.05,.05,.05)); buckle=mat('pk_buckle',(.28,.27,.24))
    parts=[]
    # main body, lying slightly back: 0.34 wide, 0.2 deep, 0.52 tall, bulged belly
    parts.append(obj('main',rbox(.34,.20,.5,.85,.25),body,(0,0,.30)))
    # top flap
    parts.append(obj('flap',rbox(.33,.22,.1,.9,.1),body,(0,.01,.58)))
    # front pocket
    parts.append(obj('pocket',rbox(.26,.08,.22,.9,.2),dark,(0,-.13,.2)))
    # side pockets
    for s in (-1,1): parts.append(obj(f'side{s}',rbox(.07,.12,.24,1,.2),dark,(s*.2,0,.2)))
    # straps (back side)
    for s in (-1,1): parts.append(obj(f'strap{s}',rbox(.05,.03,.4,1),strap,(s*.1,.115,.32)))
    # buckle strap on front
    parts.append(obj('belt',rbox(.04,.03,.2,1),strap,(0,-.18,.42)))
    parts.append(obj('buckle',rbox(.05,.02,.04,1),buckle,(0,-.2,.34)))
    for o in parts: bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name='backpack'; o.data.name='backpack'
    o.rotation_euler=(0,0,0); bpy.ops.object.transform_apply(rotation=True)
    t=tris(o); bpy.ops.export_scene.gltf(filepath=DEST+'/backpack.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False)
    print('BACKPACK tris',t)
def log(name,L,r,seed,m_bark,m_cut):
    bm=bmesh.new(); seg=10
    bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=seg,radius1=r,radius2=r*.93,depth=L)
    bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>L*.5],cuts=3)
    for v in bm.verts:
        a=math.atan2(v.co.y,v.co.x); f=1+.1*noise.noise(Vector((math.cos(a)*2+seed,math.sin(a)*2,v.co.z*1.3)))
        v.co.x*=f; v.co.y*=f
    for f in bm.faces:
        if abs(f.normal.z)>.9: f.material_index=1
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=False
    me.materials.append(m_bark); me.materials.append(m_cut)
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler=(0,math.pi/2,0); o.location=(0,0,r*.9); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=False,rotation=True)
    return o
def build_logs():
    clear(); bark=mat('bark',(.11,.075,.05)); cut=mat('cut',(.30,.22,.14))
    os_=[log('log_a',2.4,.22,1,bark,cut),log('log_b',1.8,.17,5,bark,cut),log('log_c',1.2,.14,9,bark,cut)]
    os_[1].location.y=1.0; os_[2].location.y=2.0
    # knot stubs on log_a
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=True,segments=5,radius1=.05,radius2=.03,depth=.14)
    k=obj('stub',bm,bark,(.5,0,.28),(0,.5,0)); k.select_set(True)
    ts=[tris(o) for o in os_]
    for o in os_: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=DEST+'/logs.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False)
    print('LOGS tris',ts,tris(k))
build_backpack(); build_logs()
