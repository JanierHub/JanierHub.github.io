import bpy, math, random, sys
import numpy as np
from mathutils import Vector, Matrix, Euler
W=sys.argv[1]; SMP=int(sys.argv[2]) if len(sys.argv)>2 else 48; RES=int(sys.argv[3]) if len(sys.argv)>3 else 900
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,col,rough=.5,bump=0,scale=8,stretch=(1,1,1),col2=None,sss=0,trans=0,ior=1.45,coat=0,metal=0,ns=.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next((x for x in n if x.type=='BSDF_PRINCIPLED'),None)
    if b is None:
        b=n.new('ShaderNodeBsdfPrincipled'); o=n.new('ShaderNodeOutputMaterial'); l.new(b.outputs[0],o.inputs[0])
    b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough
    b.inputs['IOR'].default_value=ior; b.inputs['Metallic'].default_value=metal
    b.inputs['Transmission Weight'].default_value=trans; b.inputs['Coat Weight'].default_value=coat
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.1,.08,.06)
    if bump or col2:
        tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=8; t.inputs['Roughness'].default_value=.65
        l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],t.inputs['Vector'])
        if bump:
            bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05
            l.new(t.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
        if col2:
            r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.64
            r.color_ramp.elements[0].color=lin(col); r.color_ramp.elements[1].color=lin(col2)
            l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
    return m
def obj(name,v,f,mats,mi=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); 
    for m in (mats if isinstance(mats,list) else [mats]): me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',mi)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(f))
    me.update(); o=bpy.data.objects.new(name,me); C.objects.link(o); return o
def place(o,loc=(0,0,0),rot=(0,0,0),s=1):
    o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; o.scale=(s,)*3 if not isinstance(s,tuple) else s; return o
def lathe(name,prof,mats,segm=None,n=96,wob=0,seed=0):
    rs=np.random.RandomState(seed); v=[];f=[];mi=[]
    ph=rs.rand(4)*6
    for i,(r,z) in enumerate(prof):
        for j in range(n):
            a=2*math.pi*j/n; k=1+wob*(math.sin(3*a+ph[0])+.6*math.sin(5*a+ph[1]))
            v.append((r*k*math.cos(a),r*k*math.sin(a),z))
    for i in range(len(prof)-1):
        for j in range(n):
            j2=(j+1)%n; f.append((i*n+j,i*n+j2,(i+1)*n+j2,(i+1)*n+j)); mi.append(segm[i] if segm else 0)
    return obj(name,v,f,mats,mi)
SHELL=mat('shell','#5b3218',.85,1,3.2,(5,5,.7),'#a26a38')
RIM=mat('rim','#3a1d0d',.7,.4,20)
FLESH=mat('flesh','#fffaf0',.38,.12,14,sss=.25)
WHITE=mat('white','#fffdf6',.55,sss=.3)
TOAST=mat('toast','#f2c878',.55,sss=.2); TOAST2=mat('toast2','#c9822f',.5,sss=.15)
CARA=mat('cara','#8a3d0c',.16,coat=.8,sss=.15); CARA2=mat('cara2','#c06a1c',.18,coat=.8,sss=.2); SYR=mat('syr','#5a2306',.06,coat=1)
GLASS=mat('glass','#ffffff',.0,trans=1,ior=1.12,coat=.6); WATER=mat('water','#f1fbf2',.12,trans=.45,ior=1.33,sss=.3); ICE=mat('ice','#ffffff',.08,.25,4,trans=1,ior=1.31)
LEAF=mat('leaf','#1d8f45',.4,.2,6,col2='#5cc552',coat=.2,sss=.15); EYE=mat('eye','#241107',.9)
CER=mat('cer','#ffffff',.18,coat=.6)
def whole(loc,rot=(0,0,0),s=1,seed=1):
    pr=[]
    for i in range(65):
        t=math.pi*i/64; pr.append((max(1e-4,math.sin(t)*.97),-math.cos(t)*1.1*(1+.03*math.cos(t))))
    o=lathe('coco',pr,[SHELL],n=128,wob=.008,seed=seed)
    # fibras
    rs=np.random.RandomState(seed); v=[];f=[]
    for k in range(5200):
        th=math.acos(1-2*rs.rand()); a=rs.rand()*2*math.pi; L=.08+.22*rs.rand(); w=.0035+.004*rs.rand()
        base=len(v); da=(rs.rand()-.5)*.25; lift=.02+.05*rs.rand()**2
        for q in range(4):
            u=q/3; t=min(math.pi-.02,max(.02,th+L*(u-.5))); r=math.sin(t)*.985; z=-math.cos(t)*1.115; e=1+lift*u*u; aa=a+da*u
            for sd in (-1,1): v.append((r*e*math.cos(aa)-sd*w*math.sin(aa),r*e*math.sin(aa)+sd*w*math.cos(aa),z*e))
        for q in range(3): f.append((base+q*2,base+q*2+1,base+q*2+3,base+q*2+2))
    h=obj('fib',v,f,[SHELL]); h.parent=o
    for a in (90,210,330):
        a=math.radians(a); d=Vector((math.cos(a)*.3,math.sin(a)*.3,1)); d.normalize()
        e=lathe('eye',[(1e-4,.05),(.07,.045),(.1,.02),(.11,-.05)],[EYE],n=24); e.parent=o; e.location=Vector((d.x*.97,d.y*.97,d.z*1.09)); e.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return place(o,loc,rot,s)
def half(loc,rot=(0,0,0),s=1,seed=2,water=False):
    pr=[];sg=[]
    for i in range(33):
        t=math.pi/2*i/32; pr.append((max(1e-4,math.sin(t)),-math.cos(t)*1.05))
    sg+=[0]*32
    pr+=[(.985,.015),(.945,.02),(.93,.012)]; sg+=[1,1,1]
    pr+=[(.90,.02),(.74,.012),(.71,-.01)]; sg+=[2,2,2]
    for i in range(1,25):
        t=math.pi/2*(1-i/24); pr.append((max(1e-4,math.sin(t)*.71),-math.cos(t)*.76)); sg.append(2)
    o=lathe('half',pr,[SHELL,RIM,FLESH],sg,n=128,wob=.01,seed=seed)
    if water:
        w=lathe('hw',[(1e-4,-.2),(.4,-.2),(.68,-.2)],[WATER],n=96); w.parent=o
    return place(o,loc,rot,s)
def shreds(name,n,fn,mats,L=(.12,.3),w=.014,th=.006,seed=0,curl=.5):
    rs=np.random.RandomState(seed); V=[];F=[];MI=[]
    for k in range(n):
        p,nr=fn(rs); p=np.array(p,float); nr=np.array(nr,float); nr/=np.linalg.norm(nr)+1e-9
        d=rs.normal(size=3); d-=nr*d.dot(nr)*(.55+.4*rs.rand()); d/=np.linalg.norm(d)+1e-9
        s=np.cross(d,nr); s/=np.linalg.norm(s)+1e-9; u=np.cross(s,d)
        l=L[0]+(L[1]-L[0])*rs.rand(); c=curl*(rs.rand()-.3); ww=w*(.6+.8*rs.rand()); b=len(V)
        for q in range(5):
            t=q/4-.5; m=p+d*l*t+u*c*l*(.25-t*t)*1.6; k2=ww*(1-.5*abs(2*t)**3)
            for a,bb in ((-1,-1),(1,-1),(1,1),(-1,1)): V.append(tuple(m+s*a*k2+u*bb*th))
        for q in range(4):
            for e in range(4): F.append((b+q*4+e,b+q*4+(e+1)%4,b+(q+1)*4+(e+1)%4,b+(q+1)*4+e))
        F.append((b,b+1,b+2,b+3)); F.append((b+16,b+17,b+18,b+19)); MI+= [int(rs.randint(len(mats)))]*18
    return obj(name,V,F,mats,MI,False)
def mound(R,H,pw=1.6,z0=0,jit=.05):
    def fn(rs):
        r=R*math.sqrt(rs.rand()); a=rs.rand()*6.2832; z=z0+H*(1-(r/R)**pw)+rs.normal()*jit
        g=H*pw*(r/R)**(pw-1)/R; return (r*math.cos(a),r*math.sin(a),z),(g*math.cos(a),g*math.sin(a),1)
    return fn
def dome(R,H,m,pw=1.6,z0=0): return lathe('dome',[(max(1e-4,R*i/24),z0+H*(1-(i/24)**pw)-.03) for i in range(25)],[m],n=64)
def leaf(loc,rot,s=1,L=3.2,wd=.5):
    v=[];f=[];N=30
    for i in range(N+1):
        t=i/N; w=wd*math.sin(math.pi*min(1,t*.96+.04))**.7; z=.35*math.sin(t*2.2)
        for sd in (-1,-.5,0,.5,1): v.append((L*t,sd*w,z-abs(sd)*w*.28+.02*math.sin(t*60)*abs(sd)))
    for i in range(N):
        for q in range(4): f.append((i*5+q,i*5+q+1,i*5+q+6,i*5+q+5))
    return place(obj('leaf',v,f,[LEAF]),loc,rot,s)
def frond(o,rot,s=1,L=3.4,seed=0,mt=None,droop=1.):
    rs=np.random.RandomState(seed); v=[];f=[]; N=46
    def sp(t): return np.array([L*t*(1-.12*droop*t), 0, L*(.32*t-.62*droop*t*t)])
    for i in range(N):
        t=.08+.92*i/N; p=sp(t); tn=sp(t+.01)-sp(t); tn/=np.linalg.norm(tn)
        ll=L*.34*math.sin(math.pi*(.12+.86*t))**.8
        for sd in (-1,1):
            d=np.array([.55,sd*1.,-.38-.25*rs.rand()]); d/=np.linalg.norm(d); b=len(v)
            for q,wv in ((0,.6),(.35,1),(.7,.7),(1,.05)):
                c=p+d*ll*q+np.array([0,0,-.25*ll*q*q]); w=tn*.034*L/3.4*wv*1.5; v+= [tuple(c-w),tuple(c+w)]
            for q in range(3): f.append((b+q*2,b+q*2+1,b+q*2+3,b+q*2+2))
    b=len(v)
    for i in range(20):
        p=sp(i/19); w=.035*(1-i/22)*L/3.4; v+=[tuple(p+[0,-w,0]),tuple(p+[0,w,0]),tuple(p+[0,0,w*1.5])]
    for i in range(19):
        for e in range(3): f.append((b+i*3+e,b+i*3+(e+1)%3,b+i*3+3+(e+1)%3,b+i*3+3+e))
    return place(obj('frond',v,f,[mt or LEAF]),o,rot,s)
def cyc(col):
    m=mat('bg',col,.75); v=[];f=[]
    prof=[(-14,0),(3,0)]+[(3+3*math.sin(a*math.pi/20),3-3*math.cos(a*math.pi/20)) for a in range(1,11)]+[(6,24)]
    for y,z in prof: v+=[(-30,y,z),(30,y,z)]
    for i in range(len(prof)-1): f.append((i*2,i*2+1,i*2+3,i*2+2))
    return obj('cyc',v,f,[m])
def area(loc,tgt,size,pw,col='#ffffff'):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=pw; l.color=lin(col)[:3]; o=bpy.data.objects.new('a',l); C.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def cam(loc,tgt,lens=60,dof=None):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); C.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.camera=o
    if dof: c.dof.use_dof=True; c.dof.focus_distance=(Vector(tgt)-Vector(loc)).length; c.dof.aperture_fstop=dof
def world(col,st):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True
    b=next((x for x in w.node_tree.nodes if x.type=='BACKGROUND'),None)
    if b is None:
        b=w.node_tree.nodes.new('ShaderNodeBackground'); o=w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0],o.inputs[0])
    b.inputs[0].default_value=lin(col); b.inputs[1].default_value=st; return w
def studio(col):
    cyc(col); world('#ffffff',.55)
    area((-5,-5,8),(0,0,.6),2.2,900,'#fff3dc'); area((6,-3,4),(0,0,.6),5,220); area((0,5,7),(0,0,1),3,300)
    cam((0,-9.2,5.0),(0,0,CZ),CL)
def ground(o,extra=0):
    bpy.context.view_layer.update(); z=min((o.matrix_world@v.co).z for v in o.data.vertices); o.location.z-=z-extra
CZ,CL={'cocadas':(.5,72),'coco_melado':(.75,72),'coco_entero':(.95,72),'agua':(1.3,60)}.get(W,(.95,66))
def coco_entero():
    studio('#ffc42e'); a=whole((-.75,.35,1.1),(-62,14,20),1.12,1); ground(a)
    h=half((1.15,-.55,.8),(48,-8,-14),.98,4); ground(h)
    leaf((-.2,1.0,.05),(0,-8,35),1.0); leaf((-.6,1.1,.05),(0,-8,140),.95)
def coco_rallado():
    studio('#19b7a8'); h=half((0,0,1.1),(0,0,0),1.25,6); ground(h); z=h.location.z
    dome(1.12,.8,WHITE,1.8,z+.02); shreds('s',6500,mound(1.15,.85,1.8,z+.03,.045),[WHITE,FLESH],(.14,.36),.017,.006,1)
    shreds('s2',420,lambda rs:((lambda r,a:((r*math.cos(a),r*math.sin(a),.03+.03*rs.rand()),(0,0,1)))(1.25+1.0*rs.rand()**1.6,rs.rand()*6.28)),[WHITE,FLESH],(.14,.34),.017,.006,2)
    b=half((1.85,1.1,.6),(62,0,28),.75,3); ground(b)
def cocadas():
    studio('#ff7f6b')
    lathe('plato',[(1e-4,.04),(1.3,.04),(1.75,.13),(1.98,.2),(2.0,.18),(1.75,.07),(1.2,0),(1e-4,0)],[CER],n=128)
    def one(x,y,z,s,seed,m1,m2):
        rs=np.random.RandomState(seed)
        g=dome(.72*s,.52*s,m1,3.2,z); g.location=(x,y,0)
        def fn(r0):
            r=.76*s*math.sqrt(r0.rand()); a=r0.rand()*6.28; q=r/(.76*s); zz=z+.53*s*(1-q**3.4)+r0.normal()*.03*s
            if q>.9: zz=z+r0.rand()*.36*s
            return (x+r*math.cos(a),y+r*math.sin(a),zz),((q**2)*1.6*math.cos(a),(q**2)*1.6*math.sin(a),1)
        shreds('c',1500,fn,m2,(.13*s,.32*s),.02*s,.009*s,seed)
    A=[TOAST,TOAST2,TOAST]; B=[WHITE,FLESH,TOAST]
    one(-.86,-.25,.06,1,1,TOAST2,A); one(.86,-.3,.06,1,2,WHITE,B); one(0,.85,.06,1,3,TOAST2,A); one(.02,.05,.58,1,4,TOAST2,[TOAST,TOAST2,TOAST2])
def coco_melado():
    studio('#ffd9a0')
    lathe('bowl',[(1e-4,0),(.6,0),(.7,.05),(1.15,.45),(1.42,1.0),(1.45,1.12),(1.4,1.14),(1.34,1.05),(1.08,.5),(.6,.14),(1e-4,.12)],[CER],n=128)
    lathe('sy',[(1e-4,.93),(1.0,.93),(1.31,.95)],[SYR],n=96); dome(1.05,.55,SYR,2,.9)
    shreds('m',2300,mound(1.0,.62,2,.94,.05),[CARA,CARA2,CARA2],(.25,.6),.032,.014,3,.8)
    # cubos de panela
    for i,(x,y,r,s) in enumerate(((2.05,-.35,20,.36),(1.95,.55,-15,.42),(-2.1,.35,35,.4))):
        PAN=mat('pan%d'%i,'#8f4a14',.6,.5,10,col2='#b9691f')
        bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.data.materials.append(PAN); m=o.modifiers.new('b','BEVEL'); m.width=.09; m.segments=4; place(o,(x,y,s*.5),(0,0,r),(s*1.5,s*1.1,s))
def agua():
    studio('#8fdc5a')
    H=2.5; lathe('vaso',[(1e-4,0),(.62,0),(.68,.05),(.86,H),(.84,H+.03),(.81,H),(.64,.18),(1e-4,.16)],[GLASS],n=128).location=(-.35,-.1,0)
    lathe('agua',[(1e-4,.165),(.66,.19),(.83,2.05),(.83,2.08),(1e-4,2.08)],[WATER],n=96).location=(-.35,-.1,0)
    rs=random.Random(4)
    for x,y,z in ((-.62,-.2,1.95),(-.1,-.25,1.98),(-.35,.2,2.0),(-.45,-.15,1.5),(-.12,.1,1.45)):
        bpy.ops.mesh.primitive_cube_add(size=.44); o=bpy.context.object; o.data.materials.append(ICE); m=o.modifiers.new('b','BEVEL'); m.width=.07; m.segments=4; place(o,(x,y,z),(rs.uniform(-30,30),rs.uniform(-30,30),rs.uniform(0,90)))
    ST=mat('st','#ff5a4a',.35); bpy.ops.mesh.primitive_cylinder_add(radius=.07,depth=3.3); o=bpy.context.object; o.data.materials.append(ST); place(o,(-.08,.05,1.95),(4,17,0))
    h=half((1.35,.15,.8),(38,-10,-24),.95,8); ground(h); leaf((.6,1.4,.03),(0,-10,150),.9); leaf((.8,1.4,.03),(0,-10,30),.85)
def hero():
    # playa: arena, laguna, palmas y cocos
    w=world('#bfeaf5',1.0); nt=w.node_tree; bg=next(x for x in nt.nodes if x.type=='BACKGROUND')
    tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(sx.outputs[2],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0])
    e=r.color_ramp.elements; e[0].position=.0; e[0].color=lin('#d6f6ef'); e[1].position=.45; e[1].color=lin('#1fa3cf'); x=e.new(.12); x.color=lin('#7fdcec')
    n=170; xs=np.linspace(-26,26,n); ys=np.linspace(-9,11,n); v=[];f=[]
    for y in ys:
        for x in xs:
            z=-.11*max(0,y-1.2+.7*math.sin(x*.35))**1.1+.05*math.sin(x*1.3+y)+.04*math.sin(y*2.1-x*.6); v.append((x,y,z))
    for i in range(n-1):
        for j in range(n-1): f.append((i*n+j,i*n+j+1,i*n+n+j+1,i*n+n+j))
    obj('arena',v,f,[mat('arena','#f7e2b4',.95,.5,30,col2='#eccf95')])
    SEA=mat('mar','#12c6bd',.06,.35,1.6,(.6,1.6,1),col2='#0a9fae',coat=.3)
    obj('mar',[(-300,-20,-.16),(300,-20,-.16),(300,900,-.16),(-300,900,-.16)],[(0,1,2,3)],[SEA])
    TR=mat('tr','#8a6a48',.9,.8,3,(1,1,6),col2='#b8956a')
    def palm(x,y,h,lean,seed,s=1):
        rs=np.random.RandomState(seed); v=[];f=[];N=60;K=16; top=None
        for i in range(N+1):
            t=i/N; c=np.array([x+lean*t*t,y,h*t-.2]); r=(.24-.1*t+.09*math.exp(-t*14))*(1+.05*((i%3)==0))*s; top=c
            for k in range(K): a=6.2832*k/K; v.append((c[0]+r*math.cos(a),c[1]+r*math.sin(a),c[2]))
        for i in range(N):
            for k in range(K): f.append((i*K+k,i*K+(k+1)%K,(i+1)*K+(k+1)%K,(i+1)*K+k))
        obj('tronco',v,f,[TR])
        for k in range(15): frond(tuple(top),(0,-rs.uniform(-12,34),k*24+rs.uniform(-8,8)),s*rs.uniform(.85,1.1),3.6,seed*50+k,droop=rs.uniform(.8,1.3))
        for k in range(5):
            a=k*1.256; whole((top[0]+.34*math.cos(a)*s,top[1]+.34*math.sin(a)*s,top[2]-.3*s),(rs.uniform(0,90),0,k*70),.24*s,seed+k)
    palm(-4.6,6,7.2,1.9,1); palm(4.9,7.5,8.2,-1.7,2,1.05); palm(7.6,11,7.6,.9,3); palm(-8.2,12,8,-.8,4)
    a=whole((-1.25,-.9,1),(-62,14,28),.95,1); ground(a,-.06)
    h=half((.85,-1.6,.8),(50,-8,-10),.92,4); ground(h,-.05)
    b=whole((2.55,-.2,1),(20,60,10),.8,9); ground(b,-.06); c=half((-2.75,-1.75,.5),(40,10,20),.6,12); ground(c,-.04)
    sun=bpy.data.lights.new('s','SUN'); sun.energy=4.2; sun.angle=.03; sun.color=lin('#ffedc8')[:3]; o=bpy.data.objects.new('s',sun); C.objects.link(o); o.rotation_euler=(math.radians(48),math.radians(12),math.radians(-38))
    cam((0,-13.5,2.2),(0,2,3.0),32)
R=S.render; S.render.engine='CYCLES'; cy=S.cycles; cy.device='CPU'; cy.samples=SMP; cy.use_denoising=True; cy.max_bounces=32; cy.transmission_bounces=32; S.view_settings.exposure=(-.1 if W.startswith('hero') else -.42)
try: cy.denoiser='OPENIMAGEDENOISE'
except Exception as ex: print(ex)
R.resolution_x=RES; R.resolution_y=RES; R.image_settings.file_format='PNG'; S.view_settings.view_transform='Standard'
if W.startswith('hero'):
    R.resolution_x,R.resolution_y=(RES,int(RES*1.25)) if W=='hero_m' else (RES,int(RES*.5)); hero()
    if W=='hero_m': S.camera.data.lens=30; S.camera.data.sensor_fit='HORIZONTAL'; S.camera.data.lens=48
else: globals()[W.replace('-','_')]()
R.filepath=f'/home/claude/render/out/{W}.png'; bpy.ops.render.render(write_still=True)
