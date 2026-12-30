"""Jeju Haenyeo Museum. Build via node scripts/gen-jeju-haenyeo-museum.mjs.

Original aerial plan, roof, pergolas, sea drum and exhibition skylight in
the JS model. Visit Jeju's photographs show a recessed blue glass door,
two silver columns, a full-width eave, the timber rails on the roof, stone
facing and the short accessible ramp. Reading only, no copied pictures.
https://www.visitjeju.net/kr/detail/view?contentsid=CONT_000000000500580
https://api.cdn.visitjeju.net/photomng/imgpath/202111/08/7ebcc966-4343-4597-86ca-ff2cf953a849.webp

Shades behind the glass, outdoor planting, dimensions, evening lighting
and the tie to game terrain are interpretations of the exterior.
The original outdoor bulteok is an interpretive model of a divers' shelter.
The museum door is the end of the outdoor walk.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ID = 'jeju-haenyeo-museum'
UP = (0, 1, 0)
N = 4
CORE, BASALT, MARINE, FOYER = range(4)
INOX, FRAME, RAIL, LETTER = range(4, 8)
POST, PAVING, PORCH, LAMP = range(8, 12)
LAVA, LEAF, GLASS, BLOCK = range(12, 16)
FINISHES = (
    # Base colour, roughness, metallic, night colour.
    ('ffffff', .72, .04, '343849'), ('777676', .88, .02, '494e58'),
    ('7eacc4', .20, .15, '70a1c2'), ('395670', .19, .16, 'ffdbb1'),
    ('c8d1db', .32, .53, '737485'), ('243344', .37, .33, '10181f'),
    ('764e43', .57, .04, '493c39'), ('a79878', .29, .35, 'dfd5ab'),
    ('cdd6dd', .27, .64, '9495a0'), ('aca59c', .84, .02, '5a5550'),
    ('e8dbc7', .69, .05, 'b7926c'), ('fdf5d2', .27, .22, 'fff3c0'),
    ('797a77', .90, .01, '495062'), ('ffffff', .92, .01, '2e362a'),
    ('719db5', .19, .29, 'aa987b'), ('a4a09b', .81, .02, '5a6070'),
)


def rgb(h):
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def swatch(k, x, y, glow):
    """Procedural, lit only through the game's existing night material."""
    shade = FINISHES[k][3 if glow else 0]
    u, v = x / 63, y / 63
    value = 1.0
    speck = ((x * 7 + y * 11 + x * y * 29 + (17*x + 21*y)**2) % 53) / 53
    if k in (BASALT, BLOCK, LAVA):
        value = .84 + .23 * speck
        if speck < .08:
            value *= .4 if k == LAVA else .81
        if k == LAVA and (x*7+y*5+(x*y)%11)%9 < 3:
            value *= .56
        if glow:
            value *= .89+.21*v
        if k != LAVA:
            n = 16 if k == BASALT else 21
            row, col = y // n, x // n
            value *= .93 + .04 * ((row * 5 + col * 3 + (row + col) ** 2) % 5)
            if x % n == 0 or y % n == 0:
                value *= .79
            value *= 1.05 - .22*v**5
    elif k in (MARINE, FOYER, GLASS):
        # Keep the panes opaque in one pass. Faint dark transoms and a
        # ceiling held back from the glass suggest the closed inner lobby.
        value = .37+1.13*v
        if v < .4 + .047*math.sin(8*u) + .024*math.sin(29*u) + .043*speck:
            value *= .45+.3*speck
        if .39 < v < .94:
            value *= .96+.13*math.cos(8*u+1.3*v)
        if v > .93:
            value *= .58
        if .803 < v < .83 or .19 < v < .204 or .75 < u < .78:
            value *= .71
        if glow:
            value = .28 + .49*v*v
            if k == FOYER:
                value = .075+.38*v**3
                value += .59*math.exp(-((x-32)**2+(y-49)**2)/122)
                if y < 23 or x in (9,10,50):
                    value *= .31
            if k == GLASS:
                value *= .31 if y < 27 else .76
                if y in (50,51) and 18 < x < 45:
                    value += .52
            if k == MARINE:
                value *= .73
    elif k == INOX:
        value = (.70+.31*v) * (.72 if x in (16,32,48) else 1)
        if glow:
            value *= .42 + .88 * (1-v)**3
    elif k == POST:
        value = .63 + .46*math.sin(math.pi*u)**2
    elif k == RAIL:
        value = .86 + .15*speck
    elif k in (PAVING, PORCH):
        col = x + (7 if y//10 % 2 else 0)
        value = (.83+.14*speck+.06*((col//14+y//10)%3))
        if col % 14 == 0 or y % 10 == 0:
            value *= .74 if k == PAVING else .9
        if glow and k == PORCH:
            value *= .28 + .72*math.sin(math.pi*u)**2*(.52+.47*v)
        if glow and k == PAVING:
            value *= .62+.35*v
    # Restrict sub-pixel noise, especially in the dim evening atlas.
    if glow and k in (BASALT, BLOCK, LAVA, RAIL, PAVING, PORCH):
        value = round(value*8)/8
    elif k in (BASALT, BLOCK, LAVA, RAIL, PAVING):
        value = round(value*22)/22
    return tuple(min(1,c*value) for c in rgb(shade))


def material():
    mat = bpy.data.materials.new('Glazed court, silver canopy and basalt')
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
    rm = texture('Haenyeo Museum finishes', N, lambda x,y: (1, *FINISHES[x+y*N][1:3]), True)
    link(rm, split.inputs[0])
    link(split.outputs[1], shader.inputs['Roughness'])
    link(split.outputs[2], shader.inputs['Metallic'])
    link(atlas('Hand-set masonry and glass', False), shader.inputs['Base Color'])
    link(atlas('Museum evening light', True), shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1
    return mat


verts, faces, uvs, levels, colours = [], [], [], [], []
UV = ((0,0), (1,0), (1,1), (0,1))


def face(k, points, detail=False, uv=UV):
    a = len(verts)
    for (x,y,z), (u,v) in zip(points, uv, strict=True):
        verts.append((x, -z, y))
        uvs.append(((64*(k%N)+1.45+61.1*u)/(N*64), (64*(k//N)+1.45+61.1*v)/(N*64)))
        levels.append(int(detail))
        colours.append((1,1,1,1))
    faces.append(tuple(range(a, len(verts))))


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


def surface(k, points, outward, detail=False, uv=UV):
    a, b, c = map(Vector, points[:3])
    if len(points) == 3:
        uv = uv[:3]
    if (b-a).cross(c-a).dot(Vector(outward)) < 0:
        points, uv = points[::-1], uv[::-1]
    face(k, points, detail, uv)


BASE = 6.565
DECK = 12.2


def tint(n, col, gain=1):
    colours[-n:] = [tuple(min(1,max(0,c*gain)) for c in col)+(1,)]*n


def box(k, a,b,l,h,p,q, detail=False, omit=''):
    for name,normal,verts in (
        ('t',UP,[(a,h,q),(b,h,q),(b,h,p),(a,h,p)]),
        ('f',(0,0,1),[(a,l,q),(b,l,q),(b,h,q),(a,h,q)]),
        ('l',(-1,0,0),[(a,l,p),(a,l,q),(a,h,q),(a,h,p)]),
        ('r',(1,0,0),[(b,l,q),(b,l,p),(b,h,p),(b,h,q)]),
        ('b',(0,0,-1),[(b,l,p),(a,l,p),(a,h,p),(b,h,p)]),
        ('d',(0,-1,0),[(a,l,p),(b,l,p),(b,l,q),(a,l,q)])):
        if name not in omit:
            surface(k,verts,normal,detail)


def pane(k,a,b,l,h,z,detail=False):
    face(k,[(a,l,z),(b,l,z),(b,h,z),(a,h,z)],detail)


def shell(groups):
    """Keep the mapped roof and both drums, with stone facing and sky glass."""
    for group in groups:
        pts, ids = group['pos'], group['idx']
        lit = group['key'] == 'glow'
        for i in range(0, len(ids), 3):
            a,b,c = points = [Vector(pts[3*j:3*j+3]) for j in ids[i:i+3]]
            normal = (b-a).cross(c-a)
            area = normal.length*.5
            if area < .00008:
                continue
            normal.normalize()
            x,y,z = (a+b+c)/3
            j = 3*ids[i]
            col = group['color'][j:j+3]
            detail = area < .43
            kind,uv = CORE,UV[:3]
            if z > 26.23:  # The Korean sign is the only projection at this depth.
                kind,detail = LETTER,True
            elif y > 12.2 and abs(normal.y)<.01 and all(
                    abs(math.hypot(p.x+11.2,p.z-8.3)-9.6)<.003 for p in points):
                kind = BLOCK
                tx = Vector((-normal.z,0,normal.x))
                uv = [(.5+(p-Vector((-11.2,0,8.3))).dot(tx)/2.13,
                       .025+(p.y-12.2)/4.4) for p in points]
            elif y > 16.34 and -18.2 < x < -4.2 and abs(normal.y) > .38 and area > .12:
                kind = MARINE if not lit else GLASS
            elif lit or (15 < y < 18 and x>8 and abs(normal.y)<.1 and col[2]>col[0]):
                kind = GLASS if lit else MARINE
            elif abs(normal.y)<.01 and x>9 and all(
                    abs(math.hypot(p.x-19,p.z+2.2)-9.3)<.003 for p in points):
                kind = BLOCK
                detail = False
            if lit and z<22 and y<12.1 and abs(normal.y)<.01:
                # Match the two triangles of each original rear light.
                u = [q.x*normal.z-q.z*normal.x for q in points]
                v = [q.y for q in points]
                if max(u)>min(u) and max(v)>min(v):
                    uv=[((r-min(u))/(max(u)-min(u)),(h-min(v))/(max(v)-min(v)))
                        for r,h in zip(u,v)]
            if kind in (GLASS,MARINE) and -18.2<x<-4.2 and y>16.34:
                uv=[(.5+(q.x+11.2)/14,.5+(q.z-8.3)/14) for q in points]
            if kind in (GLASS,MARINE) and x>9 and min(p.y for p in points)>14.87:
                # The upper ring has 30 facets. Match vertical reflections
                # across both triangles instead of a seam on the diagonal.
                ang=math.atan2(z+2.2,x-19)
                mid=math.tau*(math.floor(ang*30/math.tau)+.5)/30
                uv=[(.5+((p.z+2.2)*math.cos(mid)-(p.x-19)*math.sin(mid))/1.96,
                     max(.01,min(.99,(p.y-14.9)/2.85))) for p in points]
            # Keep the terrace, roof and curved parapet at distance.
            if min(a.y,b.y,c.y)>12 and area>.21 and abs(normal.y)>.95 and y>19:
                detail = False
            face(kind,points,detail,uv)
            if kind==CORE:
                tint(3,col)
            elif kind==GLASS:
                tint(3,(.76,.86,.97))


def latin():
    # Second part of the observed plain metal legend, on the same fascia.
    glyph = {
        'H':['00 04','30 34','02 32'], 'A':['00 14 24 30','11 21'],
        'E':['34 04 00 30','02 22'], 'N':['00 04 30 34'],
        'Y':['04 12 22 34','12 10'], 'O':['10 01 03 14 24 33 31 20 10'],
        'M':['00 04 12 22 34 30'], 'U':['04 01 10 20 31 34'],
        'S':['34 14 03 12 22 31 20 00']
    }
    x=2.23
    for ch in 'HAENYEO MUSEUM':
        if ch==' ':
            x+=.15
            continue
        for path in glyph[ch]:
            pts=[Vector((x+.063*int(t[0]),DECK-.63+.074*int(t[1]),26.25))
                 for t in path.split()]
            for p,q in zip(pts,pts[1:]):
                t=(q-p).normalized()
                n=Vector((-t.y,t.x,0))*.019
                p,q=p-t*.015,q+t*.015
                face(LETTER,[p-n,q-n,q+n,p+n],True)
        x+=.276


def glazing(a,b,z,n,kind,low,top):
    pane(FRAME,a,b,low,top,z-.075)
    for j,x,y in bays(a,b,n):
        # Vary the reflected horizon and recessed roller shades. Where a
        # shade ends, exposed inner panels and the reveal catch the light.
        q=(j+(3 if a>0 else 0))%7
        depth=z-.056
        shade=(.35,.44,.47,.42,.39,.27,.17)[q] if kind==MARINE else .03
        tint_value=(.83,.98,.87,.93,.71,.8,.61)[q]
        back=low+.025
        sill=low+(top-low)*shade
        if kind==MARINE:
            pane(kind,x+.028,y-.028,back,sill,depth)
            tint(4,(.33,.39,.46),tint_value)
            # One recessed base rail, a deeper sill and a shaded return.
            for h in (low+.171,sill-.087):
                box(FRAME,x+.028,y-.028,h,h+.035,depth,z,True,'lrb')
            box(FRAME,x+.113,x+.151,back,sill,depth+.008,z-.016,True,'tbd')
            surface(INOX,[(x+.027,sill,depth),(y-.027,sill,depth),
                         (y-.027,sill,z),(x+.027,sill,z)],(0,-1,0),True)
            tint(4,(.34,.44,.61))
        else:
            sill=back
        pane(kind,x+.028,y-.028,sill,top-.018,z)
        tint(4,(.9,.95,1),tint_value)
        if j:
            box(FRAME,x-.027,x+.027,low,top,z,z+.058,True,'tbd')
    for h in (low+.17,top-.76):
        box(FRAME,a,b,h,h+.058,z+.004,z+.08,True,'lrbd')
    for x in (a,b):
        box(FRAME,x-.062,x+.062,low,top,z-.01,z+.07,False,'tbd')


def west_wing():
    # Visit Jeju 2018: mirrored cube above the low pale base, white portal
    # and a darker link. Preserve the square roof and surveyed footprint.
    top=16.1
    low=7.9
    walls=[((-50.3,12.4),(-30.4,12.4)),((-30.4,12.4),(-30.4,-8)),
           ((-30.4,-8),(-50.3,-8)),((-50.3,-8),(-50.3,12.4))]
    for w,((x,z),(a,b)) in enumerate(walls):
        d=Vector((a-x,0,b-z)).normalized()
        normal=Vector((-d.z,0,d.x))
        length=math.hypot(a-x,b-z)
        def at(t,y,l=0):
            return Vector((x,y,z))+d*t+normal*l
        def rect(k,p,q,u,v,l=0,near=False):
            face(k,[at(p,u,l),at(q,u,l),at(q,v,l),at(p,v,l)],near)
        rect(CORE,0,length,0,low)
        tint(4,rgb('d8d3c5'))
        rect(FRAME,0,length,low,top)
        for j,p,q in bays(0,length,11):
            rect(GLASS,p+.02,q-.02,low+.07,top-.09,.04)
            tint(4,(.78,.88,.95),.79+(j*3%7)*.048)
            if w<2:
                rect(FRAME,p-.02,p+.02,low,top,.075,True)
        for j in range(1,5):
            u=low+(top-low)*j/5
            rect(INOX,0,length,u,u+.04,.071,True)
        rect(INOX,0,length,top-.11,top,.08)
        if w==0:
            for x0 in (1.6,8,14.4):
                rect(FRAME,x0,x0+2.1,low-.81,low-.24,.05)
        if w==1:
            rect(MARINE,3,10,5.8,low-.08,.05)
    # The projecting wall follows the west wing down to its footing.
    # Both ends face the open passage between the two buildings.
    box(CORE,-30.42,-29.97,0,top+.1,6.2,12.45,False,'d')
    box(CORE,-30.2,-27.03,10.41,10.91,6.5,7.05)
    box(INOX,-27.5,-27.04,3,10.43,6.5,7.05,False,'d')


def frontage(plan):
    f=BASE+plan['sill']
    court=BASE+plan['court']
    under=BASE+4.765
    for a,b in ((-27,-13),(16.7,27.5)):
        pane(BASALT,a,b,0,under,22.4)
        for i,x,y in bays(a,b,4):
            for j,p,q in bays(court-.16,under,5):
                pane(BLOCK,x+.015,y-.015,p+.012,q-.014,22.464,True)
                tint(4,(.65,.67,.69),.86+((j*7+i*3)%6)*.056)
        box(FRAME,a,b,under-.14,under,22.41,22.51,True,'bt')
    for a,b in ((-13,-2.1),(6.1,16.7)):
        pane(BASALT,a,b,0,court,22.4)
        glazing(a,b,22.4,7,MARINE,court,under)
    for x in (-2.1,6.1):
        s = 1 if x<0 else -1
        surface(MARINE,[(x,f,21.9),(x,f,22.4),(x,under,22.4),(x,under,21.9)],(s,0,0))
    # Deep return behind the posts. Closed doors are the limit of play.
    pane(BASALT,-2.1,6.1,0,f,21.9)
    glazing(-2.1,6.1,21.9,6,FOYER,f,under)
    for x in (.66,3.34):
        pane(FRAME,x-1.29,x+1.29,f,f+2.53,21.953)
        for side in (-1,1):
            a=x+.629*side
            pane(MARINE,a-.567,a+.567,f+.105,f+2.398,21.99)
            tint(4,(.44,.57,.65))
            pane(INOX,a-.59,a+.59,f+.03,f+.13,22.024,True)
            pane(INOX,a-.572,a+.572,f+1.118,f+1.153,22.021,True)
            box(POST,x+side*.17-.023,x+side*.17+.023,f+.72,f+1.62,22.023,22.115,True,'b')
            for h in (f+.79,f+1.55):
                box(POST,x+side*.17-.026,x+side*.17+.026,h,h+.031,21.995,22.08,True,'bf')
        box(INOX,x-1.32,x+1.32,f+2.46,f+2.62,21.96,22.124,False,'blr')
    for x in (-2.1,-.64,2,4.64,6.1):
        box(INOX,x-.034,x+.034,f,under,21.94,22.013,True,'tbd')
    pane(INOX,-2.1,6.1,f+3.53,f+3.594,22.04,True)

    # Deep soffit, stainless steel cylinders and recessed downlights.
    box(FRAME,-27,27.5,under,DECK,21.8,26.2,False,'tbf')
    for i,a,b in bays(-27,27.5,8):
        pane(INOX,a,b,under,DECK,26.2)
        for j,p,q in bays(a,b,4):
            pane(FRAME,p-.008,p+.008,under,DECK,26.216,True)
    for i,a,b in bays(-27,27.5,28):
        surface(INOX,[(a+.016,under-.014,22.4),(b-.016,under-.014,22.4),
                      (b-.016,under-.014,26.2),(a+.016,under-.014,26.2)],(0,-1,0),True)
        tint(4,(.60,.66,.68))
    for z in (23.66,25.02):
        box(FRAME,-27,27.5,under-.024,under,z,z+.025,True,'tlrfb')
    for x in (-12,-8.6,-4.7,-1.24,.35,2,3.65,5.24,8.8,12.6,15.8):
        # Two-sided ring with the light on its underside.
        box(POST,x-.19,x+.19,under-.045,under-.014,23.94,24.32,True,'t')
        box(LAMP,x-.145,x+.145,under-.054,under-.047,23.99,24.27,False,'tlrfb')
    for x in plan['posts']:
        z=25.06
        for k,a,b in bays(0,math.tau,16):
            col = [(x+math.cos(t)*.326,y,z+math.sin(t)*.326)
                   for t,y in ((b,f),(a,f),(a,under),(b,under))]
            face(POST,col)
            g=.60+.36*(.5+.5*math.cos(a-.84))+.33*(math.sin(3*a+.68)**4)
            tint(4,(.98,1,1),g)
        for y,rad,h,kind in ((f,.39,.12,FRAME),(f+2.08,.337,.035,FRAME),(under-.12,.36,.12,POST)):
            beam(kind,(x,y,z),(x,y+h,z),rad,True,12)

    # Roof parapet and the timber rails seen in the operator's front view.
    for i,a,b in bays(-27,27.5,8):
        surface(PAVING,[(a,DECK,26.2),(b,DECK,26.2),
                        (b,DECK,22.386),(a,DECK,22.386)],UP)
    z=26.02
    for j,a,b in bays(-26.9,27.4,30):
        beam(RAIL,(a,DECK,z),(a,DECK+.94,z),.061,j%3!=0)
        box(FRAME,a-.067,a+.067,DECK+.94,DECK+.986,z-.067,z+.067,True,'d')
    beam(RAIL,(27.4,DECK,z),(27.4,DECK+.94,z),.061,False)
    for i,h in enumerate((.25,.54,.83)):
        box(RAIL,-26.9,27.4,DECK+h,DECK+h+.082,z-.05,z+.05,i<2,'lr')
    for x in (-26.9,27.4):
        for h in (.25,.54,.83):
            box(RAIL,x-.045,x+.045,DECK+h,DECK+h+.082,22.34,z,h<.8,'bf')
    latin()


def paving(plan):
    court = BASE+plan['court']
    f = BASE+plan['sill']
    def pave(k,poly):
        surface(k,[(u,BASE+h,v) for u,v,h in poly],UP)
    def tile(k,poly,n,m,ds=0):
        (a,z,l),(b,_,_),(c,w,h),_ = poly
        for i,x,y in bays(a,b,n):
            for j,p,q in bays(z,w,m):
                pave(k,[(x,p,l+ds),(y,p,l+ds),(y,q,h+ds),(x,q,h+ds)])
                tint(4,(1,.995,.98),.965+.026*((i*3+j*7)%4))
    tile(PAVING,plan['floor'],8,3)
    tile(PORCH,plan['porch'],4,1)
    for i,p in enumerate(plan['edges']):
        if i==1:
            # Match the front apron seams to the gently splayed ends.
            (a,b,c,d) = [Vector(v) for v in p]
            for j,s,t in bays(0,1,8):
                pave(PAVING,[a.lerp(b,s),a.lerp(b,t),d.lerp(c,t),d.lerp(c,s)])
        else:
            pave(PORCH if i==3 else PAVING,p)
    for a,b in ((-7.5,-7.12),(-5.16,10)):
        pane(BASALT,a,b,court,f,25.98)
        pane(PORCH,a,b,f-.049,f,25.993,True)
    for x,sign in ((-7.5,-1),(10,1)):
        surface(BASALT,[(x,court,22.35),(x,court,25.98),(x,f,25.98),(x,f,22.35)],(sign,0,0))
    for i,x in enumerate(plan['rails']):
        sign = i*2-1
        surface(BASALT,[(x,court,25.98),(x,court,28.18),(x,f,25.98)],(sign,0,0))
        for j in range(3):
            y=f-j*.08
            z=25.98+j*1.1
            beam(RAIL,(x,y,z),(x,y+.75,z),.052,False)
            box(POST,x-.067,x+.067,y,y+.108,z-.067,z+.067,True,'d')
        for k,y in enumerate((.18,.43,.68)):
            beam(RAIL,(x,f+y,25.94),(x,court+y,28.22),.038,k==1)


def garden(plan):
    """Two potted standards with a low, irregular crown of leaves."""
    import bmesh
    import random
    rng = random.Random(206)
    sphere = bmesh.new()
    bmesh.ops.create_icosphere(sphere,subdivisions=1,radius=1)
    sphere.verts.index_update()
    unit = [v.co.copy() for v in sphere.verts]
    triangles = [[v.index for v in f.verts] for f in sphere.faces]
    sphere.free()

    def shrub(x,y,z,r,colour,detail):
        points = []
        for p in unit:
            q = p*r*rng.uniform(.81,1.15)
            points.append((x+q.x,y+q.y*.79,z+q.z))
        for ids in triangles:
            face(LEAF,[points[i] for i in ids],detail,UV[:3])
            tint(3,rgb(colour),rng.uniform(.73,1.26))

    def flush(x,y,z,r,tone):
        # A cluster of leaves or flowers. Tilt the four sides separately
        # for a broken edge rather than a smooth clipped ball.
        sides=[]
        for j in range(4):
            a=math.pi*.5*j+rng.uniform(-.19,.19)
            sides.append((x+math.cos(a)*r,y+rng.uniform(-.18,.18)*r,z+math.sin(a)*r))
        for j in range(4):
            face(LEAF,[sides[j],sides[j-1],(x+r*.23,y+r*.58,z)],True,UV[:3])
            tint(3,rgb(tone),rng.uniform(.74,1.34))

    for i,(x,z) in enumerate(plan['pots']):
        y=BASE+plan['sill']
        # The bowls have a thick rim and a dark bed; stems meet the earth.
        for k,a,b in bays(0,math.tau,10):
            def v(t,r,h):
                return (x+r*math.cos(t),y+h,z+r*math.sin(t))
            face(LAVA,[v(b,.33,0),v(a,.33,0),v(a,.51,.51),v(b,.51,.51)])
            face(BASALT,[v(b,.52,.48),v(a,.52,.48),v(a,.52,.55),v(b,.52,.55)],True)
            face(LAVA,[v(b,.52,.56),v(a,.52,.56),v(a,0,.56)],False,UV[:3])
        beam(LAVA,(x,y+.48,z),(x,y+1.35,z),.058,False,6)
        for j in range(6):
            a=math.tau*j/6+i*.5
            end=(x+math.cos(a)*.5,y+1.19+rng.random()*.2,z+math.sin(a)*.5)
            beam(LAVA,(x,y+.72+rng.random()*.2,z),end,.019,True,3)
            beam(LAVA,end,(end[0]+math.cos(a+1)*.16,end[1]+.22,end[2]),.01,True,3)
        shrub(x,y+1.51,z,.47,'607733',False)
        for j in range(12):
            a=math.tau*j/12
            r=rng.uniform(.34,.51)
            h=y+1.37+rng.random()*.23
            u=x+r*math.cos(a)
            v=z+r*math.sin(a)
            shrub(u,h,v,.16+rng.random()*.13,['537a38','64844a','41623d'][j%3],True)
            for k in range(3):
                b=a+rng.uniform(-1.08,1.08)
                flush(u+.16*math.cos(b),h+rng.uniform(.035,.18),v+.16*math.sin(b),
                      rng.uniform(.062,.128),['92a557','809956','cad575'][k])
        for j in range(8):
            a=math.tau*j/8
            shrub(x+.34*math.cos(a),y+.56+rng.random()*.1,z+.34*math.sin(a),
                  .14,'5a6932' if j%3 else 'b0a94f',True)

    # Low planting flanking the step, beyond the walkable ramp. The
    # exact number of plants changes with the season.
    for k,(a,b,p,q,_) in enumerate(plan['beds']):
        y=BASE+plan['court']
        box(LAVA,a+.24,b-.19,y,y+.18,p+.19,q-.17,True,'d')
        for j in range(6):
            t=(j+.5)/6
            x=a+(b-a)*t
            z=p+(q-p)*rng.uniform(.38,.61)
            shrub(x,y+(.44+.063*math.sin(j*4)),z,.47,['607d38','436939','566b3d'][j%3],True)
            shrub(x,y+.164,q-.17,.25,'4d4b42',True)
            for l in range(6):
                u=x+rng.uniform(-.25,.25)
                v=z+rng.uniform(.09,.41)
                r=rng.uniform(.06,.13)
                flush(u,y+.796+.063*math.sin(j*4)-(v-z)*.58,v,r,
                      ['fab931','e9b637','ffe073','e8bc43'][l%4] if not k else
                      ['bb6a96','b88698','e497bc','b9abab'][l%4])


def bulteok(plan):
    """Windward wall with open joints, offset courses and a cold hearth."""
    import random
    rng=random.Random(1950)
    x,z=-15.5,28.4
    y=BASE+plan['court']
    wall=plan['shelter']
    def point(a,r,h):
        return Vector((x+r*math.cos(a),y+h,z+r*math.sin(a)))
    for j in range(12):
        ax,az=wall[j]
        bx,bz=wall[j+1]
        a=math.atan2(az-z,ax-x)
        b=math.atan2(bz-z,bx-x)
        if b<a:
            b+=math.tau
        edges=[(0,.56),(.51,1.09)]
        for row,(low,high) in enumerate(edges):
            if row:
                high+=rng.uniform(-.125,.094)
                # Stagger the dry-laid stones but keep both jambs square.
                if j>0:
                    a += .135
                if j<11:
                    b += .135
            points=[(a+.012,2.44),(a+.016,2.96),(b-.014,2.98),(b-.013,2.43)]
            tone=rng.uniform(.71,1.64)
            lo=[point(t,r+rng.uniform(-.045,.045),low) for t,r in points]
            mid=[point(t+rng.uniform(-.007,.007),r+(-.069 if r<2.5 else .048),
                       high-rng.uniform(.075,.194)) for t,r in points]
            cap=[point(t+(1 if k<2 else -1)*rng.uniform(.009,.042),
                       r+(.035 if r<2.5 else -.05),high+rng.uniform(-.037,.037))
                 for k,(t,r) in enumerate(points)]
            centre=sum(lo,Vector((0,0,0)))*.25
            for k in range(4):
                normal=(lo[k-1]+lo[k])*.5-centre
                surface(LAVA,[lo[k-1],lo[k],mid[k],mid[k-1]],normal)
                tint(4,(.97,1,1),tone)
                joint = (k==1 and j>0) or (k==3 and j<11)
                surface(LAVA,[mid[k-1],mid[k],cap[k],cap[k-1]],normal+Vector(UP),joint)
                tint(4,(.97,1,1),tone*1.09)
            surface(LAVA,cap,UP)
            tint(4,(1,1,.98),tone*1.18)
    # Rough stones rise only a few centimetres over the ash bed.
    for j,a,b in bays(0,math.tau,12):
        face(LAVA,[point(b,.63,.019),point(a,.63,.019),point(a,0,.019)],False,UV[:3])
        tint(3,(.3,.28,.26))
        # Small chips remain walkable and have no invisible barrier.
        corners=[point(a+.02,.63,.002),point(b-.02,.63,.002),
                 point(b-.04,.81,.002),point(a+.03,.81,.002)]
        tip=point((a+b)/2,.72,rng.uniform(.032,.048))
        for k in range(4):
            surface(LAVA,[corners[k-1],corners[k],tip],UP,True)
            tint(3,(1,.99,.94),rng.uniform(.64,1.55))


def build():
    output,source = sys.argv[sys.argv.index('--')+1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    spec = json.loads(Path(source).read_text())
    shell(spec['groups'])
    west_wing()
    for section in (paving, frontage, garden, bulteok):
        section(spec['plan'])

    mesh = bpy.data.meshes.new('Jeju Haenyeo Museum, terrace and forecourt')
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
