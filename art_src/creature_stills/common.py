# Shared helpers for the creature review stills. Imports public/models/creature/creature.glb, renders with Eevee at 960x540.
import bpy, math, os, sys
from mathutils import Vector, Euler
HERE=os.path.dirname(os.path.abspath(__file__)); GLB=HERE+'/../../public/models/creature/creature.glb'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLB)
    for o in list(bpy.data.objects):
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
    rig=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; return rig
def pose(rig,spec):
    """spec: {bone:(rx,ry,rz degrees)} local euler on pose bones"""
    for n,r in spec.items():
        pb=rig.pose.bones[n]; pb.rotation_mode='XYZ'; pb.rotation_euler=Euler([math.radians(a) for a in r],'XYZ')
    bpy.context.view_layer.update()
def scene(res=(960,540),bg=(0.01,0.012,0.02),eevee=True):
    sc=bpy.context.scene
    try: sc.render.engine='BLENDER_EEVEE'
    except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_x,sc.render.resolution_y=res; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*bg,1); sc.world=w; return sc
def light(kind,loc,e,col,tgt=(0,0,0),size=None):
    d=bpy.data.lights.new(kind,kind); d.energy=e; d.color=col
    if kind=='SPOT': d.spot_size=math.radians(size or 60); d.spot_blend=.8
    if kind=='SUN': d.angle=.2
    o=bpy.data.objects.new(kind,d); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def camera(loc,tgt,lens=50):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o; return o
def black_mats():
    for m in bpy.data.materials:
        if m.use_nodes:
            for n in list(m.node_tree.nodes):
                if n.type=='BSDF_PRINCIPLED': n.inputs['Base Color'].default_value=(0.004,0.004,0.006,1); n.inputs['Roughness'].default_value=1
            for l in list(m.node_tree.links):
                if l.to_node.type=='BSDF_PRINCIPLED' and l.to_socket.name=='Base Color': m.node_tree.links.remove(l)
def plane(size,z,col,rough=1,loc=(0,0)):
    bpy.ops.mesh.primitive_plane_add(size=size,location=(loc[0],loc[1],z)); p=bpy.context.object
    m=bpy.data.materials.new('p'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; p.data.materials.append(m); return p
def fog(sc,density=.08,col=(.08,.1,.14)):
    w=sc.world; nt=w.node_tree; vs=nt.nodes.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value=density; vs.inputs['Color'].default_value=(*col,1)
    nt.links.new(vs.outputs[0],nt.nodes['World Output'].inputs['Volume'])
def render(path):
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
