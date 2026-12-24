# Cabin living room stage 2: wood, wallpaper, fabric, stone, window night, fire; renders the fixed camera view.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
head=open(OUT+'/../caves/s2_caves.py').read().split('M={}')[0]; exec(head.replace("OUT=os.path.dirname(os.path.abspath(__file__)); TAG=os.environ.get('TAG','c2')",""))
def plain(name,col,amt=.3,s=30,rough=.9,bs=None):
    m,nt,b=mk(name); n,_=noise(nt,s,6,.55); r=ramp(nt,[(0,tuple(c*(1-amt) for c in col)+(1,)),(1,tuple(min(1,c*(1+amt)) for c in col)+(1,))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    if bs:
        bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=bs; bp.inputs['Distance'].default_value=.02; nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def wood(name,col,scale=(1,1,1),grain=18,amt=.4,rough=.7):
    m,nt,b=mk(name); n,_=noise(nt,grain,8,.6,scale); n2,_=noise(nt,2,4,.5)
    r=ramp(nt,[(0,tuple(c*(1-amt) for c in col)+(1,)),(1,tuple(min(1,c*(1+amt*.8)) for c in col)+(1,))]); nt.links.new(n.outputs['Fac'],r.inputs[0])
    mu=N(nt,'ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; d=ramp(nt,[(0,(.7,.7,.7,1)),(1,(1.15,1.15,1.15,1))]); nt.links.new(n2.outputs['Fac'],d.inputs[0]); nt.links.new(r.outputs[0],mu.inputs[6]); nt.links.new(d.outputs[0],mu.inputs[7])
    nt.links.new(mu.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.01; nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
def wallpaper():
    m,nt,b=mk('wallpaper'); tc=N(nt,'ShaderNodeTexCoord'); mp=N(nt,'ShaderNodeMapping'); nt.links.new(tc.outputs['Object'],mp.inputs[0])
    st=N(nt,'ShaderNodeTexWave'); st.wave_type='BANDS'; st.bands_direction='X'; st.inputs['Scale'].default_value=7; st.inputs['Distortion'].default_value=.8; nt.links.new(mp.outputs[0],st.inputs['Vector'])
    n,_=noise(nt,3,8,.6); n2,_=noise(nt,40,4,.5)
    r=ramp(nt,[(0,(.16,.115,.075,1)),(1,(.2,.145,.095,1))]); nt.links.new(st.outputs['Fac'],r.inputs[0])
    d=ramp(nt,[(0,(.5,.45,.4,1)),(.5,(.85,.8,.75,1)),(1,(1.1,1.05,1,1))]); nt.links.new(n.outputs['Fac'],d.inputs[0])
    mu=N(nt,'ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; nt.links.new(r.outputs[0],mu.inputs[6]); nt.links.new(d.outputs[0],mu.inputs[7])
    nt.links.new(mu.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95
    bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.15; nt.links.new(n2.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
def rug():
    m,nt,b=mk('rug'); tc=N(nt,'ShaderNodeTexCoord'); sp=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0])
    ax=N(nt,'ShaderNodeMath'); ax.operation='SUBTRACT'; ax.inputs[1].default_value=.5; nt.links.new(sp.outputs['X'],ax.inputs[0]); ab=N(nt,'ShaderNodeMath'); ab.operation='ABSOLUTE'; nt.links.new(ax.outputs[0],ab.inputs[0])
    ay=N(nt,'ShaderNodeMath'); ay.operation='SUBTRACT'; ay.inputs[1].default_value=.5; nt.links.new(sp.outputs['Y'],ay.inputs[0]); aby=N(nt,'ShaderNodeMath'); aby.operation='ABSOLUTE'; nt.links.new(ay.outputs[0],aby.inputs[0])
    mx=N(nt,'ShaderNodeMath'); mx.operation='MAXIMUM'; nt.links.new(ab.outputs[0],mx.inputs[0]); nt.links.new(aby.outputs[0],mx.inputs[1])
    bd=N(nt,'ShaderNodeMath'); bd.operation='GREATER_THAN'; bd.inputs[1].default_value=.41; nt.links.new(mx.outputs[0],bd.inputs[0])
    n,_=noise(nt,60,4,.5); red=ramp(nt,[(0,(.09,.03,.02,1)),(1,(.14,.05,.035,1))]); nt.links.new(n.outputs['Fac'],red.inputs[0]); brd=ramp(nt,[(0,(.04,.03,.02,1)),(1,(.07,.05,.035,1))]); nt.links.new(n.outputs['Fac'],brd.inputs[0])
    mi=N(nt,'ShaderNodeMix'); mi.data_type='RGBA'; nt.links.new(bd.outputs[0],mi.inputs[0]); nt.links.new(red.outputs[0],mi.inputs[6]); nt.links.new(brd.outputs[0],mi.inputs[7])
    nt.links.new(mi.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1; return m
def books():
    m,nt,b=mk('books'); oi=N(nt,'ShaderNodeObjectInfo'); r=ramp(nt,[(0,(.15,.04,.03,1)),(.25,(.04,.08,.12,1)),(.5,(.1,.1,.04,1)),(.75,(.05,.1,.06,1)),(1,(.2,.12,.05,1))]); r.color_ramp.interpolation='CONSTANT'
    nt.links.new(oi.outputs['Random'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.8; return m
def painting(sky,ground):
    m,nt,b=mk('painting'); tc=N(nt,'ShaderNodeTexCoord'); sp=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0])
    r=ramp(nt,[(0,ground),(.45,ground),(.5,sky),(1,tuple(c*.6 for c in sky[:3])+(1,))]); nt.links.new(sp.outputs['Z'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.5; return m
M={}
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_house.blend'); sc=bpy.context.scene
M.update(floor=wood('floor',(.13,.075,.04),(1,9,1),22,.5,.55), wood=wood('wood',(.09,.055,.032),(1,3,1),14,.4), darkwood=wood('beam',(.05,.032,.02),(1,6,1),10,.35), wall=wallpaper(),
  stone=mat_rock('stone'), soot=plain('soot',(.012,.01,.008),.3,12), curtain=plain('curtain',(.28,.12,.04),.3,50,.95), couch=plain('couch',(.13,.075,.055),.25,70,.95,.4), cushion=plain('cush',(.17,.1,.075),.25,60,.95,.4),
  pillowA=plain('pilA',(.06,.14,.12),.2,60), pillowB=plain('pilB',(.3,.2,.05),.2,60), blanket=plain('blanket',(.22,.09,.05),.3,40), rug=rug(), pizza=plain('pizza',(.3,.22,.12),.2,50),
  mug=plain('mug',(.5,.45,.4),.2,60), mug2=plain('mug2',(.3,.07,.03),.2,60), mug3=plain('mug3',(.05,.12,.25),.2,60), bottle=plain('bottle',(.03,.09,.04),.2,60,.1), books=books(),
  pot=plain('pot',(.25,.1,.05),.3,30), leaf=plain('leaf',(.03,.1,.035),.4,25), shade=mat_emit('shade',(1,.65,.3,1),3.0), bulb=mat_emit('bulb',(1,.8,.5,1),12), lights=mat_emit('lights',(1,.7,.3,1),3.5),
  clock=plain('clockface',(.5,.45,.35),.2,50), paint1=painting((.07,.1,.13,1),(.04,.05,.03,1)), paint2=painting((.18,.13,.07,1),(.05,.04,.025,1)), night=mat_emit('night',(.012,.028,.08,1),1.0),
  moon=mat_emit('moonw',(.8,.85,1,1),3.0), warm=mat_emit('warmdot',(1,.7,.3,1),6), flame=mat_emit('flame',(1,.45,.08,1),9), ember=plain('ember',(.01,.008,.006),.2,20))
def pick(n):
    if n in ('floor',): return 'floor'
    if n.startswith('wall_'): return 'wall'
    if n=='ceiling' or n.startswith(('beam','post','base_')): return 'darkwood'
    if n in ('fp_stone','hearth','chimney'): return 'stone'
    if n=='fp_box': return 'soot'
    if n.startswith('log'): return 'ember'
    if n=='win_glass': return 'night'
    if n.startswith(('win_','mantel','side_','table_','tv_','shelf_')) or n=='curtain_rod': return 'wood'
    if n.startswith('curtain'): return 'curtain'
    if n.startswith(('couch_base','couch_back','couch_arm')): return 'couch'
    if n.startswith(('seat','cushion')): return 'cushion'
    if n=='pillow_a': return 'pillowA'
    if n=='pillow_b': return 'pillowB'
    if n=='blanket': return 'blanket'
    if n=='rug': return 'rug'
    if n=='pizza': return 'pizza'
    if n=='mug': return 'mug'
    if n=='mug2': return 'mug2'
    if n=='mug3': return 'mug3'
    if n.startswith('bottle'): return 'bottle'
    if n.startswith('book'): return 'books'
    if n.startswith('pot'): return 'pot'
    if n.startswith('leaf'): return 'leaf'
    if n=='lamp_shade' or n=='flr_lamp_shade': return 'shade'
    if n=='bulb': return 'bulb'
    if n.startswith('stringlight'): return 'lights'
    if n=='clock': return 'clock'
    if n=='frame0': return 'paint1'
    if n=='frame1': return 'paint2'
    if n.startswith(('frame','lamp_','flr_lamp')): return 'wood'
    return 'wood'
for o in bpy.data.objects:
    if o.type=='MESH' and o.data.materials and o.data.materials[0].name=='gray':
        o.data.materials.clear(); o.data.materials.append(M[pick(o.name)])
# the night outside the window: pine silhouettes, a moon and two small lights, painted on the window pane
g=bpy.data.objects['win_glass']; g.location.y-=.012; g.visible_shadow=False
def add(name,fn,loc,mat,**k):
    bm=bmesh.new(); fn(bm,**k); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.location=loc; o.data.materials.append(mat); o.visible_shadow=False; return o
wx=-2.25; y0=g.location.y-.003
for i,(dx,h) in enumerate(((-.48,.7),(-.3,.95),(.38,.8),(.2,.55))): add(f'wpine{i}',lambda bm,h=h: bmesh.ops.create_cone(bm,cap_ends=False,segments=5,radius1=.09,radius2=.005,depth=h,matrix=__import__('mathutils').Matrix.Rotation(math.pi/2,4,'X')),(wx+dx,y0,1.15+h/2*.0+.15),plain('sil',(.003,.005,.008),.1,5))
add('wmoon',lambda bm: bmesh.ops.create_uvsphere(bm,u_segments=10,v_segments=6,radius=.07),(wx+.4,y0,1.95),M['moon'])
for i,dx in enumerate((-.42,-.34)): add(f'wdot{i}',lambda bm: bmesh.ops.create_uvsphere(bm,u_segments=6,v_segments=4,radius=.012),(wx+dx,y0,1.55),M['warm'])
# fire: flame and embers inside the firebox
fx=3.2; add('flame',lambda bm: bmesh.ops.create_cone(bm,cap_ends=False,segments=8,radius1=.2,radius2=.01,depth=.55),(fx-.1,.6,.4),M['flame']); add('flame2',lambda bm: bmesh.ops.create_cone(bm,cap_ends=False,segments=7,radius1=.12,radius2=.01,depth=.4),(fx-.12,.45,.33),M['flame'])
# lighting: the fire is the key, then the bulb, the lamp, and a hint of moon through the window
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.01,.011,.016,1); sc.world=w
def L(loc,e,col,size=.4,sh=True):
    d=bpy.data.lights.new('L','POINT'); d.energy=e; d.color=col; d.shadow_soft_size=size; d.use_shadow=sh; o=bpy.data.objects.new('L',d); bpy.context.collection.objects.link(o); o.location=loc
L((2.7,.6,.45),480,(1,.5,.18),.3); L((0,.8,2.45),60,(1,.75,.45),.5,False); L((-1.85,2.45,.9),45,(1,.75,.4),.3,False); L((-2.25,2.5,1.6),12,(.5,.65,1),.5,False)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_house.blend')
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); a=np.clip(a+np.random.RandomState(3).normal(0,.01,a.shape),0,1); h,w_,_=a.shape
o=bpy.data.images.new('o',w_,h); o.colorspace_settings.name='Non-Color'; o.pixels=np.concatenate([a,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); o.filepath_raw=OUT+'/c2_views.png'; o.file_format='PNG'; o.save(); print('DONE')
