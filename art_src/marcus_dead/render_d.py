import bpy, math, os, numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__)); BL=os.environ.get('BLEND','s1_dead.blend'); TAG=os.environ.get('TAG','d1')
def load(p):
    im=bpy.data.images.load(p); return np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]
rs=np.random.RandomState(3); outs=[]
for n,loc,rot,sc_ in (('top',(0,.1,5),(0,0,0),3.3),('side',(0,-6,.35),(math.pi/2,0,0),2.2),('oblique',(-3.2,-3.6,2.6),None,3.3)):
    bpy.ops.wm.open_mainfile(filepath=OUT+'/'+BL); sc=bpy.context.scene
    try: sc.render.engine='BLENDER_EEVEE'
    except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_x=384; sc.render.resolution_y=288; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.02,0.022,0.03,1); sc.world=w
    for kind,l,e_,c in (('SUN',(-3,-2.2,4),4.6,(1,.93,.82)),('SUN',(2.5,1,1),.25,(.4,.5,.9))):
        d=bpy.data.lights.new(kind,kind); d.energy=e_; d.color=c; d.angle=.3
        o=bpy.data.objects.new(kind,d); bpy.context.collection.objects.link(o); o.location=l; o.rotation_euler=(Vector((0,0,0))-Vector(l)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=sc_; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
    co.location=loc
    if rot is None: co.rotation_euler=(Vector((0,0,.2))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    else: co.rotation_euler=rot
    sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
    a=np.clip(load(OUT+'/raw.png'),0,1); a=np.kron(a,np.ones((2,2,1)))
    pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
    y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); outs.append(np.clip(a+rs.normal(0,.01,a.shape),0,1))
al=np.concatenate(outs,1); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=f'{OUT}/{TAG}_views.png'; im.file_format='PNG'; im.save()
