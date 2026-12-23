"""Raised enamel signs for the Gyeongbu terminal. Units are metres.

Observed wording, lettering and colours (visual references only):
https://newsimg.koreatimes.co.kr/2025/12/05/cc251b32-f9fd-4d8d-9bdc-31ff6b8a65bc.jpg
https://artlecture.com/data/page/201903/editor_upload_20190305180737_3882.png
https://jpn.clubrichtour.co.kr/data_multilang/file/datagokr_Fre/3076524006_ff43b6da_740919_image2_1.jpg

Original block outlines and simplified red ring and chevron. Dimensions,
mounting relief and character spacing are estimated from the two elevations.
"""
import math
import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon


def rect(x, y, w, h):
    return [(x,y), (x+w,y), (x+w,y+h), (x,y+h)]


def oval(x, y, w, h):
    return [(x+w*math.cos(i*math.pi/12), y+h*math.sin(i*math.pi/12)) for i in range(24)]


def chevron(x, y, w, h):
    return [(x,y), (x+w*.36,y+h), (x+w*.64,y+h), (x+w,y),
            (x+w*.76,y), (x+w*.5,y+h*.65), (x+w*.24,y)]


# Each stroke is a solid contour followed by any counters. Local y points up.
R = lambda *args: [rect(*args)]
O = lambda x,y,w,h,t: [oval(x,y,w,h), oval(x,y,w-t,h-t)[::-1]]
RIGHT = [(8,0),(10,0),(10,10),(8,10),(8,6),(5.4,6),(5.4,4.2),(8,4.2)]
RIEUL = [(0,0),(10,0),(10,1),(2,1),(2,1.6),(9.7,1.6),
         (9.7,4.1),(0,4.1),(0,3.1),(7.7,3.1),(7.7,2.55),(0,2.55)]
TYPE = {
    '서': [[chevron(0,.6,7.1,9)],
           [[(8,0),(10,0),(10,10),(8,10),(8,6),(5.57,6),(6.08,4.2),(8,4.2)]]],
    '울': [O(5,8.26,4.32,1.74,1.16),
           [[(0,5.12),(4.1,5.12),(4.1,4.36),(5.9,4.36),(5.9,5.12),(10,5.12),(10,6.3),(0,6.3)]],
           [RIEUL]],
    '고': [[[(0,8.05),(7.6,8.05),(7.6,3),(9.6,3),(9.6,10),(0,10)]],
           [[(0,0),(10,0),(10,1.88),(4.4,1.88),(4.4,5.7),(2.4,5.7),(2.4,1.88),(0,1.88)]]],
    '속': [[chevron(.4,6.15,9.2,3.85)],
           [[(0,3.88),(10,3.88),(10,5.3),(6,5.3),(6,7.1),(4,7.1),(4,5.3),(0,5.3)]],
           [[(.4,1.85),(7.6,1.85),(7.6,0),(9.6,0),(9.6,3.27),(.4,3.27)]]],
    '버': [[[(0,.5),(6.1,.5),(6.1,9.7),(4.4,9.7),(4.4,6.7),(1.7,6.7),(1.7,9.7),(0,9.7)],
            rect(1.7,2.2,2.7,2.8)[::-1]],
           [[(8,0),(10,0),(10,10),(8,10),(8,6),(6.1,6),(6.1,4.2),(8,4.2)]]],
    '스': [[chevron(.4,2.8,9.2,7.2)],R(0,0,10,1.75)],
    '터': [[[(0,.5),(6.1,.5),(6.1,2.25),(1.8,2.25),(1.8,4.26),(5,4.26),(5,6),(1.8,6),
             (1.8,8.03),(6.1,8.03),(6.1,9.78),(0,9.78)]], [RIGHT]],
    '미': [[rect(0,.5,6.8,9.1),rect(1.8,2.35,3.2,5.4)[::-1]], R(8,0,2,10)],
    '널': [[[(0,4.85),(6.1,4.85),(6.1,6.25),(1.9,6.25),(1.9,10),(0,10)]],
           [[(8,4.7),(10,4.7),(10,10),(8,10),(8,8.6),(5.3,8.6),(5.3,7.25),(8,7.25)]], [RIEUL]],
    '의': [O(3.4,6.2,3.4,3.7,1.4), R(0,.4,7.1,1.3), R(8.4,0,1.5,10)],
    '류': [[[(x,y+5.9) for x,y in RIEUL]],R(0,3.44,10,1.5),R(2,0,1.5,3.44),R(6.5,0,1.5,3.44)],
    '도': [[[(.6,4),(9.3,4),(9.3,5.5),(2.2,5.5),(2.2,8.5),(9.3,8.5),(9.3,10),(.6,10)]],
           R(4.2,1.6,1.6,2.4),R(0,0,10,1.6)],
    '매': [[rect(0,.6,4.6,9),rect(1.3,2,2,6.2)[::-1]], R(5.5,0,1.4,10),R(8.6,0,1.4,10),R(6.9,4.5,1.7,1.4)],
    '상': [[chevron(0,5,6.5,5)],R(7,4.8,1.5,5.2),R(8.5,6.7,1.5,1.4),O(4.8,2.2,4.2,2.2,1.24)],
    '가': [[[(0,8.2),(4.2,8.2),(1.1,.3),(2.9,.3),(6,8.2),(6,9.8),(0,9.8)]] ,R(7.05,0,1.6,10),R(8.65,4.4,1.35,1.55)],
    '층': [R(2.7,9,4.6,1),R(.7,7.6,8.6,1),[chevron(.5,5.65,9,1.95)],R(0,4,10,1.1),O(5,1.74,4.45,1.74,1.04)],
    '꽃': [[[(.5,8.8),(3.1,8.8),(2.5,6.8),(3.9,6.8),(4.7,9.9),(.5,9.9)]],
           [[(5.2,8.8),(7.9,8.8),(7.3,6.8),(8.7,6.8),(9.5,9.9),(5.2,9.9)]],
           R(4.3,5.45,1.4,1.65),R(0,4.35,10,1.1),R(2.6,2.94,4.8,1.02),
           R(.65,1.56,8.7,1.06),[chevron(.4,0,9.2,1.65)]],
    '혼': [R(2.8,9,4.4,1),R(.6,7.65,8.8,1.04),O(5,6,3.89,1.45,.98),
           R(4.2,3.52,1.6,1.03),R(0,2.47,10,1.05),R(.74,0,1.58,2.22),R(2.32,0,7.12,1.08)],
    '수': [[chevron(.35,5.16,9.3,4.84)],R(0,3.1,10,1.54),R(4.15,0,1.7,3.1)],
    '센': [[chevron(0,4.6,5.4,5.2)],R(6.3,3.2,1.3,6.8),R(4.9,6.5,1.4,1.3),R(8.6,3.2,1.4,6.8),
           [[(1.6,0),(10,0),(10,1.6),(3.3,1.6),(3.3,3.4),(1.6,3.4)]]],
    '트': [[[(.6,3),(9.4,3),(9.4,4.4),(2.5,4.4),(2.5,5.8),(9,5.8),(9,7.1),(2.5,7.1),
             (2.5,8.5),(9.4,8.5),(9.4,10),(.6,10)]],R(0,0,10,1.7)],
    '럴': [[[(x*.5,4.9+y*1.24) for x,y in RIEUL]],
           [[(8,4.7),(10,4.7),(10,10),(8,10),(8,8.2),(5.7,8.2),(5.7,6.9),(8,6.9)]], [RIEUL]],
    '시': [[chevron(0,.6,7.4,9)],R(8.1,0,1.9,10)],
    '티': [[[(0,.5),(6.7,.5),(6.7,2.25),(1.8,2.25),(1.8,4.26),(6,4.26),(6,6),(1.8,6),
             (1.8,8.03),(6.7,8.03),(6.7,9.78),(0,9.78)]],R(8.1,0,1.9,10)],
    '호': [R(2.8,9,4.4,1),R(.6,7.5,8.8,1.1),O(5,5.4,3.6,1.75,1.1),R(4.1,1.6,1.8,1.9),R(0,0,10,1.6)],
    '남': [[[(0,5.2),(6.4,5.2),(6.4,6.7),(1.8,6.7),(1.8,10),(0,10)]],R(7.2,4.6,1.7,5.4),R(8.9,6.6,1.1,1.5),
           [rect(1,0,8,4),rect(2.7,1.3,4.6,1.4)[::-1]]],
    '선': [[chevron(0,4.4,6.4,5.4)],R(8.2,3.2,1.8,6.8),R(6,6.5,2.2,1.4),
           [[(1.6,0),(10,0),(10,1.6),(3.3,1.6),(3.3,3.4),(1.6,3.4)]]],
    'mark': [[chevron(-1,0,8,10)], O(8.4,5.1,4.7,4.7,1.56)],
}
NAME = '서울고속버스터미널'


def _rgb(hexcode):
    return tuple(((v/255+.055)/1.055)**2.4 for v in hexcode.to_bytes(3,'big')) + (1.,)


def _cast(bucket, frame, points, triangles, depth, color):
    # Unite the face triangulation, then extrude only its silhouette and counters.
    front = [bucket._v(frame(x,y,depth), _rgb(color)) for x,y in points]
    edges = set()
    for tri in triangles:
        i,j,k = tri
        a,b,c = points[i],points[j],points[k]
        area = (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1])
        if abs(area)<1e-8:
            continue
        if area < 0:
            j,k = k,j
        bucket.bm.faces.new((front[i],front[j],front[k]))
        for u,v in [(i,j),(j,k),(k,i)]:
            if (v,u) in edges:
                edges.remove((v,u))
            else:
                edges.add((u,v))
    edge = _rgb(0x762E39 if color==0xBE3D45 else 0x173958)
    back = [bucket._v(frame(x,y,-.014),edge) for x,y in points]
    rim = [bucket._v(frame(x,y,depth),edge) for x,y in points]
    for i,j in sorted(edges):
        bucket.bm.faces.new((rim[i],back[i],back[j],rim[j]))


def glyph(bucket, frame, char, x, y, w, h, depth, slant=0, color=0x347CAE):
    for index,loops in enumerate(TYPE[char]):
        points = [(x+(u-5)*w/10+(v-5)*slant*h/10, y+(v-5)*h/10)
                  for loop in loops for u,v in loop]
        triangles = tessellate_polygon([[Vector(p) for p in loop] for loop in loops])
        # The chevron sits just proud of the ring. Avoid coincident faces.
        relief = depth * .87 if char == 'mark' and index == 1 else depth
        _cast(bucket,frame,points,triangles,relief,color)


def latin(bucket, frame, text, x, y, width, height, depth, color=0x275578):
    curve = bpy.data.curves.new('Terminal', 'FONT')
    curve.body = text
    curve.space_character = 1.15
    curve.offset = 0 if height < 1 else .012
    curve.resolution_u = 3
    curve.fill_mode = 'FRONT'
    obj = bpy.data.objects.new('Terminal', curve)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs,ys = zip(*[(v.co.x,v.co.y) for v in mesh.vertices])
    cx,cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
    sx,sy = width/(max(xs)-min(xs)), height/(max(ys)-min(ys))
    points = [(x+(u-cx)*sx,y+(v-cy)*sy) for u,v in zip(xs,ys)]
    _cast(bucket,frame,points,[tuple(t.vertices) for t in mesh.loop_triangles],depth,color)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(curve)


def detail(lime, glass, skirt, conc, warm_glow, transit_glow):
    hotel = lambda u,y,d: (-52.8-u, y, 42-d)
    store = lambda u,y,d: (-73.1-u, y, -99.32-d)
    latin(warm_glow, hotel, 'JW MARRIOTT', 0, 143.13, 23.4, 1.92, .26, 0x433e40)
    latin(warm_glow, store, 'SHINSEGAE', 0, 38.12, 14.2, 1.8, .24, 0xf3dfc1)
    # From the northern frontage: negative local X reads left to right. From the
    # boarding ramps east of the building it is negative local Z.
    north = lambda u,y,d: (63.0-u,y,-98.55-d)
    east = lambda u,y,d: (82+d,y,-15.5-u)
    glyph(skirt,north,'mark',-.15,38.79,2.04,1.79,.26,color=0xBE3D45)
    glyph(skirt,east,'mark',-40.5,44.13,4.64,3.8,.38,color=0xBE3D45)
    for i,char in enumerate(NAME):
        glyph(transit_glow,north,char,0,36.12-i*2.16,2.01,1.53,.24,.105)
        glyph(transit_glow,east,char,-31.6+i*8.97,44.08,6.17,3.83,.37,.19)
    latin(transit_glow,east,'SEOUL EXPRESS BUS TERMINAL',4.28,40.67,60.3,1.67,.21)
    for i,char in enumerate('의류도매상가'):
        glyph(skirt,north,char,(i-2.5)*1.03,15.85,.94,.96,.14,color=0x244565)
    latin(skirt,north,'6.7.8',-.47,14.45,3.17,.84,.13)
    glyph(skirt,north,'층',1.72,14.45,.96,.89,.13,color=0x244565)

    # Condensed retail directions on the projecting east fascia. The red
    # flower syllable stands out from the dark blue floor and category names.
    band = lambda u,y,d: (86.5+d,y,-15.5-u)
    words = [('3층 꽃상가',-46.4),('2층 4층 혼수',-8.5),('6.7.8층 의류 도매상가',34.6)]
    for text,center in words:
        advances = [1.8 if c==' ' else 1.2 if c=='.' else 3.45 if c.isdigit() else 4.21 for c in text]
        u = center-sum(advances)*.5
        for char,advance in zip(text,advances):
            mid = u+advance*.5
            if char.isdigit():
                latin(skirt,band,char,mid,32,2.94,2.44,.116)
            elif char == '.':
                skirt.box(86.55,30.85,-15.5-mid,.12,.46,.53,0x275578)
            elif char != ' ':
                red = char == '꽃'
                glyph(skirt,band,char,mid,32,3.61,2.42,.12,
                      color=0xBE3D45 if red else 0x25486E)
            u += advance
