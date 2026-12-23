# Marcus v3, stage 3: paint the clothes into the 512 atlas (head tile from stage 2 is kept as-is).
import bpy, math, os
import numpy as np
OUT=os.path.dirname(os.path.abspath(__file__)); N=512
bpy.ops.wm.open_mainfile(filepath=OUT+'/s2_face.blend')
src=bpy.data.images.load(OUT+'/marcus_tex.png')
img=np.array(src.pixels[:],dtype=np.float32).reshape(N,N,4)[::-1,:,:3].copy()   # row 0 = top
rs=np.random.RandomState(11)
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],dtype=np.float32)
def lay(c,col,a):
    a=np.clip(a,0,1)[...,None]; col=hx(col) if isinstance(col,str) else col; return c*(1-a)+np.asarray(col,dtype=np.float32)[None,None,:]*a
def sm(x,e0,e1): t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
def noise(h,w,cell,seed=0):
    r=np.random.RandomState(seed); g=r.rand(h//cell+2,w//cell+2).astype(np.float32)
    ys=np.linspace(0,h/cell,h,endpoint=False); xs=np.linspace(0,w/cell,w,endpoint=False)
    y0=ys.astype(int); x0=xs.astype(int); fy=(ys-y0)[:,None]; fx=(xs-x0)[None,:]; fy=fy*fy*(3-2*fy); fx=fx*fx*(3-2*fx)
    a=g[y0][:,x0]; b=g[y0][:,x0+1]; c=g[y0+1][:,x0]; d=g[y0+1][:,x0+1]
    return a*(1-fx)*(1-fy)+b*fx*(1-fy)+c*(1-fx)*fy+d*fx*fy
def fbm(h,w,seed=0): return (noise(h,w,32,seed)*.5+noise(h,w,12,seed+1)*.3+noise(h,w,4,seed+2)*.2)
def line_a(d,w,soft=.6): return 1-sm(np.abs(d),w*(1-soft),w)      # thin line alpha from signed distance
def dashes(t,period,duty=.55): return (np.mod(t/period,1)<duty).astype(np.float32)
# ---- coordinate grids per tile ----
def grid(rect,fx,fz):
    x,y,w,h=rect; py,px=np.mgrid[0:h,0:w]; return fx((px+.5)/w),fz(1-(py+.5)/h),px,py
TORSO=(256,0,256,256); BACK=(0,256,256,128); ARMS=(256,256,256,128); LEGS=(0,384,256,128)
ZT=lambda v:.85+.73*v
JK='#4d5230'; JKD='#363a22'; JKL='#6a6e45'
def metal(c,m,col='#85888a',s=1.0): return lay(c,col,m*s)
# =========================== TORSO FRONT ===========================
xw,z,px,py=grid(TORSO,lambda u:-.24+.48*u,ZT); H,W=256,256
F=fbm(H,W,1); G=noise(H,W,3,9)
c=np.ones((H,W,3),dtype=np.float32)*hx(JK)
c*=(.82+.34*F)[...,None]
c*=(.80+.28*np.cos(np.clip(np.abs(xw)/.24,0,1)*math.pi/2)**.7)[...,None]          # rolls off toward the sides
# fabric folds: soft diagonal creases under the chest and at the waist
for k,(z0,amp,ph) in enumerate(((1.20,.05,0),(1.08,.06,1.3),(.97,.05,2.2),(1.30,.03,3.1))):
    cr=np.sin((z-z0)*95+xw*10+ph+3*noise(H,W,24,20+k))
    c*=(1-amp*sm(cr,.55,1.0)*sm(1.45-z,0,.2))[...,None]
c=lay(c,JKL,sm(noise(H,W,10,31),.62,.85)*.12)                                       # lighter worn patches
# open V at the chest showing the red shirt, zipper below
hw=np.clip(.004+(z-1.31)*.45,0,.098)*(z>1.31)
inV=(np.abs(xw)<hw)&(z>1.31)
shirt=np.ones((H,W,3),dtype=np.float32)*hx('#7d2323')*(.78+.34*fbm(H,W,40))[...,None]
shirt*= (.70+.35*np.cos(np.clip(np.abs(xw)/.1,0,1)*math.pi/2))[...,None]
shirt=lay(shirt,'#4a1010',sm(np.sin((z-1.31)*160+xw*30),.7,1)*.12)
shirt=lay(shirt,'#3a0c0c',np.exp(-((z-1.50)/.012)**2)*.7)                           # ribbed crew-neck band
c=np.where(inV[...,None],shirt,c)
c=lay(c,JKD,line_a(np.abs(xw)-hw,.014,.9)*(z>1.31)*(z<1.575))                       # lapel edges in shadow
c=lay(c,'#1a1b10',sm(-(np.abs(xw)-hw)+.0,0,.02)*0)                                   # (kept for symmetry)
# zipper
zp=(z<1.312)&(z>.89)
c=lay(c,'#17180e',line_a(xw,.0045)*zp*.9)                                            # slot shadow
teeth=((py%3)<1.5).astype(np.float32)
c=lay(c,'#8a8d8f',line_a(xw,.0028,.3)*teeth*zp*.85)
c=lay(c,'#1d1e12',line_a(np.abs(xw)-.0085,.0025)*zp*.6)
c=lay(c,'#8b9a58',line_a(np.abs(xw)-.020,.0014)*dashes(z,.007)*zp*.55)              # stitching
c=lay(c,'#8b9a58',line_a(np.abs(xw)-.020,.0014)*dashes(z,.007)*zp*0)
pull=(np.abs(xw)<.0055)&(np.abs(z-1.292)<.016)
c=lay(c,'#9a9c9e',pull*.95); c=lay(c,'#2b2c2d',((np.abs(xw)<.0022)&(np.abs(z-1.286)<.007))*.9)
# collar notch + stand-up collar band (tile top rows are the collar shell)
col=(z>1.505)
c=lay(c,'#3e4226',col*(.85)); c=lay(c,'#23250f',col*sm(noise(H,W,6,41),.5,.9)*.35)
c=lay(c,'#232510',line_a(z-1.505,.004)*.7)
for k in range(-6,7): c=lay(c,'#2a2d17',line_a(xw-k*.016+.002*noise(H,W,9,60+abs(k))*4,.0018)*col*.5)
c=np.where((col&(np.abs(xw)<.022))[...,None],lay(c,'#2a0c0c',np.ones((H,W))*.85),c)  # throat opening at the front of the collar
# pockets: two chest flaps with buttons, two slanted hip pockets
for s in (-1,1):
    cx=s*.118
    flap=(np.abs(xw-cx)<.047)&(z<1.412)&(z>1.352+.018*np.abs(xw-cx)/.047*0-.0)
    tri=(z>1.352+(.028-.028*(1-np.abs(xw-cx)/.047))*0)
    c=lay(c,'#464b2a',flap*.8)                                                       # flap slightly different weave
    c=lay(c,'#171a0c',line_a(z-1.352,.0042)*(np.abs(xw-cx)<.049)*.85)
    c=lay(c,'#171a0c',line_a(np.abs(xw-cx)-.047,.003)*(z<1.414)*(z>1.352)*.7)
    c=lay(c,'#8b9a58',line_a(z-1.358,.0012)*dashes(xw,.006)*(np.abs(xw-cx)<.040)*.6)
    c=lay(c,'#14150a',(np.abs(xw-cx)<.052)*(z<1.352)*(z>1.30)*sm(1.352-z,0,.05)*.0)
    c=lay(c,'#12130a',np.exp(-(((xw-cx)/.050)**2+((z-1.340)/.012)**2))*.45)         # shadow under the flap
    c=lay(c,'#2a2d17',line_a(np.abs(xw-cx)-.048,.0018)*(z<1.352)*(z>1.285)*.6)       # pocket body outline
    c=lay(c,'#8b9a58',line_a(np.abs(xw-cx)-.045,.0012)*dashes(z,.006)*(z<1.349)*(z>1.285)*.45)
    bt=((xw-cx)**2+(z-1.372)**2)<.0058**2
    c=lay(c,'#2e2518',bt*.95); c=lay(c,'#7a6a4a',(((xw-cx+.0018)**2+(z-1.374)**2)<.0022**2)*.6)
    # hip pocket slot
    hxs=s*.125
    slot=line_a((xw-hxs)-.020*(z-1.0)/.12*s*0,.0045)*(z>.935)*(z<1.075)
    c=lay(c,'#0f1008',slot*.9); c=lay(c,JKL,line_a(xw-hxs+s*.008,.0016)*(z>.935)*(z<1.075)*.5)
    c=lay(c,'#8b9a58',line_a(np.abs(xw-hxs)-.014,.0012)*dashes(z,.006)*(z>.94)*(z<1.07)*.45)
    c=lay(c,'#0e0f08',np.exp(-(((xw-hxs)/.016)**2+((z-1.0)/.07)**4))*.25)
# shoulder yoke seam, side-seam shadows, waist hem band
c=lay(c,JKD,line_a(z-(1.44-.45*xw**2*3),.0035)*.5*(np.abs(xw)>.03)*(np.abs(xw)<.14))
c=lay(c,'#0d0e06',sm(np.abs(xw),.15,.24)*.55)
hem=(z<.905)
c=lay(c,'#2e321c',hem*.9)
for zz in np.arange(.85,.905,.007): c=lay(c,'#1a1c0e',line_a(z-zz,.0016)*hem*.7)
c=lay(c,'#141508',line_a(z-.905,.003)*.8)
# one backpack strap over the right shoulder, down the front and under the arm
def strap_center(zv): return .108+.062*np.clip((1.545-zv)/.62,0,1)**1.35
sc_=strap_center(z); dxs=xw-sc_
inS=(np.abs(dxs)<.0225)&(z>.925)&(z<1.575)
c=lay(c,'#050504',np.exp(-(((dxs-.006)/.032)**2))*(z>.92)*(z<1.57)*.35)            # soft drop shadow on the jacket
web=.82+.18*np.sin(z*620)
sc_img=np.ones((H,W,3),dtype=np.float32)*hx('#1f201b')*web[...,None]
sc_img=lay(sc_img,'#3a3c33',line_a(np.abs(dxs)-.0165,.0012)*.8)                     # edge stitching
sc_img=lay(sc_img,'#3a3c33',line_a(np.abs(dxs)-.0135,.0010)*dashes(z,.006)*.6)
sc_img=lay(sc_img,'#101110',sm(np.abs(dxs),.012,.0225)*.5)
c=np.where(inS[...,None],sc_img,c)
bk=(np.abs(dxs)<.027)&(np.abs(z-1.165)<.016)                                        # buckle
c=lay(c,'#90939a',bk*.95); c=lay(c,'#15161a',((np.abs(dxs)<.019)&(np.abs(z-1.165)<.008))*.9)
c=lay(c,'#1f201b',((np.abs(dxs)<.010)&(z<1.150)&(z>1.095))*.95); c=lay(c,'#3a3c33',line_a(np.abs(dxs)-.0085,.001)*((z<1.150)&(z>1.095))*.6)
# dirt, dust, grime
mud=sm(noise(H,W,14,71)*.6+noise(H,W,5,72)*.4,.58,.80)*sm(1.12-z,0,.28)
c=lay(c,'#2a2216',mud*.55)
c=lay(c,'#8a8a74',sm(z,1.43,1.56)*sm(noise(H,W,6,73),.45,.8)*.14*(np.abs(xw)<.15))
c=lay(c,'#0b0b06',sm(noise(H,W,7,74),.7,.9)*.25)
c=np.clip(c*(.96+.08*G[...,None])+rs.normal(0,.01,c.shape),0,1)
x,y,w,h=TORSO; img[y:y+h,x:x+w]=c
TF=c.copy()
# =========================== TORSO BACK ===========================
xw,z,px,py=grid(BACK,lambda u:.24-.48*u,ZT); H,W=128,256
F=fbm(H,W,3); c=np.ones((H,W,3),dtype=np.float32)*hx('#45492a')*(.82+.34*F)[...,None]
c*=(.80+.28*np.cos(np.clip(np.abs(xw)/.24,0,1)*math.pi/2)**.7)[...,None]
c=lay(c,'#1c1e0f',line_a(xw,.0030)*(z<1.5)*.8)                                       # centre back seam
c=lay(c,'#8b9a58',line_a(np.abs(xw)-.008,.0011)*dashes(z,.007)*.4*(z<1.48))
c=lay(c,'#1c1e0f',line_a(z-1.395,.004)*.7)                                           # yoke seam
c=lay(c,'#8b9a58',line_a(z-1.386,.0012)*dashes(xw,.006)*.45)
for k,(z0,amp,ph) in enumerate(((1.22,.06,0.5),(1.08,.07,1.9),(.97,.05,2.6))):
    cr=np.sin((z-z0)*80+xw*9+ph+3*noise(H,W,16,80+k)); c*=(1-amp*sm(cr,.5,1.0))[...,None]
c=np.where((z>1.505)[...,None],lay(c,'#3e4226',np.ones((H,W))*.9),c)
c=lay(c,'#232510',line_a(z-1.505,.005)*.7)
hem=(z<.905); c=lay(c,'#2e321c',hem*.9)
for zz in np.arange(.85,.905,.009): c=lay(c,'#1a1c0e',line_a(z-zz,.002)*hem*.7)
c=lay(c,'#0d0e06',sm(np.abs(xw),.15,.24)*.55)
dxs=xw-(.108+.045*np.clip((1.545-z)/.62,0,1)**1.2)                                    # the same strap, seen from behind
inS=(np.abs(dxs)<.0225)&(z>.93)&(z<1.575)
c=lay(c,'#050504',np.exp(-(((dxs-.006)/.032)**2))*(z>.92)*.35)
sc_img=np.ones((H,W,3),dtype=np.float32)*hx('#1f201b')*(.82+.18*np.sin(z*620))[...,None]
sc_img=lay(sc_img,'#3a3c33',line_a(np.abs(dxs)-.0165,.0012)*.8)
c=np.where(inS[...,None],sc_img,c)
mud=sm(noise(H,W,14,91)*.6+noise(H,W,5,92)*.4,.52,.78)*sm(1.2-z,0,.3); c=lay(c,'#2a2216',mud*.6)
c=lay(c,'#8a8a74',sm(z,1.42,1.56)*sm(noise(H,W,6,93),.45,.8)*.16)
c=np.clip(c+rs.normal(0,.01,c.shape),0,1); x,y,w,h=BACK; img[y:y+h,x:x+w]=c
# =========================== ARMS (mirrored; front half left, back half right) ===========================
AZ=lambda v:.78+.72*v
for half in (0,1):
    rect=(256+half*128,256,128,128)
    xw,z,px,py=grid(rect,lambda u:.19+.21*u,AZ); H,W=128,128
    F=fbm(H,W,100+half); c=np.ones((H,W,3),dtype=np.float32)*hx('#4b502f')*(.80+.36*F)[...,None]
    c*=(.72+.30*np.sin(np.clip((xw-.19)/.21,0,1)*math.pi))[...,None]                # darker where the sleeve turns away
    for k,(z0,amp,ph) in enumerate(((1.17,.20,0),(1.10,.12,1.7),(1.24,.10,.6),(1.02,.10,2.4))):
        cr=np.sin((z-z0)*130+ph+2.5*noise(H,W,10,110+k)); c*=(1-amp*sm(cr,.55,1.0)*sm(np.abs(z-z0),.0,.01+.0)*0 -amp*sm(cr,.55,1.0)*.0)[...,None]
    elb=np.exp(-((z-1.165)/.035)**2)
    c*=(1-.30*elb*sm(np.sin((z-1.165)*260+noise(H,W,6,120)*4),.2,1))[...,None]
    c=lay(c,'#8b9a58',line_a(xw-.287-.0,.0011)*dashes(z,.007)*(z>.96)*(z<1.47)*0)
    
    c=lay(c,'#171a0c',line_a(xw-.255,.0022)*(z<1.40)*(z>.97)*.5)                      # inner arm seam
    cuff=(z<1.000)&(z>.935)
    c=lay(c,'#2e321c',cuff*.9)
    for zz in np.arange(.94,1.0,.012): c=lay(c,'#1a1c0e',line_a(z-zz,.0030)*cuff*.6)
    c=lay(c,'#15160a',line_a(z-1.000,.004)*.8)
    bt=(((xw-.31)**2/(.020**2)+(z-.965)**2/(.014**2))<1); c=lay(c,'#2e2518',bt*.9)
    c=lay(c,'#171a0c',np.exp(-((z-1.0)/.012)**2)*.35)
    # hand: skin, knuckles, finger gaps, nails
    hand=(z<.935)
    sk=np.ones((H,W,3),dtype=np.float32)*hx('#5a3829')*(.85+.30*fbm(H,W,130+half))[...,None]
    sk*=(.75+.30*np.sin(np.clip((xw-.19)/.21,0,1)*math.pi))[...,None]
    sk=lay(sk,'#7a5139',np.exp(-(((xw-.345)/.03)**2+((z-.905)/.012)**2))*.35)          # knuckle highlight
    for fx_ in (.322,.337,.352,.367):
        sk=lay(sk,'#1f110b',line_a(xw-fx_,.0018)*(z<.88)*(z>.812)*.75)                # finger gaps
    sk=lay(sk,'#2a170f',np.exp(-((z-.935)/.008)**2)*.6)                                # wrist shadow
    sk=lay(sk,'#8a6850',(((xw-.405)**2/.012**2+(z-.88)**2/.025**2)<1)*.25)             # thumb edge
    c=np.where(hand[...,None],sk,c)
    
    c=lay(c,'#2a2216',sm(noise(H,W,8,150+half),.62,.85)*sm(1.12-z,0,.4)*.35*(~hand))
    c=np.clip(c+rs.normal(0,.01,c.shape),0,1); x,y,w,h=rect; img[y:y+h,x:x+w]=c
# =========================== LEGS (jeans + boots) ===========================
LZ=lambda v:.92*v
for half in (0,1):
    rect=(half*128,384,128,128)
    xw,z,px,py=grid(rect,lambda u:.17*u,LZ); H,W=128,128
    F=fbm(H,W,200+half); tw=.5+.5*np.sin((px*.9+py*1.4)*1.7)
    c=np.ones((H,W,3),dtype=np.float32)*hx('#1f2534')*(.80+.34*F)[...,None]*(.94+.06*tw)[...,None]
    c*=(.70+.35*np.sin(np.clip(xw/.17,0,1)*math.pi))[...,None]
    for k,(zc,r) in enumerate(((.52,.075),(.66,.06))):
        w_=np.exp(-(((xw-.075)/.07)**2+((z-zc)/r)**2)); c=lay(c,'#3a4660',w_*.30*sm(noise(H,W,5,210+k),.3,.8))   # knee and thigh wear
    zr=(.5 if half==0 else .50)
    c*=(1-.28*np.exp(-((z-.50)/.03)**2)*sm(np.sin((z-.5)*300+noise(H,W,8,220)*5),.3,1))[...,None]
    c*=(1-.22*np.exp(-((z-.82)/.04)**2)*sm(np.sin((z-.82)*250+xw*40),.4,1))[...,None]  # crotch whiskers
    c=lay(c,'#0c0e14',line_a(xw-.012,.0035)*.7)                                       # inseam
    c=lay(c,'#0c0e14',line_a(xw-.158,.0035)*.7)                                       # outseam
    c=lay(c,'#8a6a2c',line_a(xw-.150,.0012)*dashes(z,.006)*.7)
    if half==0:   # front: pocket opening and fly shadow
        c=lay(c,'#0c0e14',line_a(xw-(.095+.05*sm(z,.80,.9)),.0030)*(z>.80)*.6)
    else:         # back pockets
        pk=(xw>.05)&(xw<.14)&(z>.74)&(z<.86)
        c=lay(c,'#2a3144',pk*.45)
        c=lay(c,'#a68a45',(line_a(z-.742-.0*xw,.0014)*(xw>.05)*(xw<.14)+line_a(xw-.05,.0014)*(z>.742)*(z<.86)+line_a(xw-.14,.0014)*(z>.742)*(z<.86))*dashes(xw+z,.006)*.7)
        c=lay(c,'#a68a45',line_a((z-.86)+.1*np.abs(xw-.095),.0014)*(xw>.05)*(xw<.14)*.6*0)
        for k in range(3): c*=(1-.18*np.exp(-((z-(.43-k*.02))/.012)**2)*np.exp(-((xw-.08)/.07)**2))[...,None]   # behind-knee creases
    # hem bunching over the boot
    c=lay(c,'#3a4156',sm(np.sin((z-.235)*210+noise(H,W,6,230)*3),.5,1)*np.exp(-((z-.235)/.035)**2)*.45)
    c=lay(c,'#12151d',line_a(z-.205,.005)*.7)
    c=lay(c,'#2a3144',sm(noise(H,W,3,231),.75,.95)*np.exp(-((z-.215)/.012)**2)*.6)   # frayed edge
    # boots
    boot=z<.203
    bt=np.ones((H,W,3),dtype=np.float32)*hx('#432a1b')*(.78+.40*fbm(H,W,240+half))[...,None]
    bt*=(.65+.45*np.sin(np.clip(xw/.17,0,1)*math.pi))[...,None]
    bt=lay(bt,'#6a4a32',sm(noise(H,W,4,250),.65,.9)*.35)                              # scuffs
    bt=lay(bt,'#1a100a',line_a(z-.07,.0030)*.8)                                       # toe-cap seam
    bt=lay(bt,'#0e0907',(z<.030)*.95); bt=lay(bt,'#2a1a10',line_a(z-.036,.0022)*.7)     # sole + welt
    bt=lay(bt,'#8a7a5a',line_a(z-.202,.003)*.4)                                       # boot top edge
    if half==0:
        cxb=.095
        for k in range(5):
            zl=.075+k*.025; bt=lay(bt,'#b2a583',line_a((z-zl)-.012*np.abs(xw-cxb)/.03,.0017)*(np.abs(xw-cxb)<.032)*.55)  # laces crossing
        bt=lay(bt,'#151008',line_a(xw-cxb,.0025)*(z>.07)*.5)
        for k in range(5):
            zl=.075+k*.025
            for s in (-1,1): bt=lay(bt,'#9a8a5a',(((xw-cxb-s*.032)**2+(z-zl)**2)<.0032**2)*.35)
    else:
        bt=lay(bt,'#1a100a',line_a(xw-.095,.003)*(z>.03)*.5)                          # heel seam
    bt=lay(bt,'#3a3224',sm(noise(H,W,6,260+half),.55,.85)*sm(.12-z,0,.12)*.55)          # mud
    c=np.where(boot[...,None],bt,c)
    c=lay(c,'#2a2216',sm(noise(H,W,10,270+half),.6,.85)*sm(.45-z,0,.3)*.35*(~boot))
    c=np.clip(c+rs.normal(0,.01,c.shape),0,1); x,y,w,h=rect; img[y:y+h,x:x+w]=c
# spare tile (bottom right): gray-green neutral for any stray UV
img[384:512,256:512]=hx('#33362a')
# ---------- apply ----------
tx=bpy.data.images['marcus_tex']
flat=np.concatenate([np.clip(img,0,1),np.ones((N,N,1),dtype=np.float32)],2)[::-1].flatten()
tx.pixels=flat.tolist(); tx.filepath_raw=OUT+'/marcus_tex_full.png'; tx.file_format='PNG'; tx.save()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s3_full.blend'); print('OK')
