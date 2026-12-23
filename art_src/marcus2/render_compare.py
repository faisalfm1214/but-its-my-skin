import bpy, math, os, sys
import numpy as np
OUT=os.path.dirname(os.path.abspath(__file__)); BLEND=os.environ.get('BLEND','b_dressed.blend'); TAG=os.environ.get('TAG','dressed')
bpy.ops.wm.open_mainfile(filepath=OUT+'/'+BLEND)
sc=bpy.context.scene; arm=bpy.data.objects['Armature']; new=bpy.data.objects['marcus']
if not new.data.materials:
    m=bpy.data.materials.new('pal'); m.use_nodes=True; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images['marcus_palette']; t.interpolation='Closest'
    b=m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
    new.data.materials.append(m)
before=set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath=OUT+'/../marcus/marcus.glb')
old=[o for o in bpy.data.objects if o.name not in before]
pe=bpy.data.objects.new('old_root',None); bpy.context.collection.objects.link(pe); pe.location=(-1.15,0,0)
for o in old:
    if o.parent is None: o.parent=pe
arm.location=(1.15,0,0); arm.rotation_mode='XYZ'
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=640; sc.render.resolution_y=360
sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=-0.4
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.012,0.016,0.03,1); sc.world=w
def light(kind,loc,energy,color,rot=None):
    d=bpy.data.lights.new(kind,kind); d.energy=energy; d.color=color; o=bpy.data.objects.new(kind,d); bpy.context.collection.objects.link(o); o.location=loc
    if rot: o.rotation_euler=rot
light('SUN',(0,0,5),0.9,(0.55,0.65,1.0),(math.radians(50),0,math.radians(-30))); light('POINT',(0,-2.5,1.4),110,(1.0,0.62,0.32)); light('POINT',(0,2.5,1.8),35,(0.45,0.55,0.9))
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=4.4; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
co.location=(0,-6,0.93); co.rotation_euler=(math.pi/2,0,0)
views={'front':0,'side':90,'threequarter':40}
def load(n):
    im=bpy.data.images.load(f'{OUT}/raw_{n}.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4); return a[::-1,:,:3]
bay=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.0-0.5
def post(a):
    h,w_,_=a.shape; d=np.tile(bay,(h//4+1,w_//4+1))[:h,:w_,None]; a=np.clip(a**(1/2.2),0,1); return np.clip(np.floor(a*32+d*0.9+0.5)/32,0,1)
def save(a,path):
    h,w_,_=a.shape; im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([a,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=path; im.file_format='PNG'; im.save()
outs=[]
for n,deg in views.items():
    pe.rotation_euler=(0,0,math.radians(deg)); arm.rotation_euler=(0,0,math.radians(deg))
    sc.render.filepath=f'{OUT}/raw_{n}.png'; bpy.ops.render.render(write_still=True)
    a=np.kron(post(load(n)),np.ones((2,2,1))); save(a,f'{OUT}/cmp_{TAG}_{n}.png'); outs.append(a)
save(np.concatenate(outs,0),f'{OUT}/cmp_{TAG}_all.png')
