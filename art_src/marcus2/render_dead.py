import bpy, math, os, numpy as np
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/d_dead_posed.blend')
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=640; sc.render.resolution_y=360
sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=-0.4
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.012,0.016,0.03,1); sc.world=w
bpy.ops.mesh.primitive_plane_add(size=8,location=(0,0.2,-0.002)); fl=bpy.context.active_object
fm=bpy.data.materials.new('f'); fm.use_nodes=True; fm.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(0.03,0.045,0.03,1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1.0; fl.data.materials.append(fm)
def light(kind,loc,energy,color,rot=None):
    d=bpy.data.lights.new(kind,kind); d.energy=energy; d.color=color; o=bpy.data.objects.new(kind,d); bpy.context.collection.objects.link(o); o.location=loc
    if rot: o.rotation_euler=rot
light('SUN',(0,0,5),0.9,(0.55,0.65,1.0),(math.radians(40),0,math.radians(-30))); light('POINT',(-1.5,-2,1.6),150,(1.0,0.7,0.4)); light('POINT',(1.5,3,2),40,(0.45,0.55,0.9))
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
def setcam(kind,loc,rot,scale=None):
    cam.type=kind
    if scale: cam.ortho_scale=scale
    co.location=loc; co.rotation_euler=rot
views={'top':('ORTHO',(-0.15,0.92,5),(0,0,0),4.4),'side':('ORTHO',(-6,0.92,0.3),(math.pi/2,0,-math.pi/2),4.4),'threequarter':('PERSP',(-2.2,-1.2,1.9),None,None)}
bay=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.0-0.5
def post(a):
    h,w_,_=a.shape; d=np.tile(bay,(h//4+1,w_//4+1))[:h,:w_,None]; a=np.clip(a**(1/2.2),0,1); return np.clip(np.floor(a*32+d*0.9+0.5)/32,0,1)
outs=[]
for n,(k,loc,rot,s) in views.items():
    if rot is None:
        cam.type='PERSP'; cam.lens=35; co.location=loc
        d=Vector=None
        from mathutils import Vector as V
        direction=V((-0.15,0.9,0.15))-V(loc); co.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    else: setcam(k,loc,rot,s)
    sc.render.filepath=f'{OUT}/rawd_{n}.png'; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(f'{OUT}/rawd_{n}.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]
    outs.append(np.kron(post(a),np.ones((2,2,1))))
al=np.concatenate(outs,0); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=OUT+'/dead_all.png'; im.file_format='PNG'; im.save()
