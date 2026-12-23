# Texture pass: real UVs (Smart UV Project) + a procedural grime/face shader baked down to a 128x128 PNG.
import bpy, math, os
OUT=os.path.dirname(os.path.abspath(__file__)); SIZE=128
bpy.ops.wm.open_mainfile(filepath=OUT+'/marcus.blend')
ob=bpy.data.objects['marcus']; me=ob.data
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
pal=bpy.data.images.get('marcus_palette') or bpy.data.images.load(OUT+'/marcus_palette.png')

# ---- 1. unwrap: the front of the face gets its own hand-painted patch, everything else packs into the rest
import bmesh
FX0,FY0,FS=2,96,32                      # face patch: 32x32 px, top-left corner of the 128x128 texture
uvb=me.uv_layers.new(name='UVBake'); me.uv_layers.active=uvb
bpy.ops.object.mode_set(mode='EDIT'); bm=bmesh.from_edit_mesh(me); ul=bm.loops.layers.uv['UVBake']
def is_face(f):
    c=f.calc_center_median(); return c.y<-0.08 and 1.595<c.z<1.85 and abs(c.x)<0.115 and f.normal.y<-0.55
faceF=[f for f in bm.faces if is_face(f)]
for f in bm.faces: f.select_set(not is_face(f))
bm.select_flush(False); bmesh.update_edit_mesh(me)
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.008, scale_to_bounds=True)
bpy.ops.uv.pack_islands(margin=0.006, rotate=True)
bm=bmesh.from_edit_mesh(me); ul=bm.loops.layers.uv['UVBake']
for f in bm.faces:
    if is_face(f):
        for l in f.loops:
            p=l.vert.co; l[ul].uv=((FX0+(p.x+.12)/.24*FS)/SIZE, (FY0+(p.z-1.59)/.26*FS)/SIZE)
    else:
        for l in f.loops: l[ul].uv=(l[ul].uv.x*0.74,l[ul].uv.y*0.74)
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

# ---- 3b. hand-paint the face over the baked patch (nearest-neighbour, so every pixel is a feature)
import numpy as np, random
px=np.array(tgt.pixels[:],dtype=np.float32).reshape(SIZE,SIZE,4)
rnd=random.Random(5)
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],dtype=np.float32)
SK=hx('#7a5640'); SKD=hx('#573a2c'); SKL=hx('#8e664d'); BR=hx('#1d1410'); BE=hx('#2a1c16'); BEL=hx('#33241c'); HA=hx('#1a1412')
WH=hx('#8a8474'); IR=hx('#2a1a12'); LIP=hx('#4a2a24'); MOUTH=hx('#1a0c0c')
def put(x,y,c,a=1.0):
    X,Y=FX0+x,FY0+y
    if 0<=x<FS and 0<=y<FS: px[Y,X,:3]=px[Y,X,:3]*(1-a)+np.array(c)*a
for y in range(FS):
    for x in range(FS):
        wx=(x+.5)/FS*.24-.12; wz=1.59+(y+.5)/FS*.26
        c=SK*(0.9+0.12*(y/FS))*(1+rnd.uniform(-.045,.045))
        cheek=max(0,1-((abs(wx)-.07)**2+(wz-1.725)**2)**.5/.04); c=c*(1-.1*cheek)+SKL*.1*cheek
        # beard: below a curve from the jaw up to the sideburns, thinner round the mouth
        lim=1.70+.075*min(1,max(0,(abs(wx)-.055)/.05))
        if wz<lim: c=(BE if rnd.random()>.25 else BEL)*(1+rnd.uniform(-.06,.06))
        if wz>1.835: c=HA*(1+rnd.uniform(-.1,.1))                           # hairline
        elif wz>1.82 and rnd.random()<.5: c=HA
        px[FY0+y,FX0+x,:3]=np.clip(c,0,1)
for s in (-1,1):
    cx=16+s*5.5
    for dx in range(-3,3):
        for dy in (-3,-2): put(int(cx+dx),21+dy+1,SKD,.35)                   # tired shadow under each eye
    for dx in range(-3,3): put(int(cx+dx),20,WH); put(int(cx+dx),21,WH)        # whites
    ix=int(cx+(-1 if s<0 else 0)+ (1 if s<0 else 0)*0)
    for dy in (20,21): put(int(cx)-1+(1 if s>0 else 0),dy,IR); put(int(cx)+(1 if s>0 else 0),dy,IR)
    put(int(cx)-1+(1 if s>0 else 0),20,(0.03,0.02,0.02))
    for dx in range(-3,3): put(int(cx+dx),22,BR)                               # upper lid
    for dx in range(-3,4): put(int(cx+dx*1),24 if abs(dx)<2 else 25,BR); put(int(cx+dx),25 if abs(dx)<2 else 24,BR) # brows
    for dx in range(-3,4): put(int(cx+dx),26 if (dx*s)>0 else 25,BR,0.0)
# nose
for y in range(13,21): put(15,y,SKD,.25); put(16,y,SKL,.5)
put(14,13,SKD); put(17,13,SKD); put(14,12,(0.05,0.03,0.025)); put(17,12,(0.05,0.03,0.025))
for x in (15,16): put(x,13,SKL,.4)
# moustache and mouth
for x in range(9,23): put(x,12 if 12<x<19 else 11,BR,0.0)
for x in range(10,22):
    put(x,11,BR); 
    if 11<x<20: put(x,12,BR)
for x in range(13,19): put(x,10,MOUTH)
for x in range(14,18): put(x,9,LIP,.6)
# jaw shadow
for x in range(4,28): put(x,2,(0.07,0.045,0.038),.5)
img_px=px.reshape(-1); tgt.pixels=img_px.tolist()
tgt.filepath_raw=OUT+'/marcus_tex.png'; tgt.file_format='PNG'; tgt.save()

# ---- 4. final material: just the baked texture, nearest, matte
me.uv_layers.remove(me.uv_layers['UVMap']); me.uv_layers.active=me.uv_layers['UVBake']; me.uv_layers['UVBake'].name='UVMap'
fm=bpy.data.materials.new('marcus_mat'); fm.use_nodes=True; fn=fm.node_tree; b=fn.nodes['Principled BSDF']
t=fn.nodes.new('ShaderNodeTexImage'); t.image=tgt; t.interpolation='Closest'; fn.links.new(t.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1.0
for nm in ('Specular IOR Level','Specular'):
    if nm in b.inputs: b.inputs[nm].default_value=0.0
me.materials.clear(); me.materials.append(fm)
sc.render.engine='BLENDER_EEVEE'
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/marcus.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'/marcus.glb',export_format='GLB',export_yup=True)
print('BAKED')
