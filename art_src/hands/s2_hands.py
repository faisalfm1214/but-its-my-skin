# Hands stage 2: planar-unwrapped 512 atlas (top half left, palm/underside right). Two skins on the same UVs: ordinary and bloodied.
import bpy, bmesh, math, os
import numpy as np
OUT=os.path.dirname(os.path.abspath(__file__)); N=512
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_hands.blend')
def unwrap(ob):
    bm=bmesh.new(); bm.from_mesh(ob.data); uv=bm.loops.layers.uv.verify()
    for f in bm.faces:
        bot=f.normal.z<0
        for l in f.loops:
            p=l.vert.co; u=min(max((p.x+.10)/.20,.006),.994)*.5+(.5 if bot else 0); v=min(max(p.y/.50,.003),.997); l[uv].uv=(u,v)
    bm.to_mesh(ob.data); bm.free()
for n in ('hand','sleeve'): unwrap(bpy.data.objects[n])
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],dtype=np.float32)
def sstep(a): return a*a*(3-2*a)
def noise(h,w,cell,seed):
    r=np.random.default_rng(seed); g=r.random((h//cell+3,w//cell+3)); y=np.arange(h)/cell; x=np.arange(w)/cell; y0=y.astype(int); x0=x.astype(int); fy=sstep(y-y0)[:,None]; fx=sstep(x-x0)[None,:]
    return g[y0][:,x0]*(1-fx)*(1-fy)+g[y0][:,x0+1]*fx*(1-fy)+g[y0+1][:,x0]*(1-fx)*fy+g[y0+1][:,x0+1]*fx*fy
def fbm(h,w,seed,cells=(64,32,16,8,4)):
    t=0;a=1;n=0
    for i,c in enumerate(cells): t=t+a*noise(h,w,c,seed+i); n+=a; a*=.55
    return t/n
def lay(img,col,a):
    col=hx(col) if isinstance(col,str) else np.array(col,dtype=np.float32); a=np.clip(a,0,1)[...,None]; img[:]=img*(1-a)+col*a
def seg(X,Y,p,q,wd):
    dx,dy=q[0]-p[0],q[1]-p[1]; L2=dx*dx+dy*dy+1e-12; t=np.clip(((X-p[0])*dx+(Y-p[1])*dy)/L2,0,1); d=np.hypot(X-(p[0]+t*dx),Y-(p[1]+t*dy)); return np.exp(-(d/wd)**2)
def blob(X,Y,c,sx,sy,p=2): return np.exp(-((np.abs(X-c[0])/sx)**p+(np.abs(Y-c[1])/sy)**p))
W=256; H=512
xs=(np.arange(W)+.5)/W*.20-.10; ys=(np.arange(H)+.5)/H*.50
X,Y=np.meshgrid(xs,ys); Y=Y[::-1]*0+np.flip(np.meshgrid(xs,ys)[1],0)*0+Y   # row 0 (top of tile) = y .5 after the final flip; helper keeps v up
Y=np.meshgrid(xs,ys)[1][::-1]
fingers=((-.030,.375,.088),(-.010,.380,.096),(.010,.376,.090),(.029,.368,.072))
THUMB=[(-.036,.312),(-.058,.340),(-.072,.372),(-.080,.402)]
SKIN=hx('#c79a80'); JACK='#34382b'
def tile(top,blood,seed):
    r=np.random.default_rng(seed); img=np.zeros((H,W,3),np.float32); img[:]=SKIN
    n=fbm(H,W,seed); img*=(.88+.24*n)[...,None]; img*=(.95+.10*noise(H,W,1,seed+5))[...,None]
    img*=(1-.28*np.clip(np.abs(X)/.06,0,1.3)**3)[...,None]                         # edge falloff
    lay(img,'#a8705c',blob(X,Y,(0,.33),.035,.04)*.30)
    if top:
        for x,y0,L in fingers:
            for j in (.38,.72):                                                      # knuckle and joint wrinkles
                yy=y0+L*j
                for k in range(3): lay(img,'#7a4c3c',seg(X,Y,(x-.007,yy+.003*k-.003),(x+.007,yy+.003*k-.003),.0007)*.55)
            lay(img,'#e0b8a0',blob(X,Y,(x,y0),.009,.008)*.3)
            ty=y0+L*.90; lay(img,'#9a6a58',blob(X,Y,(x,ty),.0072,.0105)*.9); lay(img,'#e8cfc0',blob(X,Y,(x,ty+.001),.0052,.0080)*.8)    # nail
            lay(img,'#f2e6dc',blob(X,Y,(x-.001,ty+.002),.0022,.0035)*.5)
        for q in range(len(THUMB)-1): lay(img,'#7a4c3c',seg(X,Y,(THUMB[q][0]+.004,THUMB[q][1]),(THUMB[q][0]-.004,THUMB[q][1]+.004),.0007)*.4)
        ty=THUMB[-1][1]-.007; lay(img,'#9a6a58',blob(X,Y,(THUMB[-1][0]-.003,ty),.0075,.0100)*.9); lay(img,'#e8cfc0',blob(X,Y,(THUMB[-1][0]-.003,ty),.0055,.0075)*.8)
        for k in range(5): lay(img,'#7a8aa0',seg(X,Y,(-.015+.008*k,.30),(-.012+.008*k,.36),.0014)*.22)    # faint veins on the back
        lay(img,'#7a8aa0',seg(X,Y,(-.01,.12),(.005,.28),.0035)*.18)
        h=(r.random((H,W))>.992)*.35; lay(img,'#3a2a22',h*np.clip((.28-Y)/.05,0,1))                      # forearm hair
    else:
        for q,(x,y0,L) in enumerate(fingers):
            for j in (.38,.72): lay(img,'#8a5a4a',seg(X,Y,(x-.008,y0+L*j),(x+.008,y0+L*j),.0008)*.6)
            lay(img,'#d9a890',blob(X,Y,(x,y0+L*.15),.008,.012)*.3)
        lay(img,'#8a5a4a',seg(X,Y,(-.040,.352),(.036,.362),.0012)*.6); lay(img,'#8a5a4a',seg(X,Y,(-.036,.338),(.030,.330),.0012)*.5)    # palm creases
        lay(img,'#8a5a4a',seg(X,Y,(-.030,.352),(-.012,.306),.0012)*.6)
        lay(img,'#d9a890',blob(X,Y,(-.035,.335),.014,.018)*.4); lay(img,'#d9a890',blob(X,Y,(.026,.336),.012,.016)*.25)
    # sleeve: dark jacket with a rib cuff
    sl=(Y<.185); jk=np.zeros((H,W,3),np.float32); jk[:]=hx(JACK)*(.85+.3*fbm(H,W,seed+30))[...,None]; jk*=(.92+.14*noise(H,W,1,seed+31))[...,None]
    jk*=(1-.30*np.clip(np.abs(X)/.075,0,1.3)**3)[...,None]
    for yy in (.04,.08,.12): lay(jk,'#1c1e16',np.exp(-((Y-(yy+.006*np.sin(X*70)))/.004)**2)*.35)
    cuff=(Y>.158)&(Y<.185); lay(jk,'#2a2d21',cuff*.9); lay(jk,'#1a1c14',np.exp(-((Y-.158)/.002)**2)*.7)
    for q in range(0,W,3): lay(jk,'#40443a',((np.arange(W)[None,:]==q)*cuff)*.35)
    img[:]=np.where(sl[...,None],jk,img)
    if blood:
        cov=sstep(np.clip((Y-.22)/.11,0,1))                                                                                                          # soaked to the wrists, bare skin breaking through
        b=np.clip((fbm(H,W,seed+50,(32,16,8))-.63+.21*cov)*7,0,1)
        lay(img,'#4a0909',b*.86); lay(img,'#7a1111',np.clip((fbm(H,W,seed+60,(16,8,4))-.52)*5,0,1)*cov*.6)
        for x,y0,L in fingers: lay(img,'#4a0a0a',blob(X,Y,(x,y0+L*.9),.0085,.012)*.85); lay(img,'#7a1010',blob(X,Y,(x,y0+L*.3),.007,.014)*.5)    # fingertips and knuckles
        lay(img,'#3a0808',blob(X,Y,(.03,.31),.012,.012)*.8)                                                                                         # dark dried patch
        for k in range(7):
            x0=r.uniform(-.045,.045); y1=r.uniform(.12,.18); lay(img,'#6a0f0f',seg(X,Y,(x0,.285),(x0+r.uniform(-.005,.005),y1),.0016)*.75*(Y<.285)*(Y>.185))          # drips toward the sleeve
        for k in range(3): lay(img,'#8a1a1a',seg(X,Y,(-.02+.02*k,.345+.01*k),(.01+.02*k,.352+.01*k),.0012)*.85)                                      # cuts
        lay(img,'#3a0a0a',np.clip((.185-Y)/.05,0,1)*(Y<.185)*(fbm(H,W,seed+70,(16,8))>.5)*.5)                                                     # stained cuff
    return img
def pad(c): p=np.pad(c,((1,1),(1,1),(0,0)),mode='edge'); return np.clip((c*4+p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/8,0,1)
def atlas(blood):
    a=np.zeros((N,N,3),np.float32)
    a[:,0:W]=pad(tile(True,blood,11)); a[:,W:2*W]=pad(tile(False,blood,12)); return a
def make(name,arr,path):
    tx=bpy.data.images.new(name,N,N); tx.colorspace_settings.name='sRGB'
    tx.pixels=np.concatenate([np.clip(arr,0,1),np.ones((N,N,1),dtype=np.float32)],2)[::-1].flatten().tolist(); tx.filepath_raw=path; tx.file_format='PNG'; tx.save(); return tx
t0=make('hands_tex',atlas(False),OUT+'/hands_tex.png'); t1=make('hands_tex_bloody',atlas(True),OUT+'/hands_tex_bloody.png')
mt=bpy.data.materials.new('hands_mat'); mt.use_nodes=True; nt=mt.node_tree; b=nt.nodes['Principled BSDF']; tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=t0; tn.interpolation='Linear'
nt.links.new(tn.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1.0
for k in ('Specular IOR Level','Specular'):
    if k in b.inputs: b.inputs[k].default_value=0
for o in bpy.data.objects:
    if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_hands.blend'); tn.image=t1; bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_hands_bloody.blend'); print('SAVED')
