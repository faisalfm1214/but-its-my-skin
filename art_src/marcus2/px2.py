import bpy,numpy as np
im=bpy.data.images.load('/Users/faisalmohammed/Downloads/Universal Base Characters[Standard]/Base Characters/Textures/T_Superhero_Male_Dark.png')
a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[...,:3]
m=a[(a.sum(2)>0.15)]
f=lambda c:'#%02x%02x%02x'%tuple(int(255*x**(1/2.2)) for x in c)
print('PX',im.size[:],'mean',f(m.mean(0)),'p25',f(np.percentile(m,25,axis=0)),'p75',f(np.percentile(m,75,axis=0)))
