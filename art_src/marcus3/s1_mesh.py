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
pel=v((0,0,.93),(.165,.135),True); wst=v((0,0,1.12),(.145,.128)); chs=v((0,0,1.33),(.190,.155)); upc=v((0,0,1.46),(.180,.115)); nck=v((0,0,1.50),(.046,.048)); e(pel,wst); e(wst,chs); e(chs,upc); e(upc,nck)
prev=nck
for z,r,y in ((1.535,(.046,.050),.004),(1.575,(.044,.058),.010),(1.60,(.068,.080),.012),(1.64,(.088,.100),.014),(1.69,(.096,.110),.014),(1.735,(.090,.104),.012),(1.760,(.066,.080),.010),(1.773,(.030,.046),.008)):
    n=v((0,y,z),r); e(prev,n); prev=n
for s in (-1,1):
    sh0=v((s*.12,0,1.46),(.065,.09)); sh=v((s*.245,0,1.45),(.060,.068)); el=v((s*.295,0,1.17),(.047,.052)); wr=v((s*.34,0,.925),(.034,.038)); hd=v((s*.36,0,.85),(.040,.030))
    e(upc,sh0); e(sh0,sh); e(sh,el); e(el,wr); e(wr,hd)
    hp=v((s*.09,0,.90),(.098,.10)); kn=v((s*.095,0,.50),(.068,.072)); an=v((s*.095,0,.15),(.064,.068)); to=v((s*.095,-.13,.068),(.066,.062))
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

import numpy as np
def fit_profiles(me):
    P=lambda xs,ys:(lambda z:np.interp(z,xs,ys))
    # head: egg skull with a defined jaw. t=0 chin .. 1 crown
    CH,TOP=1.565,1.80
    Wp=P([0,.08,.2,.4,.6,.8,.92,.98,1],[.034,.058,.074,.082,.085,.076,.057,.032,.004])
    for lo,hi,Wf,Df,y0,xr in ((CH,TOP,lambda z:Wp((z-CH)/(TOP-CH)),lambda z:1.22*Wp((z-CH)/(TOP-CH)),.012,.14),):
        vs=[v for v in me.vertices if lo<=v.co.z<=hi and (xr is None and abs(v.co.x)<Wf(v.co.z)*1.35+.01 or xr is not None and abs(v.co.x)<xr)]
        bins={}
        for v in vs: bins.setdefault(round(v.co.z/.006),[]).append(v)
        for k,vl in bins.items():
            z=k*.006; z=min(max(z,lo),hi); cw=max(abs(v.co.x) for v in vl); cd=max(abs(v.co.y-y0) for v in vl)
            if cw<1e-4 or cd<1e-4: continue
            for v in vl:
                v.co.x*=Wf(z)/cw; v.co.y=y0+(v.co.y-y0)*Df(z)/cd
zs0=[x.co.z for x in me.vertices]; lo=min(zs0); hi=max(zs0); k=1.80/(hi-lo)
for x in me.vertices: x.co.z=(x.co.z-lo)*k
hi2=max(x.co.z for x in me.vertices); print('HEIGHT',round(hi2,3))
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
