# Step B: dress the Quaternius base: jacket, shirt, jeans, boots, hair, beard, backpack. Everything stays skinned to the original rig.
import bpy, bmesh, math, os
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/a_base.blend')
body=bpy.data.objects['SuperHero_Male']; arm=bpy.data.objects['Armature']
PAL={'skin':'#3d281e','hair':'#1a1412','beard':'#221814','jacket':'#474a2e','jacket_dk':'#34371f','shirt':'#7a2626','jeans':'#1e2430',
     'boot':'#2a1e18','sole':'#14100e','strap':'#1c1c1a','pack':'#3a3a2c','pack_dk':'#2a2a20','metal':'#5b5f66','lens':'#b8ad92','steel':'#3f434a'}
SUF=os.environ.get('SUF','')
if SUF=='_dead':
    PAL.update(skin='#403c3a',jacket='#3a3d28',jacket_dk='#2a2c1a',shirt='#3c1214',jeans='#191e28',hair='#15110f',beard='#1c1410')
KEYS=list(PAL)
names={g.index:g.name for g in body.vertex_groups}

# --- 1. head to 7 heads tall (the base is ~7.6): scale head and neck up about the neck base
PIV=Vector((0,0.03,1.555)); S=0.12
for v in body.data.vertices:
    if v.co.z>1.555:
        t=min(1,(v.co.z-1.555)/0.045); t=t*t*(3-2*t)
        v.co=PIV+(v.co-PIV)*(1+S*t)
zs=[v.co.z for v in body.data.vertices]; HEIGHT=max(zs)
CHIN=1.555+(1.575-1.555)*(1+S); TOP=HEIGHT; HEADH=TOP-CHIN
print('HEIGHT',round(HEIGHT,3),'head',round(HEADH,3),'heads tall',round(HEIGHT/HEADH,2))
HW=0.092*(1+S)

# --- 2. classify every face
bm=bmesh.new(); bm.from_mesh(body.data); bm.faces.ensure_lookup_table(); dl=bm.verts.layers.deform.active
for co,no in (((0,0,0.88),(0,0,1)),((0,0,0.95),(0,0,1)),((0,0,0.22),(0,0,1)),((0,0,1.56),(0,0,1)),((0.70,0,0),(1,0,0)),((-0.70,0,0),(1,0,0)),((0.05,0,0),(1,0,0)),((-0.05,0,0),(1,0,0)),((0,0,1.5),(0,0,1)),((0,0,CHIN+0.70*HEADH),(0,0,1)),((0,0,CHIN+0.55*HEADH),(0,0,1))):
    if no[2]==0:   # vertical cuts only below the chin so the head keeps its shape
        low=[f for f in bm.faces if f.calc_center_median().z<1.52]
        g=list({v for f in low for v in f.verts})+list({e for f in low for e in f.edges})+low
    else: g=bm.verts[:]+bm.edges[:]+bm.faces[:]
    bmesh.ops.bisect_plane(bm,geom=g,dist=0.0005,plane_co=co,plane_no=no)
bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
bm.to_mesh(body.data)
cats=[]
for f in bm.faces:
    acc={}
    for v in f.verts:
        for gi,w in v[dl].items(): acc[names[gi]]=acc.get(names[gi],0)+w
    d=max(acc,key=acc.get).lower() if acc else ''
    c=f.calc_center_median(); z=c.z
    x=abs(c.x)
    if z>1.56: cat='head'
    elif x>0.70: cat='hand'
    elif z<0.22: cat='boot'
    elif z<0.95: cat='jeans'
    else: cat='jacket'
    cats.append(cat)
import collections; print(collections.Counter(cats))
tri=lambda f:len(f.verts)-2

def part(name,pred,offset,col,smooth=0):
    m=body.data.copy(); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    o.parent=arm
    mod=o.modifiers.new('Armature','ARMATURE'); mod.object=arm
    b=bmesh.new(); b.from_mesh(m); b.faces.ensure_lookup_table()
    drop=[f for f in b.faces if not pred(f,cats[f.index])]
    bmesh.ops.delete(b,geom=drop,context='FACES')
    b.verts.ensure_lookup_table(); b.normal_update()
    if smooth: bmesh.ops.smooth_vert(b,verts=b.verts[:],factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True) if False else None
    for _ in range(smooth): 
        for v in b.verts:
            if v.link_edges and not v.is_boundary: v.co=v.co.lerp(sum((e.other_vert(v).co for e in v.link_edges),Vector())/len(v.link_edges),0.5)
    b.normal_update()
    for v in b.verts: v.co+=v.normal*offset
    cl=b.faces.layers.int.new('col')
    for f in b.faces: f[cl]=KEYS.index(col(f) if callable(col) else col)
    b.to_mesh(m); b.free(); return o

def opening(f):          # the open front of the jacket, where the red shirt shows
    c=f.calc_center_median(); return abs(c.x)<0.05 and f.normal.y<-0.15 and 0.95<c.z<1.5
def shirt_f(f): c=f.calc_center_median(); return abs(c.x)<0.06 and f.normal.y<-0.15 and 0.93<c.z<1.5
def chest(f): c=f.calc_center_median(); return c.z>0.9
parts=[]
parts.append(part('jacket',lambda f,c:(c=='jacket' or (c=='jeans' and f.calc_center_median().z>0.86)) and not opening(f),0.027,'jacket',smooth=3))
parts.append(part('shirt',lambda f,c:c=='jacket' and shirt_f(f),0.008,'shirt',smooth=2))
parts.append(part('jeans',lambda f,c:c=='jeans' or (c=='boot' and f.calc_center_median().z>0.2),0.017,'jeans',smooth=4))
parts.append(part('boots',lambda f,c:c=='boot' or f.calc_center_median().z<0.25,0.024,'boot',smooth=2))
# skin: only head and hands stay uncovered
skin=part('skin',lambda f,c:c in('head','hand'),0.0,'skin')
parts.append(skin)
# hair and beard shells off the head faces
def hair_f(f,c):
    if c!='head': return False
    p=f.calc_center_median(); zn=(p.z-CHIN)/HEADH
    if abs(p.x)>HW*0.93: return False
    return zn>0.70 or (zn>0.55 and p.y>0.01)
def beard_f(f,c):
    if c!='head': return False
    p=f.calc_center_median(); zn=(p.z-CHIN)/HEADH
    return p.y<0.02 and zn<0.34 and zn>-0.02 or (p.y<0.02 and zn<0.52 and abs(p.x)>HW*0.8)
parts.append(part('hair',hair_f,0.012,'hair',smooth=1))
# clean-shaven: mid-to-late 20s, no beard shell

# --- 3. backpack and straps (rigid, weighted to spine_03)
def box_obj(name,c,size,col):
    m=bpy.data.meshes.new(name); b=bmesh.new()
    cx,cy,cz=c; sx,sy,sz=size
    bmesh.ops.create_cube(b,size=1.0); 
    for v in b.verts: v.co=Vector((cx+v.co.x*sx,cy+v.co.y*sy,cz+v.co.z*sz))
    cl=b.faces.layers.int.new('col')
    for f in b.faces: f[cl]=KEYS.index(col)
    b.to_mesh(m); b.free()
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    return o
def slab_obj(name,pts,w,t,col):
    m=bpy.data.meshes.new(name); b=bmesh.new(); cl=b.faces.layers.int.new('col')
    for p0,p1 in zip(pts,pts[1:]):
        p0=Vector(p0);p1=Vector(p1); d=(p1-p0).normalized(); s=Vector((1,0,0)); n=d.cross(s).normalized(); s=n.cross(d).normalized()
        vs=[b.verts.new(P+s*a*w/2+n*bb*t/2) for P in(p0,p1) for a in(-1,1) for bb in(-1,1)]
        for q in((0,1,3,2),(4,6,7,5),(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6)):
            try: f=b.faces.new([vs[i] for i in q]); f[cl]=KEYS.index(col)
            except ValueError: pass
    b.to_mesh(m); b.free(); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
rigid=[]  # backpack removed; shoulder straps stay
for o in rigid:
    o.parent=arm; vg=o.vertex_groups.new(name='spine_03'); vg.add(list(range(len(o.data.vertices))),1.0,'REPLACE')
    mod=o.modifiers.new('Armature','ARMATURE'); mod.object=arm
parts+=rigid

# --- 4. remove the original body and join everything
bpy.data.objects.remove(body,do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
ob=bpy.context.active_object; ob.name='marcus'; ob.data.name='marcus'
ob['chin']=CHIN; ob['top']=TOP; ob['hw']=HW
print('TRIS',sum(len(p.vertices)-2 for p in ob.data.polygons),'mods',[m.type for m in ob.modifiers])
# palette UVs, as before
import numpy as np
random=np.random.RandomState(7); CELL=8; N=CELL*8
px=np.ones((N,N,4),dtype=np.float32)
for i,k in enumerate(KEYS):
    c=np.array([int(PAL[k][j:j+2],16)/255 for j in(1,3,5)]); cx,cy=(i%8)*CELL,(i//8)*CELL
    px[cy:cy+CELL,cx:cx+CELL,:3]=np.clip(c*(1+random.uniform(-.07,.07,(CELL,CELL,1))),0,1)
img=bpy.data.images.new('marcus_palette',N,N); img.pixels=px.reshape(-1).tolist(); img.filepath_raw=OUT+'/marcus_palette.png'; img.file_format='PNG'; img.save()
b=bmesh.new(); b.from_mesh(ob.data); cl=b.faces.layers.int.get('col')
while b.loops.layers.uv: b.loops.layers.uv.remove(b.loops.layers.uv[0])
uvl=b.loops.layers.uv.new('UVMap')
for f in b.faces:
    i=f[cl]; u=((i%8)+.5)*CELL/N; v=((i//8)+.5)*CELL/N
    for l in f.loops: l[uvl].uv=(u,v)
for f in b.faces: f.smooth=True
b.to_mesh(ob.data); b.free()
ob.data.materials.clear()
mt=bpy.data.materials.new('marcus_mat'); mt.use_nodes=True; tn=mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image=img; tn.interpolation='Closest'
bs=mt.node_tree.nodes['Principled BSDF']; mt.node_tree.links.new(tn.outputs[0],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=1.0
ob.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/b_dressed'+SUF+'.blend')
