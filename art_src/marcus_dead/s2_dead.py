# Marcus's body, stage 2: a second texture (torn jacket, claw wounds, blood, dirt) on the same UVs, plus a blood-pool decal draped over the rock.
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT=os.path.dirname(os.path.abspath(__file__)); N=512
bpy.ops.wm.open_mainfile(filepath=OUT+'/s1_dead.blend')
src=bpy.data.images.load(OUT+'/../marcus3/marcus_tex_full.png'); img=np.array(src.pixels[:]).reshape(N,N,4)[::-1,:,:3].copy()
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],dtype=np.float32)
def sstep(a): return a*a*(3-2*a)
def noise(h,w,cell,seed):
    r=np.random.default_rng(seed); g=r.random((h//cell+3,w//cell+3)); y=np.arange(h)/cell; x=np.arange(w)/cell; y0=y.astype(int); x0=x.astype(int); fy=sstep(y-y0)[:,None]; fx=sstep(x-x0)[None,:]
    return g[y0][:,x0]*(1-fx)*(1-fy)+g[y0][:,x0+1]*fx*(1-fy)+g[y0+1][:,x0]*(1-fx)*fy+g[y0+1][:,x0+1]*fx*fy
def fbm(h,w,seed,cells=(64,32,16,8,4)):
    t=0;a=1;n=0
    for i,c in enumerate(cells): t=t+a*noise(h,w,c,seed+i); n+=a; a*=.55
    return t/n
def lay(t,col,a):
    col=hx(col) if isinstance(col,str) else np.array(col,dtype=np.float32); a=np.clip(a,0,1)[...,None]; t[:]=t*(1-a)+col*a
def seg(X,Y,p,q,wd):
    dx,dy=q[0]-p[0],q[1]-p[1]; L2=dx*dx+dy*dy+1e-9; tt=np.clip(((X-p[0])*dx+(Y-p[1])*dy)/L2,0,1); d=np.hypot(X-(p[0]+tt*dx),Y-(p[1]+tt*dy)); return np.exp(-(d/wd)**2)
def blob(X,Y,c,sx,sy): return np.exp(-(((X-c[0])/sx)**2+((Y-c[1])/sy)**2))
def tileview(x,y,w,h): return img[y:y+h,x:x+w]
def grid(w,h): return np.meshgrid(np.arange(w)+.5,np.arange(h)+.5)
def claw(t,X,Y,p,q,wd,seed):
    """A torn slash: ragged opening, torn fabric rim, dark depth with the shirt or skin inside, blood soaking out."""
    wob=fbm(*X.shape,seed,(16,8,4)); wob2=fbm(*X.shape,seed+7,(8,4,2))
    d=seg(X,Y,p,q,wd*1.6)+(wob-.5)*.55+(wob2-.5)*.30
    op=np.clip((d-.40)*6,0,1)                                    # ragged opening
    rim=np.clip((d-.18)*5,0,1)-op
    soak=seg(X,Y,p,q,wd*6.0)*(.5+.7*wob)
    lay(t,'#3a0c0c',soak*.55); lay(t,'#3a0c0c',seg(X,Y,p,q,wd*3.2)*.6)
    lay(t,'#6e7450',np.clip(rim,0,1)*.55)                          # frayed edge of the torn cloth
    lay(t,'#3c0b0b',op*.95); lay(t,'#240606',op*np.clip((d-.7)*3,0,1)); lay(t,'#0a0202',op*np.clip((d-1.0)*4,0,1)*.9)
def dirt(t,seed,amount,col='#2b2218',bias=None):
    h,w=t.shape[:2]; d=np.clip((fbm(h,w,seed,(32,16,8,4,2))-.45)*3,0,1)
    if bias is not None: d=d*bias
    lay(t,col,d*amount)
# ---------------- torso front (256..512, 0..256) ----------------
T=tileview(256,0,256,256); X,Y=grid(256,256)
dirt(T,100,.55); dirt(T,101,.30,'#4a3a28',np.clip((Y-120)/120,0,1))
for i,(p,q) in enumerate((((112,30),(212,204)),((146,24),(236,186)),((180,34),(246,158)))): claw(T,X,Y,p,q,3.2,200+i)
claw(T,X,Y,(52,118),(104,182),3.2,210)                                          # a shorter slash low on the other side
lay(T,'#2a0808',blob(X,Y,(170,120),34,26)*.35*(fbm(256,256,230,(16,8,4))>.4))
for i in range(9):                                                              # blood drips running with gravity
    x0=100+i*14+fbm(1,1,i)[0,0]*0; lay(T,'#4a0b0b',seg(X,Y,(x0,150+i*3),(x0+4,200+(i%3)*12),1.4)*.5)
lay(T,'#1b0505',blob(X,Y,(172,176),22,18)*.4)                                   # dark soaked lower left
# ---------------- torso back (0..256, 256..384) ----------------
Bk=tileview(0,256,256,128); Xb,Yb=grid(256,128)
dirt(Bk,110,.65); dirt(Bk,111,.30,'#4a3a28')
lay(Bk,'#3a0a0a',blob(Xb,Yb,(90,60),30,26)*.35*(fbm(128,256,235,(16,8,4))>.45))   # blood soaking through at the side
# ---------------- arms (256..512, 256..384): two halves ----------------
A=tileview(256,256,256,128); Xa,Ya=grid(256,128)
dirt(A,120,.6); dirt(A,121,.35,'#4a3a28')
claw(A,Xa,Ya,(24,16),(96,98),3.4,240); claw(A,Xa,Ya,(152,20),(222,106),3.2,241)    # sleeve rips
for k in range(3): lay(A,'#5a1010',seg(Xa,Ya,(50+k*6,100),(52+k*6,118),1.0)*.6)
lay(A,'#3a0a0a',blob(Xa,Ya,(60,108),28,16)*.35)
# hands (bottom strip of the arms tile): dirt, blood and broken nails
H_=A[100:128]; Xh,Yh=grid(256,28)
dirt(H_,125,.6,'#2b2218'); lay(H_,'#4a0c0c',blob(Xh,Yh,(32,14),34,10)*.55); lay(H_,'#4a0c0c',blob(Xh,Yh,(160,14),30,9)*.45)
# ---------------- legs (0..256, 384..512) ----------------
L=tileview(0,384,256,128); Xl,Yl=grid(256,128)
dirt(L,130,.7); dirt(L,131,.4,'#4a3a28',np.clip(1-Yl/110,0,1)*0+1)
claw(L,Xl,Yl,(24,16),(76,70),3.0,250)                                           # torn trouser leg
lay(L,'#2b2218',np.clip((Yl-96)/32,0,1)*.7)                                     # muddy boots
# ---------------- head (0..256, 0..256): pallor, dirt, blood ----------------
Hd=tileview(0,0,256,256); Xk,Yk=grid(256,256)
gray=Hd.mean(2,keepdims=True)*np.array([1.0,.97,.95],dtype=np.float32); Hd[:]=Hd*.62+gray*.38
Hd*=np.array([.88,.85,.86],dtype=np.float32)
lay(Hd,'#2a2018',fbm(256,256,140,(32,16,8,4))*0+np.clip((fbm(256,256,141,(32,16,8,4,2))-.5)*3,0,1)*.35*np.clip(1-np.abs(Xk-128)/110,0,1))
lay(Hd,'#3a0b0b',seg(Xk,Yk,(150,175),(156,216),2.0)*.8); lay(Hd,'#5a1010',blob(Xk,Yk,(150,176),5,3)*.8)       # blood from the corner of his mouth
lay(Hd,'#4a0c0c',seg(Xk,Yk,(86,60),(96,120),2.4)*.7); lay(Hd,'#3a0909',blob(Xk,Yk,(88,60),10,6)*.6)          # a cut at the temple and its trickle
lay(Hd,'#1a0808',blob(Xk,Yk,(100,100),30,18)*.25)
# ---------------- write ----------------
tx=bpy.data.images.new('marcus_dead_tex',N,N); tx.colorspace_settings.name='sRGB'
tx.pixels=np.concatenate([np.clip(img,0,1),np.ones((N,N,1),dtype=np.float32)],2)[::-1].flatten().tolist(); tx.filepath_raw=OUT+'/marcus_dead_tex.png'; tx.file_format='PNG'; tx.save()
for m in bpy.data.materials:
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE' and m.name!='rockgray': n.image=tx
# ---------------- blood pool decal ----------------
S=256; yy,xx=np.mgrid[0:S,0:S]; cx=(xx-S/2)/(S/2); cy=(yy-S/2)/(S/2); r=np.hypot(cx,cy)
ang=np.arctan2(cy,cx); edge=.62+.20*np.sin(ang*3+1)+.10*np.sin(ang*5+2)+.14*(fbm(S,S,300,(32,16,8))-.5)*2
a=np.clip((edge-r)/.07,0,1); col=np.zeros((S,S,3),np.float32); col[:]=hx('#2a0606')*(.8+.5*fbm(S,S,310,(32,16,8)))[...,None]
lay(col,'#4a0b0b',np.clip(1-r/edge,0,1)*.0); col*=(.85+.3*np.clip(1-r/edge,0,1))[...,None]
pix=np.concatenate([np.clip(col,0,1),a[...,None]],2)
pt=bpy.data.images.new('bloodpool',S,S,alpha=True); pt.colorspace_settings.name='sRGB'; pt.pixels=pix[::-1].flatten().tolist(); pt.alpha_mode='STRAIGHT'; pt.filepath_raw=OUT+'/bloodpool.png'; pt.file_format='PNG'; pt.save()
rk=bpy.data.objects['rock']; bvh=BVHTree.FromObject(rk,bpy.context.evaluated_depsgraph_get()); body=bpy.data.objects['marcus']
vs=[body.matrix_world@v.co for v in body.data.vertices]; cxw=sum(v.x for v in vs)/len(vs); cyw=sum(v.y for v in vs)/len(vs)
bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=16,y_segments=16,size=.85)
uv=bm.loops.layers.uv.verify()
for f in bm.faces:
    for l in f.loops: l[uv].uv=((l.vert.co.x+.85)/1.7,(l.vert.co.y+.85)/1.7)
for v in bm.verts:
    px,py=v.co.x+cxw+.16,v.co.y+cyw+.28; h=bvh.ray_cast(Vector((px,py,5)),Vector((0,0,-1))); v.co=Vector((px,py,(h[0].z if h[0] else 0)+.007))
me=bpy.data.meshes.new('bloodpool'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth=True
po=bpy.data.objects.new('bloodpool',me); bpy.context.collection.objects.link(po)
mt=bpy.data.materials.new('bloodpool_mat'); mt.use_nodes=True; nt=mt.node_tree; b=nt.nodes['Principled BSDF']; tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=pt; tn.interpolation='Linear'
nt.links.new(tn.outputs[0],b.inputs['Base Color']); nt.links.new(tn.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.6
try: mt.surface_render_method='BLENDED'
except Exception: mt.blend_method='BLEND'
po.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/s2_dead.blend'); print('SAVED')
