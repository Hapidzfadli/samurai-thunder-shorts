"""Blender 4.5 background build. Coordinates use Three Y up, nose +Z."""
import bpy, bmesh, random, sys
from pathlib import Path
from math import sin,cos,pi
rng=random.Random(2047)
dst=Path(__file__).resolve().parents[2]/'public'/'langit'
dst.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,c,metal=.4,rough=.35,lit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 a=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
 p.inputs['Base Color'].default_value=a
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if lit:
  p.inputs['Emission Color'].default_value=a;p.inputs['Emission Strength'].default_value=lit
 return m
navy=mat('Samudra','153562')
blue=mat('Kobalt','275895')
ivory=mat('Porselen','e8eced',.23)
gold=mat('Kuningan','ffb832',.45,.28)
red=mat('Merah','ea2933',.2)
dark=mat('Karbon','0b1729')
steel=mat('Baja','516578',.7)
rim=mat('Perak','a6bdc7')
amber=mat('Kanopi','df7722',.67,.12)
cyan=mat('Plasma','29caff',0,.22,4)
lamp=mat('Lampu','ff9e38',0,.3,4)
hot=mat('Inti','bcffff',0,.3,5)
signal=mat('Alarm','ff3622',0,.26,4)
def cv(v):return v[0],-v[2],v[1]
def mesh(name,V,F,m,b=0,smooth=False):
 a=bpy.data.meshes.new(name);a.from_pydata([cv(v) for v in V],[],F);a.materials.append(m)
 bm=bmesh.new();bm.from_mesh(a);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
 if b:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=2,affect='EDGES',clamp_overlap=True)
 bm.to_mesh(a);bm.free();a.update()
 for p in a.polygons:p.use_smooth=smooth
 o=bpy.data.objects.new(name,a);bpy.context.collection.objects.link(o);return o
def loft(rows,m,b=0,smooth=False):
 n=len(rows[0]);q=len(rows)
 faces=[list(range(n)),list(range((q-1)*n,q*n))]
 for j in range(q-1):
  for i in range(n):
   a=n*j+i;c=n*j+(i+1)%n
   faces.append((a,c,c+n,a+n))
 return mesh(m.name,sum(rows,[]),faces,m,b,smooth)
def plate(xz,y,h,m,b=.02):
 return loft([[(x,Y,z) for x,z in xz] for Y in (y-h/2,y+h/2)],m,b)
def box(x,y,z,w,h,d,m,b=.02):
 return plate([(x-w/2,z-d/2),(x+w/2,z-d/2),(x+w/2,z+d/2),(x-w/2,z+d/2)],y,h,m,b)
def tube(x,y,sections,m,n=16):
 return loft([[(x+w*cos(i*2*pi/n),y+v+h*sin(i*2*pi/n),z) for i in range(n)] for z,w,h,v in sections],m,0,True)
def ring(x,y,z,r,d,m):
 tube(x,y,[(z-d/2,r,r,0),(z+d/2,r,r,0)],m,24)
def save(name):
 bpy.ops.object.select_all(action='SELECT')
 bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
 if '--editable' in sys.argv:
  folder=dst.parents[1]/'exports'/'langit-blender'
  folder.mkdir(exist_ok=True,parents=True)
  bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS')
  bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True,copy=True)
  bpy.ops.object.delete(use_global=False)
  return
 bpy.ops.object.join()
 obj=bpy.context.object;obj.name=name
 bpy.ops.export_scene.gltf(filepath=str(dst/(name+'.glb')),export_format='GLB',export_yup=True,export_cameras=False,export_animations=False)
 bpy.ops.object.delete(use_global=False)
for enemy in [False,True]:
 M,B,G,W=(dark,steel,red,rim) if enemy else (navy,blue,gold,ivory)
 tube(0,0,[(-5.6,.92,.55,0),(-3,1.44,.98,0),(0,1.32,1,0),(2.4,.92,.73,0),(4.4,.64,.56,-.12),(5.75,.27,.29,-.25),(6.66,.018,.025,-.34)],M)
 tube(0,0,[(4.04,.745,.625,-.09),(4.52,.638,.56,-.12),(5.82,.28,.29,-.25),(6.72,.014,.017,-.34)],W)
 tube(0,0,[(3.91,.765,.635,-.08),(4.1,.74,.63,-.10)],G)
 tube(0,0,[(-2.7,.36,.23,.84),(-.3,.84,.44,.9),(1.4,.74,.4,.87),(3.5,.32,.15,.55)],B)
 glass=[(-1.2,.56,.19,1.08),(-.56,.755,.66,1.12),(.48,.777,.86,1.1),(1.36,.69,.73,.99),(2.62,.5,.41,.86),(3.14,.23,.16,.7)]
 tube(0,0,glass,signal if enemy else amber,24)
 for z,w,h,v in (glass[1],glass[3],glass[4]):
  tube(0,0,[(z-.052,w+.04,h+.045,v),(z+.052,w+.04,h+.045,v)],dark,24)
 for i in (-1,1):
  def wing(coords,y,h,m,b=.022):return plate([(x*i,z) for x,z in coords],y,h,m,b)
  wing([(.6,3.45),(1.53,2.05),(6.68,-2.95),(6.39,-4.28),(2.15,-4.14),(.69,-5)],0,.34,M,.076)
  wing([(1,2.97),(6.59,-3),(6.35,-3.95),(4.91,-2.8)],.166,.06,W)
  wing([(1,2.6),(5.67,-3.44),(3,-1.68),(3.58,-2.7),(1.02,-.25)],.204,.046,G)
  wing([(1.36,-.74),(3.32,-3.47),(1.66,-2.47)],.21,.046,G)
  wing([(5.64,-2.13),(6.66,-2.97),(6.4,-4.23),(5.69,-4.15)],.202,.085,red)
  wing([(2,-3.24),(5.37,-3.59),(5.49,-4.04),(2,-4)],.183,.05,B)
  wing([(.8,-3.42),(3.57,-5.46),(3.48,-6.46),(.56,-5.13)],-.11,.19,W)
  wing([(2.5,-5),(3.59,-5.46),(3.5,-6.51),(2.5,-5.92)],.013,.075,red)
  tube(i*1.08,0,[(-5.76,.655,.66,0),(-3.62,.8,.81,.05),(-1.4,.89,.79,0),(1.8,.48,.47,-.09)],B,10)
  for z,r,d,m in [(-5.66,.68,.8,steel),(-5.99,.69,.27,dark),(-6.14,.56,.1,signal if enemy else cyan),(-6.2,.37,.1,hot)]:
   ring(i*1.08,0,z,r,d,m)
  for k in range(5):box(i*1.07,.806,-1.68-.24*k,.73,.068,.135,dark)
  for k in range(3):box(i*1.08,.657,-5.42-k*.19,.4,.045,.074,rim)
  def fin(coords,m,thick):
   loft([[(i*(1.2+.42*y+d),y,z) for y,z in coords] for d in (-thick,thick)],m,.028)
  fin([(.33,-2.34),(2.92,-4.7),(2.96,-5.52),(.29,-5.19)],M,.116)
  fin([(1.21,-3.34),(2.8,-4.84),(2.8,-5.42),(2.25,-5.33)],G,.122)
  fin([(2.62,-4.45),(2.96,-4.7),(2.98,-5.53),(2.6,-5.48)],red,.134)
  box(i*6.54,.06,-3.42,.14,.21,.65,signal if i<0 else cyan)
  for z in [1.24,.92,.60]:box(i*.97,.68,z,.09,.082,.21,G)
 save('aegis' if enemy else 'garuda')


# Titan. Hull 206 m wide with staggered decks, ribbed flight bays and illuminated spines.
for i in [-1,1]:
 for k in range(5):
  w=103-k*11
  shape=[(0,54-k*3),(24,39-k*3),(w, -21),(w-5,-36),(35,-39),(0,-34)]
  plate([(i*x,z) for x,z in shape],5-k*4.2,4,dark if k%2 else steel,.78)
  for j in range(1,24):
   f=j/24;x=24+(w-24)*f;z=39-k*3-(60-k*3)*f
   box(i*x,5-k*4.2,z,2.1,2.9,3.5,navy,.18)
   box(i*x,5.3-k*4.2,z+1.88,1.5,.38,1.26,cyan if k%2==0 else lamp,0)
 for j in range(15):
  x=15+j*4.42
  box(i*x,7,-17,3.53,3+5*rng.random(),30-j,steel,.28)
  box(i*x,9,-12,1.1,.9,17,cyan)
 for k in range(3):
  x=14+k*13
  box(i*x,11,-21,4,15-k*2,6,dark,.24);box(i*x,21-k*2,-21,.5,9,.5,rim)
  box(i*x,25.5-k*2,-21,1,1,1,signal)
 for j in range(26):
  x=rng.uniform(7,49)
  box(i*x,-13,rng.uniform(-28,-2),rng.uniform(1,6),rng.uniform(2,11),6,dark,.3)
 for j in range(6):
  x=11+j*12
  ring(i*x,1,-37,5,9,dark);ring(i*x,1,-42,4,.8,cyan)
tube(0,1,[(-52,13,9,1),(-26,21,18,0),(16,20,20,-1),(49,13,13,-1),(57,6,7,0)],dark,10)
for h in [-1,1]:
 box(0,h*4,56,16,1,1.5,cyan)
for a in range(16):
 ring(6*cos(a*pi/8),1+6*sin(a*pi/8),57.2,.46,.8,lamp)
ring(0,1,57.6,4.2,1,steel);ring(0,1,58.2,3.2,1,cyan)
save('titan')
# Patrol ship
loft([[(x,y,z) for x,z in [(-w,-16),(w,-16),(w,8),(0,21),(-w,8)]] for y,w in [(-2,2.6),(1,3.8),(3,4.6)]],steel,.28)
for k in range(3):
 box(0,3.5+1.5*k,-2,7-k,1.8,14-3*k,rim,.22)
 for i in range(-3,4):box(i*.64,3.6+1.5*k,5.04-1.5*k,.49,.46,.1,lamp if i%2 else dark)
box(0,10,-3,.5,9,.5,steel);box(0,12,-3,5,.3,.4,rim)
box(0,14.5,-3,.48,.54,.48,signal);box(0,3.5,9,3,2,3,dark,.38);box(0,4.1,12,.44,.44,6,steel)
save('bahari')

