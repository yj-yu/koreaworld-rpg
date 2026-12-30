"""제주특별자치도청 제1청사 / Main building of the Jeju Provincial Government.

Build with node scripts/gen-civic-jeju-office.mjs. Compare the north entrance,
flank and rear photographs, and the original plan. No imagery is carried over.
https://commons.wikimedia.org/wiki/File:제주도청_제1청사_본관_(3).jpg
https://commons.wikimedia.org/wiki/File:제주도청_제1청사_본관_(2).jpg
https://commons.wikimedia.org/wiki/File:제주도청_제1청사_본관_(1).jpg

Photographs by 대한민국역사박물관 현대사아카이브, 2019-10-10, KOGL Type 1.
The window spacing, porch dimensions, dial hands, handrails, lights and the
return slopes to game terrain are estimates. Both glass entrances stay shut.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ID = 'civic-jeju-office'
UP = (0,1,0)
N = 4
CORE, PIER, ROCK, IVORY = range(4)
GLAZE, QUIET, LOBBY, RAIL = range(4,8)
PAVE, STEP, SOFFIT, LAMP = range(8,12)
METAL, TILE, SHRUB, DIAL = range(12,16)
# The packed image buffer stores sRGB bytes. Roughness and metal are data.
# Each entry gives the daytime colour, roughness, metal and night light.
FINISHES = (
    ('ffffff',.79,.02,'000000'), ('68676a',.88,.02,'191c21'),
    ('626165',.86,.02,'151820'), ('dcd9d1',.68,.07,'08090b'),
    ('63839a',.26,.23,'876847'), ('63839a',.28,.25,'0c111c'),
    ('6f92a1',.21,.22,'ab885e'), ('aab5bb',.38,.48,'393637'),
    ('928c84',.84,.02,'493627'), ('aba8a4',.76,.04,'433526'),
    ('b4c0c1',.47,.18,'a98a68'), ('ffefd3',.33,.17,'ffebc2'),
    ('4d5961',.43,.32,'131519'), ('396f66',.44,.17,'051212'),
    ('547143',.87,.01,'080f07'), ('eceae2',.54,.08,'987f51'),
)


def swatch(k,x,y,night):
    u,v = (x-1)/61,(y-1)/61
    col = FINISHES[k][3 if night else 0]
    g = 1
    if k in (ROCK,PIER):
        # A less regular bond on the piers. Keep dark joints close in
        # tone to the stone so they fade before the posts disappear.
        hh,ww=(3,41) if k==PIER else (5,15)
        j=y//hh
        X=x+((13*j+5*j*j)%ww)
        i=X//ww
        g=.83+((7*i+13*j+i*j)%11)*.023
        if y%hh==0 or X%ww==0:
            g*=.8 if k==ROCK else .87
        if ((y*31+x*7)%17)<2:
            g*=.88
        if night:
            g*=.68+.82*v
    elif k in (GLAZE,QUIET,LOBBY):
        # Sun on the outer glass, a second row of frames inside the doors.
        g=.58+.52*v+(.09 if ((x+int(y*.75))%39)<9 else 0)
        if k==LOBBY:
            g=(.42+.42*v) if night else (.91+.26*v)
            if .21 < v < .78 and .12 < u < .88:
                col='987249' if night else '98b7c2'
            if .32 < v < .72 and .23 < u < .77:
                col='795536' if night else '638796'
            if v<.21:
                g*=.61+.7*v
            if abs(u-.18)<.023 or abs(u-.84)<.023 or abs(v-.751)<.028:
                g*=.5
            if .21<u<.79 and .853<v<.883:
                col,g = ('f0d7a9',.91) if night else ('b9cccb',.94)
            if not night and .62<u+.71*v<.83:
                g*=1.24
        elif night:
            g=(.3+.45*v)*(.66 if (x//21+y//32)%3==0 else 1)
        if k!=LOBBY and y%7==1:
            g*=.86
        if min(u,v,1-u,1-v)<.044:
            g*=.69
    elif k==PAVE:
        if x%16==1 or y%12==1:
            g=.82
        else:
            g=.93+.015*((x//16+y//12)%5)
        if night:
            g*=max(.045,1.06-v)*(.78+.16*math.cos(math.pi*(u-.5))**2)
    elif k==STEP:
        g=(.68+.34*v) if night else (.87+.15*v)
        if y in (42,45,48):
            g*=.68
        if y>=55:
            g=1.32 if night else 1.13
        if x%32==1:
            g*=.84
    elif k==SOFFIT:
        g=(1-.34*max(abs(2*u-1),abs(2*v-1))) if not night else .10+.43*max(0,1-2.2*math.hypot(u-.5,v-.5))
        if min(x,y,63-x,63-y)<4:
            col='687379' if not night else '38363a'
        elif abs(v-.5)<.044 and .27<u<.73:
            col,g=('f4dbaf',.86) if night else ('e4e7e6',.94)
    elif k==TILE:
        g=.58+.54*math.sin(x*.79)**2
        if y in (7,37):
            g*=.81
    elif k==SHRUB:
        g=.52+v*.4+.09*((x//5+y//6*7)%4)
    elif k==DIAL:
        r=math.hypot(u-.5,v-.5)
        angle=math.atan2(u-.5,v-.5)
        if r>.43 or r<.029 or (r>.34 and abs(math.sin(6*angle))<.115):
            col='1b2a35'
        if (r<.28 and abs(angle+.966)<.093) or (r<.366 and abs(angle-1.4)<.072):
            col='1b2a35'
    return tuple(min(1,int(col[i:i+2],16)/255*max(g,0)) for i in (0,2,4))


def material():
    mat = bpy.data.materials.new('Basalt piers and portico')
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
    rm = texture('Office finishes', N, lambda x,y: (1, *FINISHES[x+y*N][1:3]), True)
    link(rm, split.inputs[0])
    link(split.outputs[1], shader.inputs['Roughness'])
    link(split.outputs[2], shader.inputs['Metallic'])
    link(atlas('Hand-set masonry and glass', False), shader.inputs['Base Color'])
    link(atlas('Portico and office light', True), shader.inputs['Emission Color'])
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


BASE = 5.5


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
    """Retain the roof beds, PV, mapped wings and Korean label."""
    for group in groups:
        pts,indices=group['pos'],group['idx']
        for i in range(0,len(indices),3):
            a,b,c=tri=[Vector(pts[3*k:3*k+3]) for k in indices[i:i+3]]
            n=(b-a).cross(c-a)
            area=n.length*.5
            if area<.00008:
                continue
            x,y,z=(a+b+c)/3
            label=z>33.41
            k=IVORY if label else (GLAZE if group['key']=='glow' else CORE)
            uv=UV[:3]
            if k==GLAZE:
                spread=[p.x if abs(n.z)>abs(n.x) else p.z for p in tri]
                levels=[p.y for p in tri]
                def unit(p,values):
                    return (p-min(values))/max(.001,max(values)-min(values))
                uv=[(unit(u,spread),unit(v,levels)) for u,v in zip(spread,levels)]
            face(k,tri,label or area<2.31,uv)
            if k!=GLAZE:
                j=3*indices[i]
                tint(3,group['color'][j:j+3])


def clock():
    # A fixed dial on the white fascia, with a separate, projecting metal rim.
    x,y,z=3.4,16.56,24.14
    def ring(i,r):
        t=math.tau*i/32
        return math.cos(t)*r,math.sin(t)*r
    for i in range(32):
        a,b=ring(i,.811),ring(i+1,.811)
        p,q=(x+a[0],y+a[1],z),(x+b[0],y+b[1],z)
        face(DIAL,[(x,y,z),p,q],False,
             [(.5,.5),(.5+.611*a[0],.5+.611*a[1]),(.5+.611*b[0],.5+.611*b[1])])
        face(METAL,[p,(p[0],p[1],z-.23),(q[0],q[1],z-.23),q],True)


def cornice(a,b,y,z):
    box(IVORY,a,b,y,y+1.8,z-1.86,z,omit='b')
    box(RAIL,a-.02,b+.02,y+1.69,y+1.79,z-.3,z+.06,True,omit='bt')
    for _,u,v in bays(a,b,21):
        face(TILE,[(u,y+1.94,z+.075),(v,y+1.94,z+.075),
                   (v,y+2.9,z-1.72),(u,y+2.9,z-1.72)])
        face(TILE,[(u,y+1.62,z+.075),(v,y+1.62,z+.075),
                   (v,y+1.94,z+.075),(u,y+1.94,z+.075)])
    # Close the ridge on the garden side and return the painted fascia
    # along the end walls. There is no exposed roof cut from above.
    face(TILE,[(b,y+1.78,z-1.72),(a,y+1.78,z-1.72),
               (a,y+2.9,z-1.72),(b,y+2.9,z-1.72)])
    for x,s in [(a,-1),(b,1)]:
        surface(TILE,[(x,y+1.78,z+.075),(x,y+1.78,z-1.72),
                      (x,y+2.9,z-1.72),(x,y+1.94,z+.075)],(s,0,0))
    # Short ceramic rolls silhouette the eave only in the close range.
    for i in range(73):
        x=a+.1+(b-a-.2)*i/72
        beam(TILE,(x,y+1.951,z+.09),(x,y+2.901,z-1.72),.029,sides=3)


def south_wall():
    """Return the same dark piers and green tile to the parking side.

    Retain the mapped south roof and five rows of the previous shell.
    The recesses, secondary door and tile profile are estimates. Recess
    the windows inside the collision line at z = -24.5 instead of pushing
    the piers through the walker's camera.
    """
    def back(k,a,b,l,h,z,detail=False):
        pane(k,b,a,l,h,z,detail)

    top=BASE+21.8
    edge=top-1.28
    a,b=-17.8,25.6
    back(IVORY,-20.3,28.1,0,edge,-23.95)
    back(ROCK,-20.3,28.1,0,BASE+1.38,-23.99)
    # Butt the end walls against the piers. Overlapping their front
    # faces leaves two black seams in the view from the south car park.
    half=.302
    for p,q in [(-20.3,a-half),(b+half,28.1)]:
        for _,l,h in bays(0,edge,3):
            box(ROCK,p,q,l,h,-24.5,-23.93,omit='ftd')
    for i in range(15):
        x=a+(b-a)*i/14
        low=BASE+4 if abs(x-3.9)<4 else 0
        for _,l,h in bays(low,edge,2):
            box(PIER,x-half,x+half,l,h,-24.5,-23.93,omit='ftd')
        box(IVORY,x-.39,x+.39,edge-.24,edge,-24.86,-23.98,True,omit='ft')
    for i,p,q in bays(a,b,14):
        u,v=p+.37,q-.37
        for j in range(5):
            if j==0 and p<8.1 and q>-.3:
                continue
            y=BASE+1.52+3.74*j
            on=(3*i+2*j+5)%19<3
            back(GLAZE if on else QUIET,u,v,y,y+2.04,-24.03)
            tint(4,(.84,.93,.96),.78+.055*((i*5+j*7)%5))
            # Deep drip edge, two narrower lights and a transom.
            box(RAIL,u-.04,v+.04,y-.065,y,-24.19,-23.96,True,omit='flr')
            for x in [u+.68,v-.68]:
                back(METAL,x-.023,x+.023,y,y+2.04,-24.066,True)
            back(METAL,u,v,y+1.56,y+1.629,-24.075,True)

    # The pitched edge stays below the tallest beds and solar equipment.
    box(IVORY,-20.66,28.46,edge,top+.23,-25.42,-23.76,omit='f')
    for _,u,v in bays(-20.66,28.46,13):
        back(TILE,u,v,top+.17,top+.39,-25.47)
        face(TILE,[(v,top+.39,-25.47),(u,top+.39,-25.47),
                   (u,top+.9,-23.82),(v,top+.9,-23.82)])
    pane(TILE,-20.66,28.46,top+.2,top+.9,-23.82)
    for x,d in [(-20.66,-1),(28.46,1)]:
        surface(TILE,[(x,top+.21,-25.47),(x,top+.21,-23.82),
                      (x,top+.9,-23.82),(x,top+.39,-25.47)],(d,0,0))


def south_door():
    # Keep the two 22 cm supports, opaque glazing and roof in both LODs.
    # The door extends below either game surface, without a floating step.
    f=BASE+3.6
    box(METAL,.7,7.1,0,f,-25.025,-23.91,omit='ftd')
    for i,a,b in bays(.7,7.1,4):
        main=i in (1,2)
        pane(LOBBY if main else QUIET,b-.048,a+.048,BASE-.9,f-.704,-25.048)
        pane(GLAZE if main else QUIET,b-.048,a+.048,f-.625,f-.083,-25.048)
        box(RAIL,a-.036,a+.036,0,f,-25.11,-25.025,omit='ftd')
        if main:
            x=b-.185 if i==1 else a+.185
            beam(RAIL,(x,BASE+1.18,-25.117),(x,BASE+2.15,-25.117),.021)
            for y in [BASE+1.22,BASE+2.11]:
                beam(METAL,(x,y,-25.037),(x,y,-25.117),.018)
            for _,u,v in bays(a+.1,b-.1,4):
                pane(IVORY,v-.055,u+.055,BASE+1.81,BASE+1.86,-25.073,True)
    box(RAIL,7.064,7.136,0,f,-25.11,-25.025,omit='ftd')
    box(METAL,.7,7.1,f-.704,f-.625,-25.12,-25,omit='f')
    for x in [.3,7.5]:
        box(RAIL,x-.11,x+.11,0,f,-27.21,-26.99,omit='td')
        box(METAL,x-.17,x+.17,f-.154,f,-27.27,-26.93,True,omit='t')
    box(IVORY,-.3,8.1,f,f+.41,-27.49,-23.94,omit='d')
    for _,a,b in bays(-.3,8.1,5):
        face(SOFFIT,[(a,f,-27.49),(b,f,-27.49),(b,f,-23.94),(a,f,-23.94)])
    box(RAIL,-.32,8.12,f+.03,f+.109,-27.5,-27.46,True,omit='f')


def north_wall(foot):
    # Fourteen equal bays between fifteen coursed basalt piers. A return
    # on each end makes the deep colonnade legible from the east car park.
    a,b=-19.92,26.72
    cornice(-23.88,30.68,15.73,23.99)
    cornice(-16.75,25.55,22.04,12.91)
    clock()
    pane(IVORY,-23.6,30.4,0,15.79,22.02)
    for x0,x1 in [(-23.6,a),(b,30.4)]:
        for j,p,q in bays(0,15.73,2):
            box(ROCK,x0,x1,p,q,21.95,22.64,omit='btd')
    for i in range(15):
        x=a+(b-a)*i/14
        base=foot+4.26 if -5.8<x<10.6 else 0
        for j,p,q in bays(base,15.73,2):
            box(PIER,x-.357,x+.357,p,q,22.03,23.21,omit='btd')
            tint(4,(.87,.88,.88))
        box(IVORY,x-.425,x+.425,15.36,15.72,22,23.42,True,omit='bt')
        box(IVORY,x-.115,x+.115,15.39,15.69,22.38,23.9,True,omit='bt')
        for s in (-1,1):
            beam(IVORY,(x,15.36,23.15),(x+s*.57,15.685,23.77),.054)
    for i,p,q in bays(a,b,14):
        for j,(low,high) in enumerate([(foot+.84,foot+3.02),(foot+4.77,foot+6.35),(foot+8.07,foot+9.63)]):
            if not j and p<14.18 and q>-9.38:
                continue
            box(METAL,p+.425,q-.425,low-.062,high+.074,22.035,22.18,True,omit='b')
            for l,u,v in bays(p+.49,q-.49,3):
                bright=(5*i+7*j+4)%17<3 and (i+j)%4!=2
                pane(GLAZE if bright else QUIET,u+.027,v-.027,low,high,22.207)
                tint(4,(.87,.94,.99),.85+.048*((i*3+l+j*5)%5))
            box(RAIL,p+.42,q-.42,low-.075,low+.007,22.17,22.32,True,omit='bd')
    # The side wings have pairs of slit windows set in darker stone.
    for left,right,z in [(-24.72,-16.58,10.14),(25.38,35.42,11.55)]:
        for j,p,q in bays(0,18,3):
            box(ROCK,left,right,p,q,z-.82,z,omit='btd')
        for j,p,q in bays(6,17.9,4):
            mid=(left+right)*.5
            for d in [-1.21,1.21]:
                box(RAIL,mid+d-.38,mid+d+.38,p+.3,q-1.13,z,z+.139,True,omit='b')
                pane(QUIET,mid+d-.3,mid+d+.3,p+.36,q-1.19,z+.157)


def doorways(y):
    # The glass door sits behind the side panes. It closes the front in
    # both draw ranges. Only the shadow gaps, rails and fittings drop out.
    for p,q,z,n in [(-9.4,-1.6,22.4,4),(-1.6,6.4,22.15,4),(6.4,14.2,22.4,4)]:
        box(METAL,p,q,0,y+4.15,22.03,z,omit='btd')
        main=p==-1.6
        for i,u,v in bays(p,q,n):
            pane(LOBBY if main else QUIET,u+.055,v-.055,y+.09,y+2.65,z+.025)
            tint(4,(.97,.98,1),1 if main else .9)
            if main:
                # The outer posts stand proud of the calmer inner reflection.
                for t in (u+.096,v-.127):
                    box(METAL,t,t+.031,y+.134,y+2.61,z+.029,z+.089,True,omit='btd')
                pane(RAIL,u+.069,v-.069,y+2.49,y+2.52,z+.052,True)
            pane(GLAZE if (main or i%3==0) else QUIET,u+.055,v-.055,y+2.8,y+3.8,z+.025)
            box(RAIL,u-.04,u+.04,y,y+3.88,z+.025,z+.156,omit='btd')
            if main:
                h=v-.185 if i%2==0 else u+.185
                beam(RAIL,(h,y+.73,z+.22),(h,y+1.84,z+.22),.022,sides=6)
                for t in (.82,1.75):
                    beam(METAL,(h,y+t,z+.02),(h,y+t,z+.22),.022)
                pane(RAIL,u+.065,v-.065,y+.32,y+.358,z+.055,True)
                # Set the moving leaf in front of a second, cooler jamb.
                for dx in (.15,1.82):
                    box(METAL,u+dx,u+dx+.03,y+2.66,y+2.82,z+.165,z+.192,True,omit='btd')
                for j,a,b in bays(u+.12,v-.12,5):
                    pane(IVORY,a+.06,b-.06,y+1.27,y+1.32,z+.05,True)
                box(RAIL,u,v,y+.03,y+.135,z+.02,z+.08,True,omit='bd')
        box(METAL,p,q,y+2.65,y+2.8,z,z+.16,omit='bt')
        box(IVORY,p,q,y+3.81,y+4.23,z,z+.19,omit='bt')
    box(METAL,-1.75,6.55,y+2.63,y+2.89,22.27,22.75,omit='b')
    box(LAMP,-1.5,6.3,y+2.61,y+2.64,22.5,22.6,omit='bt')


def portico(y,posts):
    f=y+4.18
    # The white crown wraps the dark, projecting fascia.
    box(METAL,-5.8,10.6,f,f+1.02,22.36,33.4,omit='bd')
    for h in [f-.025,f+.985]:
        box(RAIL,-5.84,10.64,h,h+.085,22.34,33.42,omit='btd')
    box(TILE,-5.6,10.4,f+1.02,f+1.06,22.66,33.24,omit='bd')
    for i,a,b in bays(-5.8,10.6,7):
        for j,p,q in bays(22.36,33.4,5):
            face(SOFFIT,[(a,f,p),(b,f,p),(b,f,q),(a,f,q)])
        if i:
            box(METAL,a-.044,a+.044,f-.127,f,22.38,33.39,True,omit='tb')
    for i,p,q in bays(22.36,33.4,5):
        box(RAIL,-5.8,10.6,f-.14,f-.05,q-.08,q,True,omit='t')
    for x,z in posts:
        for j,p,q in bays(0,f-.21,2):
            box(PIER,x-.45,x+.45,p,q,z-.45,z+.45,omit='td')
        box(PIER,x-.5,x+.5,0,y+.43,z-.5,z+.5,omit='d')
        box(METAL,x-.52,x+.52,f-.28,f,z-.52,z+.52,omit='t')
        box(RAIL,x-.481,x+.481,y+.415,y+.518,z-.481,z+.481,True,omit='d')
        for s in [-1,1]:
            beam(RAIL,(x+s*.28,f-.48,z),(x+s*.99,f-.09,z),.046)
    # Beaded edge and recessed letter band above the arrival lanes.
    box(METAL,-5.69,10.49,f+.084,f+.995,33.401,33.42,True,omit='b')
    box(RAIL,-5.72,10.52,f+.08,f+.13,33.4,33.43,True,omit='b')
    for x in [-1.7,2.4,6.5]:
        for z in [24.42,28,31.57]:
            box(METAL,x-.545,x+.545,f-.17,f-.12,z-.105,z+.105,True,omit='t')
            box(LAMP,x-.5,x+.5,f-.19,f-.17,z-.071,z+.071,True,omit='t')


def front(plan):
    y=BASE+plan['sill']
    north_wall(y)
    doorways(y)
    portico(y,plan['posts'])


def approach(plan):
    y=BASE+plan['sill']
    # Keep the paving joints narrow across a 19 m tread. The same plan
    # supplies the visible nosing of each step and its walking height.
    def slab(pts,kind,drop=0):
        a,b,p,q=[(u,BASE+h,v) for u,v,h in pts]
        nx=max(1,round((b[0]-a[0])/2.1))
        nz=max(1,round((p[2]-b[2])/2.8))
        for _,x0,x1 in bays(a[0],b[0],nx):
            for j,z0,z1 in bays(a[2],q[2],nz):
                h=a[1]+(q[1]-a[1])*j/nz
                k=a[1]+(q[1]-a[1])*(j+1)/nz
                surface(kind,[(x0,h,z0),(x1,h,z0),(x1,k,z1),(x0,k,z1)],UP)
            if drop:
                face(STEP,[(x0,q[1]-drop,q[2]),(x1,q[1]-drop,q[2]),
                           (x1,q[1],q[2]),(x0,q[1],q[2])])
        for low,high,n in [(a,q,(-1,0,0)),(b,p,(1,0,0))]:
            (x,h,z),(u,k,v)=low,high
            surface(ROCK,[(x,0,z),(u,0,v),high,low],n)
    slab(plan['landing'],PAVE,.17)
    for i,step in enumerate(plan['steps']):
        slab(step,STEP,.17 if i<3 else 0)
    for section in plan['drive']:
        slab(section,PAVE)
    for ramp in plan['ramps']:
        slab(ramp,PAVE)
        for x,z,h in ramp[:2]:
            a,b=h+BASE,ramp[-1][-1]+BASE
            stop=33.8 if x<0 else 33.2
            def height(v):
                return a+(b-a)*(v-26)/9.4
            for r in [.42,.9]:
                beam(RAIL,(x,a+r,26),(x,height(stop)+r,stop),.035,detail=r<.5,sides=6)
            for i in range(6):
                v=26+i*(stop-26)/5
                beam(RAIL,(x,height(v)-.04,v),(x,height(v)+.9,v),.033,detail=False)
    # Tapered beds flank the landing. The upper course overhangs the lava stone.
    for a,b in [(-21.6,-9.4),(14.2,28)]:
        box(ROCK,a,b,0,y+.5,22.7,25.8,omit='btd')
        box(IVORY,a-.035,b+.035,y+.5,y+.61,22.68,25.835,omit='bd')
        box(SHRUB,a+.14,b-.14,y+.61,y+.64,22.84,25.58,omit='bd')
        for i,p,q in bays(a+.32,b-.32,11):
            x=(p+q)*.5
            z=24.12+.4*math.sin(2.7*i)
            h=y+1.025+.14*math.cos(i*4.83)
            for j in range(6):
                def pt(k,r,t):
                    u=math.tau*k/6+.73*i
                    size=r*(.97+.12*math.cos(i*5+k*3))
                    return (x+size*math.cos(u),t+.079*math.sin(i+k),z+size*math.sin(u))
                arc=[pt(j,.66,y+.6),pt(j+1,.66,y+.6),pt(j+1,.41,h),pt(j,.41,h)]
                face(SHRUB,arc[::-1],True)
                tint(4,(.86,1,.88),.79+.06*((i+2*j)%5))
                face(SHRUB,[(x,h+.14,z),arc[3],arc[2]][::-1],True,UV[:3])


def build():
    output,source = sys.argv[sys.argv.index('--')+1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    spec = json.loads(Path(source).read_text())
    shell(spec['groups'])
    south_wall()
    south_door()
    front(spec['plan'])
    approach(spec['plan'])

    mesh = bpy.data.meshes.new('Jeju Provincial Government, north entrance')
    mesh.from_pydata(verts,[],faces)
    if mesh.validate() or len(mesh.loops) != len(uvs):
        raise RuntimeError('Invalid office surfaces')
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
