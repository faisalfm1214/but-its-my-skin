import bpy,numpy as np
for n in ('marcus_new_tex.png','marcus_new_tex_dead.png'):
    im=bpy.data.images.load('/Users/faisalmohammed/Documents/but-its-my-skin/art_src/marcus2/'+n); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)
    print('PX',n,'mean',a[...,:3].mean((0,1)).round(3),'max',a[...,0].max().round(3))
