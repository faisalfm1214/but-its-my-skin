# Lake shore environment, stage 1 (gray mesh). Blender coords = three (x,-z,y). Camera (0,0,1.3) -> (0,8,.8), fov 58.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector, Matrix, Euler
OUT=os.path.dirname(os.path.abspath(__file__))
src=open(OUT+'/../caves/s1_caves.py').read().split('# ---------------- 1.')[0]; exec(src.replace("OUT=os.path.dirname(os.path.abspath(__file__)); MARCUS=OUT+'/../../public/models/marcus_dead/marcus_dead.glb'",""))
R=random.Random(21)
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def shore(x): return 1.2+fb((x,0,0),.12,2)*2.2+fb((x,0,0),.5,3)*.35
def far(x): return 57+fb((x,1,0),.1,4)*7
def hgt(x,y):
    land=ss(-1.4,.9,shore(x)-y)                      # near bank
    farland=ss(-1.2,1.2,y-far(x))                     # far shore
    side=ss(40,55,abs(x))
    h=-1.3+1.7*max(land,farland,side)+fb((x,y,0),.5,5)*.12*max(land,farland,side)
    return h
def ground():
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=160,y_segments=160,size=1.0)
    for v in bm.verts:
        x,y=v.co.x*130,v.co.y*130+30; v.co=Vector((x,y,hgt(x,y)))
    return newobj('ground',bm)
def pine(name,x,y,h,w):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=False,segments=6,radius1=w*.06,radius2=w*.04,depth=h)
    for v in bm.verts: v.co.z+=h/2
    for k in range(5):
        z0=h*(.16+k*.16); rr=w*(1-k*.17); hh=h*.3
        bmesh.ops.create_cone(bm,cap_ends=False,segments=7,radius1=rr,radius2=.03,depth=hh,matrix=Matrix.Translation((0,0,z0+hh/2)))
    o=newobj(name,bm); o.location=(x,y,hgt(x,y)-.15); return o
def box(name,x,y,z,sx,sy,sz,rz=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co.x*=sx; v.co.y*=sy; v.co.z*=sz
    o=newobj(name,bm); o.location=(x,y,z); o.rotation_euler=(0,0,rz); return o
mt=setup('lake'); ground()
# water: one big plane at z=.02 (the reflection stage will give it a mirror material)
bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=2,y_segments=2,size=1.0)
for v in bm.verts: v.co=Vector((v.co.x*150,v.co.y*150+40,.02))
newobj('water',bm)
# trees: the far shore line, both side banks, a few behind
n=0
while n<700:
    x=(R.random()-.5)*160; y=-25+R.random()*125
    if hgt(x,y)<.1: continue
    if y>far(x)+1 and y<far(x)+55 or abs(x)>42 or y<-6:
        if abs(x)<4 and y<14: continue
        pine(f'pine{n}',x,y,10+R.random()*8,1.3+R.random()*.8); n+=1
# dock (three x 2.7, z -0.5 .. -7.5), rowboat, reeds
for k in range(14): box(f'plank{k}',3.4,1.0+k*.52,.4,1.2,.44,.05)
for k in range(5):
    for sx in (-.6,.6): bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=.05,radius2=.05,depth=1.5); o=newobj(f'post{k}{sx}',bm); o.location=(3.4+sx,1.2+k*1.7,-.35)
for c,(cx,cy,nn,rad) in enumerate(((-5,4.3,40,6),(5.5,4.3,36,5))):
    bm=bmesh.new()
    for i in range(nn):
        a=R.random()*math.tau; d=R.random()**.6*rad; x=cx+math.cos(a)*d*1.4; y=cy+math.sin(a)*d*.5; hh=.9+R.random()*.9
        bmesh.ops.create_cone(bm,cap_ends=False,segments=3,radius1=.02,radius2=.006,depth=hh,matrix=Matrix.Translation((x,y,hgt(x,y)+hh/2))@Euler((R.uniform(-.15,.15),R.uniform(-.15,.15),0)).to_matrix().to_4x4())
    newobj(f'reeds{c}',bm)
# the moon: a disc in the sky (upper centre-right in the mock-up)
bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=18,v_segments=10,radius=3.4); newobj('moon',bm).location=(9,70,27)
for o in bpy.data.objects:
    if o.type=='MESH': o.data.materials.append(mt)
c=bpy.data.cameras.new('cam'); c.sensor_fit='VERTICAL'; c.angle=math.radians(58); c.clip_end=400; co=bpy.data.objects.new('cam',c); bpy.context.collection.objects.link(co); bpy.context.scene.camera=co
co.location=(0,0,1.3); co.rotation_euler=(Vector((0,8,.8))-Vector((0,0,1.3))).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_lake.blend')
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.07,.08,.11,1); sc.world=w
d=bpy.data.lights.new('L','SUN'); d.energy=.9; d.color=(.7,.8,1); o=bpy.data.objects.new('L',d); bpy.context.collection.objects.link(o); o.rotation_euler=(math.radians(35),0,math.radians(180))
sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); a=np.clip(a+np.random.RandomState(3).normal(0,.01,a.shape),0,1); h,w_,_=a.shape
o=bpy.data.images.new('o',w_,h); o.colorspace_settings.name='Non-Color'; o.pixels=np.concatenate([a,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); o.filepath_raw=OUT+'/c1_views.png'; o.file_format='PNG'; o.save(); print('DONE')
