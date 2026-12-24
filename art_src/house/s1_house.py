# The cabin living room, stage 1 (gray mesh). Blender coords = three (x,-z,y). Camera (0,-2.2,1.15) -> (0,1.3,.95), fov 52.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector, Matrix, Euler
OUT=os.path.dirname(os.path.abspath(__file__)); ROOT=OUT+'/../..'
src=open(OUT+'/../caves/s1_caves.py').read().split('# ---------------- 1.')[0]; exec(src.replace("OUT=os.path.dirname(os.path.abspath(__file__)); MARCUS=OUT+'/../../public/models/marcus_dead/marcus_dead.gltf'",""))
R=random.Random(7)
mt=setup('house')
def box(name,x,y,z,sx,sy,sz,rz=0,bev=0.0):
    """z is the bottom. sizes are full extents."""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co.x*=sx; v.co.y*=sy; v.co.z*=sz
    if bev>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=3,affect='EDGES')
    o=newobj(name,bm); o.location=(x,y,z+sz/2); o.rotation_euler=(0,0,rz); return o
def ball(name,x,y,z,r,sz=1.0):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=r)
    for v in bm.verts: v.co.z*=sz
    o=newobj(name,bm); o.location=(x,y,z); return o
def cyl(name,x,y,z,r,h,seg=10,r2=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    o=newobj(name,bm); o.location=(x,y,z+h/2); return o
# A real layout: sofa against the back wall facing the room, coffee table and rug in front, fireplace on the right wall with an armchair,
# window on the back wall beside the sofa, bookshelf and TV on the left wall. Room 7 m wide, 6.6 m deep, 3 m tall; the open side is the camera's.
W=3.5; D0=-3.6; D1=3.0
box('floor',0,(D0+D1)/2,-.1,2*W,D1-D0,.1); box('wall_back',0,D1+.05,0,2*W+.2,.1,3); box('wall_left',-W-.05,(D0+D1)/2,0,.1,D1-D0,3); box('wall_right',W+.05,(D0+D1)/2,0,.1,D1-D0,3); box('ceiling',0,(D0+D1)/2,3,2*W+.2,D1-D0,.1)
box('base_back',0,D1-.03,0,2*W,.06,.14); box('base_left',-W+.03,(D0+D1)/2,0,.06,D1-D0,.14); box('base_right',W-.03,(D0+D1)/2,0,.06,D1-D0,.14)
for x in (-W+.1,W-.1): box(f'post{x}',x,D1-.07,0,.15,.14,3)
for k in range(4): box(f'beam{k}',0,D0+.6+k*1.7,2.88,2*W,.2,.12)
# back wall: window left of the sofa, pictures above it, clock, side tables with lamps
wx=-2.25; wy=D1-.02
box('win_frame_t',wx,wy,2.2,1.5,.1,.1); box('win_frame_b',wx,wy,1.1,1.5,.1,.1); box('win_frame_l',wx-.7,wy,1.1,.1,.1,1.2); box('win_frame_r',wx+.7,wy,1.1,.1,.1,1.2)
box('win_mull_v',wx,wy-.01,1.1,.04,.08,1.2); box('win_mull_h',wx,wy-.01,1.64,1.4,.08,.04); box('win_sill',wx,wy-.08,1.05,1.7,.18,.05); box('win_glass',wx,D1,1.15,1.4,.01,1.1)
for s in (-1,1): box(f'curtain{s}',wx+s*.9,wy-.1,.35,.2,.16,2.2,bev=.03)
box('curtain_rod',wx,wy-.1,2.45,2.2,.04,.04)
SY=2.45                                                    # sofa centre depth: its back is flush to the wall
box('couch_base',0,SY,.1,2.4,.9,.3,bev=.04); box('couch_back',0,SY+.38,.1,2.4,.18,.8,bev=.05)
for s in (-1,1): box(f'couch_arm{s}',s*1.3,SY,.1,.22,.9,.5,bev=.05)
for k in range(3): box(f'seat{k}',-.78+k*.78,SY-.05,.4,.76,.66,.18,bev=.04)
for k in range(3): box(f'cushion{k}',-.78+k*.78,SY+.27,.58,.7,.16,.4,bev=.05)
box('pillow_a',-.95,SY+.1,.55,.3,.12,.3,.3,.04); box('pillow_b',.95,SY+.1,.55,.3,.12,.3,-.3,.04); box('blanket',.6,SY-.2,.52,1.1,.6,.05,bev=.02)
for s,(nm) in ((-1,'l'),(1,'r')):
    box(f'side_{nm}',s*1.85,SY+.1,0,.5,.45,.55,bev=.02); box(f'side_drawer_{nm}',s*1.85,SY-.13,.25,.4,.02,.18)
cyl('lamp_base',-1.85,SY+.1,.55,.07,.25,8); cyl('lamp_shade',-1.85,SY+.1,.78,.18,.26,10,.12)
for k,(x,z,w,h) in enumerate(((-.5,1.9,.7,.9),(.55,2.0,.8,.6))): box(f'frame{k}',x,D1-.02,z-h/2,w,.04,h)
cyl('clock',2.3,D1-.02,2.1,.16,.04,16).rotation_euler=(math.pi/2,0,0)
for k in range(14): box(f'stringlight{k}',-3.2+k*.49,D1-.04,2.65-math.sin(k*.45)*.12,.06,.06,.06)
cyl('bulb_cord',0,.8,2.55,.01,.45,5); ball('bulb',0,.8,2.5,.09)
# in front of the sofa: rug, coffee table, pizza and mugs
CY=1.2
box('rug',0,CY,0,3.0,2.2,.02,bev=.005)
box('table_top',0,CY,.38,1.3,.65,.06,bev=.01)
for x in (-.55,.55):
    for y in (CY-.27,CY+.27): box(f'table_leg{x}{y}',x,y,0,.06,.06,.4)
box('pizza',.1,CY-.05,.44,.5,.5,.05); box('mug',-.4,CY-.2,.44,.08,.08,.09); box('mug2',.35,CY-.15,.44,.08,.08,.09); box('mug3',.5,CY+.15,.44,.08,.08,.09)
for k,(x,y) in enumerate(((-.3,CY+.15),(.7,CY-.1))): cyl(f'bottle{k}',x,y,.44,.035,.24,8)
# right wall: fireplace with mantel and chimney breast, armchair beside it
fx=W-.3
box('fp_stone',fx,.6,0,.6,2.0,1.6,bev=.03); box('fp_box',fx-.07,.6,.05,.5,1.1,.9); box('mantel',fx-.05,.6,1.6,.72,2.5,.12,bev=.02); box('chimney',fx+.1,.6,1.72,.3,1.5,1.28)
box('hearth',fx-.4,.6,0,.7,2.6,.08,bev=.02)
for i in range(3): cyl(f'log{i}',fx,.3+i*.3,.1,.06,.9,8).rotation_euler=(math.pi/2,0,.4*i-.4)
# left wall: bookshelf, TV on a low cabinet, floor lamp
bx=-W+.2
box('shelf_body',bx,.9,0,.35,1.5,2.0)
for k in range(5): box(f'shelf_{k}',bx+.02,.9,.35*k,.3,1.4,.03)
for k in range(30): box(f'book{k}',bx+.03,.2+R.random()*1.4,.04+.35*R.randrange(4),.2,.04+R.random()*.04,.22+R.random()*.1)
box('tv_cabinet',-W+.28,-1.4,0,.5,1.4,.45,bev=.02)
cyl('flr_lamp_post',-W+.3,-2.4,0,.025,1.5,6); cyl('flr_lamp_shade',-W+.3,-2.4,1.45,.25,.3,10,.15)
# plants in the corners
for k,(x,y,s) in enumerate(((-W+.4,D1-.4,1),(W-.4,D1-.4,.8),(W-.4,-2.2,.7))):
    cyl(f'pot{k}',x,y,0,.15*s,.3*s,8,.12*s)
    for j in range(6): ball(f'leaf{k}_{j}',x+math.sin(j*1.9)*.18*s,y+math.cos(j*1.9)*.18*s,(.45+j*.1)*s,.22*s,.7)
# existing scanned props (their own textures), placed as in the game
def place(path,h,x,y,z0,rz):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ROOT+path); new=[o for o in bpy.data.objects if o not in before]
    meshes=[o for o in new if o.type=='MESH']; grp=bpy.data.objects.new('prop',None); bpy.context.collection.objects.link(grp)
    for o in new:
        if o.parent is None: o.parent=grp
    bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]; lo=min(p.z for p in pts); hi=max(p.z for p in pts); k=h/(hi-lo)
    grp.scale=(k,k,k); grp.rotation_euler=(0,0,rz); grp.location=(x,y,z0-lo*k)
    return grp
place('/public/models/Lantern_01/Lantern_01.gltf',.28,.55,CY,.44,0); place('/public/models/boombox/boombox.gltf',.4,W-.35,-.3,1.72,math.pi/2*3+.2)
place('/public/models/ArmChair_01/ArmChair_01.gltf',.95,2.3,-.7,0,-1.9); place('/public/models/Television_01/Television_01.gltf',.5,-W+.28,-1.4,.45,math.pi/2)
place('/public/models/mantel_clock_01/mantel_clock_01.gltf',.3,W-.35,1.3,1.72,-math.pi/2)
for o in bpy.data.objects:
    if o.type=='MESH' and (not o.data.materials): o.data.materials.append(mt)
c=bpy.data.cameras.new('cam'); c.sensor_fit='VERTICAL'; c.angle=math.radians(52); co=bpy.data.objects.new('cam',c); bpy.context.collection.objects.link(co); bpy.context.scene.camera=co
co.location=(0,-2.2,1.15); co.rotation_euler=(Vector((0,1.3,.95))-Vector((0,-2.2,1.15))).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_house.blend')
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.03,.04,1); sc.world=w
def L(loc,e,col=(1,1,1),size=.5,sh=True):
    d=bpy.data.lights.new('L','POINT'); d.use_shadow=sh; d.energy=e; d.color=col; d.shadow_soft_size=size; o=bpy.data.objects.new('L',d); bpy.context.collection.objects.link(o); o.location=loc
L((2.7,.6,.55),520,(1,.55,.2),.3)      # the fire in the fireplace
L((0,.8,2.5),90,(1,.8,.55),.5,False)             # the hanging bulb
L((-1.85,2.55,.9),60,(1,.8,.5),.3,False)        # the side-table lamp
sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); a=np.clip(a+np.random.RandomState(3).normal(0,.01,a.shape),0,1); h,w_,_=a.shape
o=bpy.data.images.new('o',w_,h); o.colorspace_settings.name='Non-Color'; o.pixels=np.concatenate([a,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); o.filepath_raw=OUT+'/c1_views.png'; o.file_format='PNG'; o.save(); print('DONE')
