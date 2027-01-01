"""Hyundai Department Store, Trade Center branch. Samseong, Seoul.

An envelope around the inhabited map building c_14_12[50]. Y is vertical,
x is along Teheran-ro and z points out from the entrance in this file.
See station_hyundai.md for observations, estimates and reproduction.
"""
from hashlib import sha256
from math import cos, hypot, pi, sin
from pathlib import Path
from struct import unpack_from
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts/blender'))
from sky_hyperion import Plane, Surface
from hyundai_atlas import (
    Gallery, uv, FRONT, SIDE, SHOP, INSET, CROWN, LIFT, ENTRY, REVEAL,
    CYAN, GOLD, IVORY, CHAMPAGNE, SOFT, AMBER, DARK,
)

OUT = ROOT/'public/models/heroes/samseong-hyundai.glb'
X,Z = 7215.623787621185,6422.497085926436
C,S = .913119319846263,-.4076924180353345
LOW,HIGH,TOP = 11.55,25.16,62.98
BRONZE,BRASS,SHADOW = 0x80553d,0xb58a60,0x291f20
SLATE,SEAL,LIP = 0x38414b,0x17181e,0x939499
PEARL,TERRA,EDGE = 0xe3dccf,0x8d7261,0x52443d
metal = Surface('Teheran_Bronze',.365,.29)
mall = Gallery()


def footprint():
    b = (ROOT/'public/chunks/c_14_12.bin').read_bytes()
    if b[:4]!=b'SEOU' or unpack_from('<Hhh',b,4)!=(1,14,12):
        raise ValueError('Expected Seoul chunk 14,12')
    pos = 20
    for _ in range(50):
        pos += 6+4*unpack_from('<H',b,pos+4)[0]
    if sha256(b[pos:pos+162]).hexdigest()!='8d05da6769aca6928253bcd71a44ba1ff308051aeb66f74ae49172ae54cbc50e':
        raise ValueError('Refit for the new department store perimeter')
    pts = []
    for j in range(39):
        u,v = unpack_from('<hh',b,pos+6+j*4)
        x,z = u*.1+7250-X,v*.1+6250-Z
        pts.append((C*x+S*z,C*z-S*x))
    return pts


def world(x,y,z):
    return C*x-S*z,y,S*x+C*z


plan = Plane(world)
points = footprint()


def edge(a,b):
    dx,dz = b[0]-a[0],b[1]-a[1]
    length = hypot(dx,dz)
    return Plane(world,*a,dx/length,dz/length),length


def strip(p,x,y,z,w,h,tile):
    p.panel(mall,x-w/2,x+w/2,y-h/2,y+h/2,z,tile)


def shell(a,b,y0,y1,tile):
    p,L = edge(a,b)
    p.panel(mall,0,L,y0,y1,0,tile)


def join(a,b,c,d,y):
    # A folded sill joins each facet to the existing building. The upper
    # surface stops at the eave of the underlying, already landable roof.
    v = [world(x,y,z) for x,z in (a,b,c,d)]
    for i in (1,2):
        t = [v[0],v[i],v[i+1]]
        cross = sum(q[0]*t[(j+1)%3][2]-q[2]*t[(j+1)%3][0] for j,q in enumerate(t))
        if abs(cross)<.00005:
            continue
        upwards = y==TOP
        metal.add(t if (cross<0)==upwards else t[::-1],TERRA if upwards else SHADOW)


def plinth():
    """Wrap the original 39 wall segments, including two round returns."""
    for i,b in enumerate(points):
        a = points[(i+1)%len(points)]
        p,L = edge(a,b)
        # The existing illuminated signs and their projecting blades are
        # retained. Backing ends before the shallowest front glyph surface.
        corner = 8<=i<=20
        south = i==22
        returns = i in (21,23)
        public = 7<=i<=37
        gap = .07 if public else .09
        panes = max(1,round(L/(1.86 if public else 3.2)))
        slab = L/panes
        # Glazed vitrines with a two-tone bronze shoe, from below grade
        # to the existing sign fascia. Stock is painted, no new tenants.
        for j in range(panes):
            x0,x1 = j*slab,(j+1)*slab
            k = (j+3*i)%6
            tile = uv(SHOP,k/6,(k+1)/6) if public or i==38 else uv(REVEAL)
            p.panel(mall,x0-.009,x1+.009,-1.14,2.68,gap,tile)
            width = .09 if j%4 else .15
            p.box(metal,x0,-1.14,.088,width,3.82,.117,BRONZE)
            if j%3==0 and not returns:
                strip(p,x0,1.42,.154,.037,2.21,CHAMPAGNE)
        p.box(metal,L,-1.12,.089,.091,3.80,.116,EDGE)
        p.box(metal,L/2,2.61,.070,L+.015,.097,.18,BRONZE)
        hinge = i in (7,38,22,23)
        p.panel(mall,-.011,L+.011,2.69,4.31,.017 if hinge else .092,DARK)
        if L>1.2:
            strip(p,L/2,2.715,.098,L-.04,.036,AMBER)
        p.box(metal,L/2,4.22,.09,L+.033,.077,.242,EDGE)
        if corner:
            # Narrow glazed corner under the media wall. Six rows and an
            # illuminated lift core are visible between the bronze joints.
            for j in range(6):
                k = (i-7)%8
                y0 = 4.30+(HIGH-4.3)*j/6
                y1 = 4.30+(HIGH-4.3)*(j+1)/6
                p.panel(mall,-.031,L+.031,y0,y1,.168,uv(LIFT,k/8,(k+1)/8))
                p.box(metal,L/2,y0-.04,.175,L+.081,.10,.18,SHADOW)
                for x in (0,L*.5):
                    p.box(metal,x,y0,.182,.064,y1-y0,.125,BRONZE)
                if i in (10,11,12,16,17,18):
                    strip(p,L/2,y0+.13,.289,L-.19,.067,CHAMPAGNE)
            continue
        columns = max(1,round(L/2.9))
        for j in range(columns):
            k = (j+i)%8
            t = uv(ENTRY if public else REVEAL,k/8,(k+1)/8)
            x0,x1 = L*j/columns, L*(j+1)/columns
            base = 6.73 if returns or (south and x1>L-4.8) else 4.29
            if base>4.4:
                p.panel(mall,x0-.018,x1+.018,4.28,base,.021,uv(ENTRY,k/8,(k+1)/8,.21,.54))
            p.panel(mall,x0-.034,x1+.035,base,LOW,.137,t)
            p.box(metal,x0,base,.132,.099,LOW-base,.149,EDGE)
            if public:
                strip(p,x0,8.82,.22,.047,3.82,CHAMPAGNE)
        p.box(metal,L/2,LOW-.13,.142,L+.091,.135,.303,BRONZE)
        if i in (3,7,22,38):
            p.box(metal,L/2,7.27,.212,L+.018,.23,.215,EDGE)
            strip(p,L/2,7.34,.33,L-.095,.047,AMBER)


def entrance():
    # The main entry remains on the front of #50. Doors are flush with
    # its original collision. A canopy projects above the walkable street.
    p = Plane(world,3.1,30.54)
    for x in (-7.97,7.97):
        p.box(metal,x,-.95,.064,.68,3.57,.158,BRONZE)
        strip(p,x,1.28,.156,.077,2.32,SOFT)
    for j in range(6):
        u = (j-2.5)*2.43
        for k in (-1,1):
            # Transom, lit room, pivot bar, handle and latch at human scale.
            a = u+k*.582
            bay = (1 if j%2 else 4)
            x0 = bay+(.02 if k<0 else .50)
            p.panel(mall,a-.57,a+.57,-.914,2.52,.158,uv(SHOP,x0/6,(x0+.48)/6,.04,.97))
            p.box(metal,u+1.189*k,-.88,.169,.087,3.49,.139,BRONZE)
            p.box(metal,u+k*.034,-.92,.198,.051,3.45,.069,BRASS)
            p.box(metal,a,2.482,.205,1.138,.063,.083,BRASS)
            p.box(metal,u+k*.203,.69,.245,.052,1.11,.063,BRASS)
            for h in (.75,1.72):
                p.box(metal,u+k*.203,h,.207,.048,.06,.081,BRASS)
        strip(p,u,2.59,.183,2.2,.046,SOFT)
    # A tall glazed portal. Four tall lights under a heavy recessed bronze lintel.
    for x in (-9.03,9.03):
        p.box(metal,x,4.48,.36,1.18,11.64,.85,BRONZE)
        p.box(metal,x,4.48,.81,.145,11.68,.21,BRASS)
        strip(p,x,10.02,.947,.083,10.37,CHAMPAGNE)
    for j in range(10):
        x = -8.53+j*1.706
        for level,(bottom,top) in enumerate(((4.6,9.39),(9.40,14.87))):
            k = (j+level*4)%8
            p.panel(mall,x,x+1.71,bottom,top,.527,uv(ENTRY,k/8,(k+1)/8))
        p.box(metal,x,4.57,.61,.108,10.31,.209,SEAL)
        strip(p,x,9.87,.721,.029,9.34,CHAMPAGNE)
    for h in (7.38,9.39,12.49):
        p.box(metal,0,h,.599,17.31,.131,.259,SHADOW)
    p.box(metal,0,14.82,.74,19.39,1.45,1.14,BRONZE)
    p.box(metal,0,16.04,.81,19.87,.27,1.15,BRASS)
    strip(p,0,14.949,1.328,18.21,.095,GOLD)
    # The two original vertical tenant signs flank the canopy.
    p.box(metal,0,4.61,1.96,18.21,.473,4.22,BRONZE)
    p.box(metal,0,5.055,1.99,18.38,.14,4.34,SHADOW)
    strip(p,0,4.821,4.085,17.92,.114,GOLD)
    strip(p,0,5.088,4.169,18.19,.043,SOFT)
    for i in range(16):
        u = (i-7.5)*1.11
        p.box(metal,u,4.521,2,.055,.082,3.86,BRASS)
        for d in (.61,1.97,3.51):
            p.box(mall,u+.22,4.565,d,.173,.053,.15,SOFT)
    for x in (-6.21,0,6.21):
        for d in (1.02,2.56):
            p.box(metal,x,4.604,d,1.3,.026,.56,SHADOW)
            for i in (-1,0,1):
                p.box(mall,x+i*.31,4.569,d,.131,.042,.18,GOLD)


def upper():
    # Map corners 8 to 21 follow the glazed cylinder below the large display.
    # Keep the return to the left attached to the exact original radius.
    q = [(-32.86,-28.51),(-25.86,-28.31),(-25.74,-29.54),(-24.94,-30.94),
         (28.78,-30.88),(29.81,-30.42),(30.48,-29.8),(30.78,-28.43),
         (28.51,16.55),(32.92,16.55),(32.92,19.88),(32.92,21.63),
         (32.92,23.82),(32.92,26.12),(32.92,30.68),(32.6,31),
         (29.32,31),(27.25,31),(25.06,31),(23.42,31),(21.76,31),
         (20.74,31),(20.07,31),(-15.74,31),(-16.41,31),(-17.24,31),
         (-18.66,31),(-20.21,31),(-22.45,31),(-24.54,30.61),
         (-26.61,29.48),(-28.08,27.44),(-28.78,24.69),(-28.78,22.45),
         (-28.78,20.54),(-28.78,18.97),(-28.78,18.03),(-28.78,17.59),
         (-32.89,17.36)]
    for i,b in enumerate(q):
        j = (i+1)%len(q)
        a = q[j]
        bottom = HIGH if 8<=i<=20 else LOW
        p,L = edge(a,b)
        # The eave runs just below the game's own roof top, about 93.43 m AMSL.
        join(a,b,points[i],points[j],TOP)
        join(a,b,points[i],points[j],bottom)
        if 15<=i<=27:
            t = uv(FRONT,(a[0]+22.45)/55.05,(b[0]+22.45)/55.05,(bottom-LOW)/(TOP-LOW))
        elif 9<=i<=13:
            t = uv(SIDE,(30.68-a[1])/60,(30.68-b[1])/60,(bottom-LOW)/(TOP-LOW))
        elif i==7:
            t = uv(SIDE,.239,1)
        else:
            t = uv(SIDE,0,min(1,L/47))
        shell(a,b,bottom,TOP,t)
        p.box(metal,L*.5,TOP-.21,-.026,L+.079,.205,.238,LIP)
        p.box(metal,L*.5,bottom,-.008,L+.062,.251,.282,BRONZE)
        if L<5:
            continue
        # Physical expansion joints remain legible when seen edge-on.
        for pos in (24.54,38.52,45.91,53.23):
            if pos>bottom:
                p.panel(metal,0,L,pos,pos+.052,.024,TERRA,.85)
        for j in range(1,round(L/5.81)):
            off = L*j/round(L/5.81)
            p.panel(metal,off-.019,off+.019,bottom,TOP-.22,.019,TERRA)
        if i in (38,3,7):
            for j in range(round(L/4)):
                d = (j+.5)*L/round(L/4)
                p.box(metal,d,LOW,.04,.092,7.9,.141,BRONZE)
            p.box(metal,L-2.4,LOW,.19,3.18,TOP-LOW-.11,.554,EDGE)
            for j in range(10):
                p.box(metal,L-3.81+j*.308,LOW,.461,.068,TOP-LOW-.15,.064,TERRA)
    # The radial returns just under the box must not open onto an empty void.
    shell(points[8],q[8],LOW,HIGH,REVEAL)
    shell(q[21],points[21],LOW,HIGH,REVEAL)


def title(p):
    """The single store name on the photographed south elevation."""
    glyphs = {
        'T': [[(0,1),(1,1)],[(.5,1),(.5,0)]],
        'H': [[(0,0),(0,1)],[(0,.51),(1,.51)],[(1,0),(1,1)]],
        'E': [[(1,0),(0,0),(0,1),(1,1)],[(0,.506),(.85,.506)]],
        'Y': [[(0,1),(.5,.53),(1,1)],[(.5,.53),(.5,0)]],
        'N': [[(0,0),(0,1),(1,0),(1,1)]],
        'U': [[(0,1),(0,.35),(.03,.21),(.15,.075),(.31,.01),(.5,0),
               (.69,.01),(.85,.075),(.97,.21),(1,.35),(1,1)]],
        'D': [[(0,0),(0,1),(.5,1),(.74,.95),(.92,.81),(1,.64),(1,.36),
               (.92,.19),(.74,.05),(.5,0),(0,0)]],
        'A': [[(0,0),(.5,1),(1,0)],[(.141,.29),(.859,.29)]],
        'I': [[(.5,0),(.5,1)]],
    }
    n = 0
    for word,x,h,w in (('THE',-10.76,.98,.71),('HYUNDAI',-6.94,2.13,1.495)):
        for char in word:
            for path in glyphs[char]:
                for a,b in zip(path,path[1:]):
                    ax,ay = x+w*a[0],56.77+h*a[1]
                    bx,by = x+w*b[0],56.77+h*b[1]
                    dx,dy = bx-ax,by-ay
                    r = h*.078/hypot(dx,dy)
                    u,v = r*dy,-r*dx
                    shape = [(ax+u+.35*v,ay+v-.35*u),(bx+u-.35*v,by+v+.35*u),
                             (bx-u-.35*v,by-v+.35*u),(ax-u+.35*v,ay-v-.35*u)]
                    face = [p(a,b,.196+.017*(n%2)) for a,b in shape]
                    back = [p(a,b,.024) for a,b in shape]
                    mall.add(face,IVORY)
                    for i in range(4):
                        metal.add([back[i-1],back[i],face[i],face[i-1]],PEARL)
                    n += 1
            x += w*(1.25 if char == 'A' else 1.43)


def ceramics():
    front = Plane(world,0,31)
    # Long, narrow upper-level salon, set within a chamfered stone surround.
    left,right = -15.52,19.62
    mid = (left+right)/2
    front.box(metal,mid,48.33,.157,right-left+1.1,4.87,.36,TERRA)
    front.box(metal,mid,48.56,.343,right-left+.42,4.42,.218,SEAL)
    for j in range(27):
        a,b = left+j*(right-left)/27,left+(j+1)*(right-left)/27
        k = j%8
        front.panel(mall,a,b,48.87,52.62,.482,uv(CROWN,k/8,(k+1)/8))
        front.box(metal,a,48.81,.51,.088,3.92,.13,SHADOW)
    front.box(metal,mid,48.52,.429,right-left+.25,.254,.639,BRASS)
    front.box(metal,mid,52.71,.527,right-left+.22,.255,.46,SHADOW)
    strip(front,mid,48.78,.767,right-left-.3,.086,GOLD)
    strip(front,mid,48.43,.394,right-left+.38,.044,CHAMPAGNE)
    for x in (left-.08,right+.08):
        front.box(metal,x,48.4,.465,.231,4.66,.858,PEARL)
    title(front)
    # Thin turquoise inlays on the tiled wall, visible on the night elevation.
    for h,a,b in ((18.9,-22,-14.4),(24.8,-3.7,5.73),(29.14,6.68,15),
                  (35,-22,-16.9),(35.46,3.7,11.62),(36.3,-14.54,-.28),
                  (39.92,14.47,19.95),(42.71,-21.76,-17.68),(43.71,-5.8,7.34)):
        front.box(metal,(a+b)/2,h-.08,.048,b-a,.153,.076,TERRA)
        strip(front,(a+b)/2,h,.16,b-a,.152,CYAN)
    side,L = edge((28.51,16.55),(30.78,-28.43))
    for h,a,b in ((19.67,4,13),(20.3,20,25),(24.2,18,29),(29.4,9,22),
                  (33.21,2,14),(34.17,26,36),(37.8,12,21),(40.5,6,12),
                  (42.31,23,32),(44.7,29,33)):
        strip(side,(a+b)/2,h,.12,b-a,.148,CYAN)
    # The smaller rectangular screen has its own recessed frame.
    x,y,w,h = -11.73,29.46,10.61,11.85
    front.box(metal,x,y-h/2-.54,.29,w+1.04,h+1.08,.638,BRONZE)
    front.box(metal,x,y-h/2-.24,.626,w+.49,h+.48,.36,SEAL)
    strip(front,x,y,.833,w,h,INSET)
    for k in (-1,1):
        front.box(metal,x+k*(w*.5+.135),y-h/2-.23,.798,.12,h+.46,.127,BRASS)
    strip(front,x,y-h/2-.44,.633,w+.42,.076,AMBER)


def media():
    # A single image folds from the narrow front face to the longer eastern
    # return. The two faces share a continuous UV strip through a curved seam.
    corner = [(17.1,32.97)]
    for j in range(6):
        a = pi*j/10
        corner.append((32.91+1.13*sin(a),31.84+1.13*cos(a)))
    corner.append((34.04,11.79))
    spans = [edge(a,b) for a,b in zip(corner,corner[1:])]
    total = sum(d for p,d in spans)
    start = 0
    base,top = HIGH+.31,TOP-.33
    for i,(p,d) in enumerate(spans):
        stop = start+d/total
        mall.led(p,d,base,top,start,stop)
        for h in (base-.304,top):
            p.box(metal,d*.5,h,-.215,d+.014,.294,.45,SEAL)
        # End caps and the underside sit behind the pixels and join to
        # the wall. Keep the top of the media box just shy of the roof.
        wide = d>2
        depth = .99 if not wide else 2.2 if i==0 else 5.83
        p.box(metal,d*.5,HIGH+.017,-depth*.5-.202,d+.021,TOP-HIGH-.071,depth-.282,SLATE)
        if wide:
            # A recess behind the display avoids depth aliasing along the
            # fold in the elevated view, without opening the ends of the box.
            close = .01 if i==0 else d-.01
            p.box(metal,close,HIGH+.014,-.208,.05,TOP-HIGH-.06,.39,SEAL)
            count = round(d/1.29)
            for j in range(count):
                u = (j+.5)*d/count
                p.box(metal,u,HIGH-.026,-.979,.065,.083,1.61,SEAL)
                if j%3==1:
                    p.box(mall,u+.127,HIGH-.031,-1.49,.159,.062,.123,CHAMPAGNE)
        start = stop
    # A slim bezel closes the two vertical ends.
    for p,L in (spans[0],spans[-1]):
        u = 0 if p is spans[0][0] else L
        p.box(metal,u,HIGH+.062,-.072,.172,TOP-HIGH-.14,.228,SEAL)


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plinth()
    entrance()
    upper()
    ceramics()
    media()
    for m in (metal,mall):
        count = m.emit()
        print(m.name,count,'triangles')
        if bpy.data.meshes[m.name].validate(verbose=True):
            raise ValueError('Invalid mesh '+m.name)
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,
                              export_texcoords=True,export_tangents=False,export_animations=False,
                              export_materials='EXPORT',export_lights=False,export_cameras=False)


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUT)
