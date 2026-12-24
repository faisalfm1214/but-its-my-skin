# Still 2: the creature's shadow cast along the ground toward a person's feet. Creature is off-frame (hidden from camera, still casts).
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
rig=reset(); sc=scene(bg=(.012,.015,.025))
rig.rotation_mode='XYZ'; rig.rotation_euler=(0,0,math.radians(-90)); rig.location=(-4,0,0)   # stands far to the left, facing +X
for o in bpy.data.objects:
    if o.type=='MESH': o.visible_camera=False
pose(rig,{'Head':(-10,0,0),'UpperArm.L':(-8,0,12),'UpperArm.R':(-8,0,-12)})
plane(60,0,(.2,.21,.24))
# a person's boots + lower legs, standing at the right (simple capsules)
def leg(x,y,col=(.05,.045,.04)):
    bpy.ops.mesh.primitive_cylinder_add(radius=.07,depth=.8,location=(x,y,.45)); l=bpy.context.object
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x+.07,y,.05)); b=bpy.context.object; b.scale=(.28,.12,.1)
    m=bpy.data.materials.new('b'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.35,.33,.27,1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
    for o in (l,b): o.data.materials.append(m)
leg(0,.12); leg(.1,-.12)
# low cold light behind the creature throws the long shadow along +X to the feet
light('SPOT',(-7.4,0,3.4),6500,(.7,.8,1),(-3,0,.6),46)
light('SUN',(0,-4,6),.02,(.3,.4,.7),(0,0,0))
camera((2.6,-2.8,1.9),(-1.6,0,.1),38)
render(os.path.dirname(os.path.abspath(__file__))+'/still_shadow_at_feet.png')
