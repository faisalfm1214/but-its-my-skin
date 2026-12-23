# Texture pass: real UVs (Smart UV Project) + a procedural grime/face shader baked down to a 128x128 PNG.
import bpy, os, math, os
OUT=os.path.dirname(os.path.abspath(__file__)); SIZE=256
bpy.ops.wm.open_mainfile(filepath=OUT+'/b_dressed'+os.environ.get('SUF','')+'.blend')
ob=bpy.data.objects['marcus']; me=ob.data
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
pal=bpy.data.images['marcus_palette']
CHIN=ob['chin']; HEADH=ob['top']-ob['chin']; HWN=ob['hw']

# ---- 1. unwrap: the front of the face gets its own hand-painted patch, everything else packs into the rest
import bmesh
FX0,FY0,FS=4,156,96                      # face patch: 96x96 px, top-left corner of the 256x256 texture
uvb=me.uv_layers.new(name='UVBake'); me.uv_layers.active=uvb
bpy.ops.object.mode_set(mode='EDIT'); bm=bmesh.from_edit_mesh(me); ul=bm.loops.layers.uv['UVBake']
colL=bm.faces.layers.int.get('col')
def is_face(f):
    c=f.calc_center_median(); return c.y<0.03 and c.z>CHIN+0.004 and f[colL] in (0,1,2)
faceF=[f for f in bm.faces if is_face(f)]
for f in bm.faces: f.select_set(not is_face(f))
bm.select_flush(False); bmesh.update_edit_mesh(me)
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.012, scale_to_bounds=True)
bpy.ops.uv.pack_islands(margin=0.014, rotate=True)
bm=bmesh.from_edit_mesh(me); ul=bm.loops.layers.uv['UVBake']
for f in bm.faces:
    if is_face(f):
        for l in f.loops:
            p=l.vert.co; xo=p.x/HWN*.105; zo=1.60+(p.z-CHIN)/HEADH*.315
            l[ul].uv=((FX0+min(max((xo+.13)/.26,0.015),0.985)*FS)/SIZE, (FY0+min(max((zo-1.59)/.26,0.01),0.99)*FS)/SIZE)
    else:
        for l in f.loops: l[ul].uv=(l[ul].uv.x*0.6,l[ul].uv.y*0.6)
bmesh.update_edit_mesh(me); bpy.ops.object.mode_set(mode='OBJECT')

# ---- 2. bake shader: palette colour x grime x face painting x AO
mat=bpy.data.materials.new('marcus_bake'); mat.use_nodes=True; nt=mat.node_tree; N=nt.nodes; L=nt.links
for n in list(N): N.remove(n)
def node(t,x=0,y=0,**kw):
    n=N.new(t); n.location=(x,y)
    for k,v in kw.items(): setattr(n,k,v)
    return n
def vmath(op,a,b=None,x=0,y=0):
    n=node('ShaderNodeVectorMath',x,y,operation=op); L.new(a,n.inputs[0])
    if b is not None:
        if isinstance(b,tuple): n.inputs[1].default_value=b
        else: L.new(b,n.inputs[1])
    return n
def mix(a,b,fac,blend='MIX',x=0,y=0):
    n=node('ShaderNodeMix',x,y,data_type='RGBA',blend_type=blend)
    if isinstance(fac,float): n.inputs[0].default_value=fac
    else: L.new(fac,n.inputs[0])
    for i,v in ((6,a),(7,b)):
        if isinstance(v,tuple): n.inputs[i].default_value=v
        else: L.new(v,n.inputs[i])
    return n.outputs[2]
def ramp(src,stops,x=0,y=0):
    r=node('ShaderNodeValToRGB',x,y); r.color_ramp.elements[0].position=stops[0][0]; r.color_ramp.elements[0].color=stops[0][1]
    r.color_ramp.elements[1].position=stops[-1][0]; r.color_ramp.elements[1].color=stops[-1][1]
    for p,c in stops[1:-1]: e=r.color_ramp.elements.new(p); e.color=c
    L.new(src,r.inputs[0]); return r.outputs[0]
G=lambda v:(v,v,v,1)

obj=node('ShaderNodeTexCoord').outputs['Object']
uvm=node('ShaderNodeUVMap',uv_map='UVMap')
pt=node('ShaderNodeTexImage',image=pal,interpolation='Closest'); L.new(uvm.outputs[0],pt.inputs[0])
base=pt.outputs['Color']

sep=node('ShaderNodeSeparateXYZ'); L.new(obj,sep.inputs[0]); Z=sep.outputs['Z']
# mottling + vertical streaks
nz=node('ShaderNodeTexNoise',noise_scale if False else 0) if False else node('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=22; nz.inputs['Detail'].default_value=4; L.new(obj,nz.inputs['Vector'])
mot=ramp(nz.outputs['Fac'],[(0.3,G(0.72)),(0.7,G(1.0))])
mp=node('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9,9,1.4); L.new(obj,mp.inputs['Vector'])
n2=node('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=3.0; n2.inputs['Detail'].default_value=2; L.new(mp.outputs[0],n2.inputs['Vector'])
streak=ramp(n2.outputs['Fac'],[(0.35,G(0.78)),(0.65,G(1.0))])
c=mix(base,G(1),1.0); c=mix(base,mot,1.0,'MULTIPLY'); c=mix(c,streak,1.0,'MULTIPLY')
# dirt creeping up from the ground, patchy
mr=node('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=0.55; mr.inputs['From Max'].default_value=0.0; mr.inputs['To Min'].default_value=0.0; mr.inputs['To Max'].default_value=1.0; L.new(Z,mr.inputs['Value'])
n3=node('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value=14; n3.inputs['Detail'].default_value=5; L.new(obj,n3.inputs['Vector'])
patch=node('ShaderNodeMath',operation='MULTIPLY',use_clamp=True); L.new(mr.outputs[0],patch.inputs[0]); L.new(n3.outputs['Fac'],patch.inputs[1])
pw=node('ShaderNodeMath',operation='MULTIPLY',use_clamp=True); L.new(patch.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=1.2
c=mix(c,(0.012,0.008,0.006,1),pw.outputs[0])
# face painting, by distance from points on the head
def spot(pos,r,x=0):
    d=vmath('DISTANCE',obj,pos); m=node('ShaderNodeMapRange'); m.inputs['From Min'].default_value=0.0; m.inputs['From Max'].default_value=r
    m.inputs['To Min'].default_value=1.0; m.inputs['To Max'].default_value=0.0; m.clamp=True; L.new(d.outputs['Value'],m.inputs['Value']); return m.outputs[0]
for sx in (-1,1):
    c=mix(c,(0.04,0.025,0.022,1),spot((sx*.043,-.112,1.775),.03))            # eye sockets
    c=mix(c,(0.07,0.03,0.025,1),spot((sx*.078,-.108,1.72),.05)); 
c=mix(c,(0.03,0.02,0.018,1),spot((0,-.135,1.685),.032))                     # shadow under the nose
c=mix(c,(0.05,0.03,0.025,1),spot((0,-.115,1.64),.05))                       # under the lip
n4=node('ShaderNodeTexNoise'); n4.inputs['Scale'].default_value=260; n4.inputs['Detail'].default_value=1; L.new(obj,n4.inputs['Vector'])
st=ramp(n4.outputs['Fac'],[(0.5,G(0.0)),(0.62,G(1.0))])
cheek=spot((0,-.07,1.69),.13); sm=node('ShaderNodeMath',operation='MULTIPLY'); L.new(st,sm.inputs[0]); L.new(cheek,sm.inputs[1])
c=mix(c,(0.02,0.014,0.012,1),sm.outputs[0])                                 # stubble
# ambient occlusion in the creases
ao=node('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=0.08; ao.samples=16
aom=ramp(ao.outputs['AO'],[(0.0,G(0.45)),(1.0,G(1.0))])
c=mix(c,aom,1.0,'MULTIPLY')
em=node('ShaderNodeEmission'); L.new(c,em.inputs['Color']); out=node('ShaderNodeOutputMaterial'); L.new(em.outputs[0],out.inputs['Surface'])
tgt=bpy.data.images.new('marcus_tex',SIZE,SIZE,alpha=False); tn=node('ShaderNodeTexImage',image=tgt,interpolation='Closest'); N.active=tn
me.materials.clear(); me.materials.append(mat)

# ---- 3. bake
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=24
bpy.ops.object.bake(type='EMIT',margin=3,margin_type='EXTEND')

# ---- 3b. paint a soft, shaded, PS1-photo-style face (see the reference): tonal gradients, not flat shapes
import numpy as np
px=np.array(tgt.pixels[:],dtype=np.float32).reshape(SIZE,SIZE,4)
rs=np.random.RandomState(11); S=FS
yy,xx=np.mgrid[0:S,0:S]; u=(xx+.5)/S; v=(yy+.5)/S
wx=(u-.5)*.26; wz=1.59+v*.26
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],dtype=np.float32)
sig=lambda a:1/(1+np.exp(-a))
def blob(cx,cz,sx,sz): return np.exp(-(((wx-cx)/sx)**2+((wz-cz)/sz)**2))
def lay(img,col,a): a=np.clip(a,0,1)[...,None]; return img*(1-a)+col[None,None,:]*a
DEAD=os.environ.get('SUF','')=='_dead'
SKIN=hx('#46423f' if DEAD else '#4a3024'); HAIR=hx('#1c1511'); BEARD=hx('#2b1d16'); BRO=hx('#1a110d'); DARK=hx('#2a1710'); IRIS=hx('#2e1c12'); WHITE=hx('#a49c8c')
img=np.ones((S,S,3),dtype=np.float32)*SKIN
shade=1+.10*(wz-1.72)/.13-.14*(np.abs(wx)/.12)**2-.05*wx/.12            # lit from above-left, falling off to the sides
img=img*shade[...,None]
img=lay(img,(hx('#5a5552') if DEAD else hx('#6b4533')),blob(-.07,1.727,.03,.02)*.55+blob(.07,1.727,.03,.02)*.35)   # cheekbones
img=lay(img,(hx('#5a5552') if DEAD else hx('#6b4533')),blob(0,1.82,.07,.02)*.3)                                      # forehead
img=lay(img,DARK,blob(-.042,1.768,.043,.024)*.55+blob(.042,1.768,.043,.024)*.6)        # eye sockets
img=lay(img,DARK,blob(-.042,1.742,.035,.009)*.28+blob(.042,1.742,.035,.009)*.28)       # bags
img=lay(img,(hx('#5a5552') if DEAD else hx('#6b4533')),blob(0,1.745,.006,.03)*.4)                                    # nose bridge
img=lay(img,DARK,blob(-.017,1.722,.008,.03)*.45+blob(.017,1.722,.008,.03)*.6)          # nose sides
img=lay(img,DARK,blob(0,1.69,.03,.008)*.5)                                              # under the nose
for s in (-1,1):
    if DEAD:
        ex=s*.042; img=lay(img,hx('#0d0807'),blob(ex,1.766,.02,.0035)*.9); img=lay(img,DARK,blob(ex,1.775,.026,.012)*.4); zc=1.797+(np.abs(wx)-.02)*.2; img=lay(img,BRO,np.exp(-((wz-zc)/.0062)**4)*sig((.03-np.abs(wx-ex))/.003)*.7); continue
    ex=s*.042; e=((wx-ex)/.0195)**2+((wz-1.766)/.0088)**2
    img=lay(img,WHITE,sig((1-e)/.12)*.95)                                               # sclera
    ir=((wx-(ex-s*.002))**2+(wz-1.766)**2)**.5
    img=lay(img,IRIS,sig((.0088-ir)/.0007)); img=lay(img,hx('#050303'),sig((.0042-ir)/.0005))   # iris, pupil
    img=lay(img,hx('#c8c4b8'),blob(ex-s*.002-.003,1.7695,.0016,.0016)*.8)               # catchlight
    ring=sig((1.35-e)/.12)-sig((1.0-e)/.12); top=sig((wz-1.766)/.002)
    img=lay(img,hx('#120a07'),ring*(.35+.6*top))                                         # lids and lashes
    zc=1.797+(np.abs(wx)-.02)*.2                                                         # brow, inner end lower
    band=np.exp(-((wz-zc)/.0062)**4)*sig((.03-np.abs(wx-ex))/.003)
    img=lay(img,BRO,band*(.65+.35*rs.rand(S,S)))
# hair, temples, moustache, beard (fine hair noise, soft edges)
fine=rs.rand(S,S); coarse=np.kron(rs.rand(S//4,S//4),np.ones((4,4)))
hair=sig((wz-(1.836+.004*coarse))/.0022)+sig((np.abs(wx)-.092)/.004)*sig((wz-1.775)/.004)
ha=np.clip(hair,0,1)[...,None]; img=img*(1-ha)+HAIR[None,None,:]*(.8+.4*fine[...,None])*ha
mus=sig((1.717-.09*np.abs(wx)-wz)/.0016)*sig((wz-(1.672+.07*np.abs(wx)))/.0016)*sig((.058-np.abs(wx))/.003)
lim=1.672+.085*np.clip((np.abs(wx)-.045)/.05,0,1)+.004*coarse
beard=sig((lim-wz)/.0022)*(1-sig((wz-1.66)/.0001)*0)
stub=sig((lim+.03-wz)/.01)*(1-beard)*.4*(fine>.4)                                      # stubble above the beard line
stub=stub*0.0; beard=beard*0.0; mus=mus*0.0
img=lay(img,hx('#2a1c14'),stub)
bcol=BEARD[None,None,:]*(.7+.6*fine[...,None])*(1-.25*sig((1.625-wz)/.01))[...,None]
img=img*(1-beard[...,None])+bcol*beard[...,None]
img=lay(img,hx('#4a382c'),beard*(fine>.93)*.8)                                          # light strands
mcol=BEARD[None,None,:]*(.8+.5*fine[...,None])
img=img*(1-mus[...,None])+mcol*mus[...,None]
gap=blob(0,1.668,.02,.0018)
img=lay(img,hx('#1a0a09'),gap*.85)                                                      # mouth line under the moustache
img=lay(img,(hx('#3c3231') if DEAD else hx('#3a1f19')),blob(0,1.676,.021,.0055)*.7+blob(0,1.659,.019,.0065)*.75)   # fuller lips                           # lower lip peeking out
if DEAD:
    img=lay(img,hx('#3a0d0e'),blob(.012,1.655,.012,.03)*.8)                             # dried blood at the corner of the mouth
    img=lay(img,hx('#0b0809'),blob(0,1.74,.075,.02)*.18)
# soften like a low-res photo
pad=np.pad(img,((1,1),(1,1),(0,0)),mode='edge'); img=(img*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
px[FY0:FY0+S,FX0:FX0+S,:3]=np.clip(img,0,1)
px_flat=px.reshape(-1); tgt.pixels=px_flat.tolist()
tgt.filepath_raw=OUT+'/marcus_new_tex'+os.environ.get('SUF','')+'.png'; tgt.file_format='PNG'; tgt.save()

# ---- 4. final material: just the baked texture, nearest, matte
me.uv_layers.remove(me.uv_layers['UVMap']); me.uv_layers.active=me.uv_layers['UVBake']; me.uv_layers['UVBake'].name='UVMap'
fm=bpy.data.materials.new('marcus_mat'); fm.use_nodes=True; fn=fm.node_tree; b=fn.nodes['Principled BSDF']
t=fn.nodes.new('ShaderNodeTexImage'); t.image=tgt; t.interpolation='Linear'; fn.links.new(t.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1.0
for nm in ('Specular IOR Level','Specular'):
    if nm in b.inputs: b.inputs[nm].default_value=0.0
me.materials.clear(); me.materials.append(fm)
sc.render.engine='BLENDER_EEVEE'
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/b_final'+os.environ.get('SUF','')+'.blend')
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.data.objects['Armature'].select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+'/marcus_new'+os.environ.get('SUF','')+'.glb',export_format='GLB',export_yup=True,use_selection=True)
print('BAKED')
