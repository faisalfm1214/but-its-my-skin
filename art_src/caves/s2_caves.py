# Cave environments, stage 2: painted-look materials, decals, glow, eyes, moon; renders the four fixed camera views.
import bpy, bmesh, math, os, numpy as np, random
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__)); TAG=os.environ.get('TAG','c2')
def N(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items(): setattr(n,a,b)
    return n
def ramp(nt,stops):
    r=nt.nodes.new('ShaderNodeValToRGB'); el=r.color_ramp.elements
    while len(el)>1: el.remove(el[len(el)-1])
    el[0].position=stops[0][0]; el[0].color=stops[0][1]
    for p,c in stops[1:]:
        e=el.new(p); e.color=c
    return r
def mk(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree
    for n in list(nt.nodes):
        if n.type!='OUTPUT_MATERIAL': nt.nodes.remove(n)
    out=nt.nodes['Material Output']; b=N(nt,'ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0],out.inputs[0]); return m,nt,b
def noise(nt,sc,det=8,rough=.6,mapscale=(1,1,1)):
    tc=N(nt,'ShaderNodeTexCoord'); mp=N(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=mapscale
    nt.links.new(tc.outputs['Object'],mp.inputs[0]); n=N(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; n.inputs['Roughness'].default_value=rough
    nt.links.new(mp.outputs[0],n.inputs['Vector']); return n,mp
def mat_rock(name,moss=0.0,ground=False):
    m,nt,b=mk(name); n1,mp=noise(nt,1.1,10,.62); n2,_=noise(nt,6.0,6,.5)
    v=N(nt,'ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=.9; nt.links.new(mp.outputs[0],v.inputs['Vector'])
    rk=ramp(nt,[(0,(.05,.045,.043,1)),(.45,(.14,.13,.12,1)),(1,(.24,.22,.20,1))]); nt.links.new(n1.outputs['Fac'],rk.inputs[0])
    cr=ramp(nt,[(0,(.55,.55,.55,1)),(.1,(1,1,1,1))]); nt.links.new(v.outputs['Distance'],cr.inputs[0])
    mulc=N(nt,'ShaderNodeMix'); mulc.data_type='RGBA'; mulc.blend_type='MULTIPLY'; mulc.inputs[0].default_value=1
    nt.links.new(rk.outputs[0],mulc.inputs[6]); nt.links.new(cr.outputs[0],mulc.inputs[7])
    dirt=ramp(nt,[(0,(.035,.03,.025,1)),(.55,(.075,.06,.045,1)),(1,(.12,.10,.075,1))]); nt.links.new(n2.outputs['Fac'],dirt.inputs[0])
    geo=N(nt,'ShaderNodeNewGeometry'); sep=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Normal'],sep.inputs[0])
    fl=N(nt,'ShaderNodeMapRange'); fl.inputs[1].default_value=.55; fl.inputs[2].default_value=.8; nt.links.new(sep.outputs['Z'],fl.inputs[0])
    col=mulc.outputs[2]
    if ground:
        gr=ramp(nt,[(0,(.025,.03,.02,1)),(.55,(.06,.07,.045,1)),(1,(.11,.11,.07,1))]); nt.links.new(n2.outputs['Fac'],gr.inputs[0])
        mx=N(nt,'ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[0].default_value=.8; nt.links.new(dirt.outputs[0],mx.inputs[6]); nt.links.new(gr.outputs[0],mx.inputs[7]); col=mx.outputs[2]
    else:
        mx=N(nt,'ShaderNodeMix'); mx.data_type='RGBA'; nt.links.new(fl.outputs[0],mx.inputs[0]); nt.links.new(mulc.outputs[2],mx.inputs[6]); nt.links.new(dirt.outputs[0],mx.inputs[7]); col=mx.outputs[2]
        if moss>0:
            ms=ramp(nt,[(0,(.02,.04,.015,1)),(1,(.07,.11,.04,1))]); nt.links.new(n2.outputs['Fac'],ms.inputs[0])
            mf=N(nt,'ShaderNodeMapRange'); mf.inputs[1].default_value=.5-moss*.2; mf.inputs[2].default_value=.62-moss*.2; nt.links.new(n1.outputs['Fac'],mf.inputs[0])
            up=N(nt,'ShaderNodeMapRange'); up.inputs[1].default_value=.1; up.inputs[2].default_value=.5; nt.links.new(sep.outputs['Z'],up.inputs[0])
            mm=N(nt,'ShaderNodeMath'); mm.operation='MULTIPLY'; nt.links.new(mf.outputs[0],mm.inputs[0]); nt.links.new(up.outputs[0],mm.inputs[1])
            m2=N(nt,'ShaderNodeMix'); m2.data_type='RGBA'; nt.links.new(mm.outputs[0],m2.inputs[0]); nt.links.new(col,m2.inputs[6]); nt.links.new(ms.outputs[0],m2.inputs[7]); col=m2.outputs[2]
    nt.links.new(col,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.92
    hh=N(nt,'ShaderNodeMath'); hh.operation='ADD'; nt.links.new(n1.outputs['Fac'],hh.inputs[0]); nt.links.new(v.outputs['Distance'],hh.inputs[1])
    bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.12; nt.links.new(hh.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def mat_bark():
    m,nt,b=mk('bark'); n,_=noise(nt,5,8,.6,(5,5,.25)); r=ramp(nt,[(0,(.02,.016,.014,1)),(.6,(.09,.07,.055,1)),(1,(.16,.13,.1,1))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; return m
def mat_leaf():
    m,nt,b=mk('pine'); n,_=noise(nt,3,6,.6); r=ramp(nt,[(0,(.008,.02,.02,1)),(1,(.04,.08,.06,1))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1; return m
def mat_blood():
    m,nt,b=mk('blood'); b.inputs['Base Color'].default_value=(.16,.012,.01,1); b.inputs['Roughness'].default_value=.7; b.inputs['Base Color'].default_value=(.11,.008,.007,1); return m
def mat_leafl():
    m,nt,b=mk('leaflitter'); b.inputs['Base Color'].default_value=(.03,.028,.012,1); b.inputs['Roughness'].default_value=1; return m
def mat_emit(name,col,st):
    m,nt,b=mk(name); b.inputs['Base Color'].default_value=(0,0,0,1)
    b.inputs['Emission Color'].default_value=col; b.inputs['Emission Strength'].default_value=st; return m
def mat_glow(name,col,st,alpha):
    m,nt,b=mk(name); out=nt.nodes['Material Output']; e=N(nt,'ShaderNodeEmission'); e.inputs[0].default_value=col; e.inputs[1].default_value=st
    t=N(nt,'ShaderNodeBsdfTransparent'); mx=N(nt,'ShaderNodeMixShader'); mx.inputs[0].default_value=alpha
    nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(e.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs[0])
    try: m.surface_render_method='BLENDED'
    except Exception: m.blend_method='BLEND'
    return m
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def blob(name,x,y,rx,ry,seed,z=.03,mt=None):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
    rr=random.Random(seed)
    for v in bm.verts: v.co.x*=rx*(1+rr.uniform(-.3,.3)); v.co.y*=ry*(1+rr.uniform(-.3,.3)); v.co.z*=.012
    m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); o.location=(x,y,z); o.data.materials.append(mt or M['blood']); smooth(o); return o
def prim(name,fn,loc,mat,**k):
    bm=bmesh.new(); fn(bm,**k); m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); o.location=loc; o.data.materials.append(mat); smooth(o); return o
def light(kind,loc,e,col=(1,1,1),rot=None,size=.6,spot=None):
    d=bpy.data.lights.new('L',kind); d.energy=e; d.color=col
    if kind=='POINT': d.shadow_soft_size=size
    if kind=='SUN': d.angle=.2
    if kind=='SPOT': d.spot_size=math.radians(spot or 30); d.spot_blend=.5; d.shadow_soft_size=.3
    o=bpy.data.objects.new('L',d); bpy.context.collection.objects.link(o); o.location=loc
    if rot: o.rotation_euler=rot
    return o
M={}
def materials():
    M['rock']=mat_rock('rock'); M['rockmoss']=mat_rock('rockmoss',moss=1.0); M['ground']=mat_rock('ground',ground=True)
    M['bark']=mat_bark(); M['pine']=mat_leaf(); M['blood']=mat_blood(); M['leaf']=mat_leafl()
def assign(sc):
    for o in sc.objects:
        if o.type!='MESH' or not o.data.materials or o.data.materials[0].name!='gray': continue
        n=o.name; mt=None
        if n.startswith('tree'): mt=M['bark']
        elif n in ('ground','outside'): mt=M['ground']
        elif n=='moon': mt=mat_emit('moon',(.85,.9,1,1),3.5)
        elif n in ('rockface',) or n.startswith('boulder'): mt=M['rockmoss']
        else: mt=M['rock']
        o.data.materials.clear(); o.data.materials.append(mt)
def world(col):
    w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=col; bpy.context.scene.world=w
def scene_setup(name):
    sc=bpy.context.scene; assign(sc)
    if name=='entrance':
        world((.012,.02,.035,1)); light('POINT',(0,.6,2.1),380,(.8,.85,1)); light('SUN',(0,0,8),.35,(.5,.6,1),(math.radians(-35),0,math.radians(15)))
        for i in range(10): blob(f'leaf{i}',random.Random(i).uniform(-3,3),random.Random(i+9).uniform(2,7),.35,.25,i,.04,M['leaf'])
    elif name=='cave':
        world((.006,.007,.01,1)); light('POINT',(0,.5,2.4),260,(.9,.9,1))
        light('POINT',(0,21,1.8),900,(1,.45,.12),size=1.5)
        g=prim('glow',lambda bm: bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=1.0),(0,25.4,2.2),mat_emit('glow',(1,.42,.1,1),7)); g.scale=(7,3.4,1); g.rotation_euler=(math.pi/2,0,0)
        blob('blood_spot',-.6,3.3,.5,.36,3); blob('blood_spot2',-.2,4.6,.2,.15,4); blob('drip',.4,2.8,.1,.09,5)
    elif name=='deeper':
        world((.007,.009,.014,1)); light('POINT',(0,1,2.6),170,(.85,.9,1))
        light('SPOT',(.1,2.3,9),9000,(.65,.78,1),spot=26)
        sh=prim('shaft',lambda bm: bmesh.ops.create_cone(bm,cap_ends=False,segments=28,radius1=1.4,radius2=.45,depth=9),(.1,2.3,4.5),mat_glow('shaft',(.55,.68,.9,1),1.0,.012))
        rr=random.Random(2)
        for i in range(70):
            a=rr.uniform(0,6.28); d=rr.uniform(0,1)**.5*1.25; z=rr.uniform(.4,7.5); L=rr.uniform(.6,2.0)
            prim(f'streak{i}',lambda bm: bmesh.ops.create_cone(bm,cap_ends=False,segments=4,radius1=.003,radius2=.003,depth=L),(.1+math.cos(a)*d*(.5+z/15),2.3+math.sin(a)*d*(.5+z/15),z),mat_emit('streak',(.7,.8,1,1),.7))
        for k,yy in enumerate((7.38,7.82)):
            prim(f'eye{k}',lambda bm: bmesh.ops.create_uvsphere(bm,u_segments=10,v_segments=6,radius=.08),(4.9,yy,.55),mat_emit('eye',(1,.05,.03,1),40))
        light('POINT',(5.0,7.6,.5),6,(1,.1,.05),size=.2)
    elif name=='exit':
        world((.02,.035,.08,1)); light('SUN',(0,0,0),1.5,(.55,.68,1),(math.radians(-62),0,math.radians(8)))
        light('POINT',(0,.4,2.2),90,(.8,.85,1))
        for o in [o for o in sc.objects if o.name.startswith('tree')]:
            h=max(v.co.z for v in o.data.vertices); x,y=o.location.x,o.location.y
            bb=[v.co for v in o.data.vertices]; cx=sum(v.x for v in bb)/len(bb); cy=sum(v.y for v in bb)/len(bb)
            prim('canopy',lambda bm: bmesh.ops.create_cone(bm,cap_ends=True,segments=9,radius1=1.7,radius2=.05,depth=h*.75),(cx,cy,h*.62),M['pine'])
        rr=random.Random(8)
        for i,y in enumerate(range(1,12)): blob(f'trail{i}',rr.uniform(-.2,.5)*(1 if i%2 else -1)*.5,y*.8+.5,rr.uniform(.12,.26),rr.uniform(.2,.5),20+i)
def render(tiles,name,rs):
    sc=bpy.context.scene
    try: sc.render.engine='BLENDER_EEVEE'
    except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
    sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]
    a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
    pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
    y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); tiles.append(np.clip(a+rs.normal(0,.01,a.shape),0,1))
rs=np.random.RandomState(3); tiles=[]
for name in ('entrance','cave','deeper','exit'):
    bpy.ops.wm.open_mainfile(filepath=OUT+f'/s1_{name}.blend'); M.clear(); materials(); scene_setup(name)
    # drop the stage-1 plain light
    for o in [o for o in bpy.data.objects if o.type=='LIGHT' and o.get('s1')]: bpy.data.objects.remove(o)
    bpy.ops.wm.save_as_mainfile(filepath=OUT+f'/s2_{name}.blend'); render(tiles,name,rs)
al=np.concatenate([np.concatenate(tiles[:2],1),np.concatenate(tiles[2:],1)],0); h,w_,_=al.shape
im=bpy.data.images.new('o',w_,h); im.colorspace_settings.name='Non-Color'; im.pixels=np.concatenate([al,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); im.filepath_raw=f'{OUT}/{TAG}_views.png'; im.file_format='PNG'; im.save()
