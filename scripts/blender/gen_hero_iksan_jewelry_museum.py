"""Iksan Jewelry Museum. Run node scripts/gen-iksan-jewelry-museum.mjs.

The original Honam construction in that script supplies the cut pyramid,
low block, vaults, hall and shops. Local X points along the long exhibition
hall. The street faces +Z and the pyramid overlooks the forecourt on -X.

Visual source: Academy of Korean Studies, Digital Iksan Encyclopedia.
https://iksan.grandculture.net/iksan/toc/GC07501092
GC075P01919 visitor map and name, GC075P01920 diagonal glazing, V supports
and stone flanks, GC075P01921 arched link, GC075P01922 and GC075P01923
ochre window bay and dark ground floor on the ring plaza side.

The frame spacing, door and sign locations, materials and night lighting
are estimates. The lower four treads at the downhill end match the game
terrain. Both reference photographs GC075P01920 and GC075P01922 are
daylight views. The cool roof wash, window light and spill on the steps
are lighting estimates, not documented fixtures or measured brightness.
No source photograph, map or external artwork is included.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ID = 'iksan-jewelry-museum'
N = 4
CORE, LIGHT, JADE, SPAR = range(4)
WHITE, ALU, STEEL, TRIM = range(4,8)
GLASS, LOBBY, LAMP, OCHRE = range(8,12)
GRANITE, PLINTH, PAVING, RED = range(12,16)
FINISHES = (
    # Day colour, roughness, metalness, night light.
    ('ffffff', .68, .03, '080706'), ('ffffff', .29, .14, 'ccb991'),
    ('ffffff', .19, .27, '0d2133'), ('cddce1', .32, .43, '46626d'),
    ('dddeda', .55, .08, '1b1b1b'), ('b7c2c5', .37, .53, '2c373f'),
    ('5e717e', .39, .48, '161c20'), ('222e3a', .49, .27, '040508'),
    ('32627b', .21, .33, '183244'), ('4d7985', .23, .28, 'b19d73'),
    ('fff4d7', .42, .11, 'ffefc6'), ('c8945c', .61, .07, '3c3022'),
    ('cecdca', .75, .04, '111111'), ('878785', .82, .03, '080a0b'),
    ('a7a3a0', .75, .05, '110e0b'), ('a0482c', .54, .24, '311008'),
)


def rgb(h):
    return tuple(n / 255 for n in bytes.fromhex(h))


def pool(u, v):
    """Soft light on the 19.5 m landing from its seven existing canopy lamps."""
    x = -33.3 + 19.5*u
    across = sum(math.exp(-((x-(-27.93 + (i+.5)*9.86/7))/1.26)**2)
                 for i in range(7))
    return .62*across*math.exp(-((4*v-2.12)/1.83)**2)


def night(k, x, y):
    # Coordinates within the same padded 64 px swatch as the day material.
    u = min(1,max(0,(x-1)/61))
    v = min(1,max(0,(y-1)/61))
    if k == JADE:
        # Four continuous slopes, not one repeat on every cut triangle.
        # Give the glazed foot a cool wash over the lamp bays and let it
        # fade up the roof, picking out the mitres against the night sky.
        edge = max(0, 1-v-abs(2*u-1))
        toe = (.72+.28*math.cos((u-.5)*math.tau*6.5))*math.exp(-3.7*v)
        rim = math.exp(-21*edge)
        t = .46+.6*toe+.37*rim+.11*v
        return (.128*t, .382*t, .535*t)
    if k == CORE and .23 < u < .35:
        # Reflected sky along the four original steel corner posts.
        return (.22+.11*v, .33+.1*v, .394+.067*v)
    if k in (CORE, LIGHT) and u >= .35:
        # The plaza glazing uses the right side of two plain white swatches.
        # Hold back the opaque sill. Light the ceiling inside the frame.
        f = min(1, max(0, (u-.4)/.6))
        edge = min(f, 1-f, v, 1-v)
        lintel = math.exp(-((v-.84)/.095)**2)
        g = (.21+.64*v+.28*lintel)*min(1,.14+12*edge)
        if k == LIGHT:
            return (.84*g, .71*g, .49*g)
        return (.076+.17*g, .115+.17*g, .15+.14*g)
    if k in (GLASS, LOBBY):
        if min(x,y) < 3 or max(x,y) > 60:
            return rgb('020307')
        # Light seen behind the glazing, with a dark sill, a deep reveal,
        # and a narrow reflection near the head of each door.
        inset = min(1, 9*min(u,1-u,v,1-v))
        strip = math.exp(-((v-.82)/.063)**2)
        g = (.3+.52*v+.20*strip+.12*math.exp(-((v-.14)/.11)**2))*inset
        if k == LOBBY:
            g *= .86 + .14*math.exp(-((u-.38)/.37)**2)
            return (.995*g, .84*g, .60*g)
        # Soft, warm reflection at the height of the canopy strips. Their
        # centre is at z = 36.98 m on the glass from 35.23 to 37.91 m.
        spill = math.exp(-((u-.5)/.4)**2 - ((v-.653)/.14)**2)
        return (.07+.20*g+.125*spill, .15+.18*g+.071*spill, .20+.16*g+.022*spill)
    if k == PAVING:
        g = pool(u,v) * (.77 if y%8 == 0 or (x+8*(y//8))%16 == 0 else 1)
        return (.072+.41*g, .064+.313*g, .06+.18*g)
    if k in (WHITE, PLINTH) and v >= .35:
        # Step edges and risers take a little light from the landing. Dim
        # toward the last steps and leave the unlit stone at both sides.
        g = pool(u, .20)*(.19+.81*((v-.40)/.60)**2)
        if k == WHITE:
            return (.16+.48*g, .17+.32*g, .179+.16*g)
        return (.084+.31*g, .083+.22*g, .087+.105*g)
    return rgb(FINISHES[k][3])


def swatch(k, x, y, glow):
    if glow and k in (JADE, CORE, LIGHT, GLASS, LOBBY, PAVING, WHITE, PLINTH):
        return night(k, x, y)
    base = rgb(FINISHES[k][3 if glow else 0])
    gain = 1
    if k in (GLASS, LOBBY):
        if min(x,y) < 3 or max(x,y) > 60:
            return rgb('1a232b')
        gain = (.61+.52*y/64)*(.72 if 11+x//10 < y < 18+x//10 else 1)
    elif k == GRANITE:
        gain = .68 if x < 3 or y < 3 else .971 + .035*((x*19+y*3)%79)/79
    elif k == PAVING:
        gain = .76 if y%8 == 0 or (x+8*(y//8))%16 == 0 else 1
    elif k == OCHRE:
        gain = .81 if x%16 == 0 or y in (19,43) else 1
    return tuple(min(v*gain, 1) for v in base)


def material():
    mat = bpy.data.materials.new('Crystal glass, gallery stone, steel and lobby light')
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
    rm = texture('Museum finishes', N, lambda x,y: (1, *FINISHES[x+y*N][1:3]), True)
    link(rm, split.inputs[0])
    link(split.outputs[1], shader.inputs['Roughness'])
    link(split.outputs[2], shader.inputs['Metallic'])
    link(atlas('Museum panels', False), shader.inputs['Base Color'])
    link(atlas('Museum windows and lamps', True), shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1
    return mat


verts, faces, uvs, levels, colours = [], [], [], [], []
UV = ((0,0), (1,0), (1,1), (0,1))


def face(k, points, detail=False, uv=UV):
    a = len(verts)
    if k in (WHITE, PLINTH) and uv is UV:
        uv = [(u,.23*v) for u,v in UV]
    for (x,y,z), (u,v) in zip(points, uv, strict=True):
        verts.append((x, -z, y))
        uvs.append(((64*(k%N)+1.45+61.1*u)/(N*64), (64*(k//N)+1.45+61.1*v)/(N*64)))
        levels.append(int(detail))
        colours.append((1,1,1,1))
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


SLOPES = ((.629,.777),(.777,-.629),(-.629,-.777),(-.777,.629))


def shell_uv(k, points, facets, offset, name):
    """Project the night wash onto the original, already clipped triangles."""
    if k == JADE:
        side = next(n for n,(a,b) in enumerate(facets) if a <= offset < b)
        nx,nz = SLOPES[side]
        return [(.5+((p.x+23.8)*nz-(p.z-14.4)*nx)/40, (p.y-3.4)/23)
                for p in points]
    lo,hi = min(p.y for p in points),max(p.y for p in points)
    if k == CORE and hi > 26 and lo < 10:
        return [(.29, (p.y-3.2)/23.4) for p in points]
    # Original plaza wall panes and the two rows of inward-sloping panes.
    # Both halves of a pane must share the same corners. The sign keeps
    # its own original colour on the left side of the LIGHT swatch.
    if not name and hi > lo and all(-32.81 <= p.x <= -13.19 for p in points):
        if all(abs(p.z-35.12)<.005 for p in points) and abs(hi-lo-7/3)<.01:
            columns = [(p.x+32.8)/1.96 for p in points]
        elif all(30.29 <= p.z <= 35.11 for p in points) and abs(hi-lo-1.5)<.01:
            columns = [8*(1+(p.x+13.2)/(19.6-6.7*(p.y-13.6)/3)) for p in points]
        else:
            columns = []
        if columns:
            row = math.floor(sum(columns)/3)
            return [(.4+.6*(s-row),(p.y-lo)/(hi-lo)) for s,p in zip(columns,points)]
    return [(.145*u,v) for u,v in UV[:3]]


def shell(groups):
    """Transfer original triangle colours. A coarse face stays at both distances."""
    for group in groups:
        pts = group['pos']
        colour = group['color']
        ids = group['idx']
        lit = group['key'] == 'glow'
        for i in range(0,len(ids),3):
            a,b,c = [Vector(pts[3*j:3*j+3]) for j in ids[i:i+3]]
            j = ids[i]*3
            tint = colour[j:j+3]
            cross = (b-a).cross(c-a)
            area = cross.length*.5
            if area < .0001:
                continue
            # Tilted surfaces of the main pyramid, including the clipped edges.
            glass = any(start <= i < stop for start,stop in group['facets'])
            k = LIGHT if lit else (JADE if glass else CORE)
            if k == JADE:
                # Dark foot, brighter sky reflections toward the peak.
                gains = [.63+.55*max(0,(p[1]-3.4)/23) for p in (a,b,c)]
            else:
                gains = [1,1,1]
            # Small strokes on the canopy sign must survive the mobile tier.
            name = lit and min(a[2],b[2],c[2]) > 38
            uv = shell_uv(k, (a,b,c), group['facets'], i, name)
            face(k, [a,b,c], area < 1.15 and not (glass or name), uv)
            colours[-3:] = [tuple(min(1,v*t) for v in tint)+(1,) for t in gains]


def diamond():
    """Crossed aluminium mullions follow both edges of the square pyramid."""
    for nx,nz in SLOPES:
        def g(u,y,d):
            return (-23.8+nz*u+nx*d, y, 14.4-nx*u+nz*d)

        def point(u,t,lift):
            return g(u,3.4+23*t+lift,20*(1-t)+lift)

        # Stop each diagonal at the cut wall or side edge. The two families
        # sit at slightly different depths, clearing the original tinted glass.
        for sign in (-1,1):
            for i in range(1,22):
                u = sign*(40*i/22-20)
                t = i/22
                v = u-sign*20*t
                z0,z1 = point(u,0,0)[2],point(v,t,0)[2]
                low,high = 0,1
                for d,k in ((1,35),(-1,10.6)):
                    if d*z0>k and d*z1>k:
                        high = 0
                    elif d*z0>k:
                        low = max(low,(d*k-z0)/(z1-z0))
                    elif d*z1>k:
                        high = min(high,(d*k-z0)/(z1-z0))
                if high-low < .012:
                    continue

                def tip(w,s):
                    return point(u+(v-u)*w+s*.038,t*w,.028+.008*sign)

                face(SPAR,[tip(low,-1),tip(low,1),tip(high,1),tip(high,-1)],i%2==1)

        if nx > 0:
            continue
        # The two exposed lower faces meet at the western point. The steel
        # frame brackets the dark recessed band between the white side walls.
        a,b = (-4.3,20) if nz<0 else (-20,10.5)
        count = 4 if nz<0 else 5
        for i,u,v in bays(a,b,count):
            for j,w,t in bays(u,v,4):
                face(GLASS if (i+j)%5 else LOBBY,[
                    g(w,0,20.04),g(t,0,20.04),g(t,5.05,20.04),g(w,5.05,20.04)])
                beam(STEEL,g(w,0,20.12),g(w,5.02,20.12),.031)
            # Use a narrow pair at each joint, splayed toward the glazing.
            for d in (-1,1):
                beam(SPAR,g((u+v)/2,.2,20.37),g((u+v)/2+2.38*d,5.06,20.41),.103,False)
            beam(ALU,g(u,0,20.29),g(u,5.05,20.29),.078)
            beam(LAMP,g(u+1.55,4.873,20.77),g(v-1.55,4.873,20.77),.045)
        # Mitre the two cornices so the western point stays closed from above.
        def rim(t,y,d):
            if nz < 0 and t==b:
                t = d
            elif nz > 0 and t==a:
                t = -d
            return g(t,y,d)
        if nz < 0:
            beam(SPAR,g(20.52,0,20.52),g(20.52,5.27,20.52),.12,False)
            beam(SPAR,g(18.56,5.12,18.56),g(0,26.45,0),.089,False)
        for d,r,k in [(19.45,1.11,ALU),(20.6,.32,WHITE),(20.68,.35,STEEL)]:
            p,q = (5.0,5.2) if k == ALU else ((5.0,5.32) if k==WHITE else (4.9,5.0))
            face(k,[rim(a,p,d+r),rim(b,p,d+r),rim(b,q,d+r),rim(a,q,d+r)],False)
            face(k,[rim(a,q,d+r),rim(b,q,d+r),rim(b,q,d-r),rim(a,q,d-r)],False)
            face(STEEL,[rim(a,p,d-r),rim(b,p,d-r),rim(b,p,d+r),rim(a,p,d+r)],False)


def stone_wings():
    """Squares of pale stone and staggered small openings on the western face."""
    x = -32.8
    end(WHITE,x,2.88,21.55,0,16.58)
    plane(WHITE,x,-26.1,2.88,21.55,16.58)
    for a,b,windows in [(-10.7,2.88,(-7.55,-4.42,-1.5)), (21.55,35.1,(26.8,29.78,32.95))]:
        end(PLINTH,x,a,b,0,5.05,False)
        end(WHITE,x,a,b,5.05,16.58,False)
        for _,u,v in bays(a,b,10):
            for _,y,h in bays(5.05,16.58,10):
                end(GRANITE,x-.035,u,v,y,h,True)
        plate(WHITE,x-.22,x+.06,a,b,16.48,16.72,False)
        plate(ALU,x-.27,x-.05,a,b,15.17,15.29)
        for i,z in enumerate(windows):
            w = .44 if i==1 else .86
            for y in ([6.31,10.93] if i!=1 else [10.93]):
                end(TRIM,x-.084,z-w,z+w,y,y+1.02,False)
                end(GLASS if w>.5 else LOBBY,x-.125,z-w+.08,z+w-.08,y+.09,y+.91,False)
                plate(WHITE,x-.26,x-.05,z-w-.1,z+w+.1,y-.12,y)
                if i!=1:
                    end(STEEL,x-.137,z-.042,z+.042,y,y+1,True)
        for z in (a,b):
            end(WHITE,x-.095,z-.15,z+.15,5.05,16.58,False)
        # Hidden side returns behind the edge coping close the roofline.
        wall(GRANITE,x,-26.1,a,13.58,16.58)
        wall(GRANITE,-26.1,x,b,13.58,16.58)
        plane(WHITE,x,-26.1,a,b,16.58)


def gallery():
    # The long elevation facing the ring plaza has a recessed shadow line
    # under two groups of four narrow windows in an ochre band.
    a,b = -11.7,35.2
    # A parapet in front of the original green barrel leaves 2.5 m
    # clear under the lintel even at the higher, eastern end of the windows.
    plate(WHITE,a,b,36.79,37.22,11.95,14.2,False)
    wall(WHITE,b,a,37.225,0,14.32)
    for _,x,t in bays(a,b,30):
        for _,y,h in bays(6.52,14.02,6):
            wall(GRANITE,t,x,37.25,y,h,True)
    plate(TRIM,-7.81,10.48,37.26,37.52,6.23,11.74,False)
    for i,x,t in bays(-7.65,10.36,12):
        wall(GLASS if i%4 else LOBBY,t,x,37.56,6.26,11.72)
        wall(STEEL,x+.05,x-.05,37.6,6.26,11.72,True)
        if i in (0,3,6,9):
            beam(ALU,(x,6.5,37.7),(x+.68,11.6,37.7),.092)
    plate(WHITE,-8.04,10.79,37.22,38.34,11.6,11.81,False)
    plate(OCHRE,-7.87,10.58,37.26,38.2,11.81,14.04,False)
    for x in (-6.75,-5.21,-3.67,-2.13,4.93,6.47,8.01,9.55):
        wall(TRIM,x+.41,x-.41,38.221,12.06,13.42)
        wall(GLASS,x+.31,x-.31,38.246,12.17,13.34)
        plate(WHITE,x-.45,x+.45,38.19,38.27,11.99,12.07)
    plate(ALU,-11.87,35.4,37.18,38.55,14.01,14.28,False)
    for _,x,t in bays(a,b,27):
        wall(GLASS,t-.035,x+.035,37.53,14.26,14.96)
        wall(ALU,x+.035,x-.035,37.55,14.22,14.96,True)
    plate(WHITE,-11.87,35.4,36.53,37.88,14.95,15.2,False)
    end(WHITE,a,35.42,37.55,12.13,15.13)
    end(WHITE,b,37.55,35.42,12.13,15.13)
    wall(STEEL,a,b,37.06,14.1,15.03)


def link():
    """Glazed bridge, rounded glazed roof and twin masonry-coloured arches."""
    a,b = -32.6,-10.6
    plate(WHITE,-32.11,-29.11,a,b,10.13,11.08,False)
    plate(STEEL,-31.98,-29.23,a,b,9.94,10.13,False)
    for s in (-1,1):
        x = -30.6+1.31*s
        for i,p,q in bays(a,b,15):
            u,v = (p,q) if s<0 else (q,p)
            end(LOBBY if i%5==1 else GLASS,x,u,v,11.03,12.83)
            beam(WHITE,(x,11,p),(x,12.85,p),.055,i%2==1)
        for y in (10.82,12.67):
            beam(ALU,(x,y,a),(x,y,b),.063)
        x = -30.6+s*1.13
        for z in (-29,-14.3):
            plate(RED,x-.29,x+.29,z-.32,z+.32,0,10.13,False)
            plate(PLINTH,x-.47,x+.47,z-.52,z+.52,0,5.81,False)
            for y in (5.79,9.31):
                plate(RED,x-.42,x+.42,z-.45,z+.45,y,y+.21)
        for k in range(14):
            def arch(j):
                t = (j/14-.5)*math.pi
                return (x,5.62+4.11*math.cos(t),-21.65+7.35*math.sin(t))
            p,q = arch(k),arch(k+1)
            beam(RED,p,q,.195,False)
            if 1<=k<=13 and abs(k-7)>1 and k%2==1:
                beam(RED,p,(x,10.03,p[2]),.087)
        for z in (-28.9,-24,-19.3,-14.4):
            beam(LAMP,(x,9.885,z-.46),(x,9.885,z+.46),.042)
    def point(i,z,lift=0):
        t = math.pi*i/8
        return (-30.6+(1.35+lift)*math.cos(t),12.79+(.73+lift)*math.sin(t),z)
    for i in range(8):
        face(GLASS,[point(i,a),point(i+1,a),point(i+1,b),point(i,b)])
        for j in range(16):
            z = a + j*(b-a)/15
            face(WHITE,[point(i,z-.052,.024),point(i+1,z-.052,.024),point(i+1,z+.052,.024),point(i,z+.052,.024)],True)
    for z in (-29,-14.3):
        beam(RED,(-32.05,9.76,z),(-29.15,9.76,z),.16,False)


def plaza():
    """The original 13 treads and a short downhill extension meet the ground."""
    a,b = -33.3,-13.8
    plane(PAVING,a,b,35.1,39.1,6.6)
    end(PLINTH,a,35.1,39.1,0,6.6)
    end(PLINTH,b,39.1,35.1,0,6.6)
    for i in range(1,18):
        z,y = 39.1+(i-1)*.4,6.6-.17*i
        r = b if i<=13 else -29.65
        plane(GRANITE,a,r,z,z+.4,y)
        v = .4+.6*(17-i)/16
        uv = [(u*(r-a)/(b-a),v) for u,_ in UV]
        face(PLINTH, [(a,y,z),(r,y,z),(r,y+.17,z),(a,y+.17,z)], uv=uv)
        face(WHITE, [(a,y+.106,z+.008),(r,y+.106,z+.008),
                     (r,y+.167,z+.008),(a,y+.167,z+.008)], True, uv)
        end(PLINTH,a,z,z+.4,0,y)
        end(PLINTH,r,z+.4,z,0,y)
        for j in range(1, int((r-a)/1.29)):
            x = a+j*1.29
            plane(PLINTH,x-.012,x+.012,z+.018,z+.392,y+.008,True)
    wall(PLINTH,b,-29.65,44.3,0,4.39)
    wall(PLINTH,-29.65,a,45.9,0,3.71)
    for x,n in ((-33.05,15),(-23,9)):
        for offset in (.57,.98):
            beam(ALU,(x,6.6+offset,39.1),(x,6.6+offset-.17*n,39.1+.4*n),.038,offset<.9)
            if x < -32:
                beam(ALU,(x,6.6+offset,35.42),(x,6.6+offset,39.1),.038,offset<.9)
        for i in range(-2 if x<-32 else 0,n//3+1):
            z = 39.1+(.4*3*i if i>=0 else 1.77*i)
            y = 6.6-.17*3*max(0,i)
            beam(ALU,(x,y-.2,z),(x,y+.98,z),.044,False)
    # Clear glazed doorways and an aluminium canopy above the four entrances.
    plate(STEEL,-27.95,-18.05,35.13,38.11,9.66,9.89,False)
    plate(WHITE,-28.01,-17.99,35.1,38.2,9.87,9.99,False)
    # Cap the sign on the street edge so its letters remain visible on the stair.
    wall(STEEL,-27.6,-18.4,37.98,9.99,11.6)
    for y in (10.01,11.56):
        plate(ALU,-27.7,-18.3,37.93,38.245,y,y+.068,False)
    for x in (-27.61,-18.42):
        plate(ALU,x,x+.052,37.93,38.25,10.06,11.58)
    for i,x,t in bays(-27.93,-18.07,7):
        plane(GLASS,x+.07,t-.07,37.91,35.23,9.644,True)
        plane(LAMP,x+.28,t-.28,37.04,36.92,9.63,True)
    for x in (-27.24,-18.76):
        beam(ALU,(x,6.6,37.76),(x,9.73,37.76),.124,False,8)
        for d in (-1,1):
            beam(ALU,(x,9.08,37.76),(x+d*.61,9.68,37.76),.064)
    wall(TRIM,-19.47,-26.56,35.21,6.6,9.68)
    for i,x,t in bays(-26.5,-19.5,4):
        m = (x+t)/2
        for j,u,v in bays(x,t,2):
            wall(LOBBY,v-.045,u+.045,35.246,6.63,9.19)
            wall(ALU,v-.047,u+.047,35.271,7.58,7.65,True)
            w = m+(.133 if j else -.133)
            beam(ALU,(w,7.27,35.343),(w,8.16,35.343),.021)
            for y in (7.36,8.07):
                beam(ALU,(w,y,35.238),(w,y,35.335),.023)
        wall(GLASS,t-.043,x+.043,35.24,9.23,9.64)
        beam(ALU,(x,6.6,35.245),(x,9.65,35.245),.05)
    for y in (6.69,9.21,9.62):
        beam(ALU,(-26.52,y,35.27),(-19.51,y,35.27),.047)


def build():
    output,source = sys.argv[sys.argv.index('--')+1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell(json.loads(Path(source).read_text()))
    diamond()
    stone_wings()
    gallery()
    link()
    plaza()


    mesh = bpy.data.meshes.new('Crystal hall, stone wings, barrel roofs and arched bridge')
    mesh.from_pydata(verts,[],faces)
    if mesh.validate() or len(mesh.loops) != len(uvs):
        raise RuntimeError('Invalid museum surfaces')
    detail = mesh.attributes.new(name='_DETAIL',type='FLOAT',domain='POINT')
    detail.data.foreach_set('value',levels)
    mesh.uv_layers.new(name='Panels').data.foreach_set('uv',[v for uv in uvs for v in uv])
    tint = mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    tint.data.foreach_set('color',[v for col in colours for v in col])
    mesh.materials.append(material())
    obj = bpy.data.objects.new(ID,mesh)
    bpy.context.collection.objects.link(obj)
    print('Triangles at distance and in full', sum(len(f)-2 for f in faces if not levels[f[0]]),
          sum(len(f)-2 for f in faces))
    if bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_yup=True,
                                 export_animations=False,export_cameras=False,export_lights=False,
                                 export_tangents=False,export_apply=True,export_attributes=True,
                                 export_vertex_color='ACTIVE',export_all_vertex_colors=False) != {'FINISHED'}:
        raise RuntimeError('GLB export failed')


if __name__ == '__main__':
    build()
