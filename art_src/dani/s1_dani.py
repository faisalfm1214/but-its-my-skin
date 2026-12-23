# Dani, stage 1: one continuous smooth low-poly body (Skin -> subsurf -> decimate). Coat, beanie, hair and ponytail are shells.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix
OUT=os.path.dirname(os.path.abspath(__file__)); TARGET=int(os.environ.get('TARGET','2300')); H=1.68
bpy.ops.wm.read_factory_settings(use_empty=True)
V=[];E=[];R=[];ROOT=[None]
def v(p,r,root=False):
    V.append(Vector(p)); R.append(r)
    if root: ROOT[0]=len(V)-1
    return len(V)-1
def e(a,b): E.append((a,b))
pel=v((0,0,.89),(.150,.115),True); wst=v((0,0,1.05),(.108,.098)); chs=v((0,-.004,1.22),(.148,.124)); upc=v((0,0,1.34),(.145,.100)); nck=v((0,.004,1.40),(.036,.038)); e(pel,wst); e(wst,chs); e(chs,upc); e(upc,nck)
prev=nck
for z,r,y in ((1.435,(.036,.040),.004),(1.470,(.036,.046),.010),(1.498,(.056,.068),.012),(1.530,(.074,.086),.014),(1.575,(.080,.094),.014),(1.620,(.076,.090),.012),(1.648,(.056,.070),.010),(1.664,(.028,.040),.008)):
    n=v((0,y,z),r); e(prev,n); prev=n
for s in (-1,1):
    sh0=v((s*.100,0,1.36),(.055,.075)); sh=v((s*.205,0,1.345),(.050,.058)); el=v((s*.255,0,1.09),(.038,.043)); wr=v((s*.295,0,.86),(.028,.031)); hd=v((s*.312,0,.79),(.034,.026))
    e(upc,sh0); e(sh0,sh); e(sh,el); e(el,wr); e(wr,hd)
    hp=v((s*.078,0,.84),(.092,.095)); kn=v((s*.082,0,.47),(.056,.060)); an=v((s*.084,0,.14),(.050,.054)); to=v((s*.084,-.115,.060),(.052,.050))
    e(pel,hp); e(hp,kn); e(kn,an); e(an,to)
me=bpy.data.meshes.new('body'); me.from_pydata([tuple(x) for x in V],E,[]); me.update()
ob=bpy.data.objects.new('dani',me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
ob.modifiers.new('skin','SKIN'); sv=me.skin_vertices[0].data
for i,r in enumerate(R): sv[i].radius=r; sv[i].use_root=(i==ROOT[0])
bpy.ops.object.modifier_apply(modifier='skin')
sub=ob.modifiers.new('sub','SUBSURF'); sub.levels=2; sub.render_levels=2; bpy.ops.object.modifier_apply(modifier='sub')
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
zs0=[x.co.z for x in me.vertices]; lo=min(zs0); hi=max(zs0); k=H/(hi-lo)
for x in me.vertices: x.co.z=(x.co.z-lo)*k
bm=bmesh.new(); bm.from_mesh(me)
for vt in bm.verts:                                              # soft nose, brow and a defined chin
    p=vt.co
    if p.y<0 and 1.505<p.z<1.560 and abs(p.x)<.018: p.y-=.018*(1-abs(p.x)/.018)*(1-abs(p.z-1.532)/.028)
    if p.y<0 and 1.455<p.z<1.485 and abs(p.x)<.03: p.y-=.006*(1-abs(p.x)/.03)
bm.to_mesh(me); bm.free()
vg=ob.vertex_groups.new(name='head')
for x in me.vertices: vg.add([x.index],1.0 if x.co.z>1.42 else 0.0,'REPLACE')
dm=ob.modifiers.new('dec','DECIMATE')
dm.use_symmetry=True; dm.symmetry_axis='X'; dm.vertex_group='head'; dm.vertex_group_factor=1.0; dm.invert_vertex_group=True; dm.decimate_type='COLLAPSE'; dm.ratio=min(1.0,TARGET/tris(ob)); dm.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='dec')
for p in me.polygons: p.use_smooth=True
zs=[x.co.z for x in me.vertices]; me.transform(Matrix.Translation((0,0,-min(zs))))
print('BODY tris',tris(ob),'height',round(max(zs)-min(zs),3))
def shell(name,planes,pred,off,grow=None):
    b=bmesh.new(); b.from_mesh(me)
    for co,no in planes: bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],dist=0.0003,plane_co=co,plane_no=no)
    b.faces.ensure_lookup_table()
    drop=[f for f in b.faces if not pred(f.calc_center_median(),f.normal)]
    bmesh.ops.delete(b,geom=drop,context='FACES'); b.normal_update()
    for vt in b.verts: vt.co+=vt.normal*(off if grow is None else grow(vt.co))
    m=bpy.data.meshes.new(name); b.to_mesh(m); b.free()
    for p in m.polygons: p.use_smooth=True
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
top=max(x.co.z for x in me.vertices)
shell('beanie',[((0,0,top-.080),(0,0,1))],lambda c,n: c.z>top-.080,0.013)                       # knit cap pulled over the skull
shell('cuff',[((0,0,top-.080),(0,0,1)),((0,0,top-.048),(0,0,1))],lambda c,n: top-.080<c.z<top-.048,0.024)   # the folded knit cuff
shell('hair',[((0,0,top-.150),(0,0,1)),((0,0,top-.080),(0,0,1))],lambda c,n: top-.150<c.z<top-.080 and (c.y>-.015 or abs(c.x)>.06),0.010)
shell('collar',[((0,0,1.35),(0,0,1)),((0,0,1.42),(0,0,1))],lambda c,n: 1.35<c.z<1.42 and abs(c.x)<.10,0.014)
# (no coat shell: the coat is painted into the texture)
# ponytail: a tapering braid of hair from the back of the head, tied once
b=bmesh.new(); pts=[Vector((0,.082,top-.062)),Vector((0,.128,top-.085)),Vector((0,.150,top-.150)),Vector((0,.155,top-.260)),Vector((0,.150,top-.380)),Vector((0,.140,top-.470))]
rad=[.030,.034,.032,.026,.020,.008]; rings=[]
for i,p in enumerate(pts):
    t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); a=t.cross(Vector((1,0,0))).normalized(); c=t.cross(a).normalized()
    rings.append([b.verts.new(p+(a*math.cos(2*math.pi*j/6)+c*math.sin(2*math.pi*j/6))*rad[i]) for j in range(6)])
for i in range(len(rings)-1):
    for j in range(6): b.faces.new((rings[i][j],rings[i][(j+1)%6],rings[i+1][(j+1)%6],rings[i+1][j]))
b.faces.new(rings[0][::-1])
m=bpy.data.meshes.new('ponytail'); b.to_mesh(m); b.free()
for p in m.polygons: p.use_smooth=True
pt=bpy.data.objects.new('ponytail',m); bpy.context.collection.objects.link(pt)
print('SHELL tris',[(o.name,tris(o)) for o in bpy.data.objects if o.name!='dani'],'TOTAL',sum(tris(o) for o in bpy.data.objects))
mt=bpy.data.materials.new('gray'); mt.use_nodes=True; bs=mt.node_tree.nodes['Principled BSDF']; bs.inputs[0].default_value=(.45,.45,.45,1); bs.inputs['Roughness'].default_value=1
for o in bpy.data.objects: o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s1_dani.blend')
