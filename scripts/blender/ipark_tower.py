"""The tangent façade of Hyundai I-Park Tower, Yeongdong-daero.

An inline envelope on c_14_11 #137. The occupied block, street shops, roof
and distant building already exist. For sources, estimates and the build
sequence see ipark_tower.md. All distances below are in metres.
"""
from hashlib import sha256
from math import sin, cos, pi, hypot, sqrt
from pathlib import Path
from struct import unpack_from
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts/blender'))
from sky_hyperion import Plane, Surface
from ipark_glass import Curtain, panel, RIM, RED, LOUVRE, LETTER, SHAFT, COPING, LAMP, DARK

OUTPUT = ROOT/'public/models/heroes/ipark-tower.glb'
X, Z = 7338.923692, 5865.683374
C, S = .41423486278, .91017002722
F, LOW, EAVE = 10.0342, 7.32, 94.48
OX, OY, R = 6.04, 55.8, 203*.3048/2
STEEL, SHADOW, BLACK = 0x798e94, 0x29333e, 0x17242e
PEARL, WHITE, FOG = 0xc8d1d4, 0xe2e4e0, 0x96abb0
BERRY, DARK_RED, WINE = 0xae273b, 0x61182a, 0x431a29
metal = Surface('Brushed_aluminium',.37,.35)
glazing = Curtain()


def footprint():
    data = (ROOT/'public/chunks/c_14_11.bin').read_bytes()
    if data[:4]!=b'SEOU' or unpack_from('<Hhh',data,4)!=(1,14,11):
        raise ValueError('Expected Seoul chunk 14,11')
    off = 20
    for _ in range(137):
        off += 6+4*unpack_from('<H',data,off+4)[0]
    if sha256(data[off:off+50]).hexdigest()!='7f023b3e113f71df42edc7ad325d8acf47415ea4560d648cbff9382bd61435d8':
        raise ValueError('Refit I-Park Tower for the changed footprint')
    out = []
    for i in range(11):
        a,b = unpack_from('<hh',data,off+6+i*4)
        x,z = 7250-X+a*.1,5750-Z+b*.1
        out.append((x*C+z*S,z*C-x*S))
    return out


def world(x,y,z):
    return x*C-z*S,y,x*S+z*C


plan = Plane(world)


def bar(p,q,d,w,t,colour,lit=None):
    """Folded rectangular beam with an optional, independently lit front."""
    dx,dy = q[0]-p[0],q[1]-p[1]
    h = w*.5/hypot(dx,dy)
    a,b = -dy*h,dx*h
    shape = [(x+a*s,y+b*s) for (x,y),s in ((p,-1),(q,-1),(q,1),(p,1))]
    slab(shape,d,t,colour,lit)


def slab(points,d,t,colour,lit=None):
    back,face = [[world(x,y,F+at) for x,y in points] for at in (d-t,d)]
    if lit is None:
        metal.add(face,colour)
    else:
        glazing.add(face,lit)
    metal.add(back[::-1],colour,.68)
    for i in range(4):
        metal.add([back[i-1],back[i],face[i],face[i-1]],colour,.55 if i%2 else .83)


def skin():
    pts = footprint()
    for i,a in enumerate(pts):
        x,z = pts[(i+1)%len(pts)]
        dx,dz = a[0]-x,a[1]-z
        length = hypot(dx,dz)
        f = Plane(world,x,z,dx/length,dz/length)
        front = i==9
        if length<1.3:
            f.panel(metal,-.08,length+.08,4.91,EAVE,.20,STEEL)
            continue
        face = {9:0,8:1,2:2,10:3}.get(i,3)
        reach = .45 if front else .23
        edge = .12 if front else .05
        # Edge 2 carries the small original bronze building-name plaque.
        bottom = LOW if front else 5.24 if i==2 else 4.84
        # Front and returns follow the actual notches in the eastern
        # service wall. Shorter panels use a clipped run of the office atlas.
        share = 1 if i in (8,9,10,2) else min(1,length/15)
        f.panel(glazing,-edge,length+edge,bottom,EAVE,reach,panel(face,0,share))
        n = {9:42,8:9,10:9,2:36}.get(i,max(1,round(length/1.62)))
        for j in range(n+1):
            wide = .13 if j%6==0 else .069
            f.box(metal,length*j/n,bottom,reach+.022,wide,EAVE-bottom,.116,
                  FOG if i==8 else SHADOW if j%6 else STEEL)
        for j in range(19):
            h = bottom+(EAVE-bottom)*j/18
            f.box(metal,length/2,h-.095,reach+.067,length+.14,.132,.15,
                  PEARL if i==8 else STEEL)
            if j and (front or i in (2,8,10)):
                f.panel(metal,0,length,h-.26,h-.105,reach+.032,SHADOW,.87)
        # Thin highlights mark the slightly projecting floor edges on
        # the narrow south side, the face visible from Samseong Station.
        if i==8:
            for j in range(18):
                h = bottom+(EAVE-bottom)*j/18
                f.panel(glazing,.18,length-.16,h-.044,h+.09,reach+.21,COPING)
            for a in (0,.2,length-.2,length):
                f.box(metal,a,4.79,reach+.089,.165,EAVE-4.79,.22,PEARL)
        trim = .41 if front else .23
        f.box(metal,0,bottom,reach/2,trim,EAVE-bottom,reach+trim,STEEL)
        f.box(metal,length,bottom,reach/2,trim,EAVE-bottom,reach+trim,STEEL)
        f.box(metal,length/2,EAVE-.12,reach/2,length+.37,.19,reach+.39,FOG)
        f.box(metal,length/2,bottom-.095,reach/2,length+.12,.11,reach+.18,SHADOW)
        if front:
            # The two native perpendicular tenant signs run up to 6.87 m.
            # Leave pockets around them. No occupied ground storey is redrawn.
            for left,right in ((-34.87,-32.2),(-30.93,-10.1),(-8.80,34.72)):
                x0,x1 = left-x,right-x
                f.panel(glazing,x0,x1,4.82,LOW,reach,panel(0,x0/length,x1/length,0,.031))
                f.box(metal,(x0+x1)/2,4.72,.42,right-left,.21,.98,SHADOW)
                f.panel(glazing,x0+.09,x1-.09,4.745,4.799,.93,COPING)
                count = max(1,round((right-left)/1.68))
                for r in range(count+1):
                    f.box(metal,x0+(x1-x0)*r/count,4.92,.48,.095,LOW-4.92,.11,SHADOW)
                for r in range(count):
                    f.box(glazing,x0+(x1-x0)*(r+.5)/count,4.685,.69,.13,.047,.14,LAMP)


def ring():
    # The company publishes a 203-foot circle. Use a separate lit reveal,
    # brushed front, two chamfers, a return and an open, dark central field.
    seg = 112
    profile = [(-1.03,1.33),(-1.03,2.68),(-.92,2.80),(-.75,2.84),
               (-.19,2.84),(-.025,2.73),(0,2.57),(0,1.33)]
    colours = (FOG,WHITE,PEARL,PEARL,WHITE,PEARL,STEEL,SHADOW)
    def pt(j,k):
        r,d = profile[k]
        a = 2*pi*j/seg
        return world(OX+(R+r)*cos(a),OY+(R+r)*sin(a),F+d)
    for j in range(seg):
        for k,col in enumerate(colours):
            n = (k+1)%len(profile)
            verts = [pt(j,k),pt(j,n),pt(j+1,n),pt(j+1,k)]
            if k==2 or k==6 or k==0 and j%28<22:
                glazing.add(verts,RIM if k==2 else COPING)
            elif k==3:
                glazing.add(verts,RIM)
            else:
                metal.add(verts,col,.90+.10*cos(j*.37))
    for i in range(28):
        a = i*2*pi/28
        u,v = OX+(R-.53)*cos(a),OY+(R-.53)*sin(a)
        plan.box(metal,u,v-.155,F+.94,.31,.31,1.06,SHADOW)
        if i%2==0:
            plan.box(glazing,u,v-.075,F+2.854,.15,.15,.035,LETTER)


def tangent():
    # Work in the plane of the ring. The relative positions of projecting
    # balconies and cantilevered cubes come from the straight-on photograph.
    def pt(x,y):
        return OX+(x-302)*2*R/376, OY+(273-y)*2*R/376
    def member(p,q,d,w,t,c,glow=None):
        bar(pt(*p),pt(*q),d,w,t,c,glow)
    member((135,216),(459,260),2.22,.94,1.53,PEARL,RIM)
    member((146,368),(422,405),2.27,1.19,1.64,DARK_RED,RED)
    member((148,347),(327,250),2.39,.76,.42,WHITE,RIM)
    member((209,418),(370,270),2.49,.38,.68,PEARL,RIM)
    # Six real service walks. Red diagonal screens are open between rods.
    for i,(p,q) in enumerate((((118,261),(310,289)),((120,287),(322,320)),
                              ((124,308),(344,343)),((128,332),(354,367)),
                              ((150,355),(366,392)),((173,385),(364,414)))):
        member(p,q,3.12,.26,2.50,SHADOW)
        member((p[0]+2,p[1]-1),(q[0],q[1]-1),3.26,.105,.19,BERRY,LOUVRE)
        for k in range(7):
            a = (k+.5)/7
            x = p[0]+a*(q[0]-p[0])
            y = p[1]+a*(q[1]-p[1])
            u,v = pt(x,y)
            plan.box(metal,u,v,F+3.01,.09,1.10,.09,STEEL)
        member((p[0],p[1]-6),(q[0],q[1]-6),3.16,.085,.095,STEEL)
    # The screen is densest at the centre. Point clipping uses the actual
    # circular aperture so the red rods never protrude beyond the metal rim.
    for i in range(78):
        k = i/77
        x = 121+k*154
        y = 216+25*k+6*sin(i*.65)
        u,h = pt(x,y)
        right = .46+.10*sin(i*.07)+.02*(i%3)
        bottom = pt(0,384+39*sin(k*pi)+5*cos(i*.31))[1]
        dx,dy = u-OX,h-OY
        a,b,c = 1+right*right, 2*(dx*right-dy), dx**2+dy**2-(R-.93)**2
        if b*b<4*a*c:
            continue
        span = sqrt(b*b-4*a*c)
        start,end = max(0,(-b-span)/(2*a)),min(h-bottom,(-b+span)/(2*a))
        if end-start<.4:
            continue
        p,q = (u+start*right,h-start),(u+end*right,h-end)
        d = 3.49+.048*(i%3)
        bar(p,q,d,.105 if i%4 else .138,.108,DARK_RED,LOUVRE if i%3 else RED)
        if i%6==0:
            for x,y in (p,q):
                plan.box(metal,x,y-.067,F+2.03,.11,.135,2.94,WINE)
    # Seven raised red volumes and the pale box on the right. The modern
    # HDC letters replace the historical I seen in the original photography.
    for i,(x,y) in enumerate(((316,168),(395,177),(246,261),(336,273),
                               (415,284),(257,326),(347,338),(425,348))):
        u,v = pt(x,y)
        w,h = (6.74,7.65) if i==7 else (2.46,5.32)
        plan.box(metal,u,v-h/2,F+1.59,w,h,2.13,PEARL if i==7 else WINE)
        plan.panel(glazing,u-w/2,u+w/2,v-h/2,v+h/2, F+2.694,SHAFT if i==7 else RED)
        if i==7:
            for k in range(1,3):
                plan.box(metal,u-w/2+w*k/3,v-h/2,F+2.81,.092,h,.22,STEEL)
                plan.box(metal,u,v-h/2+h*k/3,F+2.81,w,.092,.22,STEEL)
    brand(*pt(228,155))


def brand(x,y):
    plan.box(metal,x,y-3.98,F+1.85,6.88,7.96,2.72,WINE)
    plan.panel(glazing,x-3.31,x+3.31,y-3.87,y+3.87,F+3.236,DARK)
    def stroke(p,q):
        bar((x+p[0],y+p[1]),(x+q[0],y+q[1]),3.47,.367,.24,PEARL,LETTER)
    for u in (-2.66,-1.25):
        stroke((u,-1.01),(u,1.01))
    stroke((-2.54,0),(-1.37,0))
    stroke((-.60,-1.01),(-.60,1.01))
    for h in (-.835,.835):
        stroke((-.62,h),(.15,h))
    for a,b,c,n in ((-pi/2,pi/2,.12,12),(.22*pi,1.78*pi,2.25,18)):
        def vertex(i):
            th = a+(b-a)*i/n
            return c+.804*cos(th),.834*sin(th)
        for i in range(n):
            stroke(vertex(i),vertex(i+1))


def diagonal():
    # The ground support in the photo becomes a folded panel above the
    # existing side shop. It never cuts into the exit 6 footpath.
    p = Plane(world,-34.89,-6.0,0,1)
    def fold(t,k,skin):
        u = 3.2+8.15*k+(t-.5)*4.83
        offset = .46+(1.62-1.39*k)*(1-abs(2*t-1)) if skin else -.13
        return p(u,5.16+k*26.8,offset)
    for i in range(3):
        a,b = i/3,(i+1)/3
        pts = [fold(a,0,True),fold(b,0,True),fold(b,1,True),fold(a,1,True)]
        if i==1:
            glazing.add(pts,SHAFT)
        else:
            metal.add(pts,PEARL,.82+.1*i)
        for k in (0,1):
            cap = [fold(a,k,False),fold(b,k,False),fold(b,k,True),fold(a,k,True)]
            metal.add(cap[::-1] if k else cap,STEEL)
    for t in (0,1):
        side = [fold(t,0,False),fold(t,1,False),fold(t,1,True),fold(t,0,True)]
        metal.add(side if t else side[::-1],PEARL)
    slab([(-15.82,94.31),(-11.12,94.31),(-6.58,105.4),(-10.96,104.93)],
         -4.6,3.82,PEARL,SHAFT)
    for k in range(1,5):
        p = k/5
        bar((-15.82+4.86*p,94.31+10.62*p),(-11.12+4.54*p,94.31+11.09*p),
            -4.544,.047,.083,STEEL)
    # A strip of the roof garden, set in front of the existing roof vents.
    for u in (-28,-19,2,11,20,29):
        plan.box(metal,u,94.42,7.14,7.77,.48,1.84,STEEL)
        plan.box(metal,u,94.90,7.14,7.41,.091,1.61,SHADOW)
        plan.box(glazing,u,94.78,7.89,7.52,.063,.05,LAMP)
        for n in range(4):
            w = u-2.77+n*1.84
            plan.box(metal,w,94.96,7.20,1.53,.37+.18*cos(n+u),1.21,0x53634a)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin()
    ring()
    tangent()
    diagonal()
    for m in (metal,glazing):
        print('Tangent',m.name,m.emit(),'triangles')
        if bpy.data.meshes[m.name].validate():
            raise ValueError('Invalid mesh '+m.name)
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                              export_texcoords=True,export_tangents=False,export_animations=False,
                              export_materials='EXPORT',export_lights=False,export_cameras=False)


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUTPUT)
