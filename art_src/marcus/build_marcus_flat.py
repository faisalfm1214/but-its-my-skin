# Marcus, T-pose, PS1 style. Run: Blender --background --python build_marcus.py
# Z up, faces -Y, 1 unit = 1 m. His right hand (holding the flashlight) is on -X.
import bpy, bmesh, math, random, os
from mathutils import Vector
OUT = os.path.dirname(os.path.abspath(__file__))

PAL = {  # STYLE.md palette, muted
 'skin':'#6a4a38','skin_dk':'#4e3428','hair':'#1a1412','beard':'#221814','eye':'#120e0e','brow':'#1a1412',
 'jacket':'#474a2e','jacket_dk':'#34371f','shirt':'#7a2626','jeans':'#1e2430','jeans_dk':'#151a24',
 'boot':'#2a1e18','sole':'#14100e','belt':'#231b16','metal':'#5b5f66','lens':'#b8ad92',
 'pack':'#3a3a2c','pack_dk':'#2a2a20','strap':'#1c1c1a','steel':'#3f434a',
}
KEYS = list(PAL); CELL = 8
def hexrgb(h): return [int(h[i:i+2],16)/255 for i in (1,3,5)]

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)   # drop the default cube, light and camera
bm = bmesh.new(); colL = bm.faces.layers.int.new('col')
def addface(vs, c):
    try: f = bm.faces.new(vs)
    except ValueError: return None
    f[colL] = KEYS.index(c); return f

def loft(rings, n, axis, c, cap0=True, cap1=True, off=None, wrap=None):
    if off is None: off = math.pi/n
    """rings: (cx,cy,cz,a,b). Cross-section in the plane perpendicular to axis."""
    R = []
    for (cx,cy,cz,a,b) in rings:
        ring = []
        for k in range(n):
            t = 2*math.pi*k/n + off; u, v = math.cos(t)*a, math.sin(t)*b
            p = {'z':(cx+u,cy+v,cz),'x':(cx,cy+u,cz+v),'y':(cx+u,cy,cz+v)}[axis]
            if wrap: p = wrap(p)
            ring.append(bm.verts.new(p))
        R.append(ring)
    for i in range(len(R)-1):
        for k in range(n):
            addface([R[i][k],R[i][(k+1)%n],R[i+1][(k+1)%n],R[i+1][k]], c)
    if cap0: addface(R[0][::-1] if False else R[0], c)
    if cap1: addface(R[-1][::-1], c)
    return R

def box(cx,cy,cz,sx,sy,sz,c,tx=0.0,ry=0.0):
    vs=[]
    for dx in (-1,1):
        for dy in (-1,1):
            for dz in (-1,1):
                vs.append(bm.verts.new((cx+dx*sx/2,cy+dy*sy/2,cz+dz*sz/2)))
    idx=lambda dx,dy,dz:(dx>0)*4+(dy>0)*2+(dz>0)
    for quad in [((0,0,0),(0,1,0),(0,1,1),(0,0,1)),((1,0,0),(1,0,1),(1,1,1),(1,1,0)),
                 ((0,0,0),(0,0,1),(1,0,1),(1,0,0)),((0,1,0),(1,1,0),(1,1,1),(0,1,1)),
                 ((0,0,0),(1,0,0),(1,1,0),(0,1,0)),((0,0,1),(0,1,1),(1,1,1),(1,0,1))]:
        addface([vs[idx(*[(-1,1)[q] for q in p])] for p in quad], c)
    return vs

def slab(p0,p1,w,t,c,side=(1,0,0)):
    """flat band from p0 to p1, w wide along `side`, t thick."""
    d=(Vector(p1)-Vector(p0)).normalized(); s=Vector(side); nrm=d.cross(s).normalized(); s=nrm.cross(d).normalized()
    pts=[]
    for P in (Vector(p0),Vector(p1)):
        for a in (-1,1):
            for b in (-1,1): pts.append(bm.verts.new(P+s*a*w/2+nrm*b*t/2))
    q=lambda i,j,k,l: addface([pts[i],pts[j],pts[k],pts[l]],c)
    q(0,1,3,2);q(4,6,7,5);q(0,2,6,4);q(1,5,7,3);q(0,4,5,1);q(2,3,7,6)

# ---------------- torso: olive jacket ----------------
T=[(0,0,0.90,.185,.115),(0,0,1.02,.175,.11),(0,0,1.14,.19,.118),(0,0,1.28,.215,.128),(0,0,1.40,.23,.128),(0,0,1.47,.225,.115),(0,0,1.52,.18,.10),(0,0,1.565,.095,.08)]
loft(T,10,'z','jacket',cap0=False,cap1=False)
loft([(0,0,0.86,.2,.13),(0,0,0.935,.2,.13)],10,'z','jacket_dk',cap0=False,cap1=False)          # hem band
loft([(0,0,1.53,.115,.105),(0,0,1.64,.105,.095)],10,'z','jacket_dk',cap0=False,cap1=False)       # collar
loft([(0,0,1.50,.075,.07),(0,0,1.62,.062,.058)],6,'z','shirt',cap0=False,cap1=False)            # red collar inside
box(0,-0.124,1.24,.15,.012,.60,'shirt')                                                         # red shirt through the open jacket
for sx in (-1,1):
    box(sx*.085,-.128,1.24,.012,.012,.60,'steel')                                               # zip tape edges
    box(sx*.125,-.132,1.04,.115,.025,.11,'jacket_dk')                                           # pockets
    box(sx*.125,-.136,1.08,.12,.02,.025,'jacket')                                               # flaps
    box(sx*.13,-.13,1.32,.08,.02,.07,'jacket_dk')                                               # chest pockets
# belt, hips
loft([(0,0,0.90,.196,.126),(0,0,0.945,.196,.126)],10,'z','belt',cap0=False,cap1=False)
box(0,-.13,.92,.05,.014,.045,'metal')
box(0,0,.86,.22,.15,.12,'jeans')

# ---------------- head ----------------
H=[(0,0,1.60,.055,.062),(0,0,1.635,.088,.094),(0,0,1.70,.104,.112),(0,0,1.77,.108,.118),(0,0,1.83,.102,.112),(0,0,1.88,.082,.09),(0,0,1.915,.045,.052)]
loft([(0,0,1.50,.055,.055),(0,0,1.62,.05,.05)],6,'z','skin',cap0=False,cap1=False)              # neck
loft(H,10,'z','skin',cap0=True,cap1=True)
box(0,-.128,1.72,.035,.045,.07,'skin_dk'); box(0,-.152,1.70,.02,.03,.03,'skin_dk')                # nose
for sx in (-1,1):
    box(sx*.109,0,1.75,.018,.05,.07,'skin_dk')                                                  # ears
    box(sx*.042,-.118,1.775,.032,.01,.016,'eye')                                                 # eyes
    box(sx*.042,-.119,1.805,.045,.012,.014,'brow')                                               # brows
    box(sx*.075,-.1,1.67,.05,.03,.1,'beard')                                                     # cheek/sideburn beard
# hair: cap over the top and back
loft([(0,0,1.79,.118,.128),(0,0,1.84,.115,.125),(0,0,1.89,.095,.105),(0,0,1.93,.058,.066),(0,0,1.948,.025,.03)],10,'z','hair',cap0=False,cap1=True)
box(0,.095,1.74,.22,.07,.13,'hair'); box(0,-.1,1.86,.17,.035,.035,'hair')                         # nape + fringe
# beard: chin and jaw, front only (rear verts pulled inside the skull)
def pullback(p): return (p[0],p[1]*(0.78 if p[1]>0 else 1.0),p[2])
loft([(0,0,1.605,.07,.078),(0,0,1.655,.108,.112),(0,0,1.715,.112,.12)],10,'z','beard',cap0=True,cap1=False,wrap=pullback)
box(0,-.128,1.695,.085,.02,.022,'beard')                                                         # moustache

# ---------------- arms (T-pose) ----------------
for s in (-1,1):
    AZ=1.455
    A=[(s*.19,0,AZ,.078,.078),(s*.37,0,AZ,.07,.07),(s*.56,0,AZ,.06,.06),(s*.77,0,AZ,.052,.052)]
    loft(A,10,'x','jacket',cap0=False,cap1=False)
    loft([(s*.745,0,AZ,.058,.058),(s*.805,0,AZ,.058,.058)],10,'x','jacket_dk',cap0=False,cap1=True)   # cuff
    box(s*.57,.045,AZ,.07,.04,.07,'jacket_dk')                                                         # elbow patch
    if s>0:   # his left hand, open and flat
        loft([(s*.80,0,AZ-.004,.048,.026),(s*.855,0,AZ-.004,.056,.03),(s*.91,0,AZ-.004,.05,.024)],6,'x','skin',cap0=False,cap1=True)
        for i,y in enumerate((-.034,-.012,.011,.033)):
            L=(.08,.092,.088,.07)[i]; loft([(s*.9,y,AZ-.004,.011,.011),(s*(.9+L),y,AZ-.004,.009,.009)],5,'x','skin',cap0=False,cap1=True)
        loft([(s*.84,-.04,AZ-.004,.013,.013),(s*.875,-.085,AZ-.004,.011,.011)],5,'x','skin',cap0=True,cap1=True)
    else:     # his right hand, fist round the flashlight
        loft([(s*.80,0,AZ,.048,.026),(s*.86,0,AZ,.06,.04),(s*.915,0,AZ,.052,.036)],6,'x','skin',cap0=False,cap1=True)
        for i,y in enumerate((-.027,-.009,.009,.027)): loft([(s*.88,y,AZ+.025,.011,.012),(s*.915,y,AZ+.03,.01,.01)],5,'x','skin_dk',cap0=True,cap1=True)
        loft([(s*.84,-.04,AZ+.02,.013,.013),(s*.87,-.06,AZ+.03,.011,.011)],5,'x','skin',cap0=True,cap1=True)
# flashlight (axis y, lens toward -Y, held in the fist)
loft([(-.872,.11,1.455,.028,.028),(-.872,-.07,1.455,.028,.028)],10,'y','metal',cap0=True,cap1=False)
loft([(-.872,-.07,1.455,.04,.04),(-.872,-.125,1.455,.048,.048)],10,'y','steel',cap0=False,cap1=False)
loft([(-.872,-.125,1.455,.048,.048),(-.872,-.133,1.455,.036,.036)],10,'y','lens',cap0=False,cap1=True)
box(-.872,.07,1.485,.012,.03,.012,'steel')                                                          # switch

# ---------------- legs ----------------
for s in (-1,1):
    X=s*.095
    L=[(X,0,.95,.098,.105),(X,0,.74,.09,.095),(X,0,.52,.072,.078),(X,0,.30,.066,.07),(X,0,.17,.064,.068)]
    loft(L,10,'z','jeans',cap0=False,cap1=False)
    box(X,-.075,.52,.1,.02,.08,'jeans_dk')                                                       # knee wear
    loft([(X,0,.215,.074,.078),(X,0,.12,.072,.078),(X,0,.04,.07,.074)],10,'z','boot',cap0=True,cap1=False)   # boot shaft
    loft([(X,.075,.055,.054,.048),(X,-.04,.055,.062,.05),(X,-.15,.04,.052,.038),(X,-.215,.03,.036,.026)],10,'y','boot',cap0=True,cap1=True)  # foot
    box(X,-.06,.014,.125,.34,.03,'sole'); box(X,.045,.03,.12,.08,.03,'sole')                      # sole + heel

# ---------------- backpack + straps ----------------
box(0,.215,1.22,.36,.17,.5,'pack'); box(0,.215,1.50,.34,.15,.1,'pack_dk')                         # body + lid
box(0,.31,1.10,.24,.05,.22,'pack_dk'); box(0,.215,.99,.3,.15,.04,'pack_dk')                       # pocket + base
for sx in (-1,1):
    x=sx*.135; P=[(x,.15,1.0),(x,.135,1.45),(x,.03,1.585),(x,-.115,1.5),(x,-.138,1.2),(x,-.136,1.0)]
    for a,b in zip(P,P[1:]): slab(a,b,.055,.022,'strap')
    box(x,-.15,1.0,.06,.02,.025,'metal')
box(0,-.145,1.28,.27,.012,.03,'strap'); box(0,-.152,1.28,.04,.014,.035,'metal')                    # chest strap

for sx in (-1,1):
    box(sx*.05,-.13,1.50,.012,.012,.14,'jacket_dk')                                              # collar drawstrings
    for z in (1.12,1.28,1.44): box(sx*.2,0,z,.012,.2,.03,'jacket_dk')                           # side seams
# ---------------- finish ----------------
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='BEAUTY', ngon_method='BEAUTY')
for f in bm.faces: f.smooth=False
print('TRIS', len(bm.faces))

# palette texture: 64x64, 8x8 swatches, nearest, with 1-px noise and a bit of grime
random.seed(7); N=CELL*8; px=[0.0]*(N*N*4)
for i,k in enumerate(KEYS):
    cx,cy=(i%8)*CELL,(i//8)*CELL; base=hexrgb(PAL[k])
    for y in range(CELL):
        for x in range(CELL):
            j=random.uniform(-.07,.07); g=1-.1*(y/CELL) if False else 1
            o=((cy+y)*N+cx+x)*4
            px[o:o+4]=[max(0,min(1,base[0]*(1+j))),max(0,min(1,base[1]*(1+j))),max(0,min(1,base[2]*(1+j))),1]
img=bpy.data.images.new('marcus_palette',N,N); img.pixels=px; img.filepath_raw=OUT+'/marcus_palette.png'; img.file_format='PNG'; img.save()
uvl=bm.loops.layers.uv.new('UVMap')
for f in bm.faces:
    i=f[colL]; u=((i%8)+.5)*CELL/N; v=((i//8)+.5)*CELL/N
    for l in f.loops: l[uvl].uv=(u,v)
me=bpy.data.meshes.new('marcus'); bm.to_mesh(me); bm.free()
ob=bpy.data.objects.new('marcus',me); bpy.context.collection.objects.link(ob)
mat=bpy.data.materials.new('marcus_mat'); mat.use_nodes=True; nt=mat.node_tree; bsdf=nt.nodes['Principled BSDF']
tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=img; tn.interpolation='Closest'
nt.links.new(tn.outputs['Color'],bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value=1.0
for nm in ('Specular IOR Level','Specular'):
    if nm in bsdf.inputs: bsdf.inputs[nm].default_value=0.0
me.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/marcus.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'/marcus.glb',export_format='GLB',export_yup=True,use_selection=False)
