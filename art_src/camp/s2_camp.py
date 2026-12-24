# Campsite environment, stage 2: night materials, fire glow, moon, stars; renders both fixed views.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
head=open(OUT+'/../caves/s2_caves.py').read().split('M={}')[0]; exec(head.replace("OUT=os.path.dirname(os.path.abspath(__file__)); TAG=os.environ.get('TAG','c2')",""))
M={}
def mat_flat(name,col,rough=.9,noise_s=40,amt=.25):
    m,nt,b=mk(name); n,_=noise(nt,noise_s,6,.55); r=ramp(nt,[(0,tuple(c*(1-amt) for c in col)+(1,)),(1,tuple(min(1,c*(1+amt)) for c in col)+(1,))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; return m
HAZE=(.016,.023,.042,1)
def haze(nt,col,lo=9,hi=75,mx_=.95):
    cd=N(nt,'ShaderNodeCameraData'); mr=N(nt,'ShaderNodeMapRange'); mr.inputs[1].default_value=lo; mr.inputs[2].default_value=hi; mr.inputs[4].default_value=mx_; nt.links.new(cd.outputs['View Z Depth'],mr.inputs[0])
    hz=N(nt,'ShaderNodeRGB'); hz.outputs[0].default_value=HAZE
    m=N(nt,'ShaderNodeMix'); m.data_type='RGBA'; nt.links.new(mr.outputs[0],m.inputs[0]); nt.links.new(col,m.inputs[6]); nt.links.new(hz.outputs[0],m.inputs[7]); return m.outputs[2]
def mat_pine():
    m,nt,b=mk('pine'); n,_=noise(nt,4,6,.6); r=ramp(nt,[(0,(.006,.017,.014,1)),(1,(.03,.06,.045,1))]); nt.links.new(n.outputs['Fac'],r.inputs[0])
    tc=N(nt,'ShaderNodeTexCoord'); sp=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sp.inputs[0])
    f=N(nt,'ShaderNodeMapRange'); f.inputs[1].default_value=1.0; f.inputs[2].default_value=1.4; nt.links.new(sp.outputs['Z'],f.inputs[0])
    bk=N(nt,'ShaderNodeRGB'); bk.outputs[0].default_value=(.05,.035,.026,1)
    mx=N(nt,'ShaderNodeMix'); mx.data_type='RGBA'; nt.links.new(f.outputs[0],mx.inputs[0]); nt.links.new(bk.outputs[0],mx.inputs[6]); nt.links.new(r.outputs[0],mx.inputs[7])
    nt.links.new(haze(nt,mx.outputs[2]),b.inputs['Base Color']); b.inputs['Roughness'].default_value=1; return m
def mat_forest_floor():
    m,nt,b=mk('floor'); n1,_=noise(nt,.8,8,.6); n2,_=noise(nt,14,6,.55)
    a=ramp(nt,[(0,(.02,.022,.015,1)),(.5,(.05,.05,.03,1)),(1,(.085,.075,.045,1))]); nt.links.new(n2.outputs['Fac'],a.inputs[0])
    d=ramp(nt,[(0,(.5,.5,.5,1)),(1,(1.3,1.2,1.0,1))]); nt.links.new(n1.outputs['Fac'],d.inputs[0])
    mm=N(nt,'ShaderNodeMix'); mm.data_type='RGBA'; mm.blend_type='MULTIPLY'; mm.inputs[0].default_value=1; nt.links.new(a.outputs[0],mm.inputs[6]); nt.links.new(d.outputs[0],mm.inputs[7])
    nt.links.new(haze(nt,mm.outputs[2],18,110),b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
    bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.1; nt.links.new(n2.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
def build_world():
    w=bpy.data.worlds.new('w'); w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    tc=N(nt,'ShaderNodeTexCoord'); sp=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0])
    g=ramp(nt,[(0,(.017,.025,.045,1)),(.33,(.015,.022,.04,1)),(1,(.002,.004,.01,1))]); mr=N(nt,'ShaderNodeMapRange'); mr.inputs[1].default_value=.35; mr.inputs[2].default_value=.8; nt.links.new(sp.outputs['Z'],mr.inputs[0]); nt.links.new(mr.outputs[0],g.inputs[0])
    st=N(nt,'ShaderNodeTexNoise'); st.inputs['Scale'].default_value=260; st.inputs['Detail'].default_value=0; nt.links.new(tc.outputs['Generated'],st.inputs['Vector'])
    sm=N(nt,'ShaderNodeMapRange'); sm.inputs[1].default_value=.80; sm.inputs[2].default_value=.82; sm.inputs[4].default_value=0; sm.inputs[3].default_value=0; sm.inputs[4].default_value=.45; nt.links.new(st.outputs['Fac'],sm.inputs[0])
    ad=N(nt,'ShaderNodeMix'); ad.data_type='RGBA'; ad.blend_type='ADD'; ad.inputs[0].default_value=1; nt.links.new(g.outputs[0],ad.inputs[6]); nt.links.new(sm.outputs[0],ad.inputs[7])
    nt.links.new(ad.outputs[2],bg.inputs[0]); bpy.context.scene.world=w
def setup_mats():
    M['floor']=mat_forest_floor(); M['pine']=mat_pine(); M['rock']=mat_rock('rock',moss=1.0)
    M['bark']=mat_flat('logbark',(.11,.075,.05),1,12,.45); M['snag']=mat_flat('snag',(.12,.1,.085),1,14,.5)
    M['tent']=mat_flat('tent',(.095,.095,.06),.95,90,.2); M['packg']=mat_flat('packg',(.05,.10,.05),.9,60,.2); M['packr']=mat_flat('packr',(.22,.07,.05),.9,60,.2)
    M['bag']=mat_flat('bag',(.07,.08,.17),.9,50,.2); M['cooler']=mat_flat('cooler',(.14,.17,.2),.5,30,.1); M['bucket']=mat_flat('bucket',(.16,.11,.07),.9,25,.3)
    M['fern']=mat_flat('fern',(.03,.08,.03),.9,20,.35); M['flame']=mat_emit('flame',(1,.42,.08,1),8); M['moon']=mat_emit('moon',(.7,.77,.9,1),1.6)
def assign():
    for o in bpy.data.objects:
        if o.type!='MESH' or not o.data.materials or o.data.materials[0].name!='gray': continue
        n=o.name
        m=(M['floor'] if n=='ground' else M['pine'] if n.startswith('pine') else M['rock'] if n.startswith(('firestone','rock')) else
           M['bark'] if n.startswith(('fuel','seat')) else M['snag'] if n.startswith('snag') else M['tent'] if n=='tent' else M['packg'] if n=='pack1' else M['packr'] if n=='pack2' else
           M['bag'] if n=='sleepingbag' else M['cooler'] if n=='cooler' else M['bucket'] if n=='bucket' else M['fern'] if n.startswith('fern') else M['flame'] if n=='flame' else M['moon'] if n=='moon' else M['rock'])
        o.data.materials.clear(); o.data.materials.append(m)
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_camp.blend'); setup_mats(); assign(); build_world()
for o in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
light('SUN',(0,0,0),.22,(.55,.68,1),(math.radians(52),0,math.radians(205)))
light('POINT',(0,0,.55),700,(1,.5,.18),size=.25); light('POINT',(0,0,1.6),150,(1,.55,.25),size=.6)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_camp.blend')
sc=bpy.context.scene; people=[o for o in bpy.data.objects if o.type=='EMPTY' and o.name.startswith('p')]
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
rs=np.random.RandomState(3); tiles=[]
for k,cn in enumerate(('camA','camB')):
    sc.camera=bpy.data.objects[cn]
    for p in people:
        for o in [p]+list(p.children_recursive): o.hide_render=(k==1)
    sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
    pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
    y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); tiles.append(np.clip(a+rs.normal(0,.01,a.shape),0,1))
al=np.concatenate(tiles,1); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=OUT+'/c2_views.png'; im.file_format='PNG'; im.save(); print('DONE')
