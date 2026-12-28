"""Render the model library in Blender 4.3, from the same faces shown in the browser.
blender -t 6 -b -P scripts/atelier-render.py -- /tmp/meshes/*.json
"""
import bpy, sys, json, os, math, random, mathutils
from math import radians,cos,sin,pi
from mathutils import Vector
def lin(s):
    return [((int(s[k:k+2],16)/255+0.055)/1.055)**2.4 for k in (1,3,5)]+[1.]
def make(m,col):
    mat=bpy.data.materials.new(m)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    wire=mat.node_tree.links.new
    shader=nodes.get("Principled BSDF")
    c=lin(col)
    val=lambda name,v: setattr(shader.inputs[name],'default_value',v)
    val('Base Color',c);val('Roughness',.62)
    if m in ('steel','zinc','roof','solar','copper','brass'):
        val('Metallic',.58);val('Roughness',.36)
    if m in ('glass','water'):
        val('Roughness',.12);val('Metallic',.2);val('Alpha',.68)
    if m=='light':
        val('Emission Color',c);val('Emission Strength',3.0)
    wood=m in ('cedar','oak','walnut','pine','char')
    if wood or m in ('adobe','plaster','stone','sand','clay','concrete','rust'):
        tex=nodes.new('ShaderNodeTexCoord')
        vec=nodes.new('ShaderNodeVectorMath');vec.operation='MULTIPLY'
        vec.inputs[1].default_value=(2,10,15) if wood else ((.32,.32,.32) if m=='sand' else (3,3,3))
        wire(tex.outputs['Object'],vec.inputs[0])
        nn=nodes.new('ShaderNodeTexNoise');nn.inputs['Scale'].default_value=2.6
        nn.inputs['Detail'].default_value=4.2;nn.inputs['Roughness'].default_value=.61
        wire(vec.outputs[0],nn.inputs['Vector'])
        ramp=nodes.new('ShaderNodeValToRGB')
        amt=.42 if wood or m=='rust' else .13 if m=='sand' else .22
        for j in (0,1):
            e=ramp.color_ramp.elements[j];e.position=.23+.54*j
            e.color=[x*(1+(2*j-1)*amt) for x in c[:3]]+[1]
        wire(nn.outputs[0],ramp.inputs[0]);wire(ramp.outputs[0],shader.inputs['Base Color'])
    return mat
def render(file,mode):
    slug=os.path.basename(file).split('.')[0]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(87);r=random.random
    data=json.load(open(file))
    sc=bpy.context.scene
    sc.render.engine="CYCLES"
    sc.cycles.samples=int(os.getenv('SAMPLES',14));sc.cycles.use_denoising=False
    sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=2;sc.cycles.transparent_max_bounces=8
    sc.cycles.sample_clamp_indirect=2.0
    sc.render.resolution_x=int(os.getenv('WIDTH',1024));sc.render.resolution_y=int(sc.render.resolution_x*.72)
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='WEBP';sc.render.image_settings.quality=87;sc.render.image_settings.color_mode='RGB'
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=.33
    def light(name,kr,energy,size,col,at):
        la=bpy.data.lights.new(name,kr);la.energy=energy;la.color=col
        if kr=='SUN':la.angle=size
        else:la.shape='DISK';la.size=size
        ob=bpy.data.objects.new(name,la);sc.collection.objects.link(ob)
        ob.location=Vector(at);ob.rotation_euler=ob.location.to_track_quat('Z','Y').to_euler()
    world=bpy.data.worlds.new('Sky');sc.world=world;world.use_nodes=True
    bg=world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.69,.8,1,1);bg.inputs[1].default_value=1.07
    az,el=radians(data['camera'].get('az',30)),radians(data['camera'].get('el',21))
    if mode=='plan':az,el=0,radians(89.995)
    if mode=='open':az,el=az+.18,radians(52)
    fwd=Vector((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
    right=Vector((cos(az),sin(az),0));up=fwd.cross(right)
    sun=az-radians(48)
    light('West','SUN',4.1,.087,(1,.81,.60),[sin(sun),-cos(sun),.9])
    light('Bounce','AREA',2900,35,(1,.93,.87),[26,2,34])
    vs=[];fs=[];ms=[];mats={}
    def mesh(v,f,m):
        start=len(vs);vs.extend(v)
        fs.extend([tuple(k+start for k in face) for face in f])
        if m not in mats:mats[m]=len(mats)
        ms.extend([mats[m]]*len(f))
    for m,l,p,f in data['surfaces']:
        if (mode=='plan' and l in ('roof','upper')) or (mode=='open' and l=='roof'):continue
        mesh(p,f,m)
    verts=[Vector(v) for v in vs]
    def bounds(d):
        s=[d.dot(v) for v in verts]
        return min(s),max(s)
    l,h=bounds(right);b,t=bounds(up);a,d=bounds(fwd)
    mid=right*((l+h)/2)+up*((b+t)/2)+fwd*((a+d)/2)
    camdat=bpy.data.cameras.new('Study');camdat.type='ORTHO'
    camdat.ortho_scale=max((h-l)/.81,(t-b)/(.72*.80))
    cam=bpy.data.objects.new('Study',camdat);sc.collection.objects.link(cam)
    cam.location=mid+fwd*110
    cam.rotation_euler=fwd.to_track_quat('Z','Y').to_euler();sc.camera=cam
    mesh([(-200,-200,-.015),(200,-200,-.015),(200,200,-.015),(-200,200,-.015)],[(0,1,2,3)],'sand')
    # Desert species are small enough to read the eave and the entry stair.
    def garden(x,y,s):
        for idx in range(32):
            a=idx*2.399+r()*.15;z=(idx+1)/33;w=.099*s*(.65+r()*.43)
            v=Vector((cos(a),sin(a),0));side=Vector((-sin(a),cos(a),0))*w
            base=Vector((x,y,0))
            tip=base+v*s*(1.0-z**1.5)*(.7+r()*.5)+Vector((0,0,(.4+z*.85+r()*.2)*s))
            mid=base.lerp(tip,.51)+Vector((0,0,.12*s));crest=mid+Vector((0,0,w*.42))
            mesh([base+v*.05*s,mid+side,tip,mid-side,crest],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],random.choice(['#698071','#8a9a82','#485d55','#8b9569']))
    def grass(x,y,s):
        for i in range(96):
            a=r()*pi*2;w=s*.017;v=Vector((cos(a),sin(a),0));side=Vector((-sin(a),cos(a),0))*w
            base=Vector((x,y,0))+v*s*r()*.18
            tip=base+v*s*r()*.72+Vector((0,0,s*(.45+r()*.59)))
            mesh([base+side,base-side,tip],[(0,1,2)],random.choice(['#dbb471','#b19160','#858355','#c8b175']))
    def stone(x,y,w):
        poly=[(x+cos(a)*w*(.7+r()*.4),y+sin(a)*w*.83,w*r()*.23-.02) for a in [j*pi/3 for j in range(6)]]
        poly+=[(x,y,w*(.28+.5*r()))];mesh(poly,[(i,(i+1)%6,6) for i in range(6)],random.choice(['#a49782','#c6b097','#a7957d','#d7c5ac']))
    mn,mx=data['min'],data['max'];k=min(1.28,camdat.ortho_scale/36)
    if mode=='main':
        for x,y in [(mn[0]-k*1.2,mn[1]*.65),(mx[0]+1.15*k,mn[1]*.38),(mn[0]*.81,mn[1]-1.4*k),(mx[0]*.68,mn[1]-k*.4),(mx[0]+1.1*k,mx[1]*.62),(mn[0]-.6*k,mx[1]*.35)]:
            garden(x,y,k*(.93+r()*.93))
            for i in range(6):grass(x+(r()-.5)*4*k,y+(r()-.5)*4*k,k*(.4+.76*r()))
            for i in range(78):stone(x+(r()-.5)*6*k,y+(r()-.5)*4*k,(r()**4*.33+.032)*k)
    obmesh=bpy.data.meshes.new('Building')
    obmesh.from_pydata(vs,[],fs);obmesh.update()
    ob=bpy.data.objects.new('Building',obmesh);sc.collection.objects.link(ob)
    colors=dict(data['palette'],sand='#dbcdb7')
    for mat in mats:obmesh.materials.append(make(mat,colors.get(mat,mat)))
    obmesh.polygons.foreach_set('material_index',ms)
    out=os.getenv('OUT','site/public/atelier/renders')+'/'+slug+('' if mode=='main' else '-'+mode)+'.webp'
    sc.render.filepath=os.path.abspath(out);bpy.ops.render.render(write_still=True)
for file in sys.argv[sys.argv.index('--')+1:]:
    for mode in os.environ.get('MODES','main').split(','):render(file,mode)
