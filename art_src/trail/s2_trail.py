# Forest trail stage 2: night forest materials, path from a baked vertex mask, claw scratches, bones, sign text, haze.
import bpy, bmesh, math, os, random, numpy as np
from mathutils import Vector, Matrix
OUT=os.path.dirname(os.path.abspath(__file__))
head=open(OUT+'/../caves/s2_caves.py').read().split('M={}')[0]; exec(head.replace("OUT=os.path.dirname(os.path.abspath(__file__)); TAG=os.environ.get('TAG','c2')",""))
HAZE=(.035,.05,.085,1)
def haze(nt,col,lo=8,hi=70,mx_=.85):
    cd=N(nt,'ShaderNodeCameraData'); mr=N(nt,'ShaderNodeMapRange'); mr.inputs[1].default_value=lo; mr.inputs[2].default_value=hi; mr.inputs[4].default_value=mx_; nt.links.new(cd.outputs['View Z Depth'],mr.inputs[0])
    hz=N(nt,'ShaderNodeRGB'); hz.outputs[0].default_value=HAZE
    m=N(nt,'ShaderNodeMix'); m.data_type='RGBA'; nt.links.new(mr.outputs[0],m.inputs[0]); nt.links.new(col,m.inputs[6]); nt.links.new(hz.outputs[0],m.inputs[7]); return m.outputs[2]
def finish_mat(nt,b,col,rough=1,bump=None):
    nt.links.new(haze(nt,col),b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    if bump is not None:
        bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.08; nt.links.new(bump,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
def mat_ground():
    m,nt,b=mk('ground'); n1,_=noise(nt,.7,8,.6); n2,_=noise(nt,12,6,.55); n3,_=noise(nt,45,4,.5)
    lit=ramp(nt,[(0,(.014,.016,.01,1)),(.5,(.035,.036,.02,1)),(1,(.07,.06,.035,1))]); nt.links.new(n2.outputs['Fac'],lit.inputs[0])
    ms=ramp(nt,[(0,(.01,.03,.012,1)),(1,(.035,.07,.03,1))]); nt.links.new(n2.outputs['Fac'],ms.inputs[0])
    mf=N(nt,'ShaderNodeMapRange'); mf.inputs[1].default_value=.5; mf.inputs[2].default_value=.62; nt.links.new(n1.outputs['Fac'],mf.inputs[0])
    m1=N(nt,'ShaderNodeMix'); m1.data_type='RGBA'; nt.links.new(mf.outputs[0],m1.inputs[0]); nt.links.new(lit.outputs[0],m1.inputs[6]); nt.links.new(ms.outputs[0],m1.inputs[7])
    pt=ramp(nt,[(0,(.05,.04,.03,1)),(.6,(.11,.09,.065,1)),(1,(.2,.17,.13,1))]); nt.links.new(n3.outputs['Fac'],pt.inputs[0])
    at=N(nt,'ShaderNodeAttribute'); at.attribute_name='path'
    m2=N(nt,'ShaderNodeMix'); m2.data_type='RGBA'; nt.links.new(at.outputs['Fac'],m2.inputs[0]); nt.links.new(m1.outputs[2],m2.inputs[6]); nt.links.new(pt.outputs[0],m2.inputs[7])
    hh=N(nt,'ShaderNodeMath'); hh.operation='ADD'; nt.links.new(n2.outputs['Fac'],hh.inputs[0]); nt.links.new(n3.outputs['Fac'],hh.inputs[1])
    finish_mat(nt,b,m2.outputs[2],1,hh.outputs[0]); return m
def mat_bark(name,dark=1.0,pale=0.0):
    m,nt,b=mk(name); n,_=noise(nt,5,8,.6,(7,7,.25)); n2,_=noise(nt,2.2,6,.5)
    r=ramp(nt,[(0,(.012*dark+.05*pale,.011*dark+.045*pale,.01*dark+.04*pale,1)),(.6,(.045*dark+.2*pale,.036*dark+.17*pale,.028*dark+.13*pale,1)),(1,(.08*dark+.3*pale,.065*dark+.26*pale,.05*dark+.2*pale,1))]); nt.links.new(n.outputs['Fac'],r.inputs[0])
    tc=N(nt,'ShaderNodeTexCoord'); sp=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sp.inputs[0])
    mo=N(nt,'ShaderNodeMapRange'); mo.inputs[1].default_value=.52; mo.inputs[2].default_value=.62; nt.links.new(n2.outputs['Fac'],mo.inputs[0])
    lw=N(nt,'ShaderNodeMapRange'); lw.inputs[1].default_value=2.0; lw.inputs[2].default_value=.3; nt.links.new(sp.outputs['Z'],lw.inputs[0])
    mm=N(nt,'ShaderNodeMath'); mm.operation='MULTIPLY'; nt.links.new(mo.outputs[0],mm.inputs[0]); nt.links.new(lw.outputs[0],mm.inputs[1])
    mc=ramp(nt,[(0,(.012,.03,.012,1)),(1,(.03,.06,.025,1))]); nt.links.new(n.outputs['Fac'],mc.inputs[0])
    mx=N(nt,'ShaderNodeMix'); mx.data_type='RGBA'; nt.links.new(mm.outputs[0],mx.inputs[0]); nt.links.new(r.outputs[0],mx.inputs[6]); nt.links.new(mc.outputs[0],mx.inputs[7])
    finish_mat(nt,b,mx.outputs[2],1,n.outputs['Fac']); return m
def mat_crown():
    m,nt,b=mk('crown'); n,_=noise(nt,3,6,.6); r=ramp(nt,[(0,(.004,.01,.008,1)),(1,(.018,.034,.022,1))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); finish_mat(nt,b,r.outputs[0]); return m
def mat_plain(name,col,amt=.3,s=30,rough=.9):
    m,nt,b=mk(name); n,_=noise(nt,s,6,.55); r=ramp(nt,[(0,tuple(c*(1-amt) for c in col)+(1,)),(1,tuple(min(1,c*(1+amt)) for c in col)+(1,))]); nt.links.new(n.outputs['Fac'],r.inputs[0]); finish_mat(nt,b,r.outputs[0],rough); return m
M={}
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_trail.blend'); sc=bpy.context.scene
M['ground']=mat_ground(); M['trunk']=mat_bark('trunk'); M['snag']=mat_bark('snagm',1.0,.55); M['crown']=mat_crown(); M['rock']=mat_rock('rock',moss=1.0)
M['fern']=mat_plain('fern',(.02,.05,.02),.4,20); M['wood']=mat_plain('sign',(.07,.055,.04),.3,25); M['branch']=mat_plain('branchm',(.06,.045,.032),.4,20); M['mush']=mat_plain('mush',(.18,.15,.12),.3,40)
M['bone']=mat_plain('bone',(.35,.32,.26),.2,40); M['scratch']=mat_plain('scr',(.32,.25,.16),.25,60); M['text']=mat_plain('txt',(.32,.29,.22),.2,50)
for o in list(bpy.data.objects):
    if o.type!='MESH': continue
    n=o.name; k=('ground' if n=='ground' else 'crown' if n.startswith('crown') else 'snag' if n.startswith('snag') else 'trunk' if n.startswith('trunk') else 'rock' if n.startswith('rock') else
       'fern' if n.startswith('fern') else 'wood' if n.startswith('sign') else 'branch' if n.startswith('branch') else 'mush' if n.startswith('mush') else 'rock')
    o.data.materials.clear(); o.data.materials.append(M[k])
def prim_mesh(name,fn,loc,mat,rot=(0,0,0),**kw):
    bm=bmesh.new(); fn(bm,**kw); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.data.materials.append(mat); return o
# fresh claw gouges, pale wood, cut into two trunks facing the path
for name,(x,y,z,face) in {'scratchA':(-2.9,6,1.3,1),'scratchB':(3.1,9,1.5,-1)}.items():
    for k in range(4):
        prim_mesh(f'{name}{k}',lambda bm,L: bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Diagonal((.018,.012,L,1))),(x,y+(k-1.5)*.075,z+k*.01),M['scratch'],(0,.18,0),L=.55+.1*(k%2))
# bones, and the word on the sign
rr=random.Random(5)
for i in range(7):
    prim_mesh(f'bone{i}',lambda bm: bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=.02,radius2=.02,depth=.3),(-1.2+rr.uniform(-.5,.5),10+rr.uniform(-.5,.5),.38+0*i),M['bone'],(rr.uniform(0,3),math.pi/2,rr.uniform(0,3)))
for o in [o for o in bpy.data.objects if o.name.startswith('bone')]:
    gh=bpy.data.objects['ground']; hit=gh.ray_cast(Vector((o.location.x,o.location.y,20)),Vector((0,0,-1)))
    if hit[0]: o.location.z=hit[1].z+.03
bd=bpy.data.objects['signboard']
bpy.ops.object.text_add(); t=bpy.context.active_object; t.data.body='RIDGE'; t.data.size=.15; t.data.extrude=.004; t.data.align_x='CENTER'; t.data.align_y='CENTER'
t.rotation_euler=(math.pi/2,0,.3); t.location=(bd.location.x+math.sin(.3)*.034,bd.location.y-math.cos(.3)*.034,bd.location.z)
bpy.ops.object.convert(target='MESH'); t=bpy.context.active_object; t.data.materials.append(M['text'])
# world and lights
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.035,.05,.085,1); sc.world=w
for o in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
light('SUN',(0,0,0),1.1,(.55,.68,1),(math.radians(50),0,math.radians(160))); light('POINT',(0,.4,2.4),230,(.7,.78,1),size=1.0)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_trail.blend')
try: sc.render.engine='BLENDER_EEVEE'
except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=480; sc.render.resolution_y=270; sc.view_settings.view_transform='Standard'
sc.render.filepath=OUT+'/raw.png'; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(OUT+'/raw.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[::-1,:,:3]; a=np.clip(a,0,1); a=np.kron(a,np.ones((2,2,1)))
pad=np.pad(a,((1,1),(1,1),(0,0)),mode='edge'); a=(a*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
y=np.arange(a.shape[0])[:,None,None]; a=a*(1-.05*(y%2)); a=np.clip(a+np.random.RandomState(3).normal(0,.01,a.shape),0,1); h,w_,_=a.shape
o=bpy.data.images.new('o',w_,h); o.colorspace_settings.name='Non-Color'; o.pixels=np.concatenate([a,np.ones((h,w_,1))],2)[::-1].flatten().tolist(); o.filepath_raw=OUT+'/c2_views.png'; o.file_format='PNG'; o.save(); print('DONE')
