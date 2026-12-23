# Marcus v3, stage 1: one continuous smooth low-poly body (Skin modifier -> subsurf -> decimate). No old meshes or materials.
import bpy, bmesh, math, os
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__)); TARGET=int(os.environ.get('TARGET','2300'))
bpy.ops.wm.read_factory_settings(use_empty=True)
V=[]; E=[]; R=[]; ROOT=None
def v(p,r,root=False):
    V.append(Vector(p)); R.append(r)
    global ROOT
    if root: ROOT=len(V)-1
    return len(V)-1
def e(a,b): E.append((a,b))
# spine (jacket and shirt volume built into the radii)
pel=v((0,0,.93),(.165,.125),True); wst=v((0,0,1.12),(.140,.115)); chs=v((0,0,1.33),(.185,.140)); upc=v((0,0,1.46),(.180,.115)); nck=v((0,0,1.53),(.046,.048))
e(pel,wst); e(wst,chs); e(chs,upc); e(upc,nck)
nk2=v((0,.004,1.57),(.046,.050)); h1=v((0,.014,1.645),(.070,.088)); h2=v((0,.014,1.695),(.086,.102)); h3=v((0,.010,1.735),(.068,.088)); e(nck,nk2); e(nk2,h1); e(h1,h2); e(h2,h3)
for s in (-1,1):
    sh0=v((s*.12,0,1.46),(.065,.09)); sh=v((s*.245,0,1.45),(.060,.068)); el=v((s*.295,0,1.17),(.047,.052)); wr=v((s*.34,0,.925),(.034,.038)); hd=v((s*.358,0,.845),(.036,.022))
    e(upc,sh0); e(sh0,sh); e(sh,el); e(el,wr); e(wr,hd)
    hp=v((s*.09,0,.90),(.098,.10)); kn=v((s*.095,0,.50),(.068,.072)); an=v((s*.095,0,.15),(.058,.062)); to=v((s*.095,-.115,.062),(.060,.056))
    e(pel,hp); e(hp,kn); e(kn,an); e(an,to)
me=bpy.data.meshes.new('body'); me.from_pydata([tuple(x) for x in V],E,[]); me.update()
ob=bpy.data.objects.new('marcus',me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
bpy.ops.object.mode_set(mode='OBJECT')
ob.modifiers.new('skin','SKIN')
sv=me.skin_vertices[0].data
for i,r in enumerate(R): sv[i].radius=r; sv[i].use_root=(i==ROOT)
for m in ('skin',):
    bpy.ops.object.modifier_apply(modifier=m)
sub=ob.modifiers.new('sub','SUBSURF'); sub.levels=2; sub.render_levels=2
bpy.ops.object.modifier_apply(modifier='sub')
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
print('AFTERSUB',tris(ob))
zs0=[x.co.z for x in me.vertices]; lo=min(zs0); hi=max(zs0); k=1.80/(hi-lo)
for x in me.vertices: x.co.z=(x.co.z-lo)*k; x.co.x*=1.0; x.co.y*=1.0
piv=Vector((0,.01,1.58))
cur=max(x.co.z for x in me.vertices)
for x in me.vertices:
    if x.co.z>1.58:
        t=min(1,(x.co.z-1.58)/.05); t=t*t*(3-2*t); x.co=piv+(x.co-piv)*(1+.26*t)
        x.co.z=x.co.z
for x in me.vertices: x.co.z=min(x.co.z,10)
hi2=max(x.co.z for x in me.vertices); k2=1.80/hi2
for x in me.vertices: x.co.z*=k2
bm=bmesh.new(); bm.from_mesh(me)
# nose and brow ridge so the face has a profile to paint onto (kept soft)
for vt in bm.verts:
    p=vt.co
    if p.y<0 and 1.655<p.z<1.70 and abs(p.x)<.022: vt.co.y-=0.022*(1-abs(p.x)/.022)*(1-abs(p.z-1.678)/.025)
bm.to_mesh(me); bm.free()
dm=ob.modifiers.new('dec','DECIMATE'); dm.decimate_type='COLLAPSE'; dm.ratio=min(1.0,TARGET/ tris(ob)); dm.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='dec')
for p in me.polygons: p.use_smooth=True
zs=[x.co.z for x in me.vertices]; xs=[x.co.x for x in me.vertices]
hz=[x.co.z for x in me.vertices if x.co.z>1.5 and abs(x.co.x)<.12]
print('BODY tris',tris(ob),'height',round(max(zs)-min(zs),3),'min z',round(min(zs),3),'head',round(max(hz)-1.5,3))
me.transform(__import__('mathutils').Matrix.Translation((0,0,-min(zs))))
# ---- shells: hair, collar, jacket hem (only these three are separate) ----
def shell(name,planes,pred,off):
    b=bmesh.new(); b.from_mesh(me)
    for co,no in planes: bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],dist=0.0003,plane_co=co,plane_no=no)
    b.faces.ensure_lookup_table()
    drop=[f for f in b.faces if not pred(f.calc_center_median(),f.normal)]
    bmesh.ops.delete(b,geom=drop,context='FACES'); b.normal_update()
    for vt in b.verts: vt.co+=vt.normal*off
    m=bpy.data.meshes.new(name); b.to_mesh(m); b.free()
    for p in m.polygons: p.use_smooth=True
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
top=max(x.co.z for x in me.vertices)
shell('hair',[((0,0,top-.095),(0,0,1))],lambda c,n: c.z>top-.095 and (c.y>-0.03 or c.z>top-.06),0.010)
shell('collar',[((0,0,1.50),(0,0,1)),((0,0,1.57),(0,0,1))],lambda c,n: 1.50<c.z<1.57 and abs(c.x)<.11,0.012)
shell('hem',[((0,0,.84),(0,0,1)),((0,0,.95),(0,0,1))],lambda c,n: .84<c.z<.95 and abs(c.x)<.22 and abs(c.y)<.17,0.011)
print('SHELL tris',[ (o.name,tris(o)) for o in bpy.data.objects if o.name!='marcus'])
# plain gray matte material
mt=bpy.data.materials.new('gray'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value=(.45,.45,.45,1); b.inputs['Roughness'].default_value=1
for o in bpy.data.objects: o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_mesh.blend')
