# Cave environments, stage 1 (gray mesh). Blender coords: camera looks along +Y, Z is up, 1 unit = 1 m. glTF export maps +Y -> -Z, matching the game's camera convention.
import bpy, bmesh, math, os, sys
from mathutils import Vector, noise
OUT=os.path.dirname(os.path.abspath(__file__)); MARCUS=OUT+'/../../public/models/marcus_dead/marcus_dead.glb'
def fb(p,s=1.0,seed=0):
    q=Vector((p[0]*s+seed*7.3,p[1]*s+seed*3.1,p[2]*s+seed*5.9)); return noise.noise(q)*.55+noise.noise(q*2.3)*.30+noise.noise(q*5.1)*.15
def newobj(name,bm,mat=True):
    m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free()
    for p in m.polygons: p.use_smooth=True
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
def rock_tube(name,y0,y1,rx,h,seed,sway=0.0,rings_per_m=1.6,N=20,rough=.32,x0=0.0):
    """A cave passage along +Y: elliptical section, flat-ish floor at z=0, noisy walls and ceiling. Inward-facing."""
    bm=bmesh.new(); K=max(6,int((y1-y0)*rings_per_m)); rings=[]
    for k in range(K+1):
        y=y0+(y1-y0)*k/K; cx=x0+sway*math.sin(y*.25+seed); ring=[]
        for j in range(N):
            a=2*math.pi*j/N; x=math.cos(a); zc=math.sin(a)
            nx=cx+x*rx; nz=h/2+zc*h/2
            n=fb((nx,y,nz),.55,seed)*rough*2.0
            nx+=x*n*rx*.9; nz+=zc*n*h*.5*(1 if zc>0 else .12)
            if nz<.0: nz=0.0
            nz=max(nz,fb((nx,y,0),1.3,seed+3)*.10+.02) if zc<-.2 else nz
            ring.append(bm.verts.new((nx,y,nz)))
        rings.append(ring)
    for k in range(K):
        for j in range(N): bm.faces.new((rings[k][j],rings[k][(j+1)%N],rings[k+1][(j+1)%N],rings[k+1][j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    # make faces point inward
    for f in bm.faces:
        c=f.calc_center_median(); axis=Vector((x0+sway*math.sin(c.y*.25+seed),c.y,h/2))
        if f.normal.dot(c-axis)>0: f.normal_flip()
    return newobj(name,bm)
def plane(name,sx,sy,cx,cy,z,seed,amp=.05,seg=40):
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=seg,y_segments=seg,size=1.0)
    for v in bm.verts: v.co=Vector((cx+v.co.x*sx,cy+v.co.y*sy,z+fb((cx+v.co.x*sx,cy+v.co.y*sy,0),.5,seed)*amp*2))
    return newobj(name,bm)
def cone(name,x,y,z,r,hgt,up,seed=0,seg=7):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r if up else .02,radius2=.02 if up else r,depth=hgt)
    for v in bm.verts: v.co+=Vector((fb(v.co*3,1,seed)*.03,fb(v.co*3+Vector((4,0,0)),1,seed)*.03,0))
    for v in bm.verts: v.co+=Vector((x,y,z+hgt/2*(1 if up else -1)))
    return newobj(name,bm)
def boulder(name,x,y,r,seed,sq=.7):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r)
    for v in bm.verts:
        n=fb(v.co*1.8/r,1,seed); v.co*= (1+n*.55); v.co.z*=sq
    for v in bm.verts: v.co+=Vector((x,y,r*sq*.55))
    return newobj(name,bm)
def tree(name,x,y,h,r):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=False,segments=8,radius1=r,radius2=r*.7,depth=h)
    for v in bm.verts: v.co+=Vector((x,y,h/2))
    return newobj(name,bm)
def setup(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mt=bpy.data.materials.new('gray'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value=(.45,.45,.45,1); b.inputs['Roughness'].default_value=1
    return mt
def finish(name,mt,cam_pos,look,fov,light):
    for o in bpy.data.objects:
        if o.type=='MESH' and not o.data.materials: o.data.materials.append(mt)
    cam=bpy.data.cameras.new('cam'); cam.sensor_fit='VERTICAL'; cam.angle=math.radians(fov); co=bpy.data.objects.new('cam',cam); bpy.context.collection.objects.link(co); bpy.context.scene.camera=co
    co.location=cam_pos; co.rotation_euler=(Vector(look)-Vector(cam_pos)).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene['lk']=light[0]; bpy.context.scene['ll']=list(light[1]); bpy.context.scene['le']=float(light[2])
    bpy.ops.wm.save_as_mainfile(filepath=OUT+f'/s1_{name}.blend')
# ---------------- 1. cave entrance: a rock face with a dark arch, forest ground ----------------
def entrance():
    mt=setup('entrance'); plane('ground',40,40,0,10,0,1,.06,50)
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=90,y_segments=40,size=1.0); Y0=9.5
    for v in bm.verts:
        x=v.co.x*13; z=(v.co.y+1)*.5*9.0; n=fb((x,0,z),.30,5)*1.4+fb((x,0,z),1.1,6)*.35
        # carve the arch: a pointed opening 3.6 wide at the base, 4.6 high, pushed deep into the rock
        wd=2.7*max(0,1-(z/5.4)**1.3); inside=wd-abs(x); push=max(0,min(1,inside/.45+.0))*(1 if z<5.4 else 0)
        v.co=Vector((x,Y0+n+push*6.0,z))
    wall=newobj('rockface',bm)
    rock_tube('passage',Y0+3.0,Y0+13,2.6,5.0,3,sway=.5)
    for i,(x,y,r) in enumerate(((-4.5,6.0,1.1),(5.2,6.5,1.4),(-7,7,1.8),(2.8,5.2,.55),(-2.8,5.5,.7),(8.5,5.5,1.0))): boulder(f'boulder{i}',x,y,r,10+i)
    finish('entrance',mt,(0,0,1.6),(0,Y0,1.5),60,('point',(0,.6,2.1),260))
# ---------------- 2. the cave: a long tunnel with a jagged ceiling, glow at the far end ----------------
def cave():
    mt=setup('cave'); rock_tube('tunnel',-3,26,3.2,4.4,7,sway=.35,rough=.18)
    r=__import__('random').Random(13)
    for i in range(14): cone(f'stalactite{i}',(r.random()-.5)*3.6,3+r.random()*17,4.2,.08+r.random()*.10,.35+r.random()*.8,False,i)
    for i in range(12): cone(f'stalagmite{i}',(r.random()-.5)*5.0,3+r.random()*17,0,.12+r.random()*.2,.3+r.random()*.7,True,30+i)
    finish('cave',mt,(0,0,1.5),(0,12,1.4),62,('point',(0,.5,2.4),150))
# ---------------- 3. deeper cave: a wide chamber with a shaft of light overhead and Marcus on the floor ----------------
def deeper():
    mt=setup('deeper'); ch=rock_tube('chamber',-5,11,4.3,5.6,33,sway=.2,rings_per_m=2.2,N=26,rough=.28)
    me=ch.data
    bmx=bmesh.new(); bmx.from_mesh(me)                           # open a hole in the right wall for the side tunnel (the eyes)
    bmesh.ops.delete(bmx,geom=[f for f in bmx.faces if f.calc_center_median().x>3.0 and abs(f.calc_center_median().y-7.6)<1.1 and f.calc_center_median().z<2.3],context='FACES')
    bmx.to_mesh(me); bmx.free()
    for v in me.vertices:                                        # a chimney above Marcus where the light comes in
        d=math.hypot(v.co.x-.1,v.co.y-2.3)
        if v.co.z>3.2 and d<1.5: v.co.z+=(1-d/1.5)**1.2*5.5
    rock_tube('side_tunnel',3.5,9.5,1.2,2.2,4,rough=.12,x0=0).rotation_euler=(0,0,0)
    st=bpy.data.objects['side_tunnel']; st.rotation_euler=(0,0,math.radians(-90)); st.location=(0.3,7.6,0)   # runs off to the right: the eyes
    r=__import__('random').Random(5)
    for i in range(8):
        bx,by=(r.random()-.5)*7,(r.random()*10)-1
        if abs(bx+1.1)<1.8 and abs(by-2.3)<1.8: bx+=3.2
        boulder(f'rock{i}',bx,by,.25+r.random()*.35,50+i,.6)
    bpy.ops.import_scene.gltf(filepath=MARCUS)
    grp=bpy.data.objects.new('marcus_dead',None); bpy.context.collection.objects.link(grp)
    for o in list(bpy.context.selected_objects):
        if o.parent is None: o.parent=grp
    grp.location=(-1.1,2.3,0); grp.rotation_euler=(0,0,math.radians(-90))
    finish('deeper',mt,(.4,-.1,1.7),(.15,2.3,.1),56,('point',(0,1,2.6),160))
# ---------------- 4. cave exit: looking out of the mouth at a moonlit forest ----------------
def exit_():
    mt=setup('exit'); rock_tube('mouth',-4,9.5,3.4,4.4,5,sway=.3,rough=.22)
    plane('outside',60,60,0,44,-0.05,2,.12,50)
    r=__import__('random').Random(41)
    for i in range(60):
        x=(r.random()-.5)*60
        if abs(x)<2.5 and r.random()<.7: continue
        tree(f'tree{i}',x,18+r.random()*38,9+r.random()*8,.28+r.random()*.2)
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=3.5)
    for v in bm.verts: v.co+=Vector((4,70,15))
    moon=newobj('moon',bm)
    for i in range(7): boulder(f'rock{i}',(r.random()-.5)*3,1+r.random()*8,.12+r.random()*.15,70+i,.6)
    finish('exit',mt,(0,0,1.5),(0,14,1.6),62,('sun',(0,0,0),5.0))
for fn in (entrance,cave,deeper,exit_): fn()
print('BUILT')
