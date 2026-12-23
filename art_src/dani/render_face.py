# Head close-ups of Dani: neutral and terrified, front + three-quarter, same look as the other renders.
import bpy, math, os, numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__)); TAG=os.environ.get('TAG','f')
def load(p):
    im=bpy.data.images.load(p); return np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]
rs=np.random.RandomState(3); outs=[]
for BL in ('s2_dani.blend','s2_dani_terrified.blend'):
    for n,deg in (('front',0),('threequarter',35)):
        bpy.ops.wm.open_mainfile(filepath=OUT+'/'+BL); sc=bpy.context.scene
        try: sc.render.engine='BLENDER_EEVEE'
        except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
        sc.render.resolution_x=256; sc.render.resolution_y=256; sc.view_settings.view_transform='Standard'
        w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.02,0.022,0.03,1); sc.world=w
        for kind,loc,e,c in (('SUN',(-3,-2.2,2.0),4.6,(1,.93,.82)),('SUN',(2.5,1,1),.25,(.4,.5,.9))):
            d=bpy.data.lights.new(kind,kind); d.energy=e; d.color=c; d.angle=.3
            o=bpy.data.objects.new(kind,d); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector((0,0,1.5))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
        cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=.50; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
        co.location=(0,-6,1.56); co.rotation_euler=(math.pi/2,0,0)
        root=bpy.data.objects.new('root',None); bpy.context.collection.objects.link(root); root.location=(0,.012,0)
        for o in bpy.data.objects:
            if o.type=='MESH': o.parent=root
        root.rotation_euler=(0,0,math.radians(deg)); sc.render.filepath=f'{OUT}/raw.png'; bpy.ops.render.render(write_still=True)
        a=np.clip(load(f'{OUT}/raw.png'),0,1); a=np.kron(a,np.ones((2,2,1)))
        pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
        y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); outs.append(np.clip(a+rs.normal(0,.01,a.shape),0,1))
al=np.concatenate(outs,1); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=f'{OUT}/{TAG}_faces.png'; im.file_format='PNG'; im.save()
