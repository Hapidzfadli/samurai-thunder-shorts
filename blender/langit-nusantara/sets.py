"""Build editable environments in Blender 4.5; output metres in Three.js coordinates."""
import bpy,bmesh,random,sys
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi,exp,sqrt,tau
root=Path(__file__).resolve().parents[2]
out=root/'public/langit/sets'
library=root/'exports/langit-sets'
for d in (out,library): d.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
R=random.Random(2047)
rand=R.uniform
pick=R.choice
cache={}
batches={}
def material(key):
    if key in cache:return cache[key]
    color,tex,lit,metal,rough=key
    m=bpy.data.materials.new(('Light.' if lit else '')+color+'_'+tex)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    p=nodes.get('Principled BSDF')
    rgb=[(int(color[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
    for k,v in [('Base Color',rgb),('Roughness',rough),('Metallic',metal),('Emission Color',rgb),('Emission Strength',lit)]:p.inputs[k].default_value=v
    if tex:
        def image(k):
            node=nodes.new('ShaderNodeTexImage')
            node.image=bpy.data.images.load(str(root/'public/textures/pbr'/tex/(k+'.jpg')),check_existing=True)
            if k!='albedo':node.image.colorspace_settings.name='Non-Color'
            return node
        mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        mix.inputs[2].default_value=rgb
        link(image('albedo').outputs[0],mix.inputs[1]);link(mix.outputs[0],p.inputs['Base Color'])
        bump=nodes.new('ShaderNodeNormalMap');bump.inputs[0].default_value=.54
        link(image('normal').outputs[0],bump.inputs[1]);link(bump.outputs[0],p.inputs['Normal'])
    cache[key]=m
    return m
def paint(c,tex='',lit=0,metal=0,rough=.72):return (c,tex,lit,metal,rough)
def light(c,s=1.8):return paint(c,lit=s)
def mesh(v,f,m):
    if type(m)==str:m=paint(m)
    V,F=batches.setdefault(m,([],[]))
    a=len(V);V.extend((x,-z,y) for x,y,z in v)
    F.extend(tuple(a+i for i in face) for face in f)
def rows(rr,m):
    n=len(rr[0]);fs=[tuple(range(n)),tuple(range((len(rr)-1)*n,len(rr)*n))]
    for i in range(len(rr)-1):
        for j in range(n):
            k=i*n+j;l=i*n+(j+1)%n;fs.append((k,l,l+n,k+n))
    mesh(sum(rr,[]),fs,m)
def box(x,y,z,w,h,d,m,a=0,b=0):
    w/=2;h/=2;d/=2;b=min(w*.95,d*.95,b)
    pts=[(-w+b,-d),(w-b,-d),(w,-d+b),(w,d-b),(w-b,d),(-w+b,d),(-w,d-b),(-w,-d+b)] if b else [(-w,-d),(w,-d),(w,d),(-w,d)]
    rows([[(x+X*cos(a)-Z*sin(a),y+Y,z+X*sin(a)+Z*cos(a)) for X,Z in pts] for Y in (-h,h)],m)
def rod(A,B,r,m,n=6,q=None):
    a,b=Vector(A),Vector(B);v=(b-a).normalized()
    x=v.orthogonal().normalized();y=v.cross(x)
    rows([[p+(x*cos(tau*i/n)+y*sin(tau*i/n))*rad for i in range(n)] for p,rad in [(a,r),(b,q or r)]],m)
def ring(x,y,z,r,th,m,n=48,part=1,off=0):
    def pt(a):return (x+cos(a)*r,y+sin(a)*r,z)
    for k in range(n):rod(pt(off+part*tau*k/n),pt(off+part*tau*(k+1)/n),th,m,5)
def lump(x,y,z,w,h,d,m,n=6):
    a=rand(0,tau)
    rr=[]
    for l,scale in [(-.82,.52),(-.08,1),(.63,.71),(.98,.26)]:
        a+=.28;rr.append([(x+w*scale*cos(a+i*tau/n)*rand(.79,1.21),y+h*(l+rand(-.12,.12)),z+d*scale*sin(a+i*tau/n)*rand(.85,1.2)) for i in range(n)])
    rows(rr,m)
def save(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for key,(v,f) in batches.items():
        m=material(key);a=bpy.data.meshes.new(m.name)
        a.from_pydata(v,[],f);a.materials.append(m)
        bm=bmesh.new();bm.from_mesh(a)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        bm.to_mesh(a);bm.free();a.update()
        if key[1]:
            uv=a.uv_layers.new()
            for poly in a.polygons:
                axis=max(range(3),key=lambda i:abs(poly.normal[i]))
                for i in poly.loop_indices:
                    c=a.vertices[a.loops[i].vertex_index].co
                    uv.data[i].uv=(c[(axis+1)%3]/3,c[(axis+2)%3]/3)
        obj=bpy.data.objects.new(name+'_'+m.name,a);bpy.context.collection.objects.link(obj)
    print('SET',name,sum(len(v) for v,f in batches.values()),flush=True)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(library/(name+'.blend')),copy=True,compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False)
    batches.clear()
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    cache.clear()
steel=paint('8cacc9','metal_brushed',metal=.52,rough=.34)
iron=paint('384d68','metal_brushed',metal=.43,rough=.39)
dark=paint('111b2c',metal=.3,rough=.42)
rock=paint('858997','concrete')
stone=paint('9d9077','gravel_soil')
sand=paint('ffdd9e','concrete')
teal=light('31defb',2)
ice=light('bfeeff',2.4)
gold=light('ffad37',2.3)
red=light('ff3619',2.6)
grass=['1b5235','387641','598737','7ba43d','264f32']
def palm(x,y,z,h):
    dx=rand(-.15,.15)*h
    rod((x,y,z),(x+dx,y+h,z),h*.026,'6a4c33',7,h*.013)
    for i in range(12):
        a=i*2.4;L=h*rand(.29,.54);k=rand(.15,.36);A=[];f=[]
        for j in range(7):
            t=j/6;W=L*.154*abs(sin(t*pi+.02))**.66;Y=y+h+L*(1.32*t-(1.54-k)*t*t)
            for w in (-W,0,W):
                A.append((x+dx+t*L*cos(a)-w*sin(a),Y-abs(w)*.46,z+t*L*sin(a)+w*cos(a)))
            if j:
                for b in (0,1):
                    l=(j-1)*3+b;f.append((l,l+3,l+4,l+1))
        mesh(A,f,pick(grass))
def tree(x,y,z,h):
    rod((x,y,z),(x,y+h*.8,z),h*.061,'403726',5)
    for i in range(3):lump(x+rand(-.17,.17)*h,y+(.63+i*.12)*h,z+rand(-.14,.14)*h,h*(.37-i*.05),.28*h,.39*h,grass[i+1],5)
def isle(x,y,z,w,h,d):
    # Craggy volcanic sea stacks, eroded rock shelf and canopy.
    off=rand(0,8);rr=[]
    for k,r in [(-.2,1.2),(.03,1.1),(.14,1),(.57,.81),(.82,.69),(.95,.44),(1,.18)]:
        line=[]
        for i in range(17):
            a=tau*i/17;u=r*(1+.14*sin(5*a+off)+.13*cos(3*a+k))
            line.append((x+w*(cos(a)*u+k*.21),y+h*(k+.042*sin(i*12+off)),z+d*sin(a)*u))
        rr.append(line)
    rows(rr[:5],rock);rows(rr[4:],'315936')
    for _ in range(19):
        a=rand(0,tau);k=rand(.22,.99)
        lump(x+w*(.19+cos(a)*k*.57),y+h*(1-.12*k),z+d*sin(a)*k*.56,w*.24,h*.136,d*.28,pick(grass),5)
    for i in range(8):
        a=i*.79
        lump(x+cos(a)*w,y,z+sin(a)*d,.24*w,h*.14,d*.22,stone,5)
def boat(x,y,z,s):
    box(x,y,z,s*1.34,s*.22,.4*s,'a73621',b=.17*s)
    rod((x,y,z),(x,y+1.53*s,z),s*.023,'623622')
    mesh([(x,y+s*.23,z),(x+s*.62,y+.32*s,z),(x+.05*s,y+1.4*s,z)],[(0,1,2)],'fff4cd')
def coast():
    # Rolling shore and near-field detail
    v=[];f=[]
    for k in range(27):
        for j in range(60):
            x=(j-30)*.66;z=11-k*.66+.63*sin(x*.81)
            v.append((x,-.16+.034*sin(x*5+z*4)-max(0,-z-1)*.207,z))
            i=len(v)-1
            if k*j:f.append((i-61,i-60,i,i-1))
    mesh(v,f,sand)
    for i in range(120):
        x=rand(-9,9);z=rand(-2.4,1)
        if abs(x)<.45:continue
        w=rand(.01,.16)
        lump(x,-.147,z,w,.44*w,.7*w,pick([rock,'a7794b','fff5d8']),4)
    for s in (-1,1):
        for k in range(11):
            x=s*(2.3+k*1.44);z=rand(-2,3)
            palm(x,-.34,z,rand(4,8))
            for l in range(3):lump(x+rand(-1,1),-.22,z,1.17,.81,.94,pick(grass))
    for x,z,w,h in [(-23,-46,14,19),(22,-51,14,14),(-8,-59,5,8),(5,-82,12,9),(13,-23,5,7),(-12,-25,6,5)]:
        isle(x,-.8,z,w,h,w*.78)
    boat(2,-.64,-12,2.14);boat(-4,-.67,-17,1.24)
    save('pesisir')
def islands():
    for i in range(24):
        a=i*2.4;d=rand(76,218);w=rand(8,32)
        isle(cos(a)*d,-46,sin(a)*d,w,rand(9,32),w*.72)
    save('kepulauan')
def valley():
    # Curved paddy contours follow both banks of a winding irrigation channel.
    def curve(z):return sin(z*.055)*6+sin(z*.16)*1.65
    for s in (-1,1):
        for j in range(15):
            x=1.7+j*5.35;y=-14+j*.68
            for b in range(10):
                zz=-82+b*31
                def band(x1,x2,y1,y2,m):
                    v=[];f=[]
                    for i in range(13):
                        z=zz+31*i/12
                        v.extend([(curve(z)+s*q,h,z) for q,h in [(x1,y1),(x2,y2)]])
                        if i:f.append((2*i-2,2*i-1,2*i+1,2*i))
                    mesh(v,f,m)
                band(x,x+5.4,y,y,pick(['6fa23b','9fba3c','507d2f','bfbe52','6c9e40','5ca593']))
                band(x,x+.31,y+.04,y+.04,'d0c46c')
                band(x,x,y-.75,y,'43532a')
            if j%3==1:
                for k in range(9):
                    z=rand(-40,192);X=curve(z)+s*x
                    if j>6:tree(X,y,z,rand(2.5,6))
                    else:palm(X,y,z,rand(3,6))
        for i in range(12):isle(s*rand(75,108),-15,-48+i*28,rand(17,36),rand(21,45),24)
        for i in range(14):
            z=rand(-40,204);x=curve(z)+s*rand(25,42)
            box(x,-9,z,4,3,4,'ebd8a6')
            rows([[(x+a*k,y,z+b*k) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for k,y in [(2.72,-7.5),(.85,-5.86)]],'914432')
    for i in range(9):isle(-108+27*i,-18,218,35,rand(30,65),36)
    box(0,-14.55,78,34,.1,315,paint('479aa3',metal=.41,rough=.15))
    save('sawah')

def wanted(name):
    return '--' not in sys.argv or name in sys.argv[sys.argv.index('--')+1:]
if wanted('alam'):coast();islands();valley()

def hangar():
    # Repeating vaulted trusses and maintenance gantries
    box(0,-.51,0,26,1,70,paint('455467','concrete',metal=.33,rough=.25))
    box(0,13.68,0,31,1.2,70,iron)
    box(0,6,-32,27,15,.8,iron)
    for s in (-1,1):
        box(s*13,6,0,1,13,70,iron)
        for x in (3.4,7.1,9.4):
            box(s*x,.006,0,.13,.015,69,'eda438')
        for j in range(14):
            z=33-j*5
            box(0,.01,z,.23,.016,2.93,'e4e5ca')
            box(5.7*s,.017,z,.18,.03,3.25,ice)
            box(8.2*s,.009,z,1.34,.025,4.94,dark)
            for i in range(9):box(s*8.2,.04,z-2.2+i*.52,1.18,.057,.27,'657381')
            for x in (1.34,4.25,10.4):
                box(s*x,.008,z,.038,.011,5,dark)
                box(s*x,.011,z,.1,.015,.16,steel)
            box(s*12,4.6,z,1.7,9,.63,steel,b=.13)
            box(s*11.03,4.6,z,.28,8.8,.94,iron)
            box(s*10.83,4,z,.13,4.5,.27,teal)
            for X,Y in [(11,8),(7,12),(0,12)]:
                if X:
                    dx,dy=(7,12) if X==11 else (0,12)
                    rod((X*s,Y,z),(dx*s,dy,z),.55,steel,8)
                    rod((X*s,Y-.16,z+.49),(dx*s,dy-.16,z+.49),.067,gold if j%3==0 else ice)
            for k in range(4):
                box(s*(1+2.34*k),12.79,z,2.15,.32,4.63,dark)
                for l in range(3):
                    box(s*(1+2.34*k),12.6,z-1+l,1.96,.08,.14,steel)
            box(s*4.2,12.24,z,.47,.19,3.44,ice)
            for level in (3.25,6.54):
                box(s*11.5,level,z,3,.31,5,iron)
                box(s*10.01,level+.58,z,.07,.072,5,'e7a443')
                for q in range(5):box(s*10.01,level+.31,z+q-2,.07,.63,.08,'e7a443')
            for q in range(4):
                box(s*12.4,5.04,z-2.01+q*1.05,.25,1,.73,light('2489a9',.78))
            for q in range(2):
                box(s*9.89,1.0,z+1.17*q,1.3,1.98,1.1,steel,b=.08)
                box(s*9.22,1.31,z+1.17*q,.03,.48,.84,dark)
                box(s*9.2,1.32,z+1.17*q,.06,.051,.68,red)
    # dark cliff face and green overhang; an opening covers the runway
    for s in (-1,1):
        box(s*20,4,24,14,48,19,rock)
        for i in range(70):
            x=s*rand(13,25);z=rand(30,36);y=rand(-17,32)
            lump(x,y,z,rand(1,3),rand(3,7),rand(2,4),pick([rock,stone,'343c38']))
            lump(x,y+2,z+1.6,2,1.3,2,pick(grass))
        for i in range(10):
            X=s*rand(11,17)
            palm(X,rand(9,17),rand(31,36),rand(4,10))
    box(0,25,19,32,23,28,rock)
    box(0,-12,18,33,22,32,rock)
    for i in range(82):
        x=rand(-16,16);z=rand(29,35)
        lump(x,-rand(4.1,11),z,3,4,2.7,rock)
        y=rand(17,27)
        lump(x,y,z,3.4,3.1,2.7,rock)
        lump(x,y+1.3,z+1.94,3.1,2.1,2.65,pick(grass))
        lump(x,rand(13.8,16.5),z,.88,1,1.3,pick(grass))
    for i in range(19):palm(rand(-13,13),rand(15,23),rand(32,34),rand(2.7,7))
    for i in range(31):
        box(i*.8-12,12.93,34.96,.61,.26,.27,gold if i%3 else ice)
        box(i*.8-12,-.27,35.03,.64,.38,.23,steel)
    save('hanggar')
    # Right leaf has its hinge at the origin; mirror it in the runtime.
    box(6.6,6.5,0,13.2,13,.57,dark)
    for i in range(5):
        for k in range(6):
            x,y=1.39+i*2.59,1.11+k*2.15
            box(x,y,.36,2.49,2.06,.22,steel,b=.075)
            box(x,y,.48,2.21,1.73,.09,iron,b=.048)
            for q in range(4):box(x,y-.45+.3*q,.55,1.53,.067,.1,dark)
    for i in range(6):box(.19+i*2.58,6.5,.62,.17,13,.29,steel)
    box(.25,6.5,.82,.125,12.6,.1,gold)
    for i in range(16):box(.64,.46+i*.8,.76,.52,.34,.19,'ffab28' if i%2 else dark)
    save('gerbang')
def cabin():
    # Sunken command information centre with a PPI radar display.
    box(0,-.14,-2,14,.26,18,iron)
    box(0,4.9,-1,14,.42,14,dark)
    for k in range(-4,5):
        a=k*.34;x=sin(a)*4.2;z=1.1-cos(a)*4.2
        box(x,2.31,z,1.47,5,.31,iron,a)
        box(x,2.17,z+.015,1.27,3.8,.44,dark,a,b=.07)
        for i in range(2):
            box(x,1.33+1.65*i,z+.053,1.24,1.56,.42,'072436',a)
        for i in range(5):
            box(x,.48+.18*i,z+.23,1.08,.06,.14,steel,a)
        box(x,4.31,z,.98,.041,.53,ice,a)
        if k:
            for i in range(3):
                box(x-.23,1.34+i*.17,z+.31,.31,.037,.12,red if i==1 else teal,a)
    for s in (-1,1):
        for i in range(4):
            box(1.17*s,.71,-2+i*.72,.69,1.42,.57,steel,b=.06)
            box(1.17*s,1.48,-2+i*.72,.53,.075,.53,light('127795'))
        rod((1.8*s,0,-1.9),(1.4*s,4.55,-2),.11,iron)
        rod((1.8*s,0,-1.78),(1.4*s,4.55,-1.88),.021,red)
    box(0,2,-2.32,3.92,3.3,.23,dark)
    box(0,2,-2.16,3.77,3.06,.1,'052336')
    save('komando')
    for i in range(20):
        box(0,.57+.15*i,-2.097,3.68,.003,.008,light('1f6979',.8))
        box(-1.71+i*.18,2,-2.097,.003,2.89,.008,light('206478',.81))
    for i in range(4):ring(0,2,-2.067,.33+i*.334,.009,teal,56)
    for i in range(48):
        a=i*tau/48;x=cos(a);y=sin(a)
        rod((1.36*x,2+1.36*y,-2.06),(1.41*x,2+1.41*y,-2.06),.008,ice)
    for i in range(17):
        x=rand(-1.6,1.63);y=rand(.85,3.21)
        for j in range(3):
            a=j*tau/3;c=a+tau/3
            rod((x+.057*sin(a),y+.057*cos(a),-2),(x+.057*sin(c),y+.057*cos(c),-2),.012,red if i%2 else gold)
    save('radar')
    # Cockpit surround, segmented canopy and illuminated controls.
    for s in [-1,1]:
        box(.43*s,.96,-.23,.17,1.73,.45,iron,b=.06)
        for j in range(13):
            box(.43*s,.37+j*.108,.033,.135,.075,.054,dark)
            box(.43*s,.37+j*.108,.065,.09,.026,.015,teal if j%3 else gold)
        rod((.64*s,.6,-.22),(.27*s,2.14,-.54),.067,steel,10)
        rod((.64*s,.6,-.14),(.27*s,2.14,-.46),.017,gold)
    for i in range(7):
        box(0,.41+i*.178,-.35,.74,.16,.21,dark,b=.068)
    for r in (.76,.87):
        ring(0,1.2,-.26,r,.057,iron,32,.5)
    for i in range(16):
        a=i*pi/16
        rod((.78*cos(a),1.2+.78*sin(a),-.21),(.84*cos(a),1.2+.84*sin(a),-.21),.02,steel)
    save('kokpit')
if wanted('basis'):hangar();cabin()


def jakarta():
    ash=paint('e7ddd1','concrete')
    glass=paint('14314e',metal=.72,rough=.18)
    road=paint('687987','asphalt',metal=.62,rough=.18)
    lit=[]
    box(0,-.46,-44,183,.87,179,road)
    # Monas: stepped plaza, curved cup and observation gallery.
    for i in range(8):
        box(0,.08+i*.127,-14,16-i*.86,.15,15-i*.79,ash,b=.34)
    def terrace(spec,m):
        rows([[(x*w,y,-14+z*w) for x,z in [(-1,-1),(1,-1),(1,1),(-1,1)]] for y,w in spec],m)
    terrace([(1,2.4),(1.8,2.65),(2.34,3.41),(3.07,5.18)],ash)
    box(0,3.18,-14,10.58,.26,10.58,ash)
    box(0,3.35,-14,9.9,.16,9.9,steel)
    terrace([(3.4,1.44),(4.8,1.14),(20.96,.67),(21.35,1.64)],ash)
    for i in [-1,1]:
        for j in [-1,1]:
            rod((1.09*i,4.6,-14+1.1*j),(.66*i,21,-14+.66*j),.071,'ece3cb')
    for y,w,h,m in [(21.4,3.5,.21,ash),(21.74,2.5,.6,dark),(22.08,3.3,.16,ash),(22.28,2.3,.32,ash),(22.6,1.4,.42,'ecae39')]:
        box(0,y,-14,w,h,w,m,b=.08)
    for i in range(16):
        box(-1.45+i*.193,21.72,-12.67,.046,.41,.07,gold)
    for i in range(8):
        a=i*pi/4
        rows([[((.67-.43*k)*cos(a+k*2)+w*cos(j*tau/7),22.7+3.2*k,-14+(.67-.43*k)*sin(a+k*2)+w*sin(j*tau/7)) for j in range(7)] for k,w in [(0,.25),(.25,.41),(.51,.27),(.78,.14),(rand(.83,1.23),.014)]],light('ffab24' if i%2 else 'ffd453',1.3))
    # Setbacks, dark curtain walls, roof gardens, antennae and service ribs.
    for i in range(66):
        s=(-1,1)[i%2];j=i//2
        x=s*(14+(j%5)*13+rand(-2,2));z=6-(j//5)*15-rand(0,5)
        if abs(x)<20 and z>-24:continue
        w=rand(6,11);h=rand(13,44) if z<-25 else rand(8,26)
        shell=pick([steel,'314e66','53687d',iron])
        box(x,h*.5,z,w,h,w,glass,b=.82)
        box(x,h+.26,z,w,.62,w,shell,b=.84)
        box(x,h+1,z,w*.64,1.5,w*.64,iron,b=.2)
        rod((x,h,z),(x,h+3.7,z),.062,steel)
        box(x,h+3.78,z,.27,.214,.27,red)
        for j in range(6):
            X=(w-1.4)*(j/5-.5)
            box(x+X,h*.5,z+w*.5,.19,h,.2,shell)
            box(x-s*w*.5,h*.5,z+X,.15,h,.14,shell)
        for j in range(1,int(h/1.33)):
            y=j*1.33
            if j%4==0:box(x,y,z,w+.21,.26,w+.21,shell,b=.72)
            for l in range(3):
                k=(l-1)*w*.27
                if rand(0,1)<.56:
                    m=pick([light('5199be',1),light('ffa344',1.5),light('9be9ff',1.25)])
                    lit.append((x+k,y+.25,z+w*.5+.022,.217*w,.42,.08,m))
                    lit.append((x-s*(w*.5+.022),y+.25,z+k,.08,.41,.211*w,m))
        if i%3==1:lit.append((x-s*w*.51,h*.55,z+w*.35,.15,h*.89,.17,teal))
    for i in range(9):
        x=(i-4)*11;h=rand(12,33)
        box(x,h/2,-87,10,h,10,glass,b=1.2)
        for j in range(1,int(h/2)):lit.append((x,j*2,-81.95,9,.36,.1,light('66ccff',.93)))
    for s in (-1,1):
        box(s*6.6,.13,7,3.5,.32,42,ash)
        for i in range(14):
            z=22-i*3.3
            box(s*2,.008,z,.088,.017,1.76,'ffe2ac')
            box(s*4.66,.019,z,.12,.02,3.28,'f8d252')
            for j in range(4):box(s*4.87,.17,z+j*.825,.15,.19,.827,ash if j%2 else dark)
            tree(s*7.65,.25,z,rand(3,6))
            if i%2==0:
                rod((s*5.5,.29,z),(s*5.5,4.6,z),.073,steel)
                rod((s*5.5,4.58,z),(s*4.1,5.06,z),.081,steel)
                box(s*4.09,5,z,.72,.124,.36,gold)
                box(s*5.46,3.32,z,.76,1.36,.085,'bd211e')
                box(s*5.46,2.53,z,.76,.58,.088,'eaf7ff')
                box(s*4.41,.014,z+1,.12,.018,rand(1,3),light('dd7822',.47))
            else:
                palm(s*6,.29,z,rand(4,7))
            for j in range(3):
                lump(s*6.3,.53,z+j,1.15,.65,.84,pick(grass))
        for k in range(7):
            box(s*4.03,.48,-3.6+.82*k,.45,.93,.78,iron)
            box(s*4.04,.83,-3.6+.82*k,.47,.12,.8,red)
    for i in range(14):box(-4.2+i*.65,.013,-1,.37,.02,2.24,'b7bbc2')
    save('jakarta')
    for args in lit:box(*args)
    save('jendela')
def shrine():
    ink=paint('397177','concrete')
    jade=paint('1b665e','gravel_soil')
    blue=light('00efed')
    box(0,-8.2,-3,75,1.5,75,jade)
    for k in range(8):
        w=9+k*2
        box(0,-k*1.07,0,w,1.09,w,ink,b=.62)
        box(0,.49-k*1.07,0,w+.33,.17,w+.35,steel,b=.66)
        box(0,.36-k*1.07,0,w+.021,.07,w+.021,blue,b=.62)
    for i in range(2):
        ring(0,4,3.38,5+i*.58,.28,ink,44)
        ring(0,4,3.7,5+i*.58,.04,blue,60)
    for s in [-1,1]:
        for j in range(5):
            x=s*(5.32+1.7*j);z=3-j*3
            for k in range(8):
                w=2.67-.22*k
                box(x,1.18*k,z,w,1.15,w,ink,b=.38)
                box(x,.51+1.18*k,z,w+.28,.184,w+.28,jade,b=.26)
                box(x,.12+1.18*k,z+w*.5,.15,.46,.14,blue)
            rod((x,9,z),(x,12,z),.59,ink,7,.031)
    for k in range(76):
        x=rand(-16,16);z=rand(-5,13)
        if abs(x)<5.8:continue
        lump(x,-2.1,z,2,rand(1,4),1.67,jade)
    save('candi')
if wanted('kota'):jakarta();shrine()

