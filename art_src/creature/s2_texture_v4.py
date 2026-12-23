# Creature, stage 2 (MODELS.md section 2): one 1024 atlas, hand-unwrapped, painted. Most detail on the face.
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_creature.blend')
rnd=np.random.default_rng(11)
HY=-.115; A=1024
body=bpy.data.objects['creature']; crown=bpy.data.objects['crown']; horns=bpy.data.objects['horns']
teeth=bpy.data.objects['teeth']; nails=bpy.data.objects['nails']
# ------------------------------------------------ atlas layout (px, origin top-left)
RECT=dict(head=(0,0,512,512),tf=(512,0,256,512),tb=(768,0,256,512),arm=(0,512,256,512),leg=(256,512,256,512),
          hair=(512,512,256,256),top=(512,768,256,256),horn=(768,512,256,128),crown=(768,640,256,128),tooth=(768,768,128,128),nail=(896,768,128,128))
ZH0,ZH1=1.76,2.17
KH=.80; ZP=1.79; YP=-.105
def sst(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def unz(z): return ZP+(z-ZP)/KH if z>ZP else z
def kxy(zu): return 1+(KH-1)*sst((zu-ZP)/.08)
def unscale(p):
    zu=unz(p.z); k=kxy(zu); return Vector((p.x/k,YP+(p.y-YP)/k,zu))                 # head tile height range
TZ0,TZ1=.90,1.85                  # torso tile
AZ0,AZ1=.35,1.78; AX0,AX1=.15,.34 # arm tile
LZ0,LZ1=0.0,1.0; LX1=.14          # leg tile
def clamp(a,b,c): return max(b,min(c,a))
def put(rect,u,v):
    rx,ry,rw,rh=rect; m=1.5
    px=rx+clamp(u*rw,m,rw-m); py=ry+clamp((1-v)*rh,m,rh-m)
    return (px/A,1-py/A)
# ------------------------------------------------ UVs
ut=lambda th: (.5+.7*th/math.radians(140)) if abs(th)<math.radians(70) else ((.85+(th-math.radians(70))/math.radians(110)*.15) if th>0 else .15*(th+math.pi)/math.radians(110))
def head_uv(p,th): return put(RECT['head'],ut(th),(p.z-ZH0)/(ZH1-ZH0))
def theta(p): return math.atan2(p.x,-(p.y-HY))
def uv_body(me):
    uv=me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        c=Vector(poly.center); n=poly.normal
        vs=[me.vertices[me.loops[l].vertex_index].co for l in poly.loop_indices]
        cu=unscale(c); nz=n.z
        if c.z>=1.79: kind='head'
        if c.z>=1.79 and cu.z>2.20 and nz>.45: kind='top'
        elif abs(c.x)>.17 and c.z<1.78: kind='arm'
        elif c.z>=.95: kind='torso'
        else: kind='leg'
        if kind in ('head','top'):
            ths=[theta(p) for p in vs]
            if max(ths)-min(ths)>math.pi: ths=[t+2*math.pi if t<0 else t for t in ths]
        for k,l in enumerate(poly.loop_indices):
            p=vs[k]; front=n.y<=0
            if kind=='top':
                pu=unscale(p); r=put(RECT['top'],(pu.x+.045)/.09,(pu.y-(HY-.055))/.11)
            elif kind=='head': r=head_uv(p,ths[k])
            elif kind=='torso':
                u=((p.x+.2) if front else (.2-p.x))/.4; r=put(RECT['tf' if front else 'tb'],u,(p.z-TZ0)/(TZ1-TZ0))
            elif kind=='arm':
                u=(abs(p.x)-AX0)/(AX1-AX0)*.5+(0 if front else .5); r=put(RECT['arm'],u,(p.z-AZ0)/(AZ1-AZ0))
            else:
                u=abs(p.x)/LX1*.5+(0 if front else .5); r=put(RECT['leg'],u,(p.z-LZ0)/(LZ1-LZ0))
            uv.data[l].uv=r
def uv_fn(ob,fn):
    me=ob.data; uv=me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        vids=[me.loops[l].vertex_index for l in poly.loop_indices]
        for k,l in enumerate(poly.loop_indices): uv.data[l].uv=fn(vids[k],vids,me.vertices[vids[k]].co)
uv_body(body.data)
NS=5; SW=1/48
def ring_uv(sides,rings,key):
    def f(i,vs,p):
        loc=i%(sides*rings); ri=loc//sides; k=loc%sides
        if k==0 and (sides-1) in [v%sides for v in vs]: k=sides
        return put(RECT[key],k/sides,ri/(rings-1))
    return f
uv_fn(horns,ring_uv(7,10,'horn'))
uv_fn(nails,ring_uv(4,6,'nail'))
uv_fn(crown,lambda i,vs,p: put(RECT['crown'],clamp((p.x+.12)/.24,0,1),clamp((p.z-1.93)/.14,0,1)))
uv_fn(teeth,lambda i,vs,p: put(RECT['tooth'],.5,0.0 if (i%9!=8) else 1.0))
# ------------------------------------------------ numpy painting helpers
def sstep(a): return a*a*(3-2*a)
def noise(h,w,cell,seed):
    r=np.random.default_rng(seed); g=r.random((h//cell+3,w//cell+3))
    y=np.arange(h)/cell; x=np.arange(w)/cell; y0=y.astype(int); x0=x.astype(int); fy=sstep(y-y0)[:,None]; fx=sstep(x-x0)[None,:]
    return (g[y0][:,x0]*(1-fx)*(1-fy)+g[y0][:,x0+1]*fx*(1-fy)+g[y0+1][:,x0]*(1-fx)*fy+g[y0+1][:,x0+1]*fx*fy)
def fbm(h,w,seed,cells=(64,32,16,8,4)):
    t=0;a=1;n=0
    for i,c in enumerate(cells): t=t+a*noise(h,w,c,seed+i); n+=a; a*=.55
    return t/n
def lay(img,col,a):
    a=np.clip(a,0,1)[...,None]; img[:]=img*(1-a)+np.array(col,dtype=np.float32)*a
def seg(X,Z,p0,p1,wd):
    px,pz=p0; qx,qz=p1; dx,dz=qx-px,qz-pz; L2=dx*dx+dz*dz+1e-12
    t=np.clip(((X-px)*dx+(Z-pz)*dz)/L2,0,1); d=np.hypot(X-(px+t*dx),Z-(pz+t*dz)); return np.exp(-(d/wd)**2)
def blob(X,Z,c,sx,sz=None): sz=sz or sx; return np.exp(-(((X-c[0])/sx)**2+((Z-c[1])/sz)**2))
def grid(rect,fx,fz,flip=False):
    rx,ry,rw,rh=rect; u=(np.arange(rw)+.5)/rw; v=1-(np.arange(rh)+.5)/rh
    U,V=np.meshgrid(u,v); return fx(U),fz(V)
def wobble_line(X,Z,pts,wd,jit,seed):
    r=np.random.default_rng(seed); out=0
    for a,b in zip(pts[:-1],pts[1:]): out=np.maximum(out,seg(X,Z,a,b,wd))
    return out
BLOOD=(.30,.025,.03); DRY=(.15,.02,.02); SKIN=np.array([.60,.58,.58])
def skin_base(h,w,seed,tint=1.0):
    f=fbm(h,w,seed); pores=noise(h,w,2,seed+50); img=np.zeros((h,w,3),np.float32)
    img[:]=SKIN*tint
    img*= (.78+.44*f)[...,None]; img*=(.95+.10*pores)[...,None]
    cold=fbm(h,w,seed+29,(80,40)); lay(img,(.40,.47,.52),np.clip((cold-.5)*1.2,0,.45))      # cold blue-gray pallor
    red=fbm(h,w,seed+9,(48,24)); lay(img,(.55,.36,.36),np.clip((red-.5)*.9,0,.35))      # blotchy flush
    grn=fbm(h,w,seed+19,(40,20)); lay(img,(.52,.56,.50),np.clip((grn-.55)*.8,0,.3))     # sickly green patches
    return img
def bruise(img,X,Z,c,s,seed,strength=.6):
    n=fbm(*X.shape,seed,(16,8,4)); m=blob(X,Z,c,s[0],s[1])*(.6+.6*n)
    lay(img,(.30,.17,.34),m*strength); lay(img,(.36,.40,.20),np.clip(m-.45,0,1)*strength*.9)
    lay(img,(.25,.10,.14),np.clip(m-.7,0,1)*strength)
def grime(img,amt,seed,bias=None):
    n=fbm(*img.shape[:2],seed,(32,16,8,4)); a=np.clip((n-.45)*2.2,0,1)*amt
    if bias is not None: a*=bias
    lay(img,(.17,.13,.10),a)
def drip(img,X,Z,x,z,L,wd,col=BLOOD):
    r=np.random.default_rng(int(abs(x*1e5+z*1e3))%99991)
    n=14; zs=np.linspace(z,z-L,n); ph=r.uniform(0,6); xs=x+.0016*np.sin(zs*260+ph)+np.linspace(0,r.normal(0,.004),n)
    wds=wd*(1.0-.45*np.linspace(0,1,n))*(1+.5*r.random(n))
    for k in range(n-1):
        a=seg(X,Z,(xs[k],zs[k]),(xs[k+1],zs[k+1]),wds[k])
        lay(img,DRY,a*.85); lay(img,col,seg(X,Z,(xs[k],zs[k]),(xs[k+1],zs[k+1]),wds[k]*.55)*.9)
    lay(img,col,blob(X,Z,(xs[-1],zs[-1]),wd*1.7,wd*2.4)*.95); lay(img,(.60,.10,.10),blob(X,Z,(xs[-1]-wd*.4,zs[-1]+wd*.7),wd*.55)*.55)
def cut(img,X,Z,a,b,seed,w=.0016):
    r=np.random.default_rng(seed); n=6; pts=[(a[0]+(b[0]-a[0])*t+r.normal(0,.003),a[1]+(b[1]-a[1])*t+r.normal(0,.003)) for t in np.linspace(0,1,n)]
    for p,q in zip(pts[:-1],pts[1:]):
        lay(img,(.55,.45,.45),seg(X,Z,p,q,w*3.2)*.35); lay(img,(.12,.015,.025),seg(X,Z,p,q,w)*.95); lay(img,(.45,.06,.07),seg(X,Z,p,q,w*.45)*.5)
tiles={}
# ------------------------------------------------ HEAD (face detail)
H,W=512,512
vv=1-(np.arange(H)+.5)/H; uu=(np.arange(W)+.5)/W
ZG=ZH0+vv*(ZH1-ZH0)
def th_of_u(u):
    if .15<=u<=.85: return (u-.5)/.7*math.radians(140)
    if u>.85: return math.radians(70)+(u-.85)/.15*math.radians(110)
    return -math.pi+u/.15*math.radians(110)
THG=np.array([th_of_u(u) for u in uu])
bvh=BVHTree.FromObject(body,bpy.context.evaluated_depsgraph_get())
HX=np.zeros((H,W),np.float32); HZ=np.zeros((H,W),np.float32); HN=np.ones((H,W),np.float32); HD=np.zeros((H,W),np.float32)
Ld=Vector((-.3,-.7,.6)).normalized()
for j in range(H):
    z=float(ZG[j])
    for i in range(W):
        th=float(THG[i]); d=Vector((math.sin(th),-math.cos(th),0)); o=Vector((0,HY,z))+d*.3
        h=bvh.ray_cast(o,-d,.4)
        if h[0] is None: HX[j,i]=.07*math.sin(th); HZ[j,i]=z; HN[j,i]=1; HD[j,i]=0; continue
        HX[j,i]=h[0].x; HZ[j,i]=h[0].z; HN[j,i]=.80+.20*clamp(h[1].dot(Ld),0,1); HD[j,i]=h[0].y-HY
print('head raycast done')
Zu=np.where(HZ>ZP,ZP+(HZ-ZP)/KH,HZ); kk=1+(KH-1)*np.clip((Zu-ZP)/.08,0,1)**2*(3-2*np.clip((Zu-ZP)/.08,0,1)); X=HX/kk; Z=Zu; HD=HD/kk; AX=np.abs(X)
frontm=(np.abs(THG)<math.radians(100))[None,:]*np.ones((H,1))
img=skin_base(H,W,3)
rr=np.random.default_rng(5)
BZ=2.007                                                                   # blindfold line
mouth_top,mouth_bot=1.927,1.852
# scalp: patchy dark roots, tight stretched skin over the tall skull
sc=np.clip((Z-2.17)/.03,0,1); lay(img,(.16,.13,.12),sc*np.clip((fbm(H,W,31,(16,8,4))-.35)*2,0,1)*.7)
lay(img,(.45,.50,.55),blob(X,Z,(0,2.16),.05,.05)*.18)                       # cold sheen on the dome
# neck tendons and shadow, jaw tendons
neck=np.clip((1.865-Z)/.02,0,1)
for s_ in (-1,1):
    lay(img,(.40,.36,.37),neck*seg(X,Z,(s_*.02,1.86),(s_*.027,1.76),.007)*.55)
    lay(img,(.30,.26,.28),seg(X,Z,(s_*.052,1.90),(s_*.040,1.84),.006)*.45)    # taut jaw tendons
# cheeks hollowed and drawn, temples sunken
for s_ in (-1,1):
    lay(img,(.24,.20,.24),blob(X,Z,(s_*.048,1.955),.020,.030)*.55)
    lay(img,(.28,.22,.27),blob(X,Z,(s_*.064,2.07),.015,.040)*.45)            # temple hollow
    lay(img,(.30,.24,.27),seg(X,Z,(s_*.040,1.905),(s_*.058,1.965),.005)*.40) # skin pulled tight from the mouth corner
# nose: pinched, flared nostrils
lay(img,(.84,.80,.78),blob(X,Z,(.002,1.985),.006,.018)*.30)
lay(img,(.22,.12,.14),blob(X,Z,(.0,1.950),.012,.006)*.40)
for s_ in (-1,1): lay(img,(.07,.02,.03),blob(X,Z,(s_*.0085,1.953),.0042,.0034)*.95)
# bruising under the blindfold, and the blindfold's own pressure lines
band=np.exp(-((Z-BZ)/.040)**2); n1=fbm(H,W,41,(24,12,6))
lay(img,(.26,.14,.28),band*(.55+.6*n1)*.80); lay(img,(.34,.38,.20),np.clip(band*(n1-.45)*2,0,1)*.4)
lay(img,(.09,.04,.06),np.exp(-((Z-(BZ-.034))/.0045)**2)*.55); lay(img,(.09,.04,.06),np.exp(-((Z-(BZ+.034))/.0045)**2)*.50)
# punctures from the thorns, and blood that runs from them
pts=[]
for k in range(34):
    th=math.radians(rr.uniform(-100,100)); x=.085*math.sin(th); z=BZ+rr.uniform(-.026,.030); pts.append((x,z))
for (x,z) in pts: lay(img,(.14,.01,.02),blob(X,Z,(x,z),.0030)*.95); lay(img,BLOOD,blob(X,Z,(x,z),.0065,.0050)*.55)
for (x,z) in pts:
    if rr.random()<.55: drip(img,X,Z,x+rr.normal(0,.001),z-.004,rr.choice([rr.uniform(.02,.05),rr.uniform(.05,.12)]),rr.uniform(.0018,.0040))
# tears of blood from under the blindfold, running down the cheeks into the open mouth
for x0,L in ((-.050,.125),(-.034,.098),(-.018,.060),(.018,.060),(.034,.098),(.050,.125)):
    drip(img,X,Z,x0,BZ-.032,L,.0036); lay(img,(.20,.02,.03),seg(X,Z,(x0,BZ-.032),(x0*1.15,BZ-.032-L),.0075)*.20)
# the open mouth: dark throat, wet, slick with blood and drool
inner=((HD>-.056)&(Z>mouth_bot-.006)&(Z<mouth_top+.004)&(AX<.052)).astype(np.float32)
gradz=np.clip((Z-mouth_bot)/(mouth_top-mouth_bot),0,1)
lay(img,(.04,.004,.01),inner*.97); lay(img,(.22,.02,.03),inner*(.35+.4*(1-gradz))*np.clip(fbm(H,W,61,(12,6))*1.6,0,1)*.7)
lay(img,(.55,.20,.22),inner*np.exp(-((Z-(mouth_bot+.006))/.004)**2)*.35)         # wet lower lip glint
for k in range(7): x0=rr.uniform(-.03,.03); lay(img,(.72,.62,.62),inner*seg(X,Z,(x0,mouth_top-.003),(x0+rr.normal(0,.003),mouth_bot+.010),.0013)*.45)   # drool strings
# lips: split, stretched, almost no flesh
lay(img,(.30,.20,.24),np.exp(-((Z-(mouth_top+.004))/.0055)**2)*np.clip(1-AX/.06,0,1)*.65)
lay(img,(.28,.18,.22),np.exp(-((Z-(mouth_bot-.003))/.0070)**2)*np.clip(1-AX/.06,0,1)*.60)
for s_ in (-1,1):
    for a_ in (-.012,0,.012): lay(img,(.10,.015,.03),seg(X,Z,(s_*.050,1.890),(s_*.060,1.890+a_*2.2),.0014)*.8)
for xx in (-.03,-.012,.012,.030): lay(img,(.10,.02,.04),seg(X,Z,(xx,mouth_top+.0015),(xx,mouth_top+.012),.0012)*.6)     # cracks across the upper lip
# blood and spit down the chin, jaw and neck
drip(img,X,Z,.004,mouth_bot-.004,.095,.0065); drip(img,X,Z,-.014,mouth_bot-.004,.050,.0040); drip(img,X,Z,.022,mouth_bot-.004,.060,.0036)
lay(img,BLOOD,blob(X,Z,(.0,1.805),.030,.014)*.50)
# cuts, scrapes, veins, bruises, grime
for (a,b) in (((.035,1.935),(.058,1.985)),((-.050,1.975),(-.030,1.935)),((-.030,2.130),(-.060,2.100))): cut(img,X,Z,a,b,int(abs(a[0]*9999)))
for k in range(12):
    p=(rr.choice([-1,1])*rr.uniform(.058,.085),rr.uniform(2.10,2.22)); q=(p[0]*rr.uniform(.4,.9),p[1]-rr.uniform(.04,.08))
    lay(img,(.30,.34,.42),seg(X,Z,p,q,.0013)*.55)
bruise(img,X,Z,(.050,1.900),(.020,.014),71); bruise(img,X,Z,(-.05,1.945),(.016,.020),72,.5)
grime(img,.50,81,np.clip((2.05-Z)*1.5,0,1)*.8+.15)
img*=HN[...,None]
tiles['head']=np.clip(img,0,1)
def face2(img,X,Z,FE,FN,FM):
    AX=np.abs(X)
    for s_ in (-1,1):
        lay(img,(.52,.30,.33),blob(X,Z,(s_*.022,FE-.002),.018,.010)*.75)                        # swollen red lids
        lay(img,(.30,.17,.30),blob(X,Z,(s_*.022,FE-.014),.018,.007)*.55)                        # bags under the eyes
        lay(img,(.07,.03,.05),seg(X,Z,(s_*.039,FE+.001),(s_*.022,FE-.007),.0018)*.95); lay(img,(.07,.03,.05),seg(X,Z,(s_*.022,FE-.007),(s_*.006,FE+.001),.0018)*.95)   # lids pressed closed
        for k in range(4): lay(img,(.20,.14,.18),seg(X,Z,(s_*.040,FE+.001),(s_*(.049+.003*k),FE+.012-.009*k),.0011)*.55)    # crow's feet
        lay(img,(.14,.09,.12),seg(X,Z,(s_*.042,FE+.011),(s_*.008,FE+.025),.0022)*.85)           # brows pulled up and together
        lay(img,(.42,.20,.22),blob(X,Z,(s_*.030,FE-.026),.016,.010)*.35)                        # flushed cheeks
        for k,(x0,L) in enumerate((s_*.026,.060),(s_*.036,.050),(s_*.014,.045))):               # tears
            zz=np.linspace(FE-.008,FE-.008-L,12); xx=x0+.0007*np.sin(zz*150+k)
            for q in range(11):
                lay(img,(.46,.56,.66),seg(X,Z,(xx[q],zz[q]),(xx[q+1],zz[q+1]),.0030)*.55); lay(img,(.80,.86,.92),seg(X,Z,(xx[q]-.0008,zz[q]),(xx[q+1]-.0008,zz[q+1]),.0010)*.55)
            lay(img,(.75,.82,.90),blob(X,Z,(xx[-1],zz[-1]),.0036,.0050)*.8)
        lay(img,(.14,.12,.14),seg(X,Z,(s_*.019,FE+.026),(s_*.019,FE+.032),.0020)*.7)
    lay(img,(.14,.09,.12),seg(X,Z,(-.004,FE+.020),(.004,FE+.034),.0017)*.7)                      # furrow between the brows
    lay(img,(.83,.78,.76),blob(X,Z,(.0,FN+.006),.005,.014)*.30); lay(img,(.45,.25,.28),blob(X,Z,(.0,FN-.010),.012,.006)*.55)   # nose, red and running
    for s_ in (-1,1): lay(img,(.08,.03,.04),blob(X,Z,(s_*.0058,FN-.008),.0028,.0022)*.9)
    mzc=FM-.008*(AX/.026)**2; mth=np.clip(1-(AX/.030)**2,0,1)
    lay(img,(.34,.18,.22),np.exp(-((Z-mzc)/.0105)**2)*mth*.70)                                    # trembling lips
    lay(img,(.05,.006,.012),np.exp(-((Z-mzc)/.0060)**2)*mth*.96)                                  # open mouth
    lay(img,(.72,.66,.60),np.exp(-((Z-(mzc+.0042))/.0016)**2)*mth*.55)                            # a strip of small teeth
    lay(img,(.78,.84,.90),blob(X,Z,(.0,FM-.020),.006,.010)*.45)                                   # tears and spit gathering on the chin

# ------------------------------------------------ TOP-OF-HEAD tile: the crying face
def paint_top():
    h=w=256; img=skin_base(h,w,77)
    U=(np.arange(w)+.5)/w; V=1-(np.arange(h)+.5)/h; Ug,Vg=np.meshgrid(U,V)
    Xg=Ug*.09-.045; Wg=(HY-.055+Vg*.11)-(HY-.045)
    lay(img,(.45,.50,.55),blob(Xg,Wg,(0,.05),.05,.07)*.15)
    face2(img,Xg,Wg,.066,.040,.016)
    return img
# ------------------------------------------------ TORSO
def paint_torso(front,seed):
    rx,ry,rw,rh=RECT['tf']
    Xg,Zg=grid(RECT['tf'],lambda U:(U*.4-.2) if front else (.2-U*.4),lambda V:TZ0+V*(TZ1-TZ0))
    img=skin_base(rh,rw,seed); ax=np.abs(Xg)
    img*= (1-.28*np.clip(ax/.15,0,1.2)**3)[...,None]
    if front:
        for i in range(0,14):
            z=1.30+.032*i
            zz=z-.016*(ax/.10)**2                                         # ribs slope away from the middle
            if i%2==1: lay(img,(.16,.12,.16),np.exp(-((Zg-zz)/.0075)**2)*np.clip(1-ax/.17,0,1)*.60); lay(img,(.30,.26,.30),np.exp(-((Zg-zz)/.016)**2)*np.clip(1-ax/.17,0,1)*.30)
            else: lay(img,(.86,.82,.78),np.exp(-((Zg-zz-.0035)/.0045)**2)*np.clip(1-ax/.15,0,1)*.40)
        lay(img,(.25,.20,.22),np.exp(-(ax/.0045)**2)*np.clip((Zg-1.34)/.02,0,1)*np.clip((1.72-Zg)/.02,0,1)*.70)          # sternum groove
        for s in (-1,1):
            lay(img,(.78,.74,.72),seg(Xg,Zg,(s*.012,1.725),(s*.115,1.745),.0042)*.55); lay(img,(.20,.15,.17),seg(Xg,Zg,(s*.012,1.713),(s*.115,1.733),.0040)*.6)  # collarbones
        lay(img,(.20,.15,.17),blob(Xg,Zg,(0,1.20),.075,.085)*.40)                                                         # sunken belly
        lay(img,(.08,.03,.04),blob(Xg,Zg,(0,1.135),.007,.006)*.9)                                                         # navel
        for s in (-1,1): lay(img,(.78,.74,.72),seg(Xg,Zg,(s*.04,1.045),(s*.095,1.00),.0045)*.5)                           # hip bones
        bruise(img,Xg,Zg,(-.09,1.45),(.05,.045),seed+1); bruise(img,Xg,Zg,(.08,1.22),(.04,.05),seed+2,.55); bruise(img,Xg,Zg,(.10,1.60),(.03,.03),seed+3,.4)
        for a,b in (((-.09,1.55),(-.03,1.47)),((.07,1.38),(.12,1.30)),((-.06,1.15),(.02,1.10))):
            cut(img,Xg,Zg,a,b,int(abs(a[0]*9999))+7)
        for x0,z0,L in ((.012,1.75,.30),(-.026,1.75,.16),(.040,1.74,.08)): drip(img,Xg,Zg,x0,z0,L,.0034)
    else:
        lay(img,(.22,.16,.18),np.exp(-(ax/.004)**2)*np.clip((Zg-1.00)/.03,0,1)*np.clip((1.78-Zg)/.02,0,1)*.6)             # spine groove
        for z in np.arange(1.08,1.76,.03): lay(img,(.82,.78,.74),blob(Xg,Zg,(0,z),.006,.006)*.45); lay(img,(.20,.15,.17),blob(Xg,Zg,(0,z-.012),.005,.004)*.35)
        for s in (-1,1):
            lay(img,(.20,.15,.17),seg(Xg,Zg,(s*.03,1.70),(s*.115,1.62),.006)*.55); lay(img,(.80,.76,.72),seg(Xg,Zg,(s*.03,1.725),(s*.115,1.65),.0045)*.35)   # shoulder blades
        for i in range(0,14):
            z=1.30+.032*i; lay(img,(.20,.16,.18),np.exp(-((Zg-(z-.012*(ax/.1)**2))/.0055)**2)*np.clip(1-ax/.16,0,1)*.35*(1 if i%2 else 0))
        for a,b in (((-.08,1.60),(.02,1.40)),((.04,1.30),(.10,1.20))): cut(img,Xg,Zg,a,b,int(abs(a[0]*9999))+3)
        bruise(img,Xg,Zg,(.07,1.5),(.06,.06),seed+4)
    grime(img,.65,seed+5,np.clip((1.45-Zg)*1.3,0,1)*.8+.25)
    return img
tiles['top']=paint_top()
tiles['tf']=paint_torso(True,100); tiles['tb']=paint_torso(False,200)
# ------------------------------------------------ ARMS (front half | back half)
def paint_arm(seed):
    rx,ry,rw,rh=RECT['arm']; img=np.zeros((rh,rw,3),np.float32); hw=rw//2
    for half in (0,1):
        Xg,Zg=grid((0,0,hw,rh),lambda U:AX0+U*(AX1-AX0),lambda V:AZ0+V*(AZ1-AZ0))
        im=skin_base(rh,hw,seed+half*7); ax=Xg
        im*=(1-.18*np.clip((np.abs(ax-.245))/.07,0,1.3)**3)[...,None]
        for z in (1.30,.74): lay(im,(.30,.20,.24),blob(Xg,Zg,(.245,z),.05,.03)*.35)                          # joints
        bruise(im,Xg,Zg,(.24,1.42),(.03,.07),seed+11+half,.6); bruise(im,Xg,Zg,(.27,.95),(.025,.05),seed+13+half,.5)
        for z in (.77,.80,.83): lay(im,(.30,.10,.14),np.exp(-((Zg-z)/.006)**2)*.5)                            # wrist marks
        for k in range(5):
            a=(.17+.12*rnd.random(),1.7-rnd.random()*.9); b=(a[0]+.03*(rnd.random()-.5),a[1]-.12*rnd.random()); lay(im,(.28,.33,.42),seg(Xg,Zg,a,b,.0016)*.5)
        for z0 in (1.55,1.25,.95): cut(im,Xg,Zg,(.20,z0),(.28,z0-.04),int(z0*1000))
        hands=np.clip((.70-Zg)/.04,0,1); grime(im,.9,seed+21+half,hands*.8+.1)
        lay(im,DRY,np.clip((.52-Zg)/.05,0,1)*.65)                                                          # dried blood on the fingertips
        for x in (.235,.255,.277,.30): lay(im,(.12,.08,.07),seg(Xg,Zg,(x,.62),(x,.50),.0012)*.45)         # finger creases
        img[:,half*hw:(half+1)*hw]=im
    return img
tiles['arm']=paint_arm(300)
# ------------------------------------------------ LEGS
def paint_leg(seed):
    rx,ry,rw,rh=RECT['leg']; img=np.zeros((rh,rw,3),np.float32); hw=rw//2
    for half in (0,1):
        Xg,Zg=grid((0,0,hw,rh),lambda U:U*LX1,lambda V:LZ0+V*(LZ1-LZ0))
        im=skin_base(rh,hw,seed+half*5); im*=(1-.35*np.clip(np.abs(Xg-.095)/.09,0,1.3)**3)[...,None]
        lay(im,(.30,.22,.26),blob(Xg,Zg,(.10,.55),.05,.04)*.45)                                              # knee
        lay(im,(.78,.74,.72),seg(Xg,Zg,(.09,.80),(.09,.60),.006)*.20)                                        # shin edge
        bruise(im,Xg,Zg,(.09,.40),(.03,.08),seed+31+half); bruise(im,Xg,Zg,(.10,.78),(.04,.05),seed+33+half,.5)
        for a,b in (((.05,.7),(.12,.62)),((.07,.30),(.11,.24))): cut(im,Xg,Zg,a,b,int(a[0]*999))
        mud=np.clip((.30-Zg)/.22,0,1); grime(im,1.0,seed+41+half,mud*.9+.1); lay(im,(.12,.09,.07),np.clip((.07-Zg)/.05,0,1)*.7)
        img[:,half*hw:(half+1)*hw]=im
    return img
tiles['leg']=paint_leg(400)
# ------------------------------------------------ HAIR / HORN / CROWN / TEETH / NAIL
def paint_hair():
    h=w=256; img=np.zeros((h,w,3),np.float32); V=1-(np.arange(h)+.5)/h
    n=fbm(h,w,500,(64,16,4))
    for b in range(48):
        c0=np.array([.075,.065,.060])*(.7+.7*rnd.random())
        if rnd.random()<.18: c0=np.array([.36,.34,.31])*(.7+.5*rnd.random())            # a few dead gray strands
        x0=int(b*w/48); x1=int((b+1)*w/48)
        g=c0[None,None,:]*np.ones((h,x1-x0,1))
        g*= (.65+.7*n[:,x0:x1])[...,None]
        g*=(.55+.9*V)[:,None][...,None]*0+1
        img[:,x0:x1]=g
    lay(img,(.14,.02,.03),np.clip((V-.55)*-2.0+.6,0,1)[:,None]*np.ones((1,w))*.0)         # (kept for tuning)
    lay(img,(.20,.03,.04),np.clip(.35-V,0,1)[:,None]*np.clip(fbm(h,w,510,(24,8))-.45,0,1)*3)    # blood and wet clumps toward the tips
    return img
tiles['hair']=paint_hair()
def paint_horn():
    h,w=128,256; img=np.zeros((h,w,3),np.float32); V=1-(np.arange(h)+.5)/h; Vg=V[:,None]*np.ones((1,w)); n=fbm(h,w,600,(32,8,4)); n2=noise(h,w,2,601)
    base=np.array([.20,.17,.14]); tip=np.array([.62,.58,.50]); t=np.clip(Vg,0,1)[...,None]
    img[:]=base*(1-t)+tip*t; img*=(.75+.5*n)[...,None]*(.95+.1*n2)[...,None]
    ridge=np.sin(Vg*85)*.5+.5; lay(img,(.08,.06,.05),ridge**6*(1-Vg)*.55)
    lay(img,(.20,.03,.04),np.clip((.30-Vg),0,1)*np.clip(fbm(h,w,610,(16,8))-.45,0,1)*3.5)  # dried blood at the roots
    return img
tiles['horn']=paint_horn()
def paint_crown():
    h,w=128,256; img=np.zeros((h,w,3),np.float32); n=fbm(h,w,700,(32,8,4)); img[:]=np.array([.16,.115,.08])*(.6+.8*n)[...,None]
    lay(img,(.35,.03,.04),np.clip(fbm(h,w,710,(24,8))-.4,0,1)*1.4*np.clip(1-np.arange(h)/h*0,0,1)[:,None])
    lay(img,(.10,.01,.02),np.clip(fbm(h,w,720,(12,6))-.55,0,1)*2)
    return img
tiles['crown']=paint_crown()
def flat(col,jit,h=128,w=128,seed=800):
    n=fbm(h,w,seed,(16,4)); img=np.zeros((h,w,3),np.float32); img[:]=np.array(col)*(1-jit+2*jit*n)[...,None]; return img
tt=flat((.74,.66,.48),.18,seed=800); V=1-(np.arange(128)+.5)/128
lay(tt,(.12,.02,.03),np.clip(.5-V,0,1)[:,None]*np.ones((1,128))*.9*np.clip(fbm(128,128,805,(16,8))-.2,0,1)*2)   # gums darkened at the base
tiles['tooth']=tt
nn=flat((.20,.16,.10),.25,seed=810); lay(nn,(.55,.48,.30),np.clip((np.arange(128)/128)[:,None]*0+.0,0,1)*0);
Vn=1-(np.arange(128)+.5)/128; lay(nn,(.10,.02,.03),np.clip(.4-Vn,0,1)[:,None]*np.ones((1,128))*1.2)
lay(nn,(.58,.52,.34),np.clip(Vn-.55,0,1)[:,None]*np.ones((1,128))*.9)
tiles['nail']=nn
# ------------------------------------------------ compose atlas
atlas=np.zeros((A,A,3),np.float32); atlas[:]=(.30,.25,.22)
for k,t in tiles.items():
    rx,ry,rw,rh=RECT[k]; atlas[ry:ry+rh,rx:rx+rw]=t[:rh,:rw]
# dilate colour a few px past each tile edge to stop bleeding
for k,(rx,ry,rw,rh) in RECT.items():
    for e in range(1,3):
        for (sy,sx,dy,dx) in ((ry,rx,-e,0),(ry+rh-1,rx,e,0)):
            pass
img4=np.ones((A,A,4),np.float32); img4[...,:3]=np.clip(atlas,0,1)
im=bpy.data.images.new('creature_tex',A,A,alpha=False)
im.pixels=img4[::-1].ravel().tolist(); im.filepath_raw=OUT+'/creature_tex.png'; im.file_format='PNG'; im.save()
mt=bpy.data.materials.new('creature'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']
tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=im; tx.interpolation='Linear'; nt.links.new(tx.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=1.0
for n in ('Specular IOR Level','Specular'):
    if n in bs.inputs: bs.inputs[n].default_value=0
for o in (body,crown,horns,teeth,nails):
    o.data.materials.clear(); o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_texture.blend')
print('SAVED')
