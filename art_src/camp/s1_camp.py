# Campsite environment, stage 1 (gray mesh). Blender coords = three (x, -z, y). Camera looks along +Y.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector, noise
OUT=os.path.dirname(os.path.abspath(__file__)); ROOT=OUT+'/../..'
src=open(OUT+'/../caves/s1_caves.py').read().split('# ---------------- 1.')[0]; exec(src.replace("OUT=os.path.dirname(os.path.abspath(__file__)); MARCUS=OUT+'/../../public/models/marcus_dead/marcus_dead.glb'",""))
R=random.Random(4)
def mesh_obj(name,bm,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
    o=newobj(name,bm); o.location=loc; o.rotation_euler=rot; o.scale=scale; return o
def log(name,x,y,L,r,rz,seed):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=10,radius1=r,radius2=r*.92,depth=L)
    for v in bm.verts: v.co+=Vector((fb(v.co*2,1,seed)*.03,fb(v.co*2+Vector((3,0,0)),1,seed)*.03,0))
    return mesh_obj(name,bm,(x,y,r*.92),(0,math.pi/2,rz))
def pine(name,x,y,h,w):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=False,segments=6,radius1=w*.06,radius2=w*.04,depth=h)
    for v in bm.verts: v.co.z+=h/2
    for k in range(5):
        z0=h*(.18+k*.15); rr=w*(1-k*.17); hh=h*.3
        bmesh.ops.create_cone(bm,cap_ends=False,segments=7,radius1=rr,radius2=.03,depth=hh,matrix=__import__('mathutils').Matrix.Translation((0,0,z0+hh/2)))
    return mesh_obj(name,bm,(x,y,0))
def tent():
    a=math.radians(-28); u=Vector((math.cos(a),math.sin(a),0)); p=Vector((-u.y,u.x,0)); c=Vector((-3.7,1.0,0)); L=1.7; W=1.5; H=2.0
    bm=bmesh.new(); V=lambda v: bm.verts.new(v)
    r0,r1=V(c-u*L+Vector((0,0,H))),V(c+u*L+Vector((0,0,H)))
    b=[V(c-u*L+p*W),V(c+u*L+p*W),V(c+u*L-p*W),V(c-u*L-p*W)]
    bm.faces.new((b[0],b[1],r1,r0)); bm.faces.new((b[3],r0,r1,b[2])); bm.faces.new((b[0],r0,b[3])); bm.faces.new((b[1],b[2],r1))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=5,use_grid_fill=True)
    for v in bm.verts:
        if v.co.z>.05: v.co.z-=.07*math.sin(math.pi*(v.co-c).dot(u)/(2*L)+math.pi/2)**2*0+fb(v.co*2,1,2)*.05
    return mesh_obj('tent',bm)
def backpack(name,x,y,rz):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
    for v in bm.verts: v.co.x*=.27; v.co.y*=.18; v.co.z*=.38
    return mesh_obj(name,bm,(x,y,.36),(0,0,rz))
def bag(x,y,rz):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=14,v_segments=8,radius=1)
    for v in bm.verts: v.co.x*=.35; v.co.y*=1.0; v.co.z*=.12; v.co+=Vector((0,0,.1))
    return mesh_obj('sleepingbag',bm,(x,y,0),(0,0,rz))
def box(name,x,y,sx,sy,sz,rz):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co.x*=sx; v.co.y*=sy; v.co.z*=sz
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.03,segments=2)
    return mesh_obj(name,bm,(x,y,sz/2),(0,0,rz))
def fern(name,x,y):
    bm=bmesh.new()
    for k in range(7):
        a=k*math.tau/7+R.random()*.3
        bmesh.ops.create_cone(bm,cap_ends=False,segments=3,radius1=.07,radius2=.01,depth=.6,matrix=__import__('mathutils').Matrix.Translation((math.cos(a)*.22,math.sin(a)*.22,.3))@__import__('mathutils').Euler((math.sin(a)*.9,-math.cos(a)*.9,0)).to_matrix().to_4x4())
    return mesh_obj(name,bm,(x,y,0))
mt=setup('camp')
# ground
g=plane('ground',170,170,0,0,0,9,.05,120)
# fire: stone ring, crossed logs, a flame stand-in
for i in range(10):
    a=i*math.tau/10; boulder(f'firestone{i}',math.cos(a)*.62,math.sin(a)*.62,.17,100+i,.75)
log('fuel1',0,0,.95,.07,.5,1).location.z=.2; log('fuel2',0,0,.95,.07,-.6,2).location.z=.28
bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=False,segments=7,radius1=.25,radius2=.02,depth=.7); mesh_obj('flame',bm,(0,0,.5))
# seats: a log beside each person (the mock-up shows logs on the ground)
log('seat1',-1.5,-.6,1.5,.17,.3,3); log('seat2',1.4,-.9,1.4,.17,-.2,4); log('seat3',.3,1.7,1.3,.15,1.5,5)
tent(); backpack('pack1',-3.2,2.9,.4); backpack('pack2',-2.6,3.2,-.3); bag(-5.4,.2,.2); box('cooler',2.8,2.2,.75,.42,.42,-.4)
box('bucket',2.4,-1.7,.3,.3,.3,0)
for i,(x,y,r) in enumerate(((-6.5,3.5,1.1),(5.5,4,1.2),(-5,-5.5,1),(4.5,-5.5,.9),(7.5,-1.5,1.3),(-4.5,-3.8,.8),(3.8,5.5,.9))): boulder(f'rock{i}',x,y,r,200+i,.7)
for i,(x,y,h,w) in enumerate(((-7,5,4.5,.38),(6.5,6,3.5,.34),(-3.5,9,5,.4),(9,0,3,.3),(-8,-4,3.2,.32))):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=8,radius1=w,radius2=w*.5,depth=h)
    for v in bm.verts: v.co+=Vector((fb(v.co*2,1,i)*.08,0,h/2))
    mesh_obj(f'snag{i}',bm,(x,y,0))
for i,(x,y) in enumerate(((-2.4,-4.4),(2.2,-4.2),(-3.8,-1.8),(4.6,1.2),(-6.2,1.5),(5.2,-2.4),(-1,4.5),(1.5,5.6))): fern(f'fern{i}',x,y)
# forest, none in the camera clearings
cams=((.4,-5.2),(9.8,-9.2))
n=0
while n<1500:
    a=R.random()*math.tau; d=11+R.random()**.75*125; x,y=math.cos(a)*d,math.sin(a)*d
    if any((x-cx)**2+(y-cy)**2<64 for cx,cy in cams): continue
    if y<-12 and R.random()<.8: continue
    if d<95 and abs(((math.atan2(y,x)-math.atan2(70,33)+math.pi)%math.tau)-math.pi)<.26: continue   # keep the moon's patch of sky clear
    pine(f'pine{n}',x,y,7+R.random()*6,1.1+R.random()*.6); n+=1
bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=18,v_segments=10,radius=5.5); mesh_obj('moon',bm,(33,70,25))
# people (stand-ins from the approved models; excluded from the export)
people=[]
def add_person(path,x,y,rz):
    bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=ROOT+path)
    grp=bpy.data.objects.new('p',None); bpy.context.collection.objects.link(grp)
    for o in list(bpy.context.selected_objects):
        if o.parent is None: o.parent=grp
    grp.location=(x,y,0); grp.rotation_euler=(0,0,rz); people.append(grp)
for o in bpy.data.objects:
    if o.type=='MESH': o.data.materials.append(mt)
add_person('/public/models/marcus/marcus.glb',-1.7,1.1,.5); add_person('/public/models/dani/dani.glb',1.9,.9,-.5)
def cam(name,pos,look,fov):
    c=bpy.data.cameras.new(name); c.sensor_fit='VERTICAL'; c.clip_end=500; c.angle=math.radians(fov); o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o)
    o.location=pos; o.rotation_euler=(Vector(look)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); return o
cA=cam('camA',(.4,-5.2,1.55),(0,1,1.1),58); cB=cam('camB',(9.8,-9.2,1.4),(-.5,.5,.7),48)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_camp.blend')
# render
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.09,1); sc.world=w
def L(kind,loc,e,col=(1,1,1),rot=None):
    d=bpy.data.lights.new('L',kind); d.energy=e; d.color=col; o=bpy.data.objects.new('L',d); bpy.context.collection.objects.link(o); o.location=loc
    if rot: o.rotation_euler=rot
L('SUN',(0,0,0),.7,(.7,.8,1),(math.radians(55),0,math.radians(150))); L('POINT',(0,0,.7),260,(1,.6,.3))
rs=np.random.RandomState(3); tiles=[]
for k,c in enumerate((cA,cB)):
    sc.camera=c
    for p in people:
        for o in [p]+list(p.children_recursive): o.hide_render=(k==1)
    for o in bpy.data.objects: pass
    sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
    pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
    y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); tiles.append(np.clip(a+rs.normal(0,.01,a.shape),0,1))
al=np.concatenate(tiles,1); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=OUT+'/c1_views.png'; im.file_format='PNG'; im.save()
print('DONE')
