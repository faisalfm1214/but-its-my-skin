# Dani, stage 2: hand-unwrapped 512 atlas, painted. Two heads on the same UVs: neutral and terrified.
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT=os.path.dirname(os.path.abspath(__file__)); N=512
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_dani.blend')
Y0=.012
HEAD=(0,0,256,256); TORSO=(256,0,256,256); BACK=(0,256,256,128); ARMS=(256,256,256,128); LEGS=(0,384,256,128)
CAP=(256,384,128,64); CUFF=(256,448,128,64); HAIR=(384,384,128,128)
HZ0,HZ1=1.38,1.70                  # head tile z range
TZ0,TZ1=.80,1.44                   # torso
AX0,AX1=.17,.35; AZ0,AZ1=.70,1.40  # arms
LX1=.16; LZ1=.82                   # legs
def head_u(th):
    a=abs(th); f=.35*min(a,70)/70+.15*max(a-70,0)/110
    return .5+math.copysign(f,th)
def theta(p): return math.degrees(math.atan2(p.x,-(p.y-Y0)))
def pix(rect,u,v):
    x,y,w,h=rect; u=min(max(u,1.5/w),1-1.5/w); v=min(max(v,1.5/h),1-1.5/h); return ((x+u*w)/N,1-(y+(1-v)*h)/N)
def classify(c):
    if (c.z>=1.40 and math.hypot(c.x,c.y-Y0)<.07) or (c.z>=1.46 and abs(c.x)<.12): return 'head'
    if abs(c.x)>.185 and c.z>.72: return 'arm'
    if c.z>=.80: return 'torso'
    return 'leg'
def unwrap(ob,mode=None,rect=None,zr=None):
    bm=bmesh.new(); bm.from_mesh(ob.data); uv=bm.loops.layers.uv.verify()
    for f in bm.faces:
        c=f.calc_center_median(); kind=mode or classify(c); front=f.normal.y<0
        if kind in ('head','cyl'):
            ths=[theta(l.vert.co) for l in f.loops]; strad=(max(ths)-min(ths))>180
            for l in f.loops:
                p=l.vert.co; th=theta(p); u=head_u(th) if kind=='head' else (th+180)/360
                if strad: u=head_u(max(ths,key=abs)) if kind=='head' else (1.0 if max(ths,key=abs)>0 else 0.0)
                v=(p.z-HZ0)/(HZ1-HZ0) if kind=='head' else (p.z-zr[0])/(zr[1]-zr[0])
                l[uv].uv=pix(HEAD if kind=='head' else rect,u,v)
        else:
            for l in f.loops:
                p=l.vert.co
                if kind=='torso': u=((p.x+.24) if front else (-p.x+.24))/.48; r=TORSO if front else BACK; v=(p.z-TZ0)/(TZ1-TZ0)
                elif kind=='arm': u=min(max((abs(p.x)-AX0)/(AX1-AX0),0),1)*.5+(0 if front else .5); r=ARMS; v=(p.z-AZ0)/(AZ1-AZ0)
                else: u=min(abs(p.x)/LX1,1)*.5+(0 if front else .5); r=LEGS; v=p.z/LZ1
                l[uv].uv=pix(r,min(max(u,0),1),min(max(v,0),1))
    bm.to_mesh(ob.data); bm.free()
top=max(v.co.z for v in bpy.data.objects['dani'].data.vertices)
print('BODY tris now',sum(len(p.vertices)-2 for p in bpy.data.objects['dani'].data.polygons))
unwrap(bpy.data.objects['dani'])
unwrap(bpy.data.objects['collar'],'torso')
unwrap(bpy.data.objects['beanie'],'cyl',CAP,(top-.082,top+.015))
unwrap(bpy.data.objects['cuff'],'cyl',CUFF,(top-.082,top-.046))
unwrap(bpy.data.objects['hair'],'cyl',HAIR,(top-.155,top-.078))
pt=bpy.data.objects['ponytail']; uvl=pt.data.uv_layers.new(name='UVMap')
for poly in pt.data.polygons:
    vs=[pt.data.loops[l].vertex_index for l in poly.loop_indices]
    for k,l in enumerate(poly.loop_indices):
        vi=vs[k]; ring=min(vi//6,5); j=vi%6
        if j==0 and 5 in [v%6 for v in vs]: j=6
        uvl.data[l].uv=pix(HAIR,j/6,1-ring/5)
# ---------- numpy painting helpers ----------
rs=np.random.RandomState(5)
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],dtype=np.float32)
def sstep(a): return a*a*(3-2*a)
def noise(h,w,cell,seed):
    r=np.random.default_rng(seed); g=r.random((h//cell+3,w//cell+3)); y=np.arange(h)/cell; x=np.arange(w)/cell; y0=y.astype(int); x0=x.astype(int); fy=sstep(y-y0)[:,None]; fx=sstep(x-x0)[None,:]
    return g[y0][:,x0]*(1-fx)*(1-fy)+g[y0][:,x0+1]*fx*(1-fy)+g[y0+1][:,x0]*(1-fx)*fy+g[y0+1][:,x0+1]*fx*fy
def fbm(h,w,seed,cells=(32,16,8,4)):
    t=0;a=1;n=0
    for i,cc in enumerate(cells): t=t+a*noise(h,w,cc,seed+i); n+=a; a*=.55
    return t/n
def lay(img,col,a):
    col=hx(col) if isinstance(col,str) else np.array(col,dtype=np.float32); a=np.clip(a,0,1)[...,None]; img[:]=img*(1-a)+col*a
def seg(X,Z,p0,p1,wd):
    px,pz=p0; qx,qz=p1; dx,dz=qx-px,qz-pz; L2=dx*dx+dz*dz+1e-12
    t=np.clip(((X-px)*dx+(Z-pz)*dz)/L2,0,1); d=np.hypot(X-(px+t*dx),Z-(pz+t*dz)); return np.exp(-(d/wd)**2)
def blob(X,Z,c,sx,sz=None,p=2): sz=sz or sx; return np.exp(-((np.abs(X-c[0])/sx)**p+(np.abs(Z-c[1])/sz)**p))
def grid(w,h,fx,fz):
    u=(np.arange(w)+.5)/w; v=1-(np.arange(h)+.5)/h; U,V=np.meshgrid(u,v); return fx(U),fz(V)
def smooth(c):
    pad=np.pad(c,((1,1),(1,1),(0,0)),mode='edge'); return (c*4+pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])/8
RUST='#7a4a2e'; RUSTD='#4c2c1b'; CREAM='#d2c6a8'; DARK='#25262d'; BOOT='#4a2f1e'; SKIN=np.array([.86,.67,.57],dtype=np.float32)
def fabric(h,w,col,seed,k=.10):
    n=fbm(h,w,seed); t=noise(h,w,2,seed+9); img=np.zeros((h,w,3),np.float32); img[:]=hx(col)*(1-k+2*k*n)[...,None]*(.96+.08*t)[...,None]; return img
def cutline(img,X,Z,a,b,col='#2a160e',w=.0018,al=.7): lay(img,col,seg(X,Z,a,b,w)*al)
# ---------- head tile (raycast onto the real surface so features sit where the mesh is) ----------
S=256; vv=1-(np.arange(S)+.5)/S; uu=(np.arange(S)+.5)/S
ZG=HZ0+vv*(HZ1-HZ0)
def th_of_u(u):
    s=1 if u>=.5 else -1; f=abs(u-.5); deg=f/.35*70 if f<=.35 else 70+(f-.35)/.15*110; return math.radians(s*deg)
TH=np.array([th_of_u(u) for u in uu])
dob=bpy.data.objects['dani']; bvh=BVHTree.FromObject(dob,bpy.context.evaluated_depsgraph_get())
HX=np.zeros((S,S),np.float32); HZ=np.zeros((S,S),np.float32); SH=np.ones((S,S),np.float32)
Ld=Vector((-.3,-.7,.6)).normalized()
for j in range(S):
    z=float(ZG[j])
    for i in range(S):
        th=float(TH[i]); d=Vector((math.sin(th),-math.cos(th),0)); o=Vector((0,Y0,z))+d*.3; h=bvh.ray_cast(o,-d,.4)
        if h[0] is None: HX[j,i]=.07; HZ[j,i]=z; continue
        HX[j,i]=math.hypot(h[0].x,h[0].y-Y0); HZ[j,i]=z; SH[j,i]=.82+.18*max(0,min(1,h[1].dot(Ld)))
RAD=(HX+HX[:,::-1])/2
for _ in range(3): RAD=(RAD+np.roll(RAD,1,0)+np.roll(RAD,-1,0))/3
HX=RAD*np.sin(TH)[None,:]; HZ=np.repeat(ZG[:,None],S,1).astype(np.float32)
X,Z=HX,HZ; AX=np.abs(X); THd=np.degrees(TH)[None,:]*np.ones((S,1))
CHIN=1.452; HT=1.68; HH=HT-CHIN
EYE=CHIN+.53*HH; BROW=EYE+.026; NOSE=CHIN+.33*HH; MOUTH=CHIN+.15*HH; EXH=.0305
def paint_head(terrified,dead=False):
    r=np.random.default_rng(21); fine=noise(S,S,1,3); coarse=fbm(S,S,7,(32,16,8))
    c=np.zeros((S,S,3),np.float32); c[:]=SKIN; c*=(.92+.16*coarse)[...,None]; c*=(.97+.06*fine)[...,None]
    cosf=np.clip(np.cos(TH),0,1)[None,:]*np.ones((S,1)); c*=(.74+.30*cosf**.7)[...,None]
    lay(c,'#f0c4a8',blob(X,Z,(0,EYE+.045),.05,.02)*.30)                              # forehead catches the light
    lay(c,'#d98a7a',blob(X,Z,(-.040,NOSE+.004),.026,.018)*(.45 if not terrified else .30)+blob(X,Z,(.040,NOSE+.004),.026,.018)*(.45 if not terrified else .30))   # cheek colour
    lay(c,'#8a5a4a',blob(X,Z,(0,CHIN-.002),.09,.012)*.55)                             # under the jaw
    lay(c,'#7a4e40',np.clip((1.435-Z)/.03,0,1)*.7)                                    # neck in shadow
    for s in (-1,1):
        ex=s*EXH
        if dead:
            lay(c,'#8a5a50',blob(X,Z,(ex,EYE+.004),.024,.014)*.35); lay(c,'#a56f64',blob(X,Z,(ex,EYE-.011),.020,.0045)*.55)
            lid=1/(1+np.exp(-(1-(((X-ex)/.0140)**2+((Z-EYE)/.0062)**2))/.12)); lay(c,'#c3917f',lid*.97); lay(c,'#a77565',lid*np.clip((Z-EYE)/.006,0,1)*.4)
            zl=EYE-.0028-.0022*(1-np.clip(((X-ex)/.0135)**2,0,1)); lay(c,'#2a1410',np.exp(-((Z-zl)/.0009)**2)*(np.abs(X-ex)<.0140)*.85)
            lay(c,'#8a5a4c',blob(X,Z,(ex,EYE+.0115),.016,.0030)*.5)
            zb=BROW+.004+(AX-.02)*.10; band=np.exp(-((Z-zb)/.0040)**4)*(1/(1+np.exp(-(.017-np.abs(X-ex))/.003))); lay(c,'#4a2a1b',band*(.6+.4*fine))
            continue
        lay(c,'#8a5a50',blob(X,Z,(ex,EYE+.004),.024,.014)*.35)                         # socket
        lay(c,'#a56f64',blob(X,Z,(ex,EYE-.011),.020,.0045)*(.35 if not terrified else .5))   # under-eye
        ry=.0058 if not terrified else .0098; rx=.0125 if not terrified else .0135
        e=((X-ex)/rx)**2+((Z-EYE)/ry)**2; sc=1/(1+np.exp(-(1-e)/.10))
        lay(c,'#e9e2d6',sc*.98); lay(c,'#a39a90',sc*np.clip((AX-.0205*0-(abs(ex)+.004))/.010,0,1)*.4)
        ir=np.sqrt((X-(ex-s*.0006))**2+(Z-(EYE-(.0003 if not terrified else 0)))**2); irr=.0056 if not terrified else .0050
        lay(c,'#5c4128',sc*(1/(1+np.exp(-(irr-ir)/.0005)))); lay(c,'#8a6a3c',sc*(1/(1+np.exp(-(irr*.62-ir)/.0005)))*.7)
        lay(c,'#060403',sc*(1/(1+np.exp(-((.0024 if not terrified else .0015)-ir)/.0004))))
        lay(c,'#ffffff',blob(X,Z,(ex-s*.0022,EYE+.0024),.0012,.0012)*.9)
        ring=(1/(1+np.exp(-(1.5-e)/.12)))-(1/(1+np.exp(-(.95-e)/.12))); top_=1/(1+np.exp(-(Z-EYE)/.0012))
        lay(c,'#1a0e0a',ring*(.35+.55*top_))                                          # lash line
        lay(c,'#8a5a4c',blob(X,Z,(ex,EYE+(.0125 if not terrified else .019)),.016,.0030)*.55)   # lid crease
        zb=BROW+(.003 if not terrified else .016)+(AX-.02)*(.10 if not terrified else .02)
        band=np.exp(-((Z-zb)/.0040)**4)*(1/(1+np.exp(-(.017-np.abs(X-ex))/.003)))
        lay(c,'#4a2a1b',band*(.65+.35*fine))
        if terrified:
            lay(c,'#c34a4a',sc*(r.random((S,S))>.985)*.7)                              # bloodshot flecks
            for k in range(4): lay(c,'#c25a58',seg(X,Z,(ex+s*.010,EYE+.001*k),(ex+s*.005,EYE+.0015*k-.001),.0006)*sc*.45)
            for k in range(3):                                                         # tears
                x0=ex+s*(.002+.005*k); lay(c,'#e8d8d0',seg(X,Z,(x0,EYE-.008),(x0+s*.004,EYE-.050-.01*k),.0022)*.55); lay(c,'#ffffff',seg(X,Z,(x0-.0006,EYE-.008),(x0+s*.004-.0006,EYE-.048-.01*k),.0008)*.6)
            lay(c,'#c76a62',blob(X,Z,(ex,EYE-.012),.014,.006)*.5)                      # red rims
    lay(c,'#c07a62',blob(X,Z,(0,NOSE+.020),.005,.020)*.4)                              # bridge
    lay(c,'#6e4538',blob(X,Z,(-.015,NOSE+.014),.007,.02)*.4+blob(X,Z,(.015,NOSE+.014),.007,.02)*.4)
    lay(c,'#f0b898',blob(X,Z,(0,NOSE+.004),.008,.006)*.5)
    lay(c,'#3a1f19',blob(X,Z,(-.0095,NOSE-.004),.0048,.0028)*.9+blob(X,Z,(.0095,NOSE-.004),.0048,.0028)*.9)
    lay(c,'#8a5648',blob(X,Z,(0,NOSE-.012),.014,.004)*.5)
    for k in range(34): px_=r.uniform(-.045,.045); pz_=r.uniform(NOSE-.004,NOSE+.030); lay(c,'#a56a50',blob(X,Z,(px_,pz_),.0011,.0011)*.55*(1 if abs(px_)>.004 else .5))   # freckles
    if not terrified:
        lay(c,'#9e4a48',blob(X,Z,(0,MOUTH+.0055),.0225,.0055)*.95)                     # upper lip
        lay(c,'#b45a56',blob(X,Z,(0,MOUTH-.0070),.0215,.0075)*.95)                     # lower lip
        lay(c,'#d78a82',blob(X,Z,(0,MOUTH-.0075),.010,.0022)*.45)
        lay(c,'#3a1a1a',blob(X,Z,(0,MOUTH),.024,.0011,2)*.95)                          # mouth line, a faint warmth in the corners
        for s in (-1,1): lay(c,'#8a5a50',seg(X,Z,(s*.024,MOUTH+.0005),(s*.028,MOUTH+.005),.0016)*.6)
    else:
        mw=.021; mh=.0125
        e=((X/mw)**2+((Z-(MOUTH-.003))/mh)**2); mo=1/(1+np.exp(-(1-e)/.08))
        lay(c,'#a04a4a',np.exp(-(((np.sqrt(e))-1.12)/.14)**2)*.9)                       # stretched lips
        lay(c,'#2a0c0c',mo*.98); lay(c,'#b8605a',mo*blob(X,Z,(0,MOUTH-.011),.012,.005)*.9)   # throat and tongue
        lay(c,'#e8e0d4',mo*np.clip(1-((Z-(MOUTH+.005))/.0035),0,1)*(Z>MOUTH+.001)*.9)  # upper teeth
        for s in (-1,1): lay(c,'#8a5a50',seg(X,Z,(s*.026,MOUTH-.002),(s*.032,MOUTH-.010),.0018)*.6)
    # hair: auburn at the temples and a few strands across the forehead, the rest is under the beanie
    a=np.abs(THd); hair_m=((a>52)&(Z>EYE-.010))|((Z>BROW+.022)&(a>20))
    sd=noise(S,S,2,33); hairc=np.zeros((S,S,3),np.float32); hairc[:]=hx('#6e3320')*(.7+.7*sd)[...,None]; hairc*=(.8+.4*fbm(S,S,41,(16,4)))[...,None]
    hm=np.clip(((a-50)/6),0,1)*np.clip((Z-(EYE-.012))/.006,0,1)+np.clip((Z-(BROW+.022))/.004,0,1)*np.clip((a-18)/6,0,1)
    if dead:
        hl=BROW+.034-.014*np.clip((a-30)/45,0,1)+.004*np.sin(a*.35)          # a soft, slightly wavy natural hairline, lower at the temples
        hm=np.clip((Z-hl)/.007,0,1)+np.clip(((a-50)/6),0,1)*np.clip((Z-(EYE-.012))/.006,0,1)
    hm=np.clip(hm,0,1)
    c[:]=c*(1-hm[...,None]*.97)+hairc*hm[...,None]*.97
    lay(c,'#a86a4a',np.exp(-((Z-(BROW+.021))/.005)**2)*(a<=20)*.0)
    if dead:
        c*=np.array([.90,.87,.89],dtype=np.float32)
        lay(c,'#2a2018',np.clip((fbm(S,S,141,(32,16,8,4,2))-.5)*3,0,1)*.35*np.clip(1-np.abs(X)/.07,0,1))               # mud
        lay(c,'#4a0c0c',seg(X,Z,(.012,NOSE-.006),(.014,NOSE-.020),.0012)*.7)                                         # blood from the nose
        lay(c,'#3a0b0b',seg(X,Z,(-.022,MOUTH-.002),(-.026,MOUTH-.028),.0014)*.7)                                      # and the corner of the mouth
        lay(c,'#6a1414',seg(X,Z,(.030,NOSE+.016),(.045,NOSE-.012),.0009)*.7); lay(c,'#4a0c0c',seg(X,Z,(.032,NOSE+.018),(.047,NOSE-.010),.0006)*.6)   # a scratch across the cheek
        lay(c,'#7a6a8a',blob(X,Z,(-.045,EYE-.012),.014,.010)*.25)                                                      # bruise
    c=smooth(c); c=np.clip(c+rs.normal(0,.006,c.shape),0,1)*SH[...,None]**.5
    return np.clip(c,0,1)
# ---------- body tiles ----------
def torso_front():
    h=w=256; Xg,Zg=grid(w,h,lambda U:U*.48-.24,lambda V:TZ0+V*(TZ1-TZ0)); AXg=np.abs(Xg)
    img=fabric(h,w,RUST,100,.10); n=fbm(h,w,110,(24,12,6))
    img*=(1-.40*np.clip(AXg/.19,0,1.2)**3)[...,None]
    for z0 in np.arange(.86,1.20,.07):                                                  # soft horizontal wrinkles
        lay(img,RUSTD,np.exp(-((Zg-(z0+.012*np.sin(Xg*40)))/.005)**2)*.15*np.clip(1-AXg/.20,0,1))
    # open V of cream shirt under the neck
    vw=.020+.050*np.clip((Zg-1.215)/.19,0,1)
    vmask=(AXg<vw)&(Zg>1.215); lay(img,CREAM,vmask*np.clip(1,0,1)*1.0)
    sh=fabric(h,w,CREAM,120,.06); img[:]=np.where(vmask[...,None],sh*(1-.25*np.clip(AXg/.07,0,1))[...,None],img)
    for s in (-1,1):
        lay(img,RUSTD,seg(Xg,Zg,(s*.065,1.405),(s*.003,1.215),.0034)*.9)              # lapel edge
        lay(img,'#9a6040',seg(Xg,Zg,(s*.072,1.405),(s*.010,1.215),.0025)*.55)
        lay(img,RUSTD,seg(Xg,Zg,(s*.090,1.395),(s*.064,1.330),.003)*.8)               # notch
    for z0 in (1.17,1.06,.95):                                                          # buttons
        lay(img,'#2a170e',blob(Xg,Zg,(0,z0),.0075,.0075)*.95); lay(img,'#6a4630',blob(Xg,Zg,(-.002,z0+.002),.0028,.0028)*.7)
    lay(img,RUSTD,np.exp(-(AXg/.0022)**2)*(Zg<1.215)*(Zg>.80)*.55)                    # front opening
    for s in (-1,1):
        lay(img,RUSTD,seg(Xg,Zg,(s*.115,1.355),(s*.100,1.200),.0020)*.55)             # princess seams
        lay(img,'#8a5538',seg(Xg,Zg,(s*.118,1.352),(s*.103,1.200),.0016)*.35)
        for q in (0,1): lay(img,RUSTD,seg(Xg,Zg,(s*.135,.88+.01*q),(s*.075,.95+.01*q),.0018)*.8)   # hip pockets
        lay(img,RUSTD,blob(Xg,Zg,(s*.105,.915),.036,.006)*.35)
    lay(img,'#2a1a10',np.clip((.84-Zg)/.04,0,1)*.0)
    grime=np.clip((fbm(h,w,130,(16,8,4))-.5)*2.2,0,1)*np.clip((1.05-Zg)*1.4,0,1); lay(img,'#3a2a1a',grime*.35)
    lay(img,'#2a2016',np.clip(blob(Xg,Zg,(0,.80),.20,.05)*1.0,0,1)*.5)                 # hem shadow where it meets the leg tile
    return img
def torso_back():
    h,w=128,256; Xg,Zg=grid(w,h,lambda U:.24-U*.48,lambda V:TZ0+V*(TZ1-TZ0)); AXg=np.abs(Xg)
    img=fabric(h,w,'#704228',140,.10); img*=(1-.35*np.clip(AXg/.19,0,1.2)**3)[...,None]
    lay(img,RUSTD,np.exp(-(AXg/.003)**2)*.5); lay(img,RUSTD,np.exp(-((Zg-1.30)/.003)**2)*.5)
    for z0 in np.arange(.86,1.2,.08): lay(img,RUSTD,np.exp(-((Zg-(z0+.01*np.sin(Xg*30)))/.006)**2)*.15)
    lay(img,'#3a2a1a',np.clip((fbm(h,w,150,(16,8,4))-.5)*2,0,1)*.3)
    return img
def arm_tile():
    h,w=128,256; img=np.zeros((h,w,3),np.float32); hw=w//2
    for half in (0,1):
        Xg,Zg=grid(hw,h,lambda U:AX0+U*(AX1-AX0),lambda V:AZ0+V*(AZ1-AZ0))
        im=fabric(h,hw,RUST,160+half,.10); im*=(1-.25*np.clip(np.abs(Xg-.26)/.07,0,1.3)**3)[...,None]
        for z0 in (1.10,.98): lay(im,RUSTD,np.exp(-((Zg-(z0+.010*np.sin(Xg*60)))/.006)**2)*.35)          # elbow folds
        lay(im,RUSTD,np.exp(-((Zg-1.30)/.002)**2)*.5)                                                      # shoulder seam
        lay(im,'#c9b08a',np.clip((Zg-.835)/.004,0,1)*np.clip((.905-Zg)/.004,0,1)*.0)
        cuff=(Zg<.90)&(Zg>.835); lay(im,'#5a3520',cuff*.9); lay(im,RUSTD,np.exp(-((Zg-.90)/.0025)**2)*.8); lay(im,'#2a170e',blob(Xg,Zg,(.30,.865),.004,.004)*.9)   # cuff and button
        hand=(Zg<=.835); skin=np.zeros((h,hw,3),np.float32); skin[:]=SKIN*(.9+.2*fbm(h,hw,170,(8,4)))[...,None]
        im[:]=np.where(hand[...,None],skin*(1-.2*np.clip(np.abs(Xg-.30)/.04,0,1))[...,None],im)
        for x in (.285,.30,.315): lay(im,'#7a4e40',seg(Xg,Zg,(x,.80),(x,.74),.0012)*.45*(Zg<.835))        # fingers
        lay(im,'#3a2a1a',np.clip((fbm(h,hw,180,(16,8,4))-.55)*2,0,1)*.3)
        img[:,half*hw:(half+1)*hw]=im
    return img
def leg_tile():
    h,w=128,256; img=np.zeros((h,w,3),np.float32); hw=w//2
    for half in (0,1):
        Xg,Zg=grid(hw,h,lambda U:U*LX1,lambda V:V*LZ1)
        im=fabric(h,hw,DARK,190+half,.08); im*=(1-.3*np.clip(np.abs(Xg-.08)/.08,0,1.3)**3)[...,None]
        for z0 in (.45,.36,.30): lay(im,'#17181d',np.exp(-((Zg-(z0+.006*np.sin(Xg*70)))/.006)**2)*.35)
        lay(im,'#3a3c46',blob(Xg,Zg,(.08,.47),.04,.03)*.25)                                           # knee
        lay(im,'#14151a',np.exp(-((Xg-.056)/.003)**2)*(Zg<.62)*.25)
        coat=Zg>=.62; ct=fabric(h,hw,'#744529',200+half,.10); ct*=(1-.25*np.clip(np.abs(Xg-.08)/.08,0,1.3)**3)[...,None]
        for z0 in (.70,.78): lay(ct,RUSTD,np.exp(-((Zg-(z0+.008*np.sin(Xg*50)))/.006)**2)*.2)
        im[:]=np.where(coat[...,None],ct,im); lay(im,RUSTD,np.exp(-((Zg-.62)/.004)**2)*.9); lay(im,'#2a1a10',np.exp(-((Zg-.60)/.008)**2)*.35)     # coat hem and its shadow
        boot=Zg<.19; bt=fabric(h,hw,BOOT,210+half,.12); lay(bt,'#2e1c12',np.clip((fbm(h,hw,215,(8,4))-.5)*2,0,1)*.6)
        lay(bt,'#8a6040',np.exp(-((Zg-.17)/.004)**2)*.6); lay(bt,'#1a0f09',np.exp(-((Zg-.02)/.012)**2)*.7)     # cuff top and sole
        for z0 in np.arange(.06,.15,.022): lay(bt,'#c8b48a',seg(Xg,Zg,(.05,z0),(.11,z0),.0012)*.6*half*0+seg(Xg,Zg,(.05,z0),(.11,z0),.0012)*.5*(1-half))   # laces
        lay(bt,'#2a2016',np.clip((.06-Zg)/.05,0,1)*.5)
        im[:]=np.where(boot[...,None],bt,im)
        img[:,half*hw:(half+1)*hw]=im
    return img
def cap_tile():
    h,w=64,128; Xg,Zg=np.meshgrid(np.arange(w),np.arange(h)); img=np.zeros((h,w,3),np.float32); img[:]=hx('#2f7a78')
    rib=.5+.5*np.sin(Xg*2*math.pi/4); v=(Zg%4)/4; img*=(.78+.30*rib*(1-.4*v))[...,None]; img*=(.9+.2*noise(h,w,2,230))[...,None]
    lay(img,'#8fd0c8',np.clip(rib-.8,0,1)*.2); return img
def cuff_tile():
    h,w=64,128; Xg,Zg=np.meshgrid(np.arange(w),np.arange(h)); img=np.zeros((h,w,3),np.float32); img[:]=hx('#3a8a86')
    rib=.5+.5*np.sin(Xg*2*math.pi/6); img*=(.72+.38*rib)[...,None]; img*=(.9+.2*noise(h,w,2,240))[...,None]; lay(img,'#1c4a48',np.clip((Zg-52)/12,0,1)*.4); return img
def hair_tile():
    h=w=128; img=np.zeros((h,w,3),np.float32); V=1-(np.arange(h)+.5)/h
    for b in range(32):
        x0=int(b*w/32); x1=int((b+1)*w/32); base=hx('#7a3a22')*(.7+.6*rs.rand());
        if rs.rand()<.2: base=hx('#a8643a')*(.8+.3*rs.rand())
        img[:,x0:x1]=base[None,None,:]*(.7+.5*noise(h,x1-x0,6,250+b))[...,None]
    img*=(.75+.35*V)[:,None,None]; lay(img,'#2a120a',np.clip((.15-V)/.15,0,1)[:,None]*np.ones((1,w))*.5); return img
def compose(head):
    img=np.zeros((N,N,3),np.float32); img[:]=hx('#3a2a22')
    def put(rect,t): x,y,w,h=rect; img[y:y+h,x:x+w]=t[:h,:w]
    put(HEAD,head); put(TORSO,torso_front()); put(BACK,torso_back()); put(ARMS,arm_tile()); put(LEGS,leg_tile())
    put(CAP,cap_tile()); put(CUFF,cuff_tile()); put(HAIR,hair_tile()); return img
neutral=compose(paint_head(False)); terr=compose(paint_head(True))
def make_image(name,arr,path):
    tx=bpy.data.images.new(name,N,N); tx.colorspace_settings.name='sRGB'
    flat=np.concatenate([np.clip(arr,0,1),np.ones((N,N,1),dtype=np.float32)],2)[::-1].flatten(); tx.pixels=flat.tolist(); tx.filepath_raw=path; tx.file_format='PNG'; tx.save(); return tx
tn=make_image('dani_tex',neutral,OUT+'/dani_tex.png'); tt=make_image('dani_tex_terrified',terr,OUT+'/dani_tex_terrified.png')
mt=bpy.data.materials.new('dani_mat'); mt.use_nodes=True; nt=mt.node_tree; b=nt.nodes['Principled BSDF']
tnode=nt.nodes.new('ShaderNodeTexImage'); tnode.image=tn; tnode.interpolation='Linear'; nt.links.new(tnode.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1.0
for k in ('Specular IOR Level','Specular'):
    if k in b.inputs: b.inputs[k].default_value=0
for o in bpy.data.objects:
    if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_dani.blend')
tnode.image=tt; bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_dani_terrified.blend')
print('SAVED')

# ================= dead version: closed eyes, claw tears, blood and mud =================
if os.environ.get('DEAD','1')=='1':
    img=compose(paint_head(False,dead=True))
    def dlay(t,col,a): lay(t,col,a)
    def claw(t,X_,Y_,p,q,wd,seed):
        wob=fbm(*X_.shape,seed,(16,8,4)); wob2=fbm(*X_.shape,seed+7,(8,4,2))
        d=seg(X_,Y_,p,q,wd*1.6)+(wob-.5)*.55+(wob2-.5)*.30; op=np.clip((d-.40)*6,0,1); rim=np.clip((d-.18)*5,0,1)-op; soak=seg(X_,Y_,p,q,wd*6.0)*(.5+.7*wob)
        lay(t,'#3a0c0c',soak*.55); lay(t,'#3a0c0c',seg(X_,Y_,p,q,wd*3.2)*.6); lay(t,'#9a6a4a',np.clip(rim,0,1)*.5)
        lay(t,'#3c0b0b',op*.95); lay(t,'#240606',op*np.clip((d-.7)*3,0,1)); lay(t,'#0a0202',op*np.clip((d-1.0)*4,0,1)*.9)
    def mud(t,seed,amount,bias=None):
        h_,w_=t.shape[:2]; d=np.clip((fbm(h_,w_,seed,(32,16,8,4,2))-.45)*3,0,1)
        if bias is not None: d=d*bias
        lay(t,'#3a2c1c',d*amount)
    def tv(x,y,w,h): return img[y:y+h,x:x+w]
    T=tv(256,0,256,256); Xt,Yt=np.meshgrid(np.arange(256)+.5,np.arange(256)+.5)
    mud(T,300,.45,np.clip((Yt-90)/140,0,1))
    for i,(p,q) in enumerate((((110,50),(206,214)),((144,44),(232,196)),((176,56),(244,170)))): claw(T,Xt,Yt,p,q,4.0,310+i)
    lay(T,'#2a0808',blob(Xt,Yt,(170,150),40,34)*.30)
    for i in range(7): lay(T,'#4a0b0b',seg(Xt,Yt,(120+i*13,170),(124+i*13,215+(i%3)*10),1.4)*.45)
    Bk=tv(0,256,256,128); Xb,Yb=np.meshgrid(np.arange(256)+.5,np.arange(128)+.5); mud(Bk,320,.65); lay(Bk,'#3a0a0a',blob(Xb,Yb,(90,60),34,28)*.30)
    A=tv(256,256,256,128); Xa,Ya=np.meshgrid(np.arange(256)+.5,np.arange(128)+.5); mud(A,330,.55)
    claw(A,Xa,Ya,(24,16),(96,98),3.4,340); claw(A,Xa,Ya,(152,20),(222,106),3.2,341); lay(A[100:128],'#4a0c0c',blob(Xa[100:128],Ya[100:128]-100,(32,14),34,10)*.5)
    L=tv(0,384,256,128); Xl,Yl=np.meshgrid(np.arange(256)+.5,np.arange(128)+.5); mud(L,350,.75); lay(L,'#3a2c1c',np.clip((Yl-96)/32,0,1)*.75); claw(L,Xl,Yl,(24,16),(76,70),3.0,360)
    mud(tv(384,384,128,128),370,.4); lay(tv(256,448,128,64),'#2a2018',np.clip(fbm(64,128,371,(16,8))-.4,0,1)*.5)     # the hair, cuff and cap tiles get mud too
    make_image('dani_dead_tex',img,OUT+'/dani_dead_tex.png'); print('DEADSAVED')
