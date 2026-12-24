import bpy, math, os, numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__)); TAG=os.environ.get('TAG','c1'); PRE=os.environ.get('PRE','s1')
def load(p):
    im=bpy.data.images.load(p); return np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]
rs=np.random.RandomState(3); tiles=[]
for name in ('entrance','cave','deeper','exit'):
    bpy.ops.wm.open_mainfile(filepath=OUT+f'/{PRE}_{name}.blend'); sc=bpy.context.scene
    try: sc.render.engine='BLENDER_EEVEE'
    except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.09,0.10,0.12,1); sc.world=w
    kind,loc,e_=sc['lk'],tuple(sc['ll']),float(sc['le'])
    d=bpy.data.lights.new('L',kind.upper()); d.energy=e_
    if kind=='sun': d.angle=.3
    else: d.shadow_soft_size=.6
    o=bpy.data.objects.new('L',d); bpy.context.collection.objects.link(o); o.location=loc
    if kind=='sun': o.rotation_euler=(math.radians(50),0,math.radians(20))
    sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
    a=np.clip(load(OUT+'/raw.png'),0,1); a=np.kron(a,np.ones((2,2,1)))
    pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
    y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); tiles.append(np.clip(a+rs.normal(0,.01,a.shape),0,1))
al=np.concatenate([np.concatenate(tiles[:2],1),np.concatenate(tiles[2:],1)],0); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=f'{OUT}/{TAG}_views.png'; im.file_format='PNG'; im.save()
