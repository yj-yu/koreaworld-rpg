"""Yeosu Coastal Ferry Terminal. Blender 4.3, exported with positive Y up.

    node scripts/gen-ferry-yeosu-coastal.mjs

Reuse the original footprint (51 x 27 m, public/korea/m_4_19.bin), placements
and heights of the terminal, two covered links and quay in the game. No
photographs, supplied graphics or fonts are embedded.

Visual checks
* Korea Tourism Organization, street view, bilingual sign, tiled walls,
  awning, white piers, projecting frame, two open sashes below the sign.
  https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=8b6080ea-0ecc-4da8-8adf-2c4460cd28a5
* Esri World Imagery, green deck, four blue vaults and the pair of links.
  https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/208133/448168

The roof sections, unphotographed sides, lighting and exact placement of
doors are estimates. The kerb and steps join the game's sloping terrain.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ID = 'ferry-yeosu-coastal'
N = 5
WHITE, SILVER, FRAME, DARK, INK = range(5)
RIB, TILE, PLINTH, WALK, BRICK = range(5, 10)
BLUE, CYAN, AQUA, TINT, SLATE = range(10, 15)
PANE, HALL, SUN, DOOR, LAMP = range(15, 20)
VAULT, SEAM, DECK, GRILLE, SIGN = range(20, 25)
# Day colour, roughness, metalness, evening light.
FINISHES = (
    ('e0e3e1', .45, .18, '181a1e'), ('b4bfc3', .41, .36, '10141a'),
    ('63747e', .44, .42, '141515'), ('283a49', .34, .41, '080e12'),
    ('171b1e', .55, .23, '010100'), ('bcc4c5', .38, .22, '8b816c'),
    ('989b9b', .61, .11, '151514'), ('6c7273', .76, .03, '0a0907'),
    ('969795', .78, .04, '0a0907'), ('88635e', .8, .03, '0c0705'),
    ('147eb1', .17, .3, '081624'), ('188aba', .19, .31, '0c1926'),
    ('2286ba', .17, .31, '0a1827'), ('246488', .24, .29, '374853'),
    ('245e84', .38, .27, '182432'), ('497588', .18, .26, '132c3a'),
    ('527d8b', .21, .25, '83a1ab'), ('628898', .21, .24, 'd2b384'),
    ('376074', .21, .27, 'c9c5aa'), ('fff2d9', .36, .03, 'fff3ce'),
    ('5d6ea9', .48, .21, '0c101c'), ('8f9bc8', .42, .22, '121722'),
    ('56866b', .77, .05, '090e0a'), ('70808b', .45, .39, '040606'),
    ('333a40', .33, .5, '090604'),
)
G = 3
FRONT = 13.5
X = 25.5
PIERS = [-1.9 + i * 22.4/6 for i in range(7)]
LINKS = (-10.6, 15)


def rgb(h):
    return tuple(n/255 for n in bytes.fromhex(h))


def swatch(k, x, y, glow):
    base = rgb(FINISHES[k][3 if glow else 0])
    gain = 1
    if k in (PANE, HALL, SUN, DOOR, TINT):
        if min(x, y) < 3 or max(x, y) > 60:
            return rgb('070c0d' if glow else '202c32')
        if glow:
            gain = .32 if y < 12 else (.93 if y > 51 else .77)
            if y in (12, 49):
                gain = .19
        else:
            gain = .52 + .6*y/64 + .026*math.sin(x/11)
            if 17 < y < 25 + x//17:
                gain *= .73
            if k == DOOR and y in (27, 28):
                return rgb('c5cccb')
    elif k in (BLUE, CYAN, AQUA):
        gain = (.58 if min(x, y) < 3 else 1) * (.93 + .13*y/64)
    elif k == RIB:
        gain = (.69, 1.12, .96, .97, 1, .99, 1, .98)[x%8]
    elif k == GRILLE:
        gain = .57 if y%4 in (1, 2) else 1.16
    elif k in (WALK, BRICK):
        gain = .73 if y%8 == 0 or (x+8*(y//8))%16 == 0 else 1
    elif k == TILE:
        gain = .66 if x in (1, 2) or y in (1, 2) else 1
    elif k == VAULT:
        gain = .8 if x%16 == 0 else (1.1 if x%16 == 1 else 1)
    return tuple(min(v*gain, 1) for v in base)




def material():
    mat = bpy.data.materials.new('Ceramic facing, harbour glass, steel and lobby light')
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new

    def texture(name, n, sample, raw=False):
        data = bpy.data.images.new(name, width=n, height=n, alpha=False)
        if raw:
            data.colorspace_settings.name = 'Non-Color'
        data.pixels.foreach_set([v for y in range(n) for x in range(n)
                                 for v in (*sample(x,y), 1)])
        data.update()
        data.pack()
        tex = nodes.new('ShaderNodeTexImage')
        tex.interpolation = 'Closest'
        tex.extension = 'EXTEND'
        tex.image = data
        return tex.outputs['Color']

    def atlas(name, glow):
        return texture(name, N*64, lambda x,y:
                       swatch(x//64 + N*(y//64), x%64, y%64, glow))

    shader = nodes.get('Principled BSDF')
    split = nodes.new('ShaderNodeSeparateColor')
    rm = texture('Terminal finishes', N, lambda x,y: (1, *FINISHES[x+y*N][1:3]), True)
    link(rm, split.inputs[0])
    link(split.outputs[1], shader.inputs['Roughness'])
    link(split.outputs[2], shader.inputs['Metallic'])
    link(atlas('Terminal panels', False), shader.inputs['Base Color'])
    link(atlas('Terminal windows and lamps', True), shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1
    return mat


verts, faces, uvs, levels = [], [], [], []
UV = ((0,0), (1,0), (1,1), (0,1))


def face(k, points, detail=False, uv=UV):
    a = len(verts)
    for (x,y,z), (u,v) in zip(points, uv, strict=True):
        verts.append((x, -z, y))
        uvs.append(((64*(k%N)+1.45+61.1*u)/(N*64), (64*(k//N)+1.45+61.1*v)/(N*64)))
        levels.append(int(detail))
    faces.append(tuple(range(a, len(verts))))


def wall(k, a, b, z, y, h, detail=False):
    face(k, [(b,y,z), (a,y,z), (a,h,z), (b,h,z)], detail)


def end(k, x, a, b, y, h, detail=False):
    face(k, [(x,y,a), (x,y,b), (x,h,b), (x,h,a)], detail)


def plane(k, a, b, p, q, y, detail=False):
    face(k, [(a,y,q), (b,y,q), (b,y,p), (a,y,p)], detail)


def plate(k, a, b, p, q, y, h, detail=True):
    plane(k,a,b,p,q,h,detail)
    plane(k,a,b,q,p,y,detail)
    end(k,a,p,q,y,h,detail)
    end(k,b,q,p,y,h,detail)
    wall(k,a,b,p,y,h,detail)
    wall(k,b,a,q,y,h,detail)


def beam(k, p, q, r, detail=True, sides=4):
    """A square hollow section, or a round column when sides is larger."""
    p, q = Vector(p), Vector(q)
    t = (q-p).normalized()
    u = t.cross(Vector((0,0,1) if abs(t.z) < .95 else (0,1,0))).normalized()
    v = t.cross(u)
    def point(i):
        a = (i+.5)*math.tau/sides
        return (r/math.cos(math.pi/sides))*(math.cos(a)*u + math.sin(a)*v)
    for i in range(sides):
        a,b = point(i), point(i+1)
        face(k,[p+a,p+b,q+b,q+a],detail)


def bays(a, b, n):
    for i in range(n):
        yield i, a+(b-a)*i/n, a+(b-a)*(i+1)/n


def triangle(k, points, detail=False):
    face(k, points, detail, UV[:3])


def ribbon(x, y, line, depth, width, height, stroke, detail=False):
    """Face and dark return of a raised metal letter."""
    def pt(a, b):
        return (x+a*width, y+b*height, depth)

    def raised(points):
        face(SIGN, points, detail)
        for (a,b,_), (c,d,_) in zip(points, points[1:]+points[:1]):
            face(INK, [(a,b,13.782), (c,d,13.782), (c,d,depth), (a,b,depth)], True)

    r = stroke/2
    if line[0] == 'o':
        _,a,b,c,d = line
        def ring(i, s):
            t = math.tau*i/12
            return pt((a+c)/2+math.cos(t)*((c-a)/2+s),
                      (b+d)/2+math.sin(t)*((d-b)/2+s))
        for i in range(12):
            face(SIGN, [ring(i,-r),ring(i,r),ring(i+1,r),ring(i+1,-r)],detail)
            for s in [r,-r]:
                x0,y0,_ = ring(i if s>0 else i+1, s)
                x1,y1,_ = ring(i+1 if s>0 else i, s)
                face(INK, [(x0,y0,13.782),(x1,y1,13.782),(x1,y1,depth),(x0,y0,depth)],True)
        return
    a,b,c,d = line
    t = math.hypot(c-a, d-b)
    u,v = (c-a)*r/t, (d-b)*r/t
    raised([pt(a-u+v,b-v-u),pt(c+u+v,d+v-u),pt(c+u-v,d+v+u),pt(a-u-v,b-v+u)])


# Hand-drawn strokes in a 6 x 9 cell. Only the visible English subtitle.
LATIN = {
    'Y':'093569 3530', 'E':'69090060 0565', 'O':'195968615010010819',
    'S':'685919080615546361501001', 'U':'090110506169', 'C':'6959190801105061',
    'A':'00294960 1353', 'T':'0969 3930', 'L':'090060', 'F':'000969 0565',
    'R':'00095968655404 3460', 'M':'0009336960', 'I':'193959 3930 1050',
    'N':'00096069', ' ':'',
}


def sign(letters):
    plate(RIB,-20.6,-5,13.54,13.79,8.96,11.38,False)
    for y in (8.91,11.34):
        plate(WHITE,-20.7,-4.9,13.72,13.87,y,y+.1,False)
    for x in (-20.7,-5.01):
        plate(WHITE,x,x+.11,13.72,13.87,9.01,11.34,False)
    for i, a, b in bays(-20.58,-5.02,89):
        wall(SILVER,a+.033,a,13.797,9.01,11.34,True)
    for i, rows in enumerate(letters):
        for line in rows:
            ribbon(-19.67+i*1.402,9.945,line,13.958,1.17,1.05,.126)
    subtitle = 'YEOSU COASTAL FERRY TERMINAL'
    for i,c in enumerate(subtitle):
        for path in LATIN[c].split():
            for n in range(0,len(path)-2,2):
                seg = [int(p) for p in path[n:n+4]]
                ribbon(-19.65+i*.496,9.285,seg,13.909,.058,.051,1.14,True)



def door(x, side):
    """Place the four street doors in the gaps between the tapering piers."""
    y = 3.14 if side > 0 else 3.06
    z = side * FRONT
    def strip(k, a, b, d, h, t, detail=True):
        wall(k,x+side*b,x+side*a,z+side*d,y+h,y+t,detail)

    def frame(k, a, b, d, h, t, detail=True):
        plate(k,x+a,x+b,min(z,z+side*d),max(z,z+side*d),y+h,y+t,detail)

    frame(DARK,-1.37,1.37,.08,0,2.94,False)
    frame(SILVER,-1.41,1.41,.17,2.48,2.74,False)
    strip(TINT,-1.28,1.28,.09,2.74,2.91,False)
    frame(FRAME,-1.31,1.31,.15,.015,.063)
    for i in (-1,1):
        a = .635*i
        b = 1.285*i
        frame(SILVER,b-.045,b+.045,.15,.06,2.48,False)
        strip(DOOR,a-.596,a+.596,.094,.07,2.445,False)
        strip(SILVER,a-.596,a+.596,.103,1.079,1.127)
        c = .208*i
        for h in (.87,1.49):
            frame(FRAME,c-.022,c+.022,.17,h,h+.046)
        plate(SILVER,c+x-.023,c+x+.023,side*13.67-.023,side*13.67+.023,y+.87,y+1.536)
    strip(LAMP,-.94,.94,.174,2.54,2.58)


def upper_glass():
    for i,a,b in bays(-X,X,26):
        for j,p,q in bays(7.58,11.56,5):
            k = (BLUE,CYAN,AQUA)[(i*5+j*2)%3 if j != 2 else (i//5)%3]
            open_sash = j == 1 and i in (5,7)
            if j == 1 and 13 <= i <= 18:
                k = TINT
                for h in (p,q-.048):
                    wall(DARK,b,a,13.579,h,h+.048,True)
            wall(DARK if open_sash else k,b,a,13.54,p,q)
            if open_sash:
                # Hinge at the head. The open lower edge has its own reveal.
                lo,hi = 13.82,13.58
                for u,v in ((a+.036,a+.1),(b-.1,b-.036)):
                    face(FRAME,[(u,p,lo),(v,p,lo),(v,q,hi),(u,q,hi)])
                face(TINT,[(a+.1,p,lo),(b-.1,p,lo),(b-.1,q,hi),(a+.1,q,hi)])
                plate(DARK,a+.03,b-.03,lo-.065,lo+.026,p-.01,p+.069)
                for x in (a+.064,b-.064):
                    beam(FRAME,(x,p+.12,13.55),(x,p+.29,lo-.07),.019)
    triangle(WHITE,[(-X,7.58,13.61),(-X+2.2,7.58,13.61),(-X,11.56,13.61)])


def hall():
    # The darker infill sits behind the grey ceramic facing. The picture
    # window has five continuous bays and a single horizontal transom.
    wall(PLINTH,X,-X,13.44,0,3.36)
    wall(DARK,X,-X,13.434,3.36,6.86)
    for u,v,n in [(-X,-21.1,2),(-9.1,-1.9,4),(20.5,X,3)]:
        for i,a,b in bays(u,v,n):
            for j,p,q in bays(3.1,6.86,4):
                wall(TILE,b,a,13.538,p,q)
    for i,a,b in bays(-21.1,-9.1,5):
        wall((PANE,HALL,SUN,HALL,PANE)[i],b,a,13.51,3.36,6.67)
        plate(FRAME,a-.032,a+.032,13.465,13.622,3.36,6.68)
    for h in (3.32,4.934,6.62):
        plate(SILVER,-21.16,-9.04,13.44,13.636,h,h+.084,False)
    plate(TILE,-21.1,-9.1,13.44,13.59,6.68,6.856,False)
    plate(FRAME,-9.132,-9.068,13.44,13.622,3.36,6.68)
    for i,(a,b) in enumerate(zip(PIERS,PIERS[1:])):
        for j,u,v in bays(a,b,3):
            wall((HALL,PANE,SUN)[(i+j)%3],v,u,13.51,3.14,6.62)
            wall(SILVER,u+.044,u-.044,13.582,3.14,6.626,True)
        plate(FRAME,a-.102,a+.102,13.44,13.65,3.14,6.67)
        if i in (1,2,4,5):
            door((a+b)/2,1)
    plate(FRAME,20.398,20.602,13.44,13.65,3.14,6.67)
    upper_glass()
    for side in (-1,1):
        z = side*13.78
        plate(WHITE,-25.98,25.98,z-.27,z+.27,6.85,7.58,False)
        for i,a,b in bays(-25.98,25.98,26):
            if i:
                plate(SILVER,a,a+.028,z-.282,z+.282,6.86,7.573)
        x = X*side
        end(PLINTH,x,side*FRONT,-side*FRONT,0,3.12)
        for i,a,b in bays(-FRONT,FRONT,14):
            for j,p,q in bays(3.12,6.85,4):
                end(TILE,x,side*b,side*a,p,q)
            for j,p,q in bays(7.58,11.56,5):
                k = TINT if j==1 and i in (2,3,7,8,11) else (BLUE,AQUA,CYAN)[(i+j)%3]
                end(k,x,side*b,side*a,p,q)
        plate(WHITE,x-.55,x+.55,-13.51,13.51,6.85,7.58,False)
        for i,a,b in bays(-12.1,12.1,5):
            for j,u,v in bays(a+.54,b-.54,3):
                end((PANE,HALL,SUN)[(i+j)%3],x+.054*side,side*v,side*u,4,6.16)
                end(SILVER,x+.083*side,side*(u+.04),side*(u-.04),4,6.16,True)
            plate(FRAME,x-.18,x+.18,a+.5,b-.5,3.897,4.016)
    # Waterside with a long shaded strip window above the link roofs.
    wall(PLINTH,-X,X,-FRONT,0,3.12)
    for i,a,b in bays(-X,X,26):
        for j,p,q in bays(3.12,6.85,4):
            wall(TILE,a,b,-FRONT,p,q)
    for i,a,b in bays(-24.66,24.66,8):
        for j,u,v in bays(a+.6,b-.6,4):
            wall((HALL,PANE,SUN)[(i+j)%3],u,v,-13.547,3.56,6.34)
        plate(FRAME,a+.51,b-.51,-13.7,-13.49,3.475,3.583)
    for x in LINKS:
        door(x,-1)
    wall(WHITE,-X,X,-FRONT,7.58,11.56)
    for i,a,b in bays(-24.62,24.62,24):
        wall((PANE,HALL,PANE)[i%3],a,b,-13.551,8.4,10.5)
        wall(SILVER,a-.065,a+.065,-13.61,8.4,10.5,True)
    plate(FRAME,-24.67,24.67,-13.77,-13.485,8.31,8.419)



def canopy():
    # The edge visible in the street photo is a single fascia. The fold
    # runs along the street, with a short level return against the hall.
    left,right = -2.4,21
    profile = [(13.48,7.4),(14.78,7.4),(18.9,7.91)]
    for (p,y),(q,h) in zip(profile,profile[1:]):
        face(SLATE,[(left,h,q),(right,h,q),(right,y,p),(left,y,p)])
        face(FRAME,[(left,y-.55,p),(right,y-.55,p),(right,h-.55,q),(left,h-.55,q)])
        for i,a,b in bays(left,right,26):
            face(DARK,[(a,y-.562,p),(a+.028,y-.562,p),
                       (a+.028,h-.562,q),(a,h-.562,q)],True)
        for x in (left,right):
            pts = [(x,y-.55,p),(x,h-.55,q),(x,h,q),(x,y,p)]
            face(SLATE,pts if x==left else pts[::-1])
    wall(SLATE,right,left,18.9,7.36,7.91)
    plate(BLUE,left,right,18.87,18.924,7.34,7.402)
    plate(SILVER,left,right,18.87,18.924,7.872,7.929)
    for i,a,b in bays(left,right,13):
        wall(DARK,a+.021,a,18.919,7.41,7.86,True)
    for a,b in zip(PIERS,PIERS[1:]):
        x = (a+b)/2
        for z in (15.42,17.76):
            h = 6.85+.51*(z-14.78)/4.12
            plate(DARK,x-.565,x+.565,z-.159,z+.159,h-.071,h+.038)
            plate(LAMP,x-.491,x+.491,z-.106,z+.106,h-.084,h-.065)
    # Lean away from the hall and widen towards the head. Horizontal joints
    # divide the pier facing into four courses. Feet fit the old obstacles.
    for x in PIERS:
        def edge(i,t,w):
            return (x+(1 if i in (1,2) else -1)*(.3+.198*t+w),
                    3.14+4.183*t,
                    17.96+.335*t+(1 if i in (0,1) else -1)*(.242+.064*t+w))
        plate(PLINTH,x-.352,x+.352,17.661,18.293,3.117,3.31,False)
        for i in range(4):
            j = (i+1)%4
            face(WHITE,[edge(i,0,0),edge(j,0,0),edge(j,1,0),edge(i,1,0)])
            for t in (.252,.497,.745,.957):
                face(FRAME,[edge(i,t,.008),edge(j,t,.008),
                            edge(j,t+.006,.008),edge(i,t+.006,.008)],True)
        plate(SILVER,x-.5,x+.5,17.952,18.63,7.199,7.345)


def lantern():
    # The opening at the left return lets the end of the vault be seen.
    plate(DARK,11.2,19.6,6,15.7,13.6,14.3,False)
    plate(DARK,19.11,19.6,6,15.7,8.2,13.601,False)
    plate(DARK,11.2,19.123,13.52,15.7,8.2,8.7,False)
    plate(DARK,11.2,11.56,15.31,15.7,8.69,13.6,False)
    for i,a,b in bays(11.56,19.11,5):
        for j,p,q in bays(8.7,13.6,4):
            wall((PANE,TINT,HALL,PANE,PANE)[i],b,a,15.397,p,q)
        plate(FRAME,a-.036,a+.036,15.372,15.547,8.72,13.61)
        wall(FRAME,a+.019,a-.019,15.71,13.642,14.27,True)
    for j,p,q in bays(8.7,13.6,4):
        plate(DARK,11.31,19.128,15.32,15.565,p-.035,p+.035)
    for i in range(6):
        y = 9.15+i*.74
        plate(FRAME,11.24,11.461,13.478,15.364,y,y+.088)
    for i,p,q in bays(6.05,15.64,5):
        end(TINT,19.62,q,p,9.145,13.52)
        end(FRAME,19.65,p+.044,p,9.08,14.24,True)


def coping():
    plane(DECK,-23.2,23.2,-12.6,12.6,12.2)
    profile = [(0,11.56),(.28,11.65),(.495,11.78),(.6,11.97),
               (.6,12.35),(.51,12.56),(.28,12.76),(0,12.85),(-1,12.9),(-1,12.2)]
    def ring(offset, y):
        x = X + (offset if offset>=0 else -2.3)
        z = FRONT + (offset if offset>=0 else -.9)
        return [(-x,y,z),(x,y,z),(x,y,-z),(-x,y,-z)]
    for i,((p,y),(q,h)) in enumerate(zip(profile,profile[1:])):
        low,high = ring(p,y),ring(q,h)
        for k in range(4):
            j = (k+1)%4
            face(SILVER if i in (0,1,8) else WHITE,[low[k],low[j],high[j],high[k]])
    for s in (-1,1):
        for i,a,b in bays(-25.99,25.99,30):
            wall(SILVER,s*(a+.024),s*a,s*14.116,11.97,12.35,True)
        for i,a,b in bays(-13.994,13.994,15):
            end(SILVER,s*26.12,s*(a+.028),s*a,11.97,12.35,True)
    railing(-22.9,8.4,13.075,12.841,.904,12)


def railing(a, b, z, y, height, count, along_x=True):
    def p(t,h):
        return (t,y+h,z) if along_x else (z,y+h,t)
    for dh in (.46,1):
        beam(SILVER,p(a,height*dh),p(b,height*dh),.034)
    for i in range(count+1):
        t = a+(b-a)*i/count
        beam(FRAME,p(t,0),p(t,height),.039)



def vault(a,b,z1,rise,n):
    z0,y = -6.9,13.7
    def point(i,z,h=0):
        t = math.pi*i/n
        return ((a+b)/2-(b-a)/2*math.cos(t),y+h+rise*math.sin(t),z)
    for i in range(n):
        face(VAULT,[point(i,z1),point(i+1,z1),point(i+1,z0),point(i,z0)])
        for z in (z0,z1):
            edge = [point(i,z),point(i+1,z)]
            if i+1<n:
                edge.append((edge[1][0],y,z))
            if i>0:
                edge.append((edge[0][0],y,z))
            if z==z1:
                edge.reverse()
            (triangle if len(edge)==3 else face)(SILVER,edge)
        for j in range(5):
            z = z0+.074 + (z1-z0-.148)*j/4
            face(SEAM,[point(i,z+.06,.036),point(i+1,z+.06,.036),
                       point(i+1,z-.06,.036),point(i,z-.06,.036)],True)


def roof():
    for a,b,q in ((-16,9.4,8.8),(10.6,18.6,12.5)):
        for z in (-6.6,q):
            for i,u,v in bays(a,b,round((b-a)/2)):
                wall(HALL if i%3==1 else PANE,*((v,u) if z>0 else (u,v)),z,12.2,13.7)
            plate(WHITE,a-.24,b+.24,z-.27,z+.27,13.52,13.723,False)
        for x in (a,b):
            for i,u,v in bays(-6.6,q,8):
                end(PANE,x,*((u,v) if x==a else (v,u)),12.2,13.7)
            plate(WHITE,x-.27,x+.27,-6.49,q-.18,13.52,13.713,False)
    vault(-16.3,-7.4,9.1,1.1,10)
    vault(-7.4,5.9,9.1,1.664,14)
    vault(5.9,9.7,9.1,.6,8)
    vault(10.3,18.9,12.7,1.5,12)
    plate(SILVER,19.8,21.4,-6.6,6,12.18,14.19,False)
    plate(WHITE,19.68,21.52,-6.72,6.12,14.19,14.29)
    for i,p,q in bays(-6,5.4,5):
        end(GRILLE,21.416,q-.14,p+.14,12.75,13.94,True)
    for x,z in ((-20.4,6),(-20.4,2),(-12,11),(-8,11)):
        plate(SILVER,x-1,x+1,z-.7,z+.7,12.18,13.4,False)
        for s in (-1,1):
            wall(GRILLE,x+s*.876,x-s*.876,z+s*.714,12.378,13.298,True)
            beam(FRAME,(x+s*.65,12.26,z-.688),(x+s*.65,12.26,z-1.29),.076)
        for i in range(12):
            def vent(j,r):
                t = j*math.tau/12
                return (x+r*math.cos(t),13.423,z-r*math.sin(t))
            face(FRAME,[vent(i,.37),vent(i,.573),vent(i+1,.573),vent(i+1,.37)],True)
            triangle(GRILLE,[vent(i,0),vent(i,.37),vent(i+1,.37)],True)


def quay():
    plate(WALK,-26.1,26.1,-19.1,-13.5,0,3.06,False)
    plate(WALK,-33,29,-32.2,-26.4,0,3.06,False)
    for x in LINKS:
        plate(WALK,x-3,x+3,-26.4,-19.1,0,3.05,False)
        # A shallow folded sheet over each link, with separate flashings.
        for s in (-1,1):
            u,v = x,x+s*3.6
            pts = [(u,6.79,-13.53),(v,6.63,-13.53),(v,6.63,-26.2),(u,6.79,-26.2)]
            face(VAULT,pts if s>0 else pts[::-1])
            face(SILVER,[(a,b-.17,c) for a,b,c in (pts[::-1] if s>0 else pts)])
            for z in (-13.54,-26.2):
                a,b = (u,v) if s*(z+19)>0 else (v,u)
                h = lambda a: 6.79 if a==x else 6.63
                face(SILVER,[(a,h(a)-.17,z),(b,h(b)-.17,z),(b,h(b),z),(a,h(a),z)])
            plate(WHITE,v-.06,v+.06,-26.2,-13.5,6.27,6.656,False)
            c = x+s*2.88
            for z in (-25.13,-19.59,-15.1):
                beam(SILVER,(c,3.05,z),(c,6.53,z),.103,False,6)
                beam(FRAME,(c,5.92,z),(c-s*.48,6.5,z),.062)
            railing(-26.23,-19.224,c,3.05,1.02,3,False)
        for z in (-23.69,-20.264,-16.83):
            plate(WHITE,x-3.5,x+3.5,z-.075,z+.075,6.363,6.541)
            plate(LAMP,x-.725,x+.725,z-.085,z+.085,6.294,6.372)
    left,right = -33.2,29.2
    for s in (-1,1):
        z = -29.4+s*3.4
        a,b = (left,right) if s>0 else (right,left)
        for i,u,v in bays(a,b,20):
            face(VAULT,[(u,6.55,z),(v,6.55,z),(v,7.15,-29.4),(u,7.15,-29.4)])
        plate(WHITE,left,right,z-.06,z+.06,6.35,6.594,False)
        for i in range(10):
            x = -32.4+i*6.8
            p = z-s*.5
            beam(SILVER,(x,3.031,p),(x,6.433,p),.119,False,6)
            plate(PLINTH,x-.15,x+.15,p-.15,p+.15,0,3.27,False)
            beam(FRAME,(x,5.788,p),(x,6.389,p-s*.713),.067)
    plane(SILVER,left,right,-26,-32.8,6.4)
    plate(SEAM,left,right,-29.52,-29.28,7.108,7.182)
    for x in (left,right):
        a,b = (-32.8,-26) if x<0 else (-26,-32.8)
        end(WHITE,x,a,b,6.4,6.55)
        triangle(SILVER,[(x,6.55,a),(x,6.55,b),(x,7.15,-29.4)])
    for i in range(10):
        x = -32.4+6.8*i
        plate(FRAME,x-.08,x+.08,-32.4,-26.415,6.186,6.417)
        plate(LAMP,x-.113,x+.113,-30.119,-28.681,6.136,6.208)
    # Keep both openings clear of the support at x=15.2.
    for a,b in ((-33,-12),(-8,12.436),(15.27,29)):
        railing(a,b,-32.014,3.06,1.075,round((b-a)/2.45))



# The ground anchor is the outer edge of the front ramp, at (3.25, 22).
# Its height above the model datum is 0.0419 m on the fitted terrain.
# This also seats the back landing on the offline coast at low detail.
def forecourt():
    plate(PLINTH,-2.4,21,13.5,18.7,0,3.136,False)
    plate(SILVER,-2.4,21,18.658,18.7,3.09,3.142)
    for i,a,b in bays(-2.4,21,8):
        for j,p,q in bays(13.5,18.7,3):
            plane(WALK,a,b,p,q,3.14)
    plate(TILE,-5,-2.4,17.9,18.2,0,3.5,False)
    railing(-4.894,-2.482,18.05,3.5,.573,3)
    # The original level forecourt buried the windows to the left and left
    # a metre drop at the right door. Lay brickwork on the grade instead.
    marks = [(-26.1,.06,.69),(-21,.202,.76),(-13,.209,.758),
             (-9,.127,.689),(-5,-.022,.543),(-2.4,-.169,.395),
             (0,-.307,.259),(1.833,-.409,.154),(5.567,-.626,-.058),
             (9.3,-.784,-.269),(13.033,-.961,-.48),(16.767,-1.161,-.66),
             (21,-1.404,-.859),(26.1,-1.744,-1.148)]
    for i,((a,y,p),(b,h,q)) in enumerate(zip(marks,marks[1:])):
        for j,u,v in bays(13.5,22.5,6):
            def level(x,z):
                lo,hi = (y,p) if x==a else (h,q)
                return (x,3.045+lo+(hi-lo)*(z-13.5)/9,z)
            face(BRICK if i%3==1 else WALK,[level(a,v),level(b,v),level(b,u),level(a,u)])
        # Return the outermost course into the ground, even at a kerb.
        face(PLINTH,[(a,1.72,22.5),(b,1.72,22.5),(b,3.045+q,22.5),(a,3.045+p,22.5)])
        if a==-26.1 or b==26.1:
            lo,hi = (level(a,13.5),level(a,22.5)) if a<0 else (level(b,22.5),level(b,13.5))
            face(PLINTH,[(lo[0],1.72,lo[2]),(hi[0],1.72,hi[2]),hi,lo])
    # A shallow continuous approach to the first pair of sliding doors.
    x0,x1 = PIERS[1:3]
    face(WALK,[(x0,2.97,22.5),(x1,2.97,22.5),(x1,3.14,18.7),(x0,3.14,18.7)])
    for a,b in ((x0,22.5),(x1,18.7)):
        c = 41.2-b
        y,h = (3.14,2.97) if b<20 else (2.97,3.14)
        face(PLINTH,[(a,2.46,c),(a,2.46,b),(a,y,b),(a,h,c)])
    for i in range(6):
        p = 18.7+.45*i
        h = 3.14-.16*(i+1)
        plate(PLINTH,x1,21,p,p+.45,1.8,h,False)
        plate(SILVER,x1,21,p+.367,p+.4495,h-.034,h+.006)
        for j,a,b in bays(x1,21,8):
            plane(TILE,a,b,p,p+.369,h+.004,True)
    railing(13.88,18.3,20.789,3.14,.95,3,False)


def quay_steps():
    # The level quay is roughly 2 m above the game terrain on the north
    # return. Leave the two original covered links free at the landings.
    for i in range(12):
        x,h = -26.1-.4*i,3.06-.16*(i+1)
        plate(PLINTH,x-.4,x,-18.7,-14.2,.655,h,False)
        plate(SILVER,x-.3995,x-.316,-18.7,-14.2,h-.036,h+.006)
        for j,p,q in bays(-18.7,-14.2,3):
            plane(TILE,x-.317,x,p,q,h+.004,True)
    for z in (-18.61,-14.29):
        for h in (.477,.996):
            beam(SILVER,(-30.78,1.2+h,z),(-26.126,3.062+h,z),.034,False,6)
        for i in (0,3,6,9,11):
            x,h = -26.226-i*.4,3.06-(i+1)*.16
            beam(FRAME,(x,h,z),(x,h+1.114,z),.047,False)
            plate(SILVER,x-.09,x+.09,z-.081,z+.081,h,h+.071)


def build():
    if '--' not in sys.argv or len(sys.argv) != sys.argv.index('--')+3:
        raise SystemExit('Run node scripts/gen-ferry-yeosu-coastal.mjs')
    output = Path(sys.argv[-2])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hall()
    sign(json.loads(sys.argv[-1]))
    canopy()
    lantern()
    coping()
    roof()
    quay()
    quay_steps()
    forecourt()

    mesh = bpy.data.meshes.new('Folded canopy, tiled hall, barrel vaults and quay')
    mesh.from_pydata(verts,[],faces)
    if mesh.validate() or len(mesh.loops) != len(uvs):
        raise RuntimeError('Invalid ferry terminal surfaces')
    detail = mesh.attributes.new(name='_DETAIL',type='FLOAT',domain='POINT')
    detail.data.foreach_set('value',levels)
    mesh.uv_layers.new(name='Panels').data.foreach_set('uv',[v for uv in uvs for v in uv])
    mesh.materials.append(material())
    obj = bpy.data.objects.new(ID,mesh)
    bpy.context.collection.objects.link(obj)
    print('Triangles at distance and in full', sum(len(f)-2 for f in faces if not levels[f[0]]),
          sum(len(f)-2 for f in faces))
    if bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_yup=True,
                                 export_animations=False,export_cameras=False,export_lights=False,
                                 export_tangents=False,export_apply=True,export_attributes=True) != {'FINISHED'}:
        raise RuntimeError('GLB export failed')


if __name__ == '__main__':
    build()
