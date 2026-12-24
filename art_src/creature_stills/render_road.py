# Still 1: road crossing silhouette: a black shape crawling on all fours through fog. Review still only.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
rig=reset(); sc=scene(bg=(.05,.065,.09)); black_mats()
rig.rotation_mode='XYZ'; rig.rotation_euler=(0,0,math.radians(100)); rig.location=(0,0,-.32)
pose(rig,{'Spine':(30,0,0),'Chest':(25,0,0),'UpperArm.L':(-28,0,0),'UpperArm.R':(-38,0,0),'ForeArm.R':(-10,0,0),'UpLeg.L':(-105,0,0),'UpLeg.R':(-95,0,0),'Leg.L':(125,0,0),'Leg.R':(115,0,0),'Neck':(-30,0,0),'Head':(-25,0,8)})
plane(80,0,(.16,.17,.2)); 
# road: darker asphalt strip with a faint centre line
import bmesh
plane(80,0.002,(.07,.075,.085),loc=(0,0)).scale=(1,.15,1)
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,.004)); l=bpy.context.object; l.scale=(40,.05,1)
m=bpy.data.materials.new('l'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.35,.3,.12,1); l.data.materials.append(m)
fog(sc,.035,(.16,.2,.26))
# headlight glow from behind the camera-facing side: back-lit so the figure is a silhouette
light('SPOT',(-1,9,1.0),9000,(.8,.88,1),(0,0,.5),70)
light('SUN',(0,-3,4),.3,(.4,.5,.8),(0,0,0))
camera((-2.2,-9,1.05),(0,0,.45),50)
render(os.path.dirname(os.path.abspath(__file__))+'/still_road_crossing.png')
