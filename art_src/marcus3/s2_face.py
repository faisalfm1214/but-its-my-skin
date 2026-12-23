# Marcus v3, stage 2: hand-unwrapped 512x512 atlas + painted head/face. Other tiles hold flat placeholders until stage 3.
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__)); N=512
BEARD=os.environ.get('BEARD','1')=='1'
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_mesh.blend')
Y0=.012
# ---------- atlas layout (pixel rects, origin top-left) ----------
HEAD=(0,0,256,256); TORSO=(256,0,256,256); BACK=(0,256,256,128); ARMS=(256,256,256,128); LEGS=(0,384,256,128)
def head_u(th):                       # front 140 deg gets 70% of the tile width; sides/back share the rest
    a=abs(th); f=.35*min(a,70)/70+.15*max(a-70,0)/110
    return .5+math.copysign(f,th)
def head_uv(p):
    th=math.degrees(math.atan2(p.x,-(p.y-Y0)))
    return th,(head_u(th),min(max((p.z-1.50)/.30,0),1))
def pix(rect,u,v):                    # u,v in 0..1 inside rect (v up) -> atlas uv
    x,y,w,h=rect; u=min(max(u,1.5/w),1-1.5/w); v=min(max(v,1.5/h),1-1.5/h); return ((x+u*w)/N, 1-(y+(1-v)*h)/N)
def torso_uv(p,front):
    u=(p.x+.24)/.48 if front else (-p.x+.24)/.48
    return min(max(u,0),1),min(max((p.z-.85)/.73,0),1)
def classify(c):
    if (c.z>=1.50 and math.hypot(c.x,c.y-Y0)<.075) or (c.z>=1.56 and abs(c.x)<.13): return 'head'
    if abs(c.x)>.215 and c.z>.76: return 'arm'
    if c.z>=.88: return 'torso'
    return 'leg'
def unwrap(ob,force=None):
    bm=bmesh.new(); bm.from_mesh(ob.data); uv=bm.loops.layers.uv.verify()
    for f in bm.faces:
        c=f.calc_center_median(); kind=force or classify(c); front=f.normal.y<0
        if kind=='head':
            ths=[head_uv(l.vert.co)[0] for l in f.loops]
            straddle=(max(ths)-min(ths))>180
            for l in f.loops:
                th,(u,v)=head_uv(l.vert.co)
                if straddle: u=head_u(max(ths,key=abs)); 
                l[uv].uv=pix(HEAD,u,v)
        else:
            for l in f.loops:
                p=l.vert.co
                if kind=='torso': u,v=torso_uv(p,front); r=TORSO if front else BACK
                elif kind=='arm':
                    u=(abs(p.x)-.19)/.21; v=(p.z-.78)/.72; r=ARMS; u=min(max(u,0),1)*.5+(0 if front else .5); v=min(max(v,0),1)
                else:
                    u=min(abs(p.x)/.17,1)*.5+(0 if front else .5); v=min(max(p.z/.92,0),1); r=LEGS
                l[uv].uv=pix(r,u,v)
    bm.to_mesh(ob.data); bm.free()
unwrap(bpy.data.objects['marcus']); unwrap(bpy.data.objects['hair'],'head'); unwrap(bpy.data.objects['collar'],'torso'); unwrap(bpy.data.objects['hem'],'torso')
# ---------- painting ----------
rs=np.random.RandomState(5)
img=np.zeros((N,N,3),dtype=np.float32)
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],dtype=np.float32)
def fill(rect,col):
    x,y,w,h=rect; img[y:y+h,x:x+w]=hx(col)
fill(TORSO,'#4a4d2c'); fill(BACK,'#44472a'); fill(ARMS,'#4a4d2c'); fill(LEGS,'#1c2230')
# placeholders (stage 3 replaces these): hands skin, boots brown
img[256+128-28:256+128,256:512]=hx('#4a3025')
img[384:512,256:512]=hx('#2a2c20')
img[384+100:384+128,0:256]=hx('#3a281c')
# --- head tile ---
S=256; yy,xx=np.mgrid[0:S,0:S]; u=(xx+.5)/S; v=1-(yy+.5)/S
def inv_u(uu):
    s=np.sign(uu-.5); f=np.abs(uu-.5)
    deg=np.where(f<=.35,f/.35*70,70+(f-.35)/.15*110); return s*deg
th=inv_u(u); thr=np.radians(th); R=.092
xw=R*np.sin(thr); z=1.50+v*.30; cosf=np.clip(np.cos(thr),0,1)
def blob(cx,cz,sx,sz,p=2): return np.exp(-((np.abs(xw-cx)/sx)**p+(np.abs(z-cz)/sz)**p))
def lay(c,col,a): a=np.clip(a,0,1)[...,None]; return c*(1-a)+hx(col)[None,None,:]*a
SK='#553528'
c=np.ones((S,S,3),dtype=np.float32)*hx(SK)
fine=rs.rand(S,S).astype(np.float32); coarse=np.kron(rs.rand(S//8,S//8),np.ones((8,8))).astype(np.float32)
# broad lighting: lit from the front, falling off round the sides, darker under the jaw
c*= (.70+.38*cosf**.7)[...,None]
c=lay(c,'#6f4a37',blob(0,1.745,.07,.028,2)*.45)                       # forehead
c=lay(c,'#6a4533',blob(-.05,1.655,.03,.02)*.5+blob(.05,1.655,.03,.02)*.45)   # cheekbones
c=lay(c,'#3b2319',blob(0,1.575,.10,.012)*.55)                          # under the chin
c=lay(c,'#321e16',np.clip((1.572-z)/.03,0,1)*.7)                       # neck in shadow
# eyes
for s in (-1,1):
    ex=s*.0325; ez=1.690
    c=lay(c,'#2a1710',blob(ex,ez+.004,.026,.016)*.55)                  # socket
    c=lay(c,'#2c1911',blob(ex,ez-.010,.022,.005)*.35)                  # under-eye bag
    e=((xw-ex)/.0135)**2+((z-ez)/.0062)**2
    sc=1/(1+np.exp(-(1-e)/.10))
    c=lay(c,'#a39482',sc*.97)                                          # sclera, warm and shaded
    c=lay(c,'#6b5c4e',sc*np.clip((np.abs(xw-ex)-.007)/.008,0,1)*.6)    # corners shaded
    ir=np.sqrt((xw-(ex+s*(-.0008)))**2+(z-ez)**2)
    c=lay(c,'#2e1a10',sc*(1/(1+np.exp(-(.0060-ir)/.0005))))
    c=lay(c,'#4d3220',sc*blob(ex,ez-.002,.004,.0025)*.5)
    c=lay(c,'#050302',sc*(1/(1+np.exp(-(.0027-ir)/.0004))))            # pupil
    c=lay(c,'#c9c2b6',blob(ex-s*.0025,ez+.0025,.0013,.0013)*.85)       # catchlight
    ring=(1/(1+np.exp(-(1.5-e)/.12)))-(1/(1+np.exp(-(.95-e)/.12)))
    top=1/(1+np.exp(-(z-ez)/.0012))
    c=lay(c,'#0e0705',ring*(.40+.55*top))                              # lash line
    c=lay(c,'#241410',blob(ex,ez+.0105,.017,.0035)*.55)                # lid crease
    zb=1.7185+(np.abs(xw)-.02)*.14                                      # brows
    band=np.exp(-((z-zb)/.0052)**4)*(1/(1+np.exp(-(.027-np.abs(xw-ex))/.003)))
    c=lay(c,'#120a07',band*(.55+.45*fine))
# nose
c=lay(c,'#7a523d',blob(0,1.665,.005,.018,2)*.5)                         # bridge highlight
c=lay(c,'#2d1a13',blob(-.016,1.660,.007,.02)*.4+blob(.016,1.660,.007,.02)*.4)   # bridge sides
c=lay(c,'#7e553f',blob(0,1.642,.008,.006)*.55)                         # tip
c=lay(c,'#1b0e0a',blob(-.0105,1.636,.005,.0028)*.9+blob(.0105,1.636,.005,.0028)*.9)  # nostrils
c=lay(c,'#2c1912',blob(-.018,1.640,.006,.008)*.5+blob(.018,1.640,.006,.008)*.5)  # alae
c=lay(c,'#241510',blob(0,1.626,.014,.0035)*.5)                         # under the nose
# mouth
c=lay(c,'#2c1912',blob(-.022,1.626,.006,.022)*.3+blob(.022,1.626,.006,.022)*.3)  # nasolabial
c=lay(c,'#44221c',blob(0,1.607,.0235,.0055)*.9)                        # upper lip
c=lay(c,'#55291f',blob(0,1.590,.022,.0075)*.92)                        # lower lip
c=lay(c,'#7a4a3b',blob(0,1.5895,.011,.0022)*.45)                       # lip highlight
c=lay(c,'#0f0605',blob(0,1.5985,.026,.0012,2)*.95)                     # mouth line
c=lay(c,'#2a1710',blob(-.027,1.5985,.004,.004)*.6+blob(.027,1.5985,.004,.004)*.6) # corners
c=lay(c,'#2b1913',blob(0,1.574,.012,.0045)*.4)                         # under lip crease
# short groomed stubble (mid/late 20s): jaw, chin and upper lip only
if BEARD:
    jaw=np.clip((1.640-z)/.02,0,1)*(1/(1+np.exp(-(.085-np.abs(xw))/.006)))*(1/(1+np.exp(-(z-1.560)/.003)))
    mouth=np.clip(1-blob(0,1.596,.032,.016,2)*1.2,0,1)
    st=jaw*mouth*(fine>.42)*.40*(.7+.3*coarse)
    c=lay(c,'#120a07',st)
# ears (modelled flat): soft darker outline
for s in (-1,1):
    thc=s*92; ec=((th-thc)/9)**2+((z-1.683)/.026)**2
    c=lay(c,'#5a3a2a',np.exp(-ec)*.5); c=lay(c,'#241410',np.exp(-(((th-thc*.985)/5)**2+((z-1.683)/.016)**2))*.45)
# hair, close-cropped with a tapered fade
a=np.abs(th)
hl=1.756-.080*np.clip((a-52)/34,0,1)**1.3-.060*np.clip((a-100)/60,0,1)+.004*np.sin(a*.3)
hair=1/(1+np.exp(-(z-hl)/.0035))
speck=.65+.7*fine
hc=hx('#0c0807')[None,None,:]*speck[...,None]
fade=np.clip((z-(hl-.014))/.014,0,1)                                    # skin showing through at the fade
c=c*(1-(hair*fade*.0)[...,None]); c=c*(1-(hair)[...,None]*.97)+hc*(hair)[...,None]*.97
c=lay(c,'#0c0807',(1-hair)*np.exp(-((z-hl)/.008)**2)*.35*(fine>.5))      # stubble-fade dots below hairline
# low-res photo softening
pad=np.pad(c,((1,1),(1,1),(0,0)),mode='edge'); c=(c*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
c=np.clip(c+rs.normal(0,.008,c.shape),0,1)
img[0:S,0:S]=c
# ---------- write texture + material ----------
tx=bpy.data.images.new('marcus_tex',N,N); tx.colorspace_settings.name='sRGB'
flat=np.concatenate([img,np.ones((N,N,1),dtype=np.float32)],2)[::-1].flatten()
# convert display values -> linear so sRGB image decodes back to what was painted
lin=np.where(flat<=.04045,flat/12.92,((flat+.055)/1.055)**2.4); lin[3::4]=1
tx.pixels=flat.tolist(); tx.filepath_raw=OUT+'/marcus_tex.png'; tx.file_format='PNG'; tx.save()
mt=bpy.data.materials.new('marcus_mat'); mt.use_nodes=True; nt=mt.node_tree; b=nt.nodes['Principled BSDF']
tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=tx; tn.interpolation='Linear'
nt.links.new(tn.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1.0
for k in ('Specular IOR Level','Specular'):
    if k in b.inputs: b.inputs[k].default_value=0
for o in bpy.data.objects:
    if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_face.blend')
print('OK')
