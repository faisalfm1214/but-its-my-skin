import bpy,numpy as np
im=bpy.data.images.load('/Users/faisalmohammed/Documents/but-its-my-skin/art_src/marcus3/raw_front.png')
print('DBG',im.colorspace_settings.name,im.size[:])
a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)
print('DBG bg',a[5,5,:3],'center',a[200,128,:3],'max',a[...,:3].max())
