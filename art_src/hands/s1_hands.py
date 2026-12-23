# First-person right hand + forearm (left = mirror in game). Skin-modifier body, sleeve shell. Elbow at y=0, fingers point +Y, palm faces -Z.
import bpy, bmesh, math, os
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__)); TARGET=int(os.environ.get('TARGET','1500'))
bpy.ops.wm.read_factory_settings(use_empty=True)
V=[];E=[];R=[];ROOT=[None]
def v(p,r,root=False):
    V.append(Vector(p)); R.append(r)
    if root: ROOT[0]=len(V)-1
    return len(V)-1
def e(a,b): E.append((a,b))
el=v((0,0,0),(.050,.044),True); mid=v((0,.15,-.002),(.043,.036)); wr=v((0,.285,-.004),(.031,.023)); e(el,mid); e(mid,wr)
pm=v((0,.330,-.008),(.026,.015)); e(wr,pm); pl=v((-.026,.336,-.008),(.022,.014)); pr=v((.026,.334,-.008),(.022,.014)); e(pm,pl); e(pm,pr)
# four fingers: knuckle -> 3 joints, slight natural curl downward
fingers=((-.030,.375,.088,(.0105,.0095)),(-.010,.380,.096,(.0105,.0095)),(.010,.376,.090,(.0100,.0090)),(.029,.368,.072,(.0090,.0082)))
for x,y0,L,(rx,ry) in fingers:
    k=v((x,y0,-.010),(rx*1.05,ry*1.05)); e(pl if x<-.02 else (pr if x>.02 else pm),k); prev=k
    for i,(f,s) in enumerate(((.38,1),(.34,.94),(.28,.86))):
        yy=y0+sum(q*L for q in (.38,.34,.28)[:i+1]); zz=-.010-.006*(i+1)**1.5
        n=v((x,yy,zz),(rx*s,ry*s)); e(prev,n); prev=n
# thumb: from the base of the palm, out and forward
t0=v((-.036,.312,-.010),(.016,.013)); e(wr,t0); t1=v((-.058,.340,-.014),(.0145,.012)); e(t0,t1); t2=v((-.072,.372,-.016),(.0125,.011)); e(t1,t2); t3=v((-.080,.402,-.018),(.0115,.010)); e(t2,t3)
me=bpy.data.meshes.new('hand'); me.from_pydata([tuple(x) for x in V],E,[]); me.update()
ob=bpy.data.objects.new('hand',me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
ob.modifiers.new('skin','SKIN'); sv=me.skin_vertices[0].data
for i,r in enumerate(R): sv[i].radius=r; sv[i].use_root=(i==ROOT[0])
bpy.ops.object.modifier_apply(modifier='skin')
sub=ob.modifiers.new('sub','SUBSURF'); sub.levels=2; sub.render_levels=2; bpy.ops.object.modifier_apply(modifier='sub')
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
dm=ob.modifiers.new('dec','DECIMATE'); dm.decimate_type='COLLAPSE'; dm.ratio=min(1.0,TARGET/tris(ob)); dm.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='dec')
for p in me.polygons: p.use_smooth=True
print('HAND tris',tris(ob))
# sleeve: a shell over the elbow-to-wrist span of the forearm
b=bmesh.new(); b.from_mesh(me)
for co in ((0,.185,0),(0,.0,0)): pass
bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],dist=.0003,plane_co=(0,.185,0),plane_no=(0,1,0))
b.faces.ensure_lookup_table()
bmesh.ops.delete(b,geom=[f for f in b.faces if f.calc_center_median().y>.185],context='FACES'); b.normal_update()
for vt in b.verts: vt.co+=vt.normal*.014
m=bpy.data.meshes.new('sleeve'); b.to_mesh(m); b.free()
for p in m.polygons: p.use_smooth=True
sl=bpy.data.objects.new('sleeve',m); bpy.context.collection.objects.link(sl)
print('SLEEVE tris',tris(sl))
mt=bpy.data.materials.new('gray'); mt.use_nodes=True; bs=mt.node_tree.nodes['Principled BSDF']; bs.inputs[0].default_value=(.45,.45,.45,1); bs.inputs['Roughness'].default_value=1
for o in bpy.data.objects: o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_hands.blend')
