# Forest trail environment, stage 1 (gray mesh). Blender coords = three (x,-z,y). Camera (0,0,1.6) -> (0,12,1.3), fov 60.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector, Matrix, Euler
OUT=os.path.dirname(os.path.abspath(__file__))
src=open(OUT+'/../caves/s1_caves.py').read().split('# ---------------- 1.')[0]; exec(src.replace("OUT=os.path.dirname(os.path.abspath(__file__)); MARCUS=OUT+'/../../public/models/marcus_dead/marcus_dead.glb'",""))
R=random.Random(12)
def seg_dist(px,py,ax,ay,bx,by):
    dx,dy=bx-ax,by-ay; t=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy))); return math.hypot(px-ax-t*dx,py-ay-t*dy)
PATH=[((0,-3),(0,13)),((0,12),(13,33)),((0,12),(-13,33))]
def path_d(x,y): return min(seg_dist(x,y,*a,*b) for a,b in PATH)
def hgt(x,y):                       # a gentle rise up the ridge, a worn dip down the path
    h=max(0,y)*.14*(1-math.exp(-max(0,y)/14))+fb((x,y,0),.18,3)*.5+fb((x,y,0),.6,4)*.12
    d=path_d(x,y); return h-.12*max(0,1-d/1.3)
def ground():
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=130,y_segments=130,size=1.0)
    lay=bm.verts.layers.float.new('path')
    for v in bm.verts:
        x,y=v.co.x*75,v.co.y*75+20; v.co=Vector((x,y,hgt(x,y))); d=path_d(x,y); v[lay]=max(0,min(1,(1.15-d)/.5))
    return newobj('ground',bm)
def trunk(name,x,y,h,r,seed,lean=.02):
    bm=bmesh.new(); N=8; K=7; rings=[]
    for k in range(K+1):
        t=k/K; z=h*t; rr=r*(1-.45*t)*(1+(.25 if k==0 else 0)*(1-t)); ring=[]
        for j in range(N):
            a=math.tau*j/N; ring.append(bm.verts.new((math.cos(a)*rr*(1+fb((j,k,0),1,seed)*.12)+lean*z,math.sin(a)*rr,z)))
        rings.append(ring)
    for k in range(K):
        for j in range(N): bm.faces.new((rings[k][j],rings[k][(j+1)%N],rings[k+1][(j+1)%N],rings[k+1][j]))
    return newobj(name,bm); 
def canopy(name,x,y,z,r):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r)
    for v in bm.verts: v.co.z*=.55
    o=newobj(name,bm); o.location=(x,y,z); return o
def box(name,x,y,sx,sy,sz,rz=0,z=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co.x*=sx; v.co.y*=sy; v.co.z*=sz
    o=newobj(name,bm); o.location=(x,y,hgt(x,y)+(sz/2 if z is None else z)); o.rotation_euler=(0,0,rz); return o
mt=setup('trail'); ground()
# trees: thick bare trunks with a dark crown high up, none on the path
n=0
while n<620:
    x=(R.random()-.5)*120; y=(R.random()*100)-12
    if path_d(x,y)<3.2 or (abs(x)<1.8 and y<2): continue
    if (x*x+(y-0)**2)<9: continue
    h=11+R.random()*7; r=.15+R.random()*.2; o=trunk(f'trunk{n}',x,y,h,r,n); o.location=(x,y,hgt(x,y)-.1)
    canopy(f'crown{n}',x,y,hgt(x,y)+h-.5,3.0+R.random()*1.8); n+=1
# dead trunks beside the path (the game's three snags) and fallen branches
for i,(x,y,h) in enumerate(((-3.2,6,3.2),(3.4,9,3.4),(-3.6,13,3.0))):
    o=trunk(f'snag{i}',x,y,h,.32,50+i,lean=.08); o.location=(x,y,hgt(x,y)-.05)
for i in range(14):
    x,y=(R.random()-.5)*16,R.random()*30
    if path_d(x,y)<1.2: continue
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=5,radius1=.05,radius2=.02,depth=1.2+R.random()); o=newobj(f'branch{i}',bm); o.location=(x,y,hgt(x,y)+.06); o.rotation_euler=(0,math.pi/2,R.random()*6)
for i in range(30): boulder(f'rock{i}',(R.random()-.5)*40,R.random()*40,.25+R.random()*.5,300+i,.6).location.z+=0
for o in [o for o in bpy.data.objects if o.name.startswith('rock')]: o.location.z=hgt(o.location.x,o.location.y)
for i in range(40):
    x,y=(R.random()-.5)*30,R.random()*35
    if path_d(x,y)<1.0: continue
    bm=bmesh.new()
    for k in range(6):
        a=k*math.tau/6; bmesh.ops.create_cone(bm,cap_ends=False,segments=3,radius1=.06,radius2=.01,depth=.6,matrix=Matrix.Translation((math.cos(a)*.2,math.sin(a)*.2,.28))@Euler((math.sin(a)*.9,-math.cos(a)*.9,0)).to_matrix().to_4x4())
    o=newobj(f'fern{i}',bm); o.location=(x,y,hgt(x,y))
# signpost RIDGE at (1.6, 4.5)
box('signpost',1.6,4.5,.1,.1,1.5); b=box('signboard',1.6,4.5,.7,.06,.22,.3,z=1.35)
for k,(x,y) in enumerate(((-1.6,3),(1.9,8),(-1.2,10))):
    for j in range(5): bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=.04,radius2=.03,depth=.14+R.random()*.06); o=newobj(f'mush{k}_{j}',bm); o.location=(x+R.random()*.3,y+R.random()*.3,hgt(x,y)+.07)
for o in bpy.data.objects:
    if o.type=='MESH': o.data.materials.append(mt)
c=bpy.data.cameras.new('cam'); c.sensor_fit='VERTICAL'; c.angle=math.radians(60); c.clip_end=300; co=bpy.data.objects.new('cam',c); bpy.context.collection.objects.link(co); bpy.context.scene.camera=co
co.location=(0,0,1.6); co.rotation_euler=(Vector((0,12,1.3))-Vector((0,0,1.6))).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_trail.blend')
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.07,.08,.11,1); sc.world=w
def L(kind,loc,e,col=(1,1,1),rot=None):
    d=bpy.data.lights.new('L',kind); d.energy=e; d.color=col; o=bpy.data.objects.new('L',d); bpy.context.collection.objects.link(o); o.location=loc
    if rot: o.rotation_euler=rot
L('SUN',(0,0,0),.8,(.7,.8,1),(math.radians(45),0,math.radians(160))); L('POINT',(0,.5,2.6),300,(.8,.85,1))
sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); a=np.clip(a+np.random.RandomState(3).normal(0,.01,a.shape),0,1); h,w_,_=a.shape
o=bpy.data.images.new('o',w_,h); o.colorspace_settings.name='Non-Color'; o.pixels=np.concatenate([a,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); o.filepath_raw=OUT+'/c1_views.png'; o.file_format='PNG'; o.save(); print('DONE')
