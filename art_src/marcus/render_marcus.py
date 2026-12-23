import bpy, math, os, sys
import numpy as np
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/marcus.blend')
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=360; sc.render.resolution_y=360; sc.render.film_transparent=False; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=-0.4
w=bpy.data.worlds.new('w'); w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.012,0.016,0.03,1); bg.inputs[1].default_value=1.0; sc.world=w
def light(kind,loc,energy,color,rot=None):
    d=bpy.data.lights.new(kind,kind); d.energy=energy; d.color=color
    o=bpy.data.objects.new(kind,d); bpy.context.collection.objects.link(o); o.location=loc
    if rot: o.rotation_euler=rot
    return o
light('SUN',(0,0,5),0.9,(0.55,0.65,1.0),(math.radians(50),0,math.radians(-30)))      # cold moon key
light('POINT',(0,-2.5,1.4),110,(1.0,0.62,0.32))                                      # dim warm fire fill, front
light('POINT',(0,2.5,1.8),35,(0.45,0.55,0.9))                                        # cold rim from behind
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2.2
co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
views={'front':((0,-6,0.97),(math.pi/2,0,0)),'side':((6,0,0.97),(math.pi/2,0,math.pi/2)),'back':((0,6,0.97),(math.pi/2,0,math.pi))}
for n,(loc,rot) in list(views.items()):
    co.location=loc; co.rotation_euler=rot; sc.render.filepath=f'{OUT}/raw_{n}.png'; bpy.ops.render.render(write_still=True)
co.location=(0,-6,1.73); co.rotation_euler=(math.pi/2,0,0); cam.ortho_scale=0.5; sc.render.filepath=OUT+'/raw_face.png'; bpy.ops.render.render(write_still=True)
views['face']=None
# stitch: nearest-neighbour x3, posterize + ordered dither like the game's filter
def load(n):
    im=bpy.data.images.load(f'{OUT}/raw_{n}.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4); return a[::-1,:,:3]
bay=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.0-0.5
def post(a):
    h,w_,_=a.shape; d=np.tile(bay,(h//4+1,w_//4+1))[:h,:w_,None]
    a=np.clip(a**(1/2.2)*1.0,0,1); a=np.floor(a*32+d*0.9+0.5)/32; return np.clip(a,0,1)
ims=[np.kron(post(load(n)),np.ones((2,2,1))) for n in views if n!='face']
face=np.kron(post(load('face')),np.ones((6,6,1)))
def save(a,path):
    h,w_,_=a.shape; im=bpy.data.images.new('o',w_,w_ and h); rgba=np.concatenate([a,np.ones((h,w_,1))],2)[::-1]
    im.colorspace_settings.name='Non-Color'; im.pixels=rgba.flatten().tolist(); im.filepath_raw=path; im.file_format='PNG'; im.save()
for n,a in zip([v for v in views if v!='face'],ims): save(a,f'{OUT}/marcus_{n}.png')
save(np.concatenate(ims,1),f'{OUT}/marcus_turnaround.png'); save(face,f'{OUT}/marcus_face.png')
