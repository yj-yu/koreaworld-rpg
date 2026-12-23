"""Wangsimni Station, local glTF metres before the existing 0.14 rad rotation.

See sky_wangsimni.md. Run from the repository root with Blender 4.3.
"""

from math import cos, sin, pi
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
import numpy as np

ROOT = Path.cwd()
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_seoul_city_hall import Batch, TILES, UP, FRONT, UV

DOWN = (0,-1,0)
shell = Batch('BridgeDeck', .67, .13, False)
beam = shell
wall = Batch('Sandstone', .76, .07, True)
glass = Batch('StationGlass', .26, .43, True)
light = Batch('StationSigns', .34, .19, True)


def maps(folder):
    """Hand-built stone, shopfront, curtain wall and platform light atlases."""
    base = np.zeros((512,512,4),np.float32)
    night = np.zeros_like(base)
    y,x = np.mgrid[0:64,0:64]
    u,v = np.clip((x-3)/57,0,1),np.clip((y-3)/57,0,1)
    edge = np.minimum.reduce([u,1-u,v,1-v])
    spill = .25+.75*np.exp(-((u-.5)**2/(.15+.27*v)+(v/.72)**2))

    def rgb(r,g,b,field=1):
        return np.array((r,g,b))*np.asarray(field)[...,None]

    def tile(name,a,e=0):
        i = len(TILES)
        assert i < 64 and name not in TILES
        left,bottom = 64*(i%8),64*(i//8)
        TILES[name] = (left+3.5,bottom+3.5)
        for data,t in [(base,a),(night,e)]:
            data[bottom:bottom+64,left:left+64,:3] = np.clip(t,0,255)/255
            data[bottom:bottom+64,left:left+64,3] = 1

    for name,body,lamp in [
        ('iron',(67,75,77),0),('anthracite',(39,48,50),0),('aluminium',(190,199,202),0),
        ('rail',(104,122,129),0),('white',(227,227,212),(216,224,219)),
        ('slate',(94,103,109),0),('cap',(218,213,195),(94,72,44)),
        ('brass',(142,116,80),(93,52,25)),('cream',(221,206,179),(113,82,54)),
        ('gold',(234,199,138),(255,187,86)),('lamp',(251,240,211),(255,231,174)),
        ('name',(38,88,165),(124,186,255)),('outline',(30,44,58),(12,25,42)),
        ('black',(30,36,39),0),('blue',(33,84,158),(19,67,168)),
        ('jade',(53,134,120),(44,186,131)),('red',(154,59,38),(130,52,35)),
    ]:
        tile(name,body,lamp)
    # Repeated joint spacing is modelled in metres by the panel widths below.
    for key,n,m,albedo,strength in [
        ('sand',4,4,(198,181,152),.56),('ivory',5,5,(223,216,198),.75),
        ('pier',1,6,(138,123,104),.55),('paving',4,4,(132,130,120),.25),
        ('block',4,8,(132,122,111),.45),('plinth',3,4,(79,86,90),.17),
    ]:
        row,col = np.floor(v*m),np.floor(u*n)
        f = np.where((v*m%1<.07)|(u*n%1<.05),.77,1+.038*np.sin(row*19+col*37))
        tile(key,rgb(*albedo,f),rgb(152,104,57,strength*spill*f))
    tile('soffit',rgb(125,118,102,np.where((u*6%1<.08)|(v*4%1<.061),.6,1)),rgb(99,75,42,.45+.55*spill))
    tile('louvers',rgb(126,130,125,np.where(y%3==0,.39,.95)))
    tile('zinc',rgb(174,181,181,np.where(x%8==0,.78,.97)))
    tile('stair',rgb(122,120,108,np.where(y%4==0,.59,.97)),rgb(88,65,44,np.where(y%4==0,.36,.7)))
    for kind,color,ambient,cols,rows in [
        ('curtain',(86,130,143),(51,100,119),3,3),
        ('jade',(65,135,138),(23,102,116),4,4),
        ('kiosk',(72,90,94),(51,74,81),3,2),
    ]:
        for j in range(5):
            bars = (edge<.019)|(u*cols%1<.055)|(v*rows%1<.064)
            k = (np.floor(u*cols)+np.floor(v*rows)*2+j)%5
            sheen = .81+.19*v+.051*np.cos(8*u-v*2+j)+.056*np.floor(u*cols)
            a = rgb(*color,sheen)
            warm = [0,.06,.26,.55,1][j]
            window = np.where((v*rows%1>.73)&(v*rows%1<.87)&(abs(u*cols%1-.5)<.35),1.5,.72)
            e = rgb(*ambient,.39+.33*v)+rgb(191,128,58,warm*window*(.72+.11*k))
            tile(kind+str(j),np.where(bars[...,None],rgb(46,66,70),a),
                 np.where(bars[...,None],rgb(19,33,36),e))
    # Low glazing, without painted lettering, leaves room for modelled door hardware.
    for key,body,shade in [('door',(65,88,96),.78),('shop',(79,89,92),.91),('hall',(57,94,109),.36)]:
        led = (v>.78)&(v<.84)&(abs(u-.5)<.37)
        f = .51+.29*v+.13*np.cos(u*4-v*8)
        if key=='shop':
            f += np.where((v>.18)&(v<.43)&(u>.25)&(u<.75),.22,0)
        a = rgb(*body,f+.21)
        e = rgb(219,162,91,shade*f)+rgb(44,85,96,.31*v)
        tile(key,a,np.where(led[...,None],rgb(220,208,161),e))

    def save(name,data):
        img = bpy.data.images.new(name,width=512,height=512,alpha=False)
        img.pixels.foreach_set(data.ravel())
        img.filepath_raw = str(folder/(name+'.png'))
        img.file_format = 'PNG'
        img.save()
        return img
    return save('WangsimniSurface',base),save('WangsimniEvening',night)


def panel(batch,x,y,z,w,h,key,side):
    batch.face([(x,y+h*v,z+(u-.5)*w) for u,v in UV],key,(side,0,0))


def strip(batch,a,b,w,key,n):
    a,b = Vector(a),Vector(b)
    d = (b-a).cross(Vector(n)).normalized()*w/2
    batch.face([a-d,b-d,b+d,a+d],key,n)


def truss(a,b,w,key='aluminium'):
    """Open-ended steel tube. Ends terminate inside the supporting members."""
    a,b = Vector(a),Vector(b)
    axis = (b-a).normalized()
    d = axis.cross(Vector(UP if abs(axis.y)<.9 else FRONT)).normalized()
    e = axis.cross(d)
    for p,q in [(d,e),(e,-d),(-d,-e),(-e,d)]:
        l,r = (p+q)*w/2,(p-q)*w/2
        beam.face([a+l,a+r,b+r,b+l],key,p)


def korean_font(curve):
    """System Noto Sans CJK Bold, or the copy shipped with Blender, thickened."""
    path = Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
    if not path.exists():
        path = Path(bpy.utils.system_resource('DATAFILES'))/'fonts/Noto Sans CJK Regular.woff2'
        curve.offset = .008
    curve.font = bpy.data.fonts.load(str(path),check_existing=True)


def letters(text,side,x,y,z,w,h):
    font = bpy.data.curves.new('Letters','FONT')
    korean_font(font)
    font.body,font.space_character,font.resolution_u = text,1.17,2
    obj = bpy.data.objects.new('letters',font)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs,ys = zip(*[(v.co.x,v.co.y) for v in mesh.vertices])
    left,bottom,dx,dy = min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys)
    for f in mesh.polygons:
        light.face([(x,y+((ys[i]-bottom)/dy-.5)*h,z-side*((xs[i]-left)/dx-.5)*w)
                    for i in f.vertices],'name',(side,0,0))
    # Built-up letters: outline edges return to the stone board behind.
    used = {}
    for f in mesh.polygons:
        for a,b in f.edge_keys:
            used[a,b] = used.get((a,b),0)+1
    def at(i,out):
        return (x-side*out,y+((ys[i]-bottom)/dy-.5)*h,z-side*((xs[i]-left)/dx-.5)*w)
    for f in mesh.polygons:
        mid = Vector([sum(at(i,0)[k] for i in f.vertices)/len(f.vertices) for k in range(3)])
        for a,b in f.edge_keys:
            if h>1 and used[a,b]==1:
                pts = [at(a,0),at(b,0),at(b,.09),at(a,.09)]
                light.face(pts,'outline',(Vector(pts[0])+Vector(pts[1]))/2-mid)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(font)


def undercroft():
    # Keep the four existing supports and the clear passage above exits 12 and 13.
    for left,right in [(-37,-27),(20,27)]:
        x,w = (left+right)/2,right-left
        side = 1 if x>0 else -1
        outer,inner = (left,right) if side<0 else (right,left)
        for lo,hi in [(-124,-27),(1,96)]:
            z,d = (lo+hi)/2,hi-lo
            shell.block(x,-4.2,z,w,13.2,d,'plinth')
            count = 16
            for i in range(count):
                center = lo+(i+.5)*d/count
                panel(glass,inner-side*.045,-3.75,center,d/count,12.73,'kiosk'+str(i%3),-side)
                panel(beam,inner-side*.11,-4,center-d/count*.44,.42,13,'rail',-side)
                if -36<center<11:
                    continue
                panel(glass,outer+side*.04,-3.65,center,d/count,12.63,'kiosk'+str((i*3+1)%5),side)
                panel(wall,outer+side*.12,-4,center-d/count*.453,.66,13,'pier',side)
            for nz in [-1,1]:
                wall.face([(x+(u-.5)*w,-4+13*v,z+nz*(d/2+.045)) for u,v in UV],'sand',(0,0,nz))
                beam.face([(x+(u-.5)*(w-1.1),4.7+2.15*v,z+nz*(d/2+.092)) for u,v in UV],
                          'louvers',(0,0,nz))
    shell.block(-5,9,-14,65,1.2,221,'slate')
    for z in range(-119,96,10):
        # Concealed upper face and both buried ends need no triangles.
        for side in [-1,1]:
            beam.face([(-3.5+(u-.5)*47,8.3+.7*v,z+.35*side) for u,v in UV],'aluminium',(0,0,side))
        beam.face([(-3.5+(u-.5)*47,8.3,z+.7*(v-.5)) for u,v in UV],'rail',DOWN)
        light.face([(-3.5+(u-.5)*43,8.12,z+(v-.5)*.38) for u,v in UV],'lamp',DOWN)
    # Station hall canopy extensions. Every truss remains above the track envelope.
    for s,z,d in [(-1,-124,38),(1,96,31)]:
        center = z+s*d/2
        shell.block(-3.5,8.6,center,46,.55,d,'zinc')
        for x in [-24,-10,3,17]:
            truss((x,16,z),(x,9.27,z+s*(d-3)),.28)
            beam.block(x,8.05,center,.65,.55,d,'rail')
            light.face([(x+(u-.5)*.26,7.94,center+(v-.5)*(d-1)) for u,v in UV],'lamp',DOWN)
        for x in [-17,-3.5,10]:
            glass.block(x,9.15,center,4,.24,d-2,'curtain2')
        for i in range(1,6):
            beam.block(-3.5,9.36,z+s*i*d/6,45,.16,.25,'aluminium')


def wings():
    # The upper shopping wings keep the heights and setbacks of the far silhouette.
    for center,d,h in [(-78,92,31),(52,88,29)]:
        start = center-d/2
        shell.block(-5,10.2,center,64,15.8,d,'sand')
        shell.block(-5,26.9,center,59,h-26.9,d-5,'ivory')
        beam.block(-5,h,center,60,.35,d-4,'zinc')
        for y in [14,18,22,25.9]:
            wall.block(-5,y,center,65.2,1 if y>25 else .46,d+.6,'cream')
        for nz in [-1,1]:
            z = center+nz*(d/2+.065)
            for i in range(8):
                glass.face([(-37+(i+u)*8,10.2+15.7*v,z) for u,v in UV],
                           'curtain'+str((i+(nz+1)*2)%4),(0,0,nz))
        for side in [-1,1]:
            x = -5+side*32
            beam.block(-5+side*29.6,h+.35,center,.5,.85,d-4,'aluminium')
            glass.block(-5+side*14,h+.35,center,6,.48,d-18,'curtain1')
            for j in range(-3,4):
                beam.face([(-5+side*14+(u-.5)*6,h+.87,center+j*10+(v-.5)*.32)
                           for u,v in UV],'aluminium',UP)
            for j in range(15):
                z = start+(j+.5)*d/15
                key = 'curtain'+str((j*7+(2 if side<0 else 0))%5)
                panel(glass,x+side*.055,10.2,z,d/15,15.7,key,side)
                if side<0 and -104<z<65:
                    continue
                panel(beam,x+side*.82,10.2,z-d/31,.38,16.65,'aluminium',side)
            panel(light,x+side*.71,26.14,center,d,.17,'gold',side)
            for z in [center-21,center,center+21]:
                panel(beam,x-side*2.39,27.08,z,11,h-27.29,'louvers',side)
    # Ribbed barrel vault and closed end glazing above the through hall.
    def top(z):
        return 35.54-.0225*(z+12)**2
    for i in range(20):
        z = -32+2*i
        a,b = top(z),top(z+2)
        beam.face([(-38,a,z),(28,a,z),(28,b,z+2),(-38,b,z+2)],'zinc',UP)
        shell.face([(-38,a-.29,z),(28,a-.29,z),(28,b-.29,z+2),(-38,b-.29,z+2)],'soffit',DOWN)
        if i%2==0:
            beam.block(-5,a-.13,z,66,.35,.24,'aluminium')
        for x in [-30,-11,1,20]:
            glass.face([(x-1.66,a+.08,z),(x+1.66,a+.08,z),
                        (x+1.66,b+.08,z+2),(x-1.66,b+.08,z+2)],'curtain1',UP)
        for side in [-1,1]:
            x,n = -5+33*side,(side,0,0)
            for level in range(3):
                points = [(x,10.2+(y-10.2)*(level+v)/3,z+2*u)
                          for u,v,y in [(0,0,a),(1,0,b),(1,1,b),(0,1,a)]]
                glass.face(points,'curtain'+str([2+(i//7)%2,2+(i//5)%2,1+(i//4)%2][level]),n)
            panel(beam,x+side*.13,10.2,z,.13,a-10.2,'aluminium',side)
            strip(beam,(x+side*.24,a-.19,z),(x+side*.24,b-.19,z+2),.75,'aluminium',n)
            strip(light,(x+side*.31,a-.19,z),(x+side*.31,b-.19,z+2),.14,'gold',n)
            if i%2==0:
                strip(beam,(x+side*.16,a-2.4,z),(x+side*.16,b-.2,z+2),.16,'rail',n)
    for side in [-1,1]:
        x = -5+33*side
        for y in [13.44,16.7,20.02,23.33,26.4]:
            panel(beam,x+side*.23,y,-12,40,.18,'aluminium',side)
        for z,nz in [(-32,-1),(8,1)]:
            beam.block(x,10.2,z,.78,16.58,.29,'iron')
            beam.face([(x-side*1.12*u,10.2+v*16.39,z) for u,v in UV],'rail',(0,0,nz))


def entries():
    # Clear approach below both square-facing soffits. The name sits on a broad stone fascia.
    for side in [-1,1]:
        front = -5+33*side
        wall.block(front+2*side,8.92,-12,8,1.28,40.2,'soffit')
        wall.block(front+5.63*side,9.05,-12,.85,3.24,40.2,'sand')
        beam.block(front+5.91*side,12.29,-12,.5,.24,40.2,'brass')
        panel(light,front+side*6.19,12.39,-12,39.98,.07,'lamp',side)
        for j in range(6):
            panel(wall,front+side*6.12,9.09,-12+(j-2.5)*6.7,6.7,3.14,'sand',side)
        letters('왕십리역',side,front+side*6.21,11.18,-13.8,9.56,1.73)
        letters('Wangsimni Station',side,front+side*6.21,9.84,-13.8,9.51,.67)
        # The observed round downlight and a row of inset lamps.
        for i in range(16):
            a,b = i*pi/8,(i+1)*pi/8
            def p(t,d):
                return front+side*(2.4+d*cos(t)),8.877,-7+d*sin(t)
            light.face([p(a,2.17),p(a,2.4),p(b,2.4),p(b,2.17)],'lamp',DOWN)
        for z in range(-30,7,4):
            light.face([(front+side*(4.92+(u-.5)*.35),8.85,z+(v-.5)*.31)
                        for u,v in UV],'lamp',DOWN)
        # Shallow braced entry over the full public passage, above head clearance.
        for z in [-25,-19,-13,-7,-1]:
            x = front-side*2
            strip(beam,(x,7.37,z-3),(x,8.92,z),.145,'rail',(side,0,0))
            strip(beam,(x,8.92,z),(x,7.37,z+3),.145,'rail',(side,0,0))
        beam.block(front-side*2,7.18,-13,.46,.26,30,'iron')
        panel(light,front-side*1.744,7.20,-13,29.44,.08,'lamp',side)
        for z in [-28,2]:
            wall.block(front-side*1.25,-4,z,1.24,13,1.35,'pier')
            panel(light,front-side*.57,1.15,z,.11,6.44,'gold',side)
        for z in [-32,6]:
            shell.block(front-side*1.83,-3,z,1.61,11.96,5.58,'iron')
            # The four exposed door panes run below the sloping pavement.
            for j in [-1.98,-.66,.66,1.98]:
                panel(glass,front-side*.68,-2.99,z+j,1.32,6.36,'door',side)
                panel(beam,front-side*.59,-2.9,z+j-.64,.086,6.29,'rail',side)
                panel(light,front-side*.555,1.21,z+j,1.25,.077,'white',side)
            for off in [-1.46,-1.18,1.18,1.46]:
                panel(beam,front-side*.528,1.07,z+off,.055,.97,'aluminium',side)
            for off in [-2.64,0,2.64]:
                panel(beam,front-side*.572,-2.8,z+off,.13,8.36,'aluminium',side)
            panel(glass,front-side*.72,3.4,z,5.3,2.37,'kiosk2',side)
            panel(beam,front-side*.55,3.36,z,5.35,.18,'aluminium',side)
            panel(light,front-side*.61,5.51,z,5.44,.56,'blue',side)
            panel(light,front-side*.58,5.54,z,5.21,.091,'white',side)
            wall.block(front-side*1.2,6.1,z,1.6,2.82,5.7,'sand')


def plaza():
    # Green glass spine beside the north retail block, set against buff cladding.
    for j in range(9):
        z = -118.2+j*8.66
        panel(wall,-37.96,10.22,z,8.66,16.59,'ivory' if j>6 else 'sand',-1)
        if j<7:
            panel(beam,-38.11,15.3,z,1.69,10.84,'louvers',-1)
            panel(glass,-38.07,10.52,z,7.08,3.09,'kiosk'+str(j%4),-1)
    # A folded, green curtain wall. Side returns and top cap close the taper.
    sections = [(10.18,-38.51),(20.62,-39.34),(34.9,-38.64)]
    for (y,x),(h,u) in zip(sections,sections[1:]):
        for j in range(3):
            for k in range(2):
                pts = [(x+(u-x)*(k+v)/2,y+(h-y)*(k+v)/2,-45.6+(j+t)*5.2) for t,v in UV]
                glass.face(pts,'jade'+str((j+2*k)%4),(-1,0,0))
        for side in [-1,1]:
            z = -37.8+side*7.8
            glass.face([(x,y,z),(-31,y,z),(-31,h,z),(u,h,z)],'jade1',(0,0,side))
    beam.block(-34.81,34.9,-37.8,7.76,.27,15.71,'rail')
    glass.face([(-31,10.18+24.72*v,-45.6+15.6*u) for u,v in UV],'jade2',(1,0,0))
    for j in range(4):
        z = -45.6+j*5.2
        for (y,x),(h,u) in zip(sections,sections[1:]):
            strip(beam,(x-.065,y,z),(u-.065,h,z),.112,'rail',(-1,0,0))
    # North arcades and shallow balconies. Their lowest profiles do not extend
    # beyond the existing ground collision volume by more than half a metre.
    for i in range(9):
        z = -38.96-i*5.64
        panel(glass,-37.21,-2.32,z,5.51,6.6,'shop' if i%3 else 'door',-1)
        panel(wall,-37.26,-2.47,z+2.54,.54,7.17,'pier',-1)
        panel(beam,-37.33,-1.42,z,.073,5.12,'iron',-1)
        for j in range(6):
            def arch(t):
                return -37.37,2.51+1.89*sin(t*pi/6),z+2.55*cos(t*pi/6)
            a,b = arch(j),arch(j+1)
            wall.face([a,b,(b[0],4.87,b[2]),(a[0],4.87,a[2])],'cream',(-1,0,0))
        panel(glass,-37.21,5.19,z,5.47,3.42,'kiosk'+str((i+1)%5),-1)
    for y,depth in [(4.77,.42),(8.96,1.78)]:
        wall.block(-37-depth/2,y,-61.53,depth,.38,51.1,'cream')
        panel(light,-37-depth-.055,y+.11,-61.53,50.96,.086,'gold',-1)
        for i in range(9):
            z = -38.96-i*5.64
            panel(beam,-37-depth-.09,y+.38,z,.124,1.07,'iron',-1)
        for h in [.74,1.32]:
            panel(beam,-37-depth-.09,y+h,-61.53,50.94,.074,'aluminium',-1)
    # South wing. Exterior stair rises above the canopy between two glazed returns.
    for i in range(5):
        z = 13+i*8.93
        panel(wall,-38.07,10.21,z,8.93,16.65,'sand',-1)
        for j in range(2):
            panel(glass,-38.14,11.02+j*6.35,z,7.46,5.71,'curtain'+str((i+j)%4),-1)
    beam.block(-38.21,26.72,31.21,3.11,.64,46.72,'iron')
    for z in [11.48,26.7]:
        wall.block(-38,9.06,z,1.05,18.3,1.43,'pier')
    for i in range(4):
        y = 10+i*3.77
        a,b = (13,25) if i%2==0 else (25,13)
        strip(wall,(-39.13,y,a),(-39.13,y+3.77,b),.61,'stair',(-1,0,0))
        for h,n in [(.29,UP),(-.29,DOWN)]:
            wall.face([(-39.13+u,y+h+3.77*v,a+(b-a)*v) for u,v in UV],'stair',n)
        strip(beam,(-39.18,y+1.31,a),(-39.18,y+5.08,b),.105,'rail',(-1,0,0))
        for j in range(6):
            panel(beam,-39.21,y+.63*j,a+(b-a)*j/6,.08,1.33,'rail',-1)
        wall.block(-38.52,y-.23,a,1.35,.45,3.42,'cream')


def bar(batch,side,x,d,y,h,z,w,key,caps=False,cap=None):
    """Raised member on an east or west face. The buried back is never built."""
    a,b = z-w/2,z+w/2
    f = x+side*d
    batch.face([(f,y,a),(f,y,b),(f,y+h,b),(f,y+h,a)],key,(side,0,0))
    for q,n in [(a,-1),(b,1)]:
        batch.face([(x,y,q),(f,y,q),(f,y+h,q),(x,y+h,q)],key,(0,0,n))
    if caps:
        for q,n in [(y+h,UP),(y,DOWN)]:
            batch.face([(x,q,a),(f,q,a),(f,q,b),(x,q,b)],cap or key,n)


def rail_line(batch,side,x,d,y,h,z,w,key):
    """Long horizontal member. Front, top and underside read from the street."""
    a,b = z-w/2,z+w/2
    f = x+side*d
    batch.face([(f,y,a),(f,y,b),(f,y+h,b),(f,y+h,a)],key,(side,0,0))
    for q,n in [(y+h,UP),(y,DOWN)]:
        batch.face([(x,q,a),(f,q,a),(f,q,b),(x,q,b)],key,n)


def louver(side,x,y,h,z,w,step=.42):
    """Framed intake with sloping blades standing clear of a dark backing."""
    for q in (z-w/2,z+w/2):
        bar(beam,side,x,.22,y,h,q,.12,'rail')
    for q in (y-.06,y+h-.06):
        rail_line(beam,side,x,.24,q,.12,z,w+.12,'rail')
    for k in range(1,int(h/step)):
        q = y+k*step
        beam.face([(x+side*.18,q-.09,z-w/2),(x+side*.18,q-.09,z+w/2),
                   (x+side*.03,q+.12,z+w/2),(x+side*.03,q+.12,z-w/2)],'aluminium',(side,.6,0))


def shopfronts():
    """Street wings. Ground levels follow the terrain within about 0.4 m of y=0."""
    for left,right in [(-37,-27),(20,27)]:
        side = 1 if left>0 else -1
        x = right if side>0 else left
        for lo,hi in [(-124,-27),(1,96)]:
            d = (hi-lo)/16
            for i in range(16):
                z = lo+(i+.5)*d
                if -36<z<11 or (side<0 and -87<z<-35):
                    continue
                door = i%4==1
                # Stone pier with a base course and capital, half a metre proud at most.
                q = z-d*.453
                bar(wall,side,x,.40,-4,12.6,q,.72,'pier')
                bar(wall,side,x,.47,-4,4.75,q,.84,'plinth',True)
                bar(wall,side,x,.47,8.05,.5,q,.86,'cream',True)
                left_z,wide = q+.36,d-.72
                mid = left_z+wide/2
                if door:
                    for k in range(5):
                        bar(beam,side,x+side*.04,.16,-3.6,6.3,left_z+wide*k/4,.09,'aluminium')
                    for k in (1,3):
                        for off in (-.16,.16):
                            bar(beam,side,x+side*.04,.24,.85,1.15,left_z+wide*k/4+off,.05,'white')
                    rail_line(beam,side,x+side*.04,.2,2.62,.16,mid,wide,'aluminium')
                else:
                    rail_line(wall,side,x,.3,.12,.62,mid,wide,'plinth')
                    for k in range(1,4):
                        bar(beam,side,x+side*.04,.14,.74,3.1,left_z+wide*k/4,.07,'iron')
                    rail_line(beam,side,x+side*.04,.16,2.9,.09,mid,wide,'iron')
                # Blank tenant fascia, awning blade and upper transoms.
                rail_line(wall,side,x+side*.04,.3,3.72,.84,mid,wide,'cream' if i%3 else 'sand')
                rail_line(light,side,x+side*.04,.33,3.64,.07,mid,wide-.2,'gold')
                shade = x+side*(1.45 if door else 1.05)
                for y,n in [(5.18,UP),(5.1,DOWN)]:
                    beam.face([(x,y,mid-wide/2),(shade,y,mid-wide/2),
                               (shade,y,mid+wide/2),(x,y,mid+wide/2)],'zinc' if n==UP else 'soffit',n)
                panel(beam,shade,5.02,mid,wide,.24,'rail',side)
                for k in (1,2):
                    bar(beam,side,x+side*.04,.14,5.2,3.5,left_z+wide*k/3,.08,'iron')
                rail_line(beam,side,x+side*.04,.16,6.9,.1,mid,wide,'iron')
            rail_line(wall,side,x,.45,8.55,.42,(lo+hi)/2,hi-lo,'cream')


def curtain_relief():
    """Fins, sills and coping that give the upper storeys a readable depth."""
    for center,d,h in [(-78,92,31),(52,88,29)]:
        start = center-d/2
        for side in [-1,1]:
            x = -5+side*32
            for j in range(15):
                z = start+(j+.5)*d/15
                if side<0 and -104<z<65:
                    continue
                bar(beam,side,x+side*.06,.76,10.2,16.65,z-d/31,.16,'aluminium')
                for k in (1,2):
                    bar(beam,side,x+side*.06,.17,10.2,15.7,z-d/31+d/45*k,.07,'rail')
            if side<0:
                continue
            for y in [12.1,16.2,20.2,24.2]:
                rail_line(beam,side,x+side*.06,.12,y,.08,center,d,'rail')
        for side in [-1,1]:
            x = -5+side*29.5
            for z in [center-21,center,center+21]:
                louver(side,x+side*.14,27.12,h-27.4,z,11)
        for nz in [-1,1]:
            z = center+nz*(d/2+.065)
            for i in range(17):
                x = -37+i*4
                w = .2 if i%2==0 else .09
                q = z+nz*(.5 if i%2==0 else .16)
                beam.face([(x-w/2,10.2,q),(x+w/2,10.2,q),(x+w/2,25.9,q),(x-w/2,25.9,q)],'aluminium',(0,0,nz))
                for u,n in [(x-w/2,-1),(x+w/2,1)]:
                    beam.face([(u,10.2,z),(u,10.2,q),(u,25.9,q),(u,25.9,z)],'aluminium',(n,0,0))
    # Glazed arches, both fronts. Verticals stop against the barrel roof.
    for side in [-1,1]:
        x = -5+33*side
        for i in range(40):
            z = -31.5+i
            top = 35.4-.0225*(z+12)**2
            if i%2:
                bar(beam,side,x,.3,10.2,top-10.2,z-.5,.13,'aluminium')
            else:
                bar(beam,side,x,.12,10.2,top-10.2,z-.5,.05,'rail')
        for k in range(1,14):
            y = 10.2+k*1.66
            half = min(20,((35.3-y)/.0225)**.5)
            rail_line(beam,side,x,.34 if k%2==0 else .11,y,.15 if k%2==0 else .06,
                      -12,2*half,'aluminium' if k%2==0 else 'rail')
        for i in range(20):
            z = -32+2*i
            a,b = [35.54-.0225*(q+12)**2 for q in (z,z+2)]
            f = x+side*.62
            beam.face([(f,a-.42,z),(f,b-.42,z+2),(f,b+.1,z+2),(f,a+.1,z)],'aluminium',(side,0,0))
            for lift,n in [(.1,UP),(-.42,DOWN)]:
                beam.face([(x-side*.2,a+lift,z),(f,a+lift,z),(f,b+lift,z+2),(x-side*.2,b+lift,z+2)],'zinc',n)


def plaza_relief():
    x = -37.96
    for j in range(9):
        z = -118.2+j*8.66
        # Recessed shadow joints between the stone fields.
        bar(wall,-1,x,.16,10.22,16.59,z-4.33,.34,'cream')
        for y in (14.2,18.3,22.4):
            rail_line(wall,-1,x,.07,y,.09,z,8.3,'pier')
        if j<7:
            louver(-1,-38.13,15.3,10.84,z,1.69,.36)
            for k in range(5):
                bar(beam,-1,-38.07,.17,10.52,3.09,z-3.54+k*1.77,.08,'aluminium')
            rail_line(wall,-1,-38.05,.34,10.28,.24,z,7.5,'cream')
            rail_line(wall,-1,-38.05,.24,13.61,.2,z,7.5,'cream')
    # Green glass spine, cassette joints follow its two inclined planes.
    for (y,u),(h,v) in zip([(10.18,-38.51),(20.62,-39.34)],[(20.62,-39.34),(34.9,-38.64)]):
        for k in range(1,6):
            t = k/6
            rail_line(beam,-1,u+(v-u)*t,.09,y+(h-y)*t,.07,-37.8,15.6,'rail')
        for j in range(13):
            z = -45.6+j*1.3
            w = .05 if j%4 else .16
            f = .09 if j%4 else .24
            beam.face([(u-f,y,z-w/2),(u-f,y,z+w/2),(v-f,h,z+w/2),(v-f,h,z-w/2)],'aluminium',(-1,0,0))
            for q,n in [(z-w/2,-1),(z+w/2,1)]:
                beam.face([(u,y,q),(u-f,y,q),(v-f,h,q),(v,h,q)],'rail',(0,0,n))
    # Arcade: moulded piers, deep arch reveals, door stiles and balusters.
    for i in range(9):
        z = -38.96-i*5.64
        for q in [z+2.82]+([z-2.82] if i==8 else []):
            bar(wall,-1,-37.2,.27,-2.47,7.17,q,.5,'cream')
            bar(wall,-1,-37.2,.28,-2.4,3.1,q,.66,'plinth',True)
            bar(wall,-1,-37.2,.28,2.35,.22,q,.72,'cream',True)
        for j in range(12):
            a,b = [(2.51+1.89*sin(t*pi/12),z+2.55*cos(t*pi/12)) for t in (j,j+1)]
            wall.face([(-37.21,a[0],a[1]),(-37.42,a[0],a[1]),(-37.42,b[0],b[1]),(-37.21,b[0],b[1])],
                      'soffit',(0,-sin((j+.5)*pi/12),-cos((j+.5)*pi/12)))
            wall.face([(-37.42,a[0],a[1]),(-37.42,b[0],b[1]),
                       (-37.42,2.51+1.18*(b[0]-2.51),z+1.09*(b[1]-z)),
                       (-37.42,2.51+1.18*(a[0]-2.51),z+1.09*(a[1]-z))],'cream',(-1,0,0))
        for u in (-1.7,-.85,0,.85,1.7):
            bar(beam,-1,-37.21,.1,-1.4,3.9+(1.7*(1-(u/2.55)**2)**.5),z+u,.07,'iron')
        rail_line(beam,-1,-37.21,.12,2.42,.12,z,5.1,'iron')
        if i%3==0:
            for u in (-.12,.12):
                bar(beam,-1,-37.21,.2,.8,1.1,z+u,.045,'aluminium')
        for u in (-1.88,-.94,.94,1.88):
            bar(beam,-1,-37.21,.12,5.19,3.42,z+u,.07,'aluminium')
        rail_line(beam,-1,-37.21,.13,7.7,.08,z,5.47,'aluminium')
    for depth,y in [(.42,5.15),(1.78,9.34)]:
        for i in range(102):
            z = -86.8+i*.5
            panel(beam,-37-depth-.05,y,z,.035,.95,'iron',-1)
    # South windows sit in returned stone surrounds.
    for i in range(5):
        z = 13+i*8.93
        for j in range(2):
            y = 11.02+j*6.35
            for k in range(5):
                bar(beam,-1,-38.14,.2 if k in (0,4) else .12,y,5.71,z-3.73+k*1.865,.1,'aluminium')
            for h in (0,1.9,5.61):
                rail_line(beam,-1,-38.14,.18,y+h,.1,z,7.46,'aluminium')
            rail_line(wall,-1,-38.08,.4,y-.26,.26,z,7.9,'cream')


def doors():
    """Station entrances under both name boards."""
    for side in [-1,1]:
        front = -5+33*side
        x = front-side*.72
        for z in (-32,6):
            for k in range(5):
                bar(beam,side,x,.18,-2.8,6.2,z-2.65+k*1.325,.09,'aluminium')
            for k in (1,3):
                for off in (-.13,.13):
                    bar(beam,side,x,.21,.85,1.2,z-2.65+k*1.325+off,.05,'white')
            rail_line(beam,side,x,.2,2.5,.18,z,5.3,'aluminium')
            rail_line(beam,side,x,.17,4.5,.08,z,5.3,'aluminium')
        # Drip edge, panel joints and downstand below the stone name board.
        f = front+side*6.12
        for j in range(1,6):
            bar(beam,side,f,.05,9.09,3.14,-12+(j-3)*6.7,.05,'rail')
        rail_line(beam,side,f,.14,8.96,.16,-12,40.2,'brass')
        for k in range(1,14):
            q = front+side*(k*.42)
            shell.face([(q-.03,8.9,-31.9),(q+.03,8.9,-31.9),(q+.03,8.9,7.9),(q-.03,8.9,7.9)],'rail',DOWN)


def rooftop():
    def fan(x,y,z,r):
        ring = [(x+r*cos(k*pi/4),z+r*sin(k*pi/4)) for k in range(8)]
        for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
            beam.face([(a,y,b),(c,y,d),(c,y+.42,d),(a,y+.42,b)],'aluminium',(a+c-2*x,0,b+d-2*z))
            beam.face([(x,y+.3,z),(a,y+.3,b),(c,y+.3,d)],'louvers',UP)
    for center,d,h in [(-78,92,31),(52,88,29)]:
        y = h+.35
        # Standing seams and a maintenance rail set behind the parapet.
        for i in range(15):
            z = center-d/2+4+i*(d-8)/14
            beam.face([(-34,y+.1,z-.05),(24,y+.1,z-.05),(24,y+.1,z+.05),(-34,y+.1,z+.05)],'rail',UP)
            for n in (-1,1):
                beam.face([(-34,y,z+n*.05),(24,y,z+n*.05),(24,y+.1,z+n*.05),(-34,y+.1,z+n*.05)],'rail',(0,0,n))
        for side in (-1,1):
            x = -5+side*28.7
            for q in (y+.62,y+1.12):
                for n in (-1,1):
                    panel(beam,x+n*.03,q,center,d-6,.06,'aluminium',n)
            for i in range(11):
                z = center-(d-6)/2+i*(d-6)/10
                bar(beam,side,x-side*.03,.06,y,1.18,z,.06,'aluminium')
        # Lift overrun, louvred air handlers and coolers between the skylights.
        beam.block(-5,y,center-d*.36,9.5,3.35,7,'louvers')
        beam.block(-5,y+3.35,center-d*.36,10,.22,7.5,'zinc')
        beam.block(-5,y,center+d*.33,7,2.6,5.5,'zinc')
        for i in range(6):
            z = center-15+i*7
            for x in (-7.2,-2.8):
                beam.block(x,y+.25,z,3.1,1.75,4.6,'louvers')
                beam.block(x,y+2,z,3.3,.12,4.8,'aluminium')
                for q in (-1.15,1.15):
                    fan(x,y+2.12,z+q,.92)
        for x in (-5.35,-4.65):
            beam.block(x,y+.35,center+2,.42,.42,d*.5,'aluminium')
        for x in (-26,16):
            for i in range(4):
                z = center-d*.33+i*d*.22
                beam.block(x,y,z,1.5,1.05,1.5,'aluminium')
                fan(x,y+1.05,z,.62)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    out = ROOT/'public/models/heroes/wangsimni-station.glb'
    if '--' in sys.argv:
        out = Path(sys.argv[sys.argv.index('--')+1])
    with TemporaryDirectory() as d:
        folder = Path(d)
        textures = maps(folder)
        for build in [undercroft,wings,entries,plaza,shopfronts,curtain_relief,plaza_relief,doors,rooftop]:
            build()
            print(build.__name__,[(b.label,sum(len(p)-2 for p in b.polygons)) for b in [shell,wall,glass,light]])
        for batch in [shell,wall,glass,light]:
            batch.finish(textures)
        raw = folder/'wangsimni.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run([ROOT/'node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-km','-vp','16','-vt','14','-vn','8','-cc'],check=True)


if __name__=='__main__':
    main()
