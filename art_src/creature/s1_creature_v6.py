# Creature, stage 1 (MODELS.md section 2): one continuous gaunt body + separate crown, horns, hair, teeth. Plain gray.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
rnd=random.Random(7)
# ------------------------------------------------ skeleton (stick figure with radii), metres, Z up, faces -Y
V=[];R=[];E=[];ROOT=0;FINGERTIPS=[]
def v(p,r,root=False):
    V.append(Vector(p)); R.append(r); return len(V)-1
def e(a,b): E.append((a,b))
HY=-.115    # head centre y: stooped forward
import numpy as _np
pel=v((0,.03,1.02),(.100,.078)); wst=v((0,.015,1.20),(.072,.062)); e(pel,wst)
prev=wst; ribz=[round(z,3) for z in _np.arange(1.30,1.70,.032)]
for i,z in enumerate(ribz):
    t=(z-1.30)/.40; rx=.092+.040*t; ry=.074+.020*t
    k=.020 if i%2==0 else -.012                        # ribs: alternate fat and thin rings up the chest
    n=v((0,.012-.072*t,z),(rx+k,ry+k*.8)); e(prev,n); prev=n
upc=v((0,-.065,1.74),(.115,.072)); e(prev,upc)
nk=v((0,-.095,1.83),(.036,.040)); e(upc,nk)
base=v((0,HY+.040,1.905),(.044,.054)); e(nk,base)       # skull base, tucked behind the face
prev=base
for z,r,y in ((1.960,(.060,.080),HY+.010),(2.030,(.068,.092),HY),(2.100,(.070,.096),HY-.004),(2.165,(.064,.088),HY-.004),(2.208,(.056,.076),HY),(2.236,(.040,.056),HY),(2.250,(.016,.026),HY)):
    n=v((0,y,z),r); e(prev,n); prev=n
    if z==1.960: SK=n
mx=v((0,HY-.036,1.915),(.036,.040)); e(SK,mx)               # narrow maxilla: the upper lip line
hL=v((-.050,HY+.030,1.930),(.016,.018)); hR=v((.050,HY+.030,1.930),(.016,.018)); e(SK,hL); e(SK,hR)
gL=v((-.052,HY+.030,1.875),(.017,.020)); gR=v((.052,HY+.030,1.875),(.017,.020)); e(hL,gL); e(hR,gR)
fL=v((-.034,HY-.040,1.822),(.021,.021)); fR=v((.034,HY-.040,1.822),(.021,.021)); e(gL,fL); e(gR,fR)
chin=v((0,HY-.070,1.816),(.024,.022)); e(fL,chin); e(fR,chin)
for s in (-1,1):
    c0=v((s*.08,-.065,1.745),(.042,.056)); sh=v((s*.175,-.055,1.725),(.038,.046)); e(upc,c0); e(c0,sh)
    el=v((s*.235,-.04,1.30),(.030,.034)); wr=v((s*.270,-.02,.74),(.024,.026)); pm0=v((s*.280,-.02,.66),(.030,.012)); pm=v((s*.285,-.02,.60),(.034,.015)); e(wr,pm0); e(sh,el); e(el,wr); e(pm0,pm)
    FT=[]
    for k,(dx,dz) in enumerate(((-.022,0),(-.008,.006),(.008,.006),(.022,0))):
        f0=v((s*(.285+dx),-.02,.595),(.0115,.0115)); f1=v((s*(.285+dx),-.03,.545+dz),(.0100,.0100)); f2=v((s*(.285+dx),-.042,.505+dz),(.0085,.0085))
        e(pm,f0); e(f0,f1); e(f1,f2); FT.append((s,f2))
    t0=v((s*.262,-.04,.63),(.013,.013)); t1=v((s*.255,-.07,.575),(.0105,.0105)); t2=v((s*.254,-.085,.535),(.0085,.0085)); e(pm,t0); e(t0,t1); e(t1,t2); FT.append((s,t2))
    FINGERTIPS+=[(V[i_]) for _,i_ in FT]
    hp=v((s*.095,.03,.99),(.072,.075)); kn=v((s*.100,-.015,.56),(.048,.052)); an=v((s*.100,.02,.09),(.036,.038)); to=v((s*.100,-.13,.035),(.040,.030))
    e(pel,hp); e(hp,kn); e(kn,an); e(an,to)
# more loops on the long bones so the smoothing has something to round
def refine(maxlen=.20):
    global E
    ch=True
    while ch:
        ch=False; new=[]
        for a,b in E:
            if (V[a]-V[b]).length>maxlen and R[a][0]>.02:
                m=len(V); V.append((V[a]+V[b])/2); R.append(tuple((x+y)/2 for x,y in zip(R[a],R[b]))); new+= [(a,m),(m,b)]; ch=True
            else: new.append((a,b))
        E=new
refine()
me=bpy.data.meshes.new('body'); me.from_pydata([tuple(x) for x in V],E,[]); me.update()
ob=bpy.data.objects.new('creature',me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
ob.modifiers.new('skin','SKIN'); sv=me.skin_vertices[0].data
for i,r in enumerate(R): sv[i].radius=r; sv[i].use_root=(i==0)
bpy.ops.object.modifier_apply(modifier='skin')
sub=ob.modifiers.new('sub','SUBSURF'); sub.levels=1; sub.render_levels=1; bpy.ops.object.modifier_apply(modifier='sub')
# ------------------------------------------------ hollow cheeks and temples, a small pinched nose
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
def sub_region(pred):
    bm.faces.ensure_lookup_table()
    reg=[f for f in bm.faces if pred(f.calc_center_median())]
    bmesh.ops.subdivide_edges(bm,edges=list({e_ for f in reg for e_ in f.edges}),cuts=2,use_grid_fill=True); bm.verts.ensure_lookup_table()
sub_region(lambda c: 1.99<c.z<2.15 and abs(c.x)>.035 and abs(c.y-HY)<.085)       # the two side faces
sub_region(lambda c: 1.96<c.z<2.05 and abs(c.x)<.05 and c.y<HY-.04)              # front eye sockets
for vt in bm.verts:
    p=vt.co
    if abs(p.x)>.030 and 1.99<p.z<2.15 and abs(p.y-HY)<.09:                       # side faces, looking out sideways, fused to the skull
        sx=1 if p.x>0 else -1; v=p.y-(HY+.012)
        for sv in (-1,1): p.x-=sx*.011*math.exp(-(((v-sv*.024)/.012)**2+((p.z-2.095)/.010)**2))     # hollow eye sockets
        p.x+=sx*.011*math.exp(-((v/.007)**2+((p.z-2.068)/.014)**2))                                   # nose
        p.x-=sx*.004*math.exp(-((v/.020)**2+((p.z-2.037)/.0055)**2))                                  # parted lips
    if p.y<HY-.04 and abs(p.x)<.06 and 1.96<p.z<2.05:
        for sx in (-1,1): p.y+=.013*math.exp(-(((p.x-sx*.026)/.014)**2+((p.z-1.998)/.010)**2))        # front eye sockets, the thorns pass over them
for vt in bm.verts:
    p=vt.co
    if p.y<HY-.02:
        if 1.93<p.z<2.00 and .028<abs(p.x)<.075: p.y+=.012*math.exp(-((p.z-1.96)/.03)**2)
        if 1.95<p.z<2.00 and abs(p.x)<.016: p.y-=.016*(1-abs(p.x)/.016)*math.exp(-((p.z-1.972)/.022)**2)
    if 2.03<p.z<2.12 and abs(p.x)>.045: p.x*=1-.10*math.exp(-((p.z-2.075)/.03)**2)   # sunken temples
bm.to_mesh(me); bm.free()
dm=ob.modifiers.new('dec','DECIMATE'); dm.decimate_type='COLLAPSE'; dm.ratio=float(os.environ.get('BR','.8')); dm.use_collapse_triangulate=True
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='dec')
for p in me.polygons: p.use_smooth=True
zs=[x.co.z for x in me.vertices]; lo=min(zs); me.transform(Matrix.Translation((0,0,-lo)))   # feet on the floor
def mtris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
top=max(x.co.z for x in me.vertices); print('BODY tris',mtris(ob),'height',round(top,3),'lowered',round(lo,3))
LO=-lo
# ------------------------------------------------ helpers
def newobj(name,m):
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
def tube(path,radii,sides=5):
    b=bmesh.new(); rings=[]
    for i,p in enumerate(path):
        t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        a=t.cross(Vector((0,0,1)))
        if a.length<.1: a=t.cross(Vector((1,0,0)))
        a.normalize(); c=t.cross(a).normalized()
        rings.append([b.verts.new(p+(a*math.cos(2*math.pi*k/sides)+c*math.sin(2*math.pi*k/sides))*radii[i]) for k in range(sides)])
    for i in range(len(rings)-1):
        for k in range(sides): b.faces.new((rings[i][k],rings[i][(k+1)%sides],rings[i+1][(k+1)%sides],rings[i+1][k]))
    return b
def cone(b,base,tip,r,sides=4):
    d=(tip-base).normalized(); a=d.cross(Vector((0,0,1)))
    if a.length<.1: a=d.cross(Vector((1,0,0)))
    a.normalize(); c=d.cross(a).normalized()
    vs=[b.verts.new(base+(a*math.cos(2*math.pi*k/sides)+c*math.sin(2*math.pi*k/sides))*r) for k in range(sides)]; t=b.verts.new(tip)
    for k in range(sides): b.faces.new((vs[k],vs[(k+1)%sides],t))
    b.faces.new(vs[::-1])
bvh=BVHTree.FromObject(ob,bpy.context.evaluated_depsgraph_get())
def surf_r(theta,zc,y0=HY):    # distance from the head axis to the skin at angle theta (0 = front, toward -y)
    d=Vector((math.sin(theta),-math.cos(theta),0)); o=Vector((0,y0,zc))+d*.25
    hit=bvh.ray_cast(o,-d,.3)
    return (hit[0]-Vector((0,y0,zc))).length if hit[0] else .08
# ------------------------------------------------ crown of thorns, pulled down over the eyes as a blindfold
ZC=1.985+LO*0   # eye line (body already lowered, so measure after)
def head_z(z): return z+LO
ZC=head_z(1.995)
b=bmesh.new(); thorns=[]
vines=((0.0,.0135,5,0.7,.0085),(-.012,.012,4,2.3,.0085),(.010,.010,6,4.0,.0075),(-.026,.014,3,5.1,.0075))
for (dz,amp,fq,ph,rad) in vines:
    path=[];rr=[]
    N=22
    for i in range(N+1):
        th=2*math.pi*i/N; r=surf_r(th,ZC+dz)-.003
        z=ZC+dz+amp*math.sin(fq*th+ph)
        path.append(Vector((r*math.sin(th),HY-r*math.cos(th),z))); rr.append(rad)
    path[-1]=path[0].copy()
    bt=tube(path,rr,5); me_t=bpy.data.meshes.new('t'); bt.to_mesh(me_t); bt.free()
    b.from_mesh(me_t); bpy.data.meshes.remove(me_t)
    for i in range(0,N,2):
        if rnd.random()<.75:
            p=path[i]; n=Vector((p.x,p.y-HY,0)).normalized(); n=(n+Vector((0,0,rnd.uniform(-.5,.5)))).normalized()
            cone(b,p,p+n*rnd.uniform(.016,.030),.0042)
m=bpy.data.meshes.new('crown'); b.to_mesh(m); b.free(); crown=newobj('crown',m)
# ------------------------------------------------ two short horns: thick ridged bases, sweeping out then curling back and up
b=bmesh.new()
for s_ in (-1,1):
    base=Vector((s_*.036,HY-.006,head_z(2.200))); path=[]; rr=[]
    N=9
    for i in range(N+1):
        t=i/N
        path.append(base+Vector((s_*(.085*t**1.3),.030*t**1.6-.010*t,.085*math.sin(t*1.45)-.020*t*t)))
        ridge=1+.16*math.sin(t*26)*(1-t)
        rr.append((.0185*(1-t)**.8+.0022)*ridge)
    bt=tube(path,rr,7); mh=bpy.data.meshes.new('h'); bt.to_mesh(mh); bt.free(); b.from_mesh(mh); bpy.data.meshes.remove(mh)
m=bpy.data.meshes.new('horns'); b.to_mesh(m); b.free(); horns=newobj('horns',m)
for p in horns.data.polygons: p.use_smooth=True
# ------------------------------------------------ hair: SCP-096 style, a heavy lank curtain from the whole scalp down past the hips; face and mouth left clear
b=bmesh.new()
def strand(i,th,zs,L,wd,sway):
    r=surf_r(th,zs)-.003
    p0=Vector((r*math.sin(th),HY-r*math.cos(th),zs)); pts=[]
    NS=5
    for k in range(NS+1):
        t=k/NS; z=zs-L*t
        out=1.0+.55*min(1,t*3)                     # leaves the skull, then hangs
        x=p0.x*out+sway*math.sin(t*3.1+i)*t
        y=HY+(p0.y-HY)*out+.010*math.sin(t*5+i*1.7)*t
        if z<head_z(1.82):                          # past the shoulders: rest on the back/chest, never through them
            y=max(y,.07+.030*abs(math.sin(i*.7))) if p0.y>HY else min(y,-.135-.012*abs(math.sin(i)))
        pts.append(Vector((x,y,z)))
    rows=[]
    for k,pp in enumerate(pts):
        t=k/NS; tan=(pts[min(k+1,NS)]-pts[max(k-1,0)]).normalized(); side=tan.cross(Vector((0,-1,0))).normalized()*wd*(1-.80*t**1.5)
        rows.append((b.verts.new(pp-side),b.verts.new(pp+side)))
    for k in range(NS):
        try: b.faces.new((rows[k][0],rows[k][1],rows[k+1][1],rows[k+1][0]))
        except ValueError: pass
for i in range(380):
    side_hair=rnd.random()<.42
    th=math.radians(rnd.choice([1,-1])*rnd.uniform(62,100)) if side_hair else math.radians(rnd.uniform(100,260))
    back=math.cos(th)<0
    zs=head_z(rnd.uniform(2.06,2.20))
    L=rnd.uniform(.6,1.30) if back else (rnd.uniform(.45,1.0) if side_hair else rnd.uniform(.2,.4))
    if rnd.random()<.12: L*=.5
    strand(i,th,zs,L,rnd.uniform(.0045,.010),rnd.uniform(.006,.022))
m=bpy.data.meshes.new('hair'); b.to_mesh(m); b.free(); hair=newobj('hair',m)
for p in hair.data.polygons: p.use_smooth=True
# ------------------------------------------------ teeth: sharp, uneven, along the groove
b=bmesh.new()
def hit_y(x,z):
    o=Vector((x,HY-.3,z)); h=bvh.ray_cast(o,Vector((0,1,0)),.5); return h[0].y if h[0] else None
def up_hit(x,y,z):
    h=bvh.ray_cast(Vector((x,y,z)),Vector((0,0,1)),.25); return h[0].z if h[0] else None
def dn_hit(x,y,z):
    h=bvh.ray_cast(Vector((x,y,z)),Vector((0,0,-1)),.25); return h[0].z if h[0] else None
NT=0
# upper row: along the front of the maxilla, pointing down
for k in range(11):
    ang=math.radians(-78+156*k/10); x=.033*math.sin(ang); y=HY-.036-.030*math.cos(ang)
    zt=up_hit(x,y,head_z(1.84))
    if zt is None: continue
    c=math.cos(ang); ln=(.020+.010*c)*rnd.uniform(.92,1.08); rad=.0036+.0014*c
    base=Vector((x,y,zt+.003)); cone(b,base,base+Vector((-x*.05,-.006,-ln)),rad,8); NT+=1
# lower row: along the jaw U, offset so the rows interlock, pointing up
poly=[(-.052,HY+.030),(-.034,HY-.040),(0,HY-.070),(.034,HY-.040),(.052,HY+.030)]
pts=[]
for (p0,p1) in zip(poly[:-1],poly[1:]):
    L=math.hypot(p1[0]-p0[0],p1[1]-p0[1]); n=max(2,int(L/.0125))
    for j in range(n): t=j/n; pts.append((p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t))
for i,(x,y) in enumerate(pts):
    if abs(x)>.043: continue
    zt=dn_hit(x,y,head_z(1.90))
    if zt is None: continue
    c=1-(x/.06)**2; ln=(.028+.014*c)*rnd.uniform(.92,1.08)
    base=Vector((x,y,zt-.003)); cone(b,base,base+Vector((0,-.004,ln)),.0030+.0011*c,8); NT+=1
print('TEETH',NT)
m=bpy.data.meshes.new('teeth'); b.to_mesh(m); b.free(); teeth=newobj('teeth',m)
# ------------------------------------------------ long curved nails
b=bmesh.new()
for idx,tip in enumerate(FINGERTIPS):
    side=1 if tip.x>0 else -1; thumb=(idx%5==4)
    base=tip+Vector((0,-.004,LO-.004)); path=[]; rr=[]
    ln=rnd.uniform(.075,.105) if not thumb else .07
    for i in range(6):
        t=i/5; path.append(base+Vector((side*(.012*t*t if thumb else 0),-.030*t**2,-ln*t+.002*t))); rr.append(.0075*(1-t)+.0012)
    bt=tube(path,rr,4); mh=bpy.data.meshes.new('n'); bt.to_mesh(mh); bt.free(); b.from_mesh(mh); bpy.data.meshes.remove(mh)
m=bpy.data.meshes.new('nails'); b.to_mesh(m); b.free(); nails=newobj('nails',m)
# ------------------------------------------------ shrink the head 20% (final coordinates), blended smoothly into the neck
KH=.80; ZP=1.79; YP=-.105
def sst(t): t=max(0,min(1,t)); return t*t*(3-2*t)
def shrink(o):
    for vt in o.data.vertices:
        p=vt.co
        if p.z>ZP:
            k=1+(KH-1)*sst((p.z-ZP)/.08); vt.co=Vector((p.x*k,YP+(p.y-YP)*k,ZP+(p.z-ZP)*KH))
    o.data.update()
for o in (ob,crown,horns,teeth): shrink(o)
print('HEAD top',max(v_.co.z for v_ in ob.data.vertices))
bpy.data.objects.remove(hair)
parts=[ob,crown,horns,teeth,nails]
print('PIECES',[(o.name,mtris(o)) for o in parts],'TOTAL',sum(mtris(o) for o in parts))
mt=bpy.data.materials.new('gray'); mt.use_nodes=True; bs=mt.node_tree.nodes['Principled BSDF']; bs.inputs[0].default_value=(.45,.45,.45,1); bs.inputs['Roughness'].default_value=1
for o in parts: o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_creature.blend')
