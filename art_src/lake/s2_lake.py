# Lake shore stage 2: night materials, mirror water (Cycles), sky with cloud, moon + halo, haze.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
head=open(OUT+'/../caves/s2_caves.py').read().split('M={}')[0]; exec(head.replace("OUT=os.path.dirname(os.path.abspath(__file__)); TAG=os.environ.get('TAG','c2')",""))
HAZE=(.032,.046,.075,1)
def haze(nt,col,lo=15,hi=110,mx_=.85):
    cd=N(nt,'ShaderNodeCameraData'); mr=N(nt,'ShaderNodeMapRange'); mr.inputs[1].default_value=lo; mr.inputs[2].default_value=hi; mr.inputs[4].default_value=mx_; nt.links.new(cd.outputs['View Z Depth'],mr.inputs[0])
    hz=N(nt,'ShaderNodeRGB'); hz.outputs[0].default_value=HAZE
    m=N(nt,'ShaderNodeMix'); m.data_type='RGBA'; nt.links.new(mr.outputs[0],m.inputs[0]); nt.links.new(col,m.inputs[6]); nt.links.new(hz.outputs[0],m.inputs[7]); return m.outputs[2]
def fin(nt,b,col,rough=1,bump=None,bs=.5):
    nt.links.new(haze(nt,col),b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    if bump is not None:
        bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=bs; bp.inputs['Distance'].default_value=.08; nt.links.new(bump,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
def mat_ground():
    m,nt,b=mk('ground'); n1,_=noise(nt,.6,8,.6); n2,_=noise(nt,10,6,.55)
    gr=ramp(nt,[(0,(.01,.016,.01,1)),(.6,(.03,.04,.024,1)),(1,(.06,.065,.04,1))]); nt.links.new(n2.outputs['Fac'],gr.inputs[0])
    md=ramp(nt,[(0,(.03,.027,.022,1)),(1,(.09,.08,.065,1))]); nt.links.new(n2.outputs['Fac'],md.inputs[0])
    tc=N(nt,'ShaderNodeTexCoord'); sp=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sp.inputs[0])
    f=N(nt,'ShaderNodeMapRange'); f.inputs[1].default_value=.55; f.inputs[2].default_value=.12; nt.links.new(sp.outputs['Z'],f.inputs[0])
    mx=N(nt,'ShaderNodeMix'); mx.data_type='RGBA'; nt.links.new(f.outputs[0],mx.inputs[0]); nt.links.new(gr.outputs[0],mx.inputs[6]); nt.links.new(md.outputs[0],mx.inputs[7])
    fin(nt,b,mx.outputs[2],1,n2.outputs['Fac']); return m
def mat_pine():
    m,nt,b=mk('pine'); n,_=noise(nt,4,6,.6); r=ramp(nt,[(0,(.003,.007,.007,1)),(1,(.014,.028,.024,1))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); fin(nt,b,r.outputs[0]); return m
def mat_plain(name,col,amt=.3,s=30,rough=.9):
    m,nt,b=mk(name); n,_=noise(nt,s,6,.55); r=ramp(nt,[(0,tuple(c*(1-amt) for c in col)+(1,)),(1,tuple(min(1,c*(1+amt)) for c in col)+(1,))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); fin(nt,b,r.outputs[0],rough); return m
def mat_water():
    m,nt,b=mk('water'); b.inputs['Base Color'].default_value=(.004,.008,.014,1); b.inputs['Roughness'].default_value=.03
    try: b.inputs['Specular IOR Level'].default_value=.6
    except Exception: pass
    n,_=noise(nt,1,4,.5,(1.6,110,1)); n2,_=noise(nt,6,3,.5,(2,70,1))
    ad=N(nt,'ShaderNodeMath'); ad.operation='ADD'; nt.links.new(n.outputs['Fac'],ad.inputs[0]); nt.links.new(n2.outputs['Fac'],ad.inputs[1])
    bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.06; nt.links.new(ad.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
M={}
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_lake.blend'); sc=bpy.context.scene
M['ground']=mat_ground(); M['pine']=mat_pine(); M['water']=mat_water(); M['wood']=mat_plain('dock',(.06,.045,.032),.35,22); M['reed']=mat_plain('reed',(.035,.04,.02),.4,25)
M['moon']=mat_emit('moon',(.8,.86,1,1),9); hm,hnt,hb=mk('halo'); ho=hnt.nodes['Material Output']; he=N(hnt,'ShaderNodeEmission'); he.inputs[0].default_value=(.5,.62,.9,1); he.inputs[1].default_value=1.0
ht=N(hnt,'ShaderNodeBsdfTransparent'); hmx=N(hnt,'ShaderNodeMixShader'); lw=N(hnt,'ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5
iv=N(hnt,'ShaderNodeMath'); iv.operation='SUBTRACT'; iv.inputs[0].default_value=1.0; hnt.links.new(lw.outputs['Facing'],iv.inputs[1])
pw=N(hnt,'ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=3.0; hnt.links.new(iv.outputs[0],pw.inputs[0])
ml=N(hnt,'ShaderNodeMath'); ml.operation='MULTIPLY'; ml.inputs[1].default_value=.1; hnt.links.new(pw.outputs[0],ml.inputs[0])
hnt.links.new(ht.outputs[0],hmx.inputs[1]); hnt.links.new(he.outputs[0],hmx.inputs[2]); hnt.links.new(ml.outputs[0],hmx.inputs[0]); hnt.links.new(hmx.outputs[0],ho.inputs[0])
try: hm.surface_render_method='BLENDED'
except Exception: hm.blend_method='BLEND'
M['halo']=hm
for o in list(bpy.data.objects):
    if o.type!='MESH': continue
    n=o.name; k='ground' if n=='ground' else 'pine' if n.startswith('pine') else 'water' if n=='water' else 'wood' if n.startswith(('plank','post')) else 'reed' if n.startswith('reeds') else 'moon' if n=='moon' else 'wood'
    o.data.materials.clear(); o.data.materials.append(M[k])
bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=9); me=bpy.data.meshes.new('halo'); bm.to_mesh(me); bm.free(); h=bpy.data.objects.new('halo',me); bpy.context.collection.objects.link(h); h.location=(9,69.5,27); h.data.materials.append(M['halo'])
# sky: dark navy gradient, soft cloud banks, a few stars
w=bpy.data.worlds.new('w'); w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
tc=N(nt,'ShaderNodeTexCoord'); sp=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0])
mr=N(nt,'ShaderNodeMapRange'); mr.inputs[1].default_value=.5; mr.inputs[2].default_value=.95; nt.links.new(sp.outputs['Z'],mr.inputs[0])
g=ramp(nt,[(0,(.04,.055,.09,1)),(.35,(.014,.022,.042,1)),(1,(.003,.005,.012,1))]); nt.links.new(mr.outputs[0],g.inputs[0])
cl=N(nt,'ShaderNodeTexNoise'); cl.inputs['Scale'].default_value=3.2; cl.inputs['Detail'].default_value=7; cl.inputs['Roughness'].default_value=.6; nt.links.new(tc.outputs['Generated'],cl.inputs['Vector'])
cm=N(nt,'ShaderNodeMapRange'); cm.inputs[1].default_value=.48; cm.inputs[2].default_value=.7; cm.inputs[4].default_value=.35; nt.links.new(cl.outputs['Fac'],cm.inputs[0])
cmx=N(nt,'ShaderNodeMix'); cmx.data_type='RGBA'; cmx.blend_type='ADD'; cmx.inputs[0].default_value=1
cc=N(nt,'ShaderNodeRGB'); cc.outputs[0].default_value=(.05,.07,.11,1)
cmu=N(nt,'ShaderNodeMix'); cmu.data_type='RGBA'; cmu.blend_type='MULTIPLY'; cmu.inputs[0].default_value=1; nt.links.new(cc.outputs[0],cmu.inputs[6]); nt.links.new(cm.outputs[0],cmu.inputs[7])
nt.links.new(g.outputs[0],cmx.inputs[6]); nt.links.new(cmu.outputs[2],cmx.inputs[7])
st=N(nt,'ShaderNodeTexNoise'); st.inputs['Scale'].default_value=300; st.inputs['Detail'].default_value=0; nt.links.new(tc.outputs['Generated'],st.inputs['Vector'])
sm=N(nt,'ShaderNodeMapRange'); sm.inputs[1].default_value=.8; sm.inputs[2].default_value=.82; sm.inputs[4].default_value=.5; nt.links.new(st.outputs['Fac'],sm.inputs[0])
sa=N(nt,'ShaderNodeMix'); sa.data_type='RGBA'; sa.blend_type='ADD'; sa.inputs[0].default_value=1; nt.links.new(cmx.outputs[2],sa.inputs[6]); nt.links.new(sm.outputs[0],sa.inputs[7])
nt.links.new(sa.outputs[2],bg.inputs[0]); sc.world=w
for o in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
for _n in ('moon','halo'): bpy.data.objects[_n].visible_glossy=False; bpy.data.objects[_n].visible_shadow=False   # the moon does not mirror in the water
sun=light('SUN',(9,70,27),.45,(.6,.72,1)); sun.visible_glossy=False; sun.rotation_euler=(Vector((0,0,0))-Vector((9,70,27))).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_lake.blend')
sc.render.engine='CYCLES'; sc.cycles.samples=160; sc.cycles.device='CPU'; sc.cycles.use_denoising=False; sc.cycles.max_bounces=4
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); a=np.clip(a+np.random.RandomState(3).normal(0,.01,a.shape),0,1); h,w_,_=a.shape
o=bpy.data.images.new('o',w_,h); o.colorspace_settings.name='Non-Color'; o.pixels=np.concatenate([a,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); o.filepath_raw=OUT+'/c2_views.png'; o.file_format='PNG'; o.save(); print('DONE')
