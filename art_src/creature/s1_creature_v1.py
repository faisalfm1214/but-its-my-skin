# Creature, stage 1 (MODELS.md section 2): one continuous gaunt body + separate crown, horns, hair, teeth. Plain gray.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
rnd=random.Random(7)
# ------------------------------------------------ skeleton (stick figure with radii), metres, Z up, faces -Y
V=[];R=[];E=[];ROOT=0
def v(p,r,root=False):
    V.append(Vector(p)); R.append(r); return len(V)-1
def e(a,b): E.append((a,b))
HY=-.115    # head centre y: stooped forward
pel=v((0,.03,1.02),(.115,.085)); wst=v((0,.015,1.22),(.095,.075)); rib=v((0,-.005,1.44),(.150,.105)); chs=v((0,-.03,1.60),(.165,.110)); upc=v((0,-.06,1.73),(.150,.085))
nk=v((0,-.095,1.83),(.040,.045)); e(pel,wst); e(wst,rib); e(rib,chs); e(chs,upc); e(upc,nk)
prev=nk
for z,r in ((1.865,(.040,.050)),(1.895,(.050,.062)),(1.935,(.066,.080)),(1.985,(.075,.090)),(2.035,(.072,.088)),(2.075,(.056,.072)),(2.095,(.030,.042))):
    n=v((0,HY,z),r); e(prev,n); prev=n
for s in (-1,1):
    c0=v((s*.09,-.06,1.745),(.050,.070)); sh=v((s*.195,-.05,1.725),(.044,.052)); e(upc,c0); e(c0,sh)
    el=v((s*.250,-.04,1.30),(.034,.038)); wr=v((s*.285,-.02,.74),(.026,.028)); pm=v((s*.292,-.02,.60),(.030,.014)); e(sh,el); e(el,wr); e(wr,pm)
    for k,(dx,dz) in enumerate(((-.020,0),(-.007,.012),(.007,.012),(.020,0))):   # four long thin fingers, curled a little
        f0=v((s*(.292+dx),-.02,.60+dz*0),(.0105,.0105)); f1=v((s*(.292+dx),-.03,.46+dz),(.0085,.0085)); f2=v((s*(.292+dx),-.045,.33+dz),(.0055,.0055))
        e(pm,f0); e(f0,f1); e(f1,f2)
    t0=v((s*.268,-.04,.63),(.012,.012)); t1=v((s*.262,-.07,.54),(.0095,.0095)); t2=v((s*.262,-.09,.46),(.0060,.0060)); e(pm,t0); e(t0,t1); e(t1,t2)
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
# ------------------------------------------------ mouth: subdivide the face region, then groove a wide crooked slit
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
def mz(x): return 1.912+.011*(x/.065)+.004*math.sin(x*55)
reg=[f for f in bm.faces if 1.865<f.calc_center_median().z<1.975 and f.calc_center_median().y<HY-.03 and abs(f.calc_center_median().x)<.10]
ed=list({ed_ for f in reg for ed_ in f.edges})
bmesh.ops.subdivide_edges(bm,edges=ed,cuts=2,use_grid_fill=True)
bm.verts.ensure_lookup_table()
for vt in bm.verts:
    p=vt.co
    if p.y<HY-.03 and 1.86<p.z<1.97 and abs(p.x)<.09:
        d=abs(p.z-mz(p.x)); tap=max(0,1-(abs(p.x)/.072)**2)
        w=math.exp(-(d/.0085)**2)*(.35+.65*tap)*(1 if abs(p.x)<.072 else math.exp(-((abs(p.x)-.072)/.01)**2))
        p.y+=.026*w                                                   # dent the slit inward
        p.y+=.006*math.exp(-((p.z-(mz(p.x)-.016))/.010)**2)*tap*-1     # lower lip pushes out a touch
# sunken cheeks, a small crooked nose, a long jaw
for vt in bm.verts:
    p=vt.co
    if p.y<HY-.02:
        if 1.90<p.z<1.965 and .035<abs(p.x)<.08: p.y+=.011*math.exp(-((p.z-1.93)/.03)**2)
        if 1.935<p.z<1.985 and abs(p.x-.004)<.014: p.y-=.014*(1-abs(p.x-.004)/.014)*math.exp(-((p.z-1.955)/.025)**2)
bm.to_mesh(me); bm.free()
dm=ob.modifiers.new('dec','DECIMATE'); dm.decimate_type='COLLAPSE'; dm.ratio=float(os.environ.get('BR','.5')); dm.use_collapse_triangulate=True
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
ZC=head_z(1.985)-0.0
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
# ------------------------------------------------ two small horns
b=bmesh.new()
for s in (-1,1):
    base=Vector((s*.050,HY-.045,head_z(2.065))); path=[]; rr=[]
    for i in range(6):
        t=i/5; path.append(base+Vector((s*.026*t*t+s*.008*t,.014*t*t+.006*t,.064*t-.008*t*t))); rr.append(.0135*(1-t)+.002)
    bt=tube(path,rr,6); mh=bpy.data.meshes.new('h'); bt.to_mesh(mh); bt.free(); b.from_mesh(mh); bpy.data.meshes.remove(mh)
m=bpy.data.meshes.new('horns'); b.to_mesh(m); b.free(); horns=newobj('horns',m)
# ------------------------------------------------ hair: long, thin, wispy, patchy, hanging down the back
b=bmesh.new()
for i in range(36):
    th=math.radians(rnd.uniform(105,255)) if rnd.random()<.85 else math.radians(rnd.choice([80,95,265,280]))
    zs=head_z(rnd.uniform(1.995,2.07)); r=surf_r(th,zs)-.002
    p0=Vector((r*math.sin(th),HY-r*math.cos(th),zs)); L=rnd.uniform(.22,.72) if abs(math.cos(th))>.3 else rnd.uniform(.15,.3)
    pts=[]
    for k in range(7):
        t=k/6; z=zs-L*t
        x=p0.x*(1+.10*t)+.008*math.sin(t*4+i)
        yb=p0.y+.16*t*(1 if p0.y>HY else .3)
        if z<head_z(1.80): yb=max(yb,.082+.012*abs(math.sin(i)))
        pts.append(Vector((x,yb,z)))
    wd=rnd.uniform(.006,.011)
    rows=[]
    for k,pp in enumerate(pts):
        t=k/6; tan=(pts[min(k+1,6)]-pts[max(k-1,0)]).normalized(); side=tan.cross(Vector((0,-1,0))).normalized()*wd*(1-.75*t)
        rows.append((b.verts.new(pp-side),b.verts.new(pp+side)))
    for k in range(6):
        try: b.faces.new((rows[k][0],rows[k][1],rows[k+1][1],rows[k+1][0]))
        except ValueError: pass
m=bpy.data.meshes.new('hair'); b.to_mesh(m); b.free(); hair=newobj('hair',m)
for p in hair.data.polygons: p.use_smooth=True
# ------------------------------------------------ teeth: sharp, uneven, along the groove
b=bmesh.new()
def hit_y(x,z):
    o=Vector((x,HY-.3,z)); h=bvh.ray_cast(o,Vector((0,1,0)),.5); return h[0].y if h[0] else None
for upper in (True,False):
    n=8 if upper else 7
    for i in range(n):
        x=-.060+.118*(i+rnd.uniform(-.25,.25))/(n-1); z0=mz(x)+(.004 if upper else -.004)
        yy=hit_y(x,z0)
        if yy is None: continue
        base=Vector((x,yy+.003,z0)); ln=rnd.uniform(.010,.030)*(1.2 if i in (2,n-3) else 1)
        tip=base+Vector((rnd.uniform(-.006,.006),-.004,(-ln if upper else ln)))
        if rnd.random()<.25: tip+=Vector((rnd.uniform(-.01,.01),0,0))
        cone(b,base,tip,rnd.uniform(.0038,.0058),4)
m=bpy.data.meshes.new('teeth'); b.to_mesh(m); b.free(); teeth=newobj('teeth',m)
parts=[ob,crown,horns,hair,teeth]
print('PIECES',[(o.name,mtris(o)) for o in parts],'TOTAL',sum(mtris(o) for o in parts))
mt=bpy.data.materials.new('gray'); mt.use_nodes=True; bs=mt.node_tree.nodes['Principled BSDF']; bs.inputs[0].default_value=(.45,.45,.45,1); bs.inputs['Roughness'].default_value=1
for o in parts: o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_creature.blend')
