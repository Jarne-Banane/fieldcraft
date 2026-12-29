"""Fieldcraft interior plates • Blender 4.3 with Cycles, dimensions in feet.
Prepare the mesh streams with node prepare.mjs. Render e.g.
WIDTH=1260 SAMPLES=15 blender -t 5 -b -P render.py -- outpost porch ocotillo lantern
"""
import bpy,os,sys,math,random,json,glob
from mathutils import Vector as V
from math import pi,radians,sin,cos,atan2
U=random.uniform
C=random.choice
r=random.random
Z=V((0,0,1))
def rgb(s):
    return [((int(s[k:k+2],16)/255+0.055)/1.055)**2.4 for k in (1,3,5)]+[1.]
def mult(col,k):
    return [c*k for c in col[:3]]+[1]
def mtl(m,color,axis):
    mat=bpy.data.materials.new(m)
    mat.use_nodes=True
    new=mat.node_tree.nodes.new
    wire=mat.node_tree.links.new
    sh=mat.node_tree.nodes.get('Principled BSDF')
    c=rgb(color)
    val=lambda key,v: setattr(sh.inputs[key],'default_value',v)
    val('Base Color',c)
    val('Roughness',.52)
    if m=='sand':val('Specular IOR Level',.023);val('Roughness',.92)
    if m=='glass':
        val('Metallic',.38);val('Alpha',.106)
        val('Roughness',.054);val('Base Color',rgb('#8fadb5'))
    if m=='light':
        val('Emission Color',rgb('#ffaa53'));val('Emission Strength',10)
    if m in ('copper','steel','roof','zinc','brass'):
        val('Metallic',.75);val('Roughness',.3)
    if m in ('linen','sage','clay','leather'):val('Sheen Weight',.31)
    if m in ('oak','pine','cedar','walnut','char','rust','sand','stone','clay','linen','sage','plaster'):
        wood=axis is not None
        v=new('ShaderNodeTexCoord')
        scale=new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
        k=[11,11,11]
        if wood:k[axis]=.45
        else:k=[.55]*3 if m=='sand' else [18.]*3
        scale.inputs[1].default_value=k
        wire(v.outputs['Object'],scale.inputs[0])
        a=new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=1.4
        wire(scale.outputs[0],a.inputs['Vector'])
        a.inputs['Roughness'].default_value=.65
        a.inputs['Detail'].default_value=4.5
        if wood:a.inputs['Distortion'].default_value=.24
        ramp=new('ShaderNodeValToRGB');wire(a.outputs[0],ramp.inputs[0])
        ampl=.48 if wood else (.55 if m in ('rust','sand') else .16)
        for idx,e in enumerate(ramp.color_ramp.elements):
            e.position=.26+.48*idx;e.color=mult(c,1+ampl*(idx*2-1))
        wire(ramp.outputs[0],sh.inputs['Base Color'])
        b=new('ShaderNodeBump');b.inputs['Strength'].default_value=.33 if m=='sand' else .19
        b.inputs['Distance'].default_value=.26 if m=='sand' else .014
        wire(a.outputs[0],b.inputs['Height']);wire(b.outputs[0],sh.inputs['Normal'])
    return mat
class Mesh:
    def __init__(self):self.v=[];self.f=[];self.mi=[];self.materials={}
    def add(self,p,f,m,axis=None):
        n=len(self.v);self.v.extend(p);self.f.extend([tuple(i+n for i in q) for q in f])
        self.mi.extend([self.materials.setdefault((m,axis),len(self.materials))]*len(f))
    def link(self,key,bevel=0):
        obmesh=bpy.data.meshes.new(key);obmesh.from_pydata(self.v,[],self.f);obmesh.update()
        ob=bpy.data.objects.new(key,obmesh);sc.collection.objects.link(ob)
        for m,axis in self.materials:obmesh.materials.append(mtl(m,colors.get(m,m),axis))
        if key=="Ridge":obmesh.polygons.foreach_set("use_smooth",[True]*len(self.f))
        obmesh.polygons.foreach_set('material_index',self.mi)
        if bevel>0:
            b=ob.modifiers.new('Bevel','BEVEL');b.width=bevel;b.segments=3;b.harden_normals=True
            b.use_clamp_overlap=False;b.limit_method='ANGLE'
        return ob
def light(kind,at,power,clr='#ffddbb',size=.5,aim=(0,0,0)):
    la=bpy.data.lights.new(kind,kind);la.energy=power;la.color=rgb(clr)[:3]
    if kind=='SUN':la.angle=size
    elif kind=='AREA':la.shape='DISK';la.size=size
    else:la.shadow_soft_size=size
    ob=bpy.data.objects.new(kind,la);sc.collection.objects.link(ob)
    ob.location=V(at);ob.rotation_euler=(ob.location-V(aim)).to_track_quat('Z','Y').to_euler()
def sky(dusk):
    w=bpy.data.worlds.new('Air');sc.world=w;w.use_nodes=True
    w.cycles.sampling_method="MANUAL";w.cycles.sample_map_resolution=128
    new=w.node_tree.nodes.new;wire=w.node_tree.links.new
    bg=w.node_tree.nodes.get('Background')
    v=new('ShaderNodeTexCoord');sp=new('ShaderNodeSeparateXYZ')
    wire(v.outputs['Normal'],sp.inputs[0])
    mul=new('ShaderNodeMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=-2.2
    wire(sp.outputs[2],mul.inputs[0])
    ramp=new('ShaderNodeValToRGB');wire(mul.outputs[0],ramp.inputs[0])
    els=ramp.color_ramp.elements
    els[0].color=(2.1,.84,.43,1) if dusk else (3.2,2.7,1.86,1)
    els[1].color=(.012,.035,.084,1) if dusk else (.13,.35,.69,1)
    els.new(.36).color=(.56,.31,.32,1) if dusk else (.84,1.27,1.62,1)
    wire(ramp.outputs[0],bg.inputs['Color']);bg.inputs[1].default_value=.57 if dusk else .98
    for n,d in enumerate([96,145,227,358]):
        mesh=Mesh()
        phases=[U(0,2*pi) for i in range(9)]
        freq=C([2,3,4,5])
        M=1600
        nr=17
        for i in range(M+1):
            a=i*2*pi/M
            h=.034*n+.048+sum((.026*(.63**k))*sin(a*freq*(2**k)+phases[k]) for k in range(8))+.018*cos(a*25+phases[3])
            loc=V((cos(a),sin(a),0))
            for j in range(nr):
                t=j/(nr-1)
                e=t**1.3
                det=sum((.011*(.65**k))*sin(a*19*(2**k)+phases[k]+(t-.5)*2.1*(1.53**k)) for k in range(6))
                e2=(.057*sin(t*12+phases[5])+t)*.24
                b=loc*(d*(.71+e2+det)) + Z*(h*d*e - (1.-t)*7)
                mesh.v.append(b)
                u=len(mesh.v)-1
                if i and j:mesh.f.append((u,u-nr,u-nr-1,u-1))
        ob=mesh.link('Ridge')
        mat=bpy.data.materials.new('Atmosphere');mat.use_nodes=True
        sh=mat.node_tree.nodes.get('Principled BSDF')
        sh.inputs['Base Color'].default_value=mult(rgb('#7e5f4d' if dusk else '#a47559'),(.36 if dusk else .29)*(1-.29*n))
        sh.inputs['Roughness'].default_value=.97;sh.inputs['Specular IOR Level'].default_value=.01
        sh.inputs['Emission Strength'].default_value=1
        mat.cycles.emission_sampling='NONE'
        sh.inputs['Emission Color'].default_value=rgb((['#403741','#6d505c','#a07172','#da9987'] if dusk else ['#604c44','#857068','#b2a093','#dbbdab'])[n])
        ob.data.materials.append(mat);ob.visible_shadow=False
def garden(density=1):
    g=Mesh()
    def leaf(x,y,s):
        b=V((x,y,-.01))
        for i in range(46):
            a=i*2.40+U(-.12,.12);z=(i+1)/48
            v=V((cos(a),sin(a),0));cross=V((-sin(a),cos(a),0))
            tip=b+s*(v*(1-z**2)*U(.65,1.13)+Z*(.42+z*U(.79,1.19)))
            w=s*U(.054,.112)
            p=[b]
            for f in (.28,.55,.82):
                mid=b.lerp(tip,f)+Z*(s*.27*sin(pi*f))
                p.extend([mid-cross*w,mid-Z*w*.54,mid+cross*w])
            p.append(tip)
            g.add(p,[(0,1,2),(0,2,3),(1,4,5,2),(2,5,6,3),(4,7,8,5),(5,8,9,6),(7,10,8),(8,10,9)],C(['#83947d','#617966','#819684','#637665','#4a6459','#87926b']))
    def grass(x,y,s):
        b=V((x,y,-.05))
        for i in range(45):
            a=r()*pi*2
            v=V((cos(a),sin(a),0));u=V((-sin(a),cos(a),0))*s*.018
            base=b+v*U(0,.22)*s
            tip=base+(v*U(.05,.89)+Z*U(.4,.9))*s
            mid=base.lerp(tip,.63)+Z*(.18*s)
            g.add([base-u,base+u,mid-u,mid+u,tip],[(0,1,3,2),(2,3,4)],C(['#bb8d4e','#d3b771','#af995a','#9a8546','#edd1a3']))
    def stone(x,y,w):
        poly=[(x+cos(a)*w*(.69+r()*.4),y+sin(a)*w*.7,w*r()*.22-.05) for a in [j*pi/3 for j in range(6)]]
        poly+=[(x+.19*w,y,w*(.25+.49*r()))];g.add(poly,[(i,(i+1)%6,6) for i in range(6)],C(['#88725f','#a08063','#b99873','#724f36','#b29878']))
    g.add([(-130,-130,-.02),(130,-130,-.02),(130,130,-.02),(-130,130,-.02)],[(0,1,2,3)],'sand')
    for _ in range(int(410*density)):
        a=U(0,pi*2);d=U(14,83)
        x=d*cos(a);y=d*sin(a)
        if abs(x)<4 and y<0:continue
        if r()<.14:leaf(x,y,U(1.1,2.5))
        for _ in range(3):grass(x+U(-2,2),y+U(-2,2),U(.8,2.3))
        for _ in range(24):stone(x+U(-3,3),y+U(-3,3),.12+r()**4*.55)
    for x,y,s in [(-8,-16,1.49),(7.9,-18.6,1.66),(-16,-6,2.2),(16,-14,2.34),(-4.6,-19,1.26)]:
        leaf(x,y,s)
        for _ in range(10):grass(x+U(-3,3),y+U(-2,2),U(.4,1.5))
    for _ in range(1400):stone(U(-22,22),U(-30,-10),U(.1,.27))
    g.link('Chihuahuan desert')
shots={
'outpost':('chihuahuan',(11.12,-4.96,5.65),(.63,4.2,5.43),22),
'inside':('chihuahuan',(2.49,-2.55,6.19),(2.49,1,6.19),21),
'porch':('chihuahuan',(11.21,-6.81,5.74),(1.42,-11.5,4.44),22),
'ocotillo':('ocotillo',(19,-48,5.68),(0,-1,5.68),35),
'lantern':('two-tier',(-22,-48,4.99),(0,-1,4.99),35),
'loft':('two-tier',(3.51,-3.39,13.7),(-1.23,.57,11.77),18),
'spiral':('fibonacci',(-3,-8.51,3.96),(1.38,.48,8.77),13.65),
'stair':('ocotillo',(-3.6,-5.03,4.52),(.1,.65,8.13),16),
}
def render(name):
    global sc,colors
    slug,eye,aim,lens=shots[name]
    data=json.load(open(glob.glob(slug+'*.json')[0]))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(175)
    sc=bpy.context.scene;sc.render.engine='CYCLES'
    sc.cycles.samples=int(os.getenv('SAMPLES',20))
    sc.cycles.use_denoising=False;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=3
    sc.cycles.glossy_bounces=2;sc.cycles.transparent_max_bounces=12
    sc.cycles.sample_clamp_indirect=4
    sc.render.resolution_x=int(os.getenv('WIDTH',1344));sc.render.resolution_y=int(sc.render.resolution_x*2/3)
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG';sc.render.image_settings.quality=92;sc.render.image_settings.color_mode='RGB'
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
    colors=dict(data['palette'],sand='#a9865c')
    shell=Mesh();soft=Mesh();thin=Mesh()
    for m,l,p,f in data['surfaces']:
        axis=None;sz=[max(v)-min(v) for v in zip(*p)]
        if m in ('oak','pine','cedar','walnut','char'):axis=sz.index(max(sz))
        if m in ('linen','sage','clay','leather') and min(sz)>.13 and max(sz)>1.1 and m not in ('clay',):target=soft
        elif min(sz)<.036 or len(f)<3:target=thin
        else:target=shell
        target.add(p,f,m,axis)
    shell.link('Shell',.015);thin.link('Details');soft.link('Cushions',.065)
    ext=name in ('ocotillo','lantern')
    dusk=name in ('lantern',)
    sky(dusk);garden(1.3 if ext or name in ('loft','porch') else .46)
    sc.view_settings.exposure=.29 if ext else .84
    if name in ('outpost','inside'):
        light('SUN',(2,-1,.61),9,'#ffcf93',.042)
        light('AREA',(1,-2,9),184,'#ffcc92',5,(1,2,3))
    elif name=='porch':
        sc.view_settings.exposure=.24
        light('SUN',(-.64,-1,.38),7,'#ffba75',.038)
    elif name=='ocotillo':
        light('SUN',(-1,-.44,.42),8,'#ffbb74',.033)
        light('POINT',(1,-1,6),305,'#ffb75f',2)
    elif dusk:
        sc.view_settings.exposure=.68
        light('SUN',(-1,-.55,.21),1.57,'#ff9e59',.042)
        light('POINT',(-1,2,13.5),690,'#ffa94c',2)
        light('POINT',(-1,-6,6),753,'#ffb75d',2)
        light('POINT',(-2,4,4),389,'#ffb159',2)
        light('POINT',(-1,-11.94,7.7),146,'#ffb770',.66)
    else:
        light('SUN',(1,-.9,.78),8,'#ffca92',.036)
        if name=='spiral':light('AREA',(0,0,5.9),558,'#ffbc79',5,(0,1,13))
        if name=='stair':light('AREA',(-3,-4,6),146,'#ffd6a9',5,(0,0,8))
    cam=bpy.data.cameras.new('Camera');ob=bpy.data.objects.new('Camera',cam)
    sc.collection.objects.link(ob);sc.camera=ob;ob.location=V(eye)
    cam.lens=lens;cam.clip_start=.02;cam.clip_end=1000
    ob.rotation_euler=(V(eye)-V(aim)).to_track_quat('Z','Y').to_euler()
    if ext:cam.shift_y=.102
    if name=='outpost':cam.shift_y=-.084
    if name=='inside':
        cam.type='PANO';cam.panorama_type='EQUIRECTANGULAR'
        sc.render.resolution_y=int(sc.render.resolution_x/2)
        sc.view_settings.exposure=1.06
    sc.render.filepath=os.path.abspath(os.getenv('OUT','preview')+'/'+name+'.png');bpy.ops.render.render(write_still=True)
for name in sys.argv[sys.argv.index('--')+1:]:render(name)
