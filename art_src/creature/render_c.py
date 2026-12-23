# Shared renderer: low-res, matte, one strong front-side light on a dark background, linear filtering, faint scanlines + grain.
import bpy, math, os, sys, numpy as np
OUT=os.path.dirname(os.path.abspath(__file__)); BL=os.environ.get('BLEND','s1_creature.blend'); TAG=os.environ.get('TAG','c1')
bpy.ops.wm.open_mainfile(filepath=OUT+'/'+BL); sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=256; sc.render.resolution_y=384; sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.006,0.007,0.012,1); sc.world=w
def light(kind,loc,e,c,tgt=(0,0,1.0)):
    d=bpy.data.lights.new(kind,kind); d.energy=e; d.color=c
    if kind=='SUN': d.angle=.3
    try: d.use_contact_shadow=False
    except Exception: pass
    if kind=='SPOT': d.spot_size=math.radians(70); d.spot_blend=.8
    o=bpy.data.objects.new(kind,d); bpy.context.collection.objects.link(o); o.location=loc
    from mathutils import Vector
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
light('SUN',(-3,-2.2,2.4),4.6,(1.0,.93,.82)); light('SUN',(2.5,1,1),.12,(.4,.5,.9))
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2.5; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
co.location=(0,-6,1.05); co.rotation_euler=(math.pi/2,0,0)
objs=[o for o in bpy.data.objects if o.type=='MESH']
root=bpy.data.objects.new('root',None); bpy.context.collection.objects.link(root)
for o in objs: o.parent=root
rs=np.random.RandomState(3)
def load(p):
    im=bpy.data.images.load(p); return np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]
outs=[]
for n,deg in (('front',0),('side',90),('threequarter',38)):
    root.rotation_euler=(0,0,math.radians(deg)); sc.render.filepath=f'{OUT}/raw_{n}.png'; bpy.ops.render.render(write_still=True)
    a=np.clip(load(f'{OUT}/raw_{n}.png'),0,1)
    a=np.kron(a,np.ones((2,2,1)))
    # linear smoothing of the upscale (soft low-res look)
    pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
    y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.06*(y%2)); a=np.clip(a+rs.normal(0,.012,a.shape),0,1)
    outs.append(a)
al=np.concatenate(outs,1); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=f'{OUT}/{TAG}_views.png'; im.file_format='PNG'; im.save()
