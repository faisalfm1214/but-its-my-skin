import bpy, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/Users/faisalmohammed/Downloads/Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf")
from mathutils import Vector
for o in bpy.data.objects:
    if o.type=='MESH':
        me=o.data; tris=sum(len(p.vertices)-2 for p in me.polygons)
        zs=[(o.matrix_world@v.co).z for v in me.vertices]
        print('MESH',o.name,'tris',tris,'z',round(min(zs),3),round(max(zs),3),'mats',[m.name for m in me.materials],'vgroups',len(o.vertex_groups))
    elif o.type=='ARMATURE':
        print('ARM',o.name,len(o.data.bones),'bones', [b.name for b in o.data.bones][:12])
