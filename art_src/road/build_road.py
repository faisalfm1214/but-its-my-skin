# One 12 m tile of forest road -> public/models/road/road.glb. Tiles end to end along Blender Y (three Z).
# Origin: road centre line, asphalt at z=0, tile spans y 0..12. Every edge profile is periodic in y, so tiles join without a step.
import bpy, math, os, random
import numpy as np
OUT=os.path.dirname(os.path.abspath(__file__)); DEST=OUT+'/../../public/models/road'; os.makedirs(DEST,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
R=random.Random(11); N=np.random.default_rng(11); L=12; T=128
# ---------------- one 128 px atlas, columns: asphalt 0-64, yellow 64-76, white 76-88, gravel 88-108, grass 108-128
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
px=np.zeros((T,T,3))
def fill(a,b,cols,p):
    pal=np.array([hexc(c) for c in cols]); px[:,a:b]=pal[N.choice(len(cols),size=(T,b-a),p=p)]
fill(0,64,['52545b','4e5057','575960','494b52'],[.46,.3,.14,.10])
for c in (15,47): px[:,c-6:c+6]*=.86                                       # wheel tracks, darker with rubber
for _ in range(5):                                                          # cracks
    x,y=R.uniform(4,60),R.uniform(0,T)
    for k in range(R.randint(14,34)): px[int(y)%T,int(min(63,max(0,x)))]=hexc('2a2b30'); y+=1; x+=R.choice((-1,-.5,0,.5,1))
px[34:52,22:40]=px[34:52,22:40]*.74                                        # a tar patch
fill(64,76,['bd9436','a88338','7a6838','55575e'],[.5,.28,.14,.08])           # worn paint shows the asphalt through it
fill(76,88,['a29e90','8c897e','716f69','55575e'],[.46,.3,.14,.10])
fill(88,108,['6a6458','57534b','7c766a','453f38'],[.36,.32,.14,.18])
fill(108,128,['34422e','2b3727','414d34','3e3527'],[.4,.3,.16,.14])
im=bpy.data.images.new('road',T,T); im.pixels=np.dstack([px,np.ones((T,T))]).astype(np.float32).ravel().tolist(); im.pack()
m=bpy.data.materials.new('road'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; t.interpolation='Closest'
nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
# ---------------- mesh
V=[];F=[];U=[]
def tri(p,uv):
    i=len(V); V.extend(p); F.append(tuple(range(i,i+len(p)))); U.append([((u+0)/T,v) for u,v in uv])
def pv(y): k=(y%12)/6; k=k if k<=1 else 2-k; return .01+.98*k               # ping-pong along the tile, so the texture never seams
wob=[R.uniform(-.09,.09) for _ in range(L)]; hum=[[R.uniform(-.05,.09) for _ in range(L)] for _ in range(2)]
AS=(1,63);YE=(65,75);WH=(77,87);GR=(89,107);GS=(109,127)
def prof(y):
    k=int(y)%L; w=wob[k]; w2=wob[(k+5)%L]
    return [(-4.9,-.20),(-4.0,hum[0][k]),(-3.35+w2,-.03),(-2.72+w,0),(-2.54,0),(-2.33,0),(-.12,0),(.12,0),(2.33,0),(2.54,0),(2.72+w2,0),(3.35+w,-.03),(4.0,hum[1][k]),(4.9,-.20)]
def cols(y):
    dash=(int(y)%6)<3
    return [GS,GS,GR,(1,5),WH,(1,63),YE if dash else (30,33),(63,1),WH,(5,1),GR,GS,GS]
for y in range(L):
    a,b_=prof(y),prof(y+1)
    for i,(u0,u1) in enumerate(cols(y)):
        if (i in (4,8)) and R.random()<.12: u0,u1=(8,12)                    # edge line worn right off in places
        v0=pv(y); v1=pv(y+1) if (y+1)%12 else pv(0)
        tri([(a[i][0],y,a[i][1]),(a[i+1][0],y,a[i+1][1]),(b_[i+1][0],y+1,b_[i+1][1]),(b_[i][0],y+1,b_[i][1])],[(u0,v0),(u1,v0),(u1,v1),(u0,v1)])
def tuft(x,y,h):
    for k in range(3):
        a=k*2.1+R.random(); w=.13; dx,dy=math.cos(a)*w,math.sin(a)*w; lean=(R.uniform(-.12,.12),R.uniform(-.12,.12))
        p=[(x-dx,y-dy,-.1),(x+dx,y+dy,-.1),(x+lean[0],y+lean[1],h)]; uv=[(110,.1),(124,.1),(117,.4)]
        tri(p,uv); tri(p[::-1],uv[::-1])
def rock(x,y,r):
    top=(x+R.uniform(-.03,.03),y,r*.9-.03); ring=[(x+math.cos(k*math.tau/5)*r*R.uniform(.8,1.2),y+math.sin(k*math.tau/5)*r*R.uniform(.8,1.2),-.08) for k in range(5)]
    for k in range(5): tri([ring[k],ring[(k+1)%5],top],[(90,.2),(105,.2),(98,.5)])
for s in (-1,1):
    for _ in range(13): tuft(s*R.uniform(3.5,4.7),R.uniform(.3,11.7),R.uniform(.16,.42))
    for _ in range(5): rock(s*R.uniform(3.0,4.3),R.uniform(.4,11.6),R.uniform(.08,.2))
    # a leaning wooden marker post: something regular to rush past
    x,y=s*3.75,(3.0 if s>0 else 9.0); w=.055; lx=s*.07
    c=[(-w,-w),(w,-w),(w,w),(-w,w)]
    for z0,z1,u in ((-.1,.72,(112,126)),(.72,.9,(78,86))):
        f=lambda q,z:(x+q[0]+lx*z,y+q[1],z)
        for k in range(4): tri([f(c[k],z0),f(c[(k+1)%4],z0),f(c[(k+1)%4],z1),f(c[k],z1)],[(u[0],.1),(u[1],.1),(u[1],.3),(u[0],.3)])
    tri([f(q,.9) for q in c],[(78,.1),(86,.1),(86,.3),(78,.3)])
me=bpy.data.meshes.new('road'); me.from_pydata(V,[],F); uvl=me.uv_layers.new(name='uv')
for p,uv in zip(me.polygons,U):
    p.use_smooth=False
    for li,c in zip(p.loop_indices,uv): uvl.data[li].uv=c
me.materials.append(m); o=bpy.data.objects.new('road',me); sc.collection.objects.link(o); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=DEST+'/road.glb',export_format='GLB',use_selection=True,export_image_format='AUTO')
print('EXPORTED tris',sum(len(p.vertices)-2 for p in me.polygons))
