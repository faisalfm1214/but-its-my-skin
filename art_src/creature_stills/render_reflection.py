# Still 3: lake reflection close-up. Renders head/neck/shoulders upright on black, then composites as a mirrored image on dark rippled water (numpy): flipped, ripple-warped, dimmed, fading into the water at the shoulders.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import numpy as np
D=os.path.dirname(os.path.abspath(__file__))
rig=reset(); sc=scene(res=(960,540),bg=(0,0,0)); sc.render.film_transparent=True
rig.rotation_mode='XYZ'; rig.rotation_euler=(0,0,math.radians(-14)); pose(rig,{'Head':(-6,0,0),'Neck':(4,0,0)})
for o in bpy.data.objects:
    if o.name=='nails': o.hide_render=True
light('SUN',(-2.5,-3,3.4),2.6,(.55,.68,1),(0,0,1.8)); light('SUN',(2.5,-1,1),.5,(.5,.6,.9),(0,0,1.8))
camera((0,-2.6,1.8),(0,0,1.74),50)
render(D+'/_raw_refl.png')
im=bpy.data.images.load(D+'/_raw_refl.png'); W,H=im.size; a=np.array(im.pixels[:]).reshape(H,W,4)   # rows bottom-up
rgb=a[:,:,:3]; al=a[:,:,3:4]
rs=np.random.RandomState(7)
# mirror: image rows are bottom-up, flip rows
rgb=rgb[::-1]; al=al[::-1]
yy=np.arange(H)[:,None]; xx=np.arange(W)[None,:]
n0=np.cumsum(rs.normal(0,.4,(H,1)),0)
# ripple warp: horizontal wobble that grows with distance from the surface line (surface = top of mirrored image region, here row ~ H*.35 is the shoulder cut)
surf=int(H*.12)
amp=np.clip((yy-surf)/ (H*.7),0,1)*5+1.5
shift=(np.sin(yy*.17+n0*.3)*amp+np.sin(yy*.05+1.3)*amp*1.2).astype(int)
idx=(xx+shift)%W
rgb=np.take_along_axis(rgb,np.broadcast_to(idx[:,:,None],rgb.shape),1); al=np.take_along_axis(al,np.broadcast_to(idx[:,:,None],al.shape),1)
# water background
n=rs.normal(0,1,(H//6+2,W//6+2)); n=np.kron(n,np.ones((6,6)))[:H,:W]
band=np.sin(yy*.09+n*.15)*.5+.5
water=np.zeros((H,W,3)); water[:,:]=np.array([.012,.02,.03])
water+= (band[:,:,None]*np.array([.01,.014,.02]))+(n[:,:,None]*.002)
# faint moon streak ripples
streak=np.exp(-((xx-W*.5)/(W*.25))**2)*(np.sin(yy*.45)>.8)*.035; water+=streak[:,:,None]*np.array([.6,.7,1])
fade=np.clip((yy-surf)/(H*.10),0,1)*np.clip((H*1.0-yy)/(H*.12),0,1)   # figure fades in below the surface line, fades out at depth
dim=.62
out=water*(1-al*fade[:,:,None]*.85)+rgb*al*fade[:,:,None]*dim*.85
out=np.clip(out+rs.normal(0,.006,out.shape),0,1)
out=np.where(np.arange(H)[:,None,None]%2==0,out,out*.94)
res=bpy.data.images.new('r',W,H); res.colorspace_settings.name='Non-Color'
res.pixels=np.concatenate([out,np.ones((H,W,1))],2).flatten().tolist(); res.filepath_raw=D+'/still_lake_reflection.png'; res.file_format='PNG'; res.save()
os.remove(D+'/_raw_refl.png')
