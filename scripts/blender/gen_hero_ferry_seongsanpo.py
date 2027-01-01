"""Seongsanpo terminal details for gen-ferry-seongsanpo.mjs (Blender 4.3).
VisitJeju CNTS_000000000022377, exterior. White scallops,
a projected arch, paired doors, inset windows and the steel guard are visible.
All dimensions, hidden sides, the paving joints and night lighting are estimates.
Local coordinates use metres east, up from the quay and south.
"""
import json
from math import cos, pi, sin, sqrt, tan
import sys

import bpy

STONE, PLASTER, EDGE = 0x89837D, 0xE1E2DD, 0xD2D3CF
BLUE, STEEL, BLACK = 0x435B6A, 0xB9C4C6, 0x2C3A43
LIGHT, NIGHT = 0xFFEFD2, 0xAD987E
P = []
F = []
materials = []
indices = {}


def face(points, color, kind=0, smooth=False):
    loop = []
    for x, y, z in points:
        k = (round(x, 5), round(-z, 5), round(3 + y, 5))
        if k not in indices:
            indices[k] = len(P)
            P.append(k)
        loop.append(indices[k])
    loop = tuple(dict.fromkeys(loop))
    if len(loop) >= 3:
        F.append(loop)
        materials.append((color, kind, smooth))


def wall(x, z, a=0):
    def place(u, h, d=0):
        return x + u * cos(a) + d * sin(a), h, z - u * sin(a) + d * cos(a)
    return place


def sheet(f, a, b, bottom, top, d, color, kind=0, depth=0):
    corners = [(a, bottom), (b, bottom), (b, top), (a, top)]
    outer = [f(x, y, d) for x, y in corners]
    face(outer, color, kind)
    if depth:
        inner = [f(x, y, d - depth) for x, y in corners]
        for i in range(4):
            face([inner[i-1], inner[i], outer[i], outer[i-1]], color, kind)


def paving(a, b, p, q, h, color, kind=0):
    face([(a, h, q), (b, h, q), (b, h, p), (a, h, p)], color, kind)


def lamp(x, y, z, r=.19):
    for dy, radius, color in [(0, r, 0x727B7C), (-.02, .72*r, LIGHT)]:
        face([(x+radius*cos(i*pi/4), y+dy, z+radius*sin(i*pi/4)) for i in range(8)],
             color, 2 if dy else 0)


def portal(f, x, light):
    """Brushed metal doorjambs, transom and handles under the white vault."""
    sheet(f, x-1.19, x+1.19, .505, 3.24, .09, BLACK, depth=.08)
    sheet(f, x-1.12, x+1.12, 2.72, 3.17, .103, NIGHT if light else 0x607684, 2)
    for s in (-1, 1):
        mid = x+.575*s
        sheet(f, mid-.535, mid+.535, .58, 2.64, .105,
              (0x796D66 if s < 0 else 0x5B6166) if light else BLUE, 2 if light else 1)
        sheet(f, mid-.535, mid+.535, 2.37, 2.61, .12, 0x696A63 if light else 0x354D5B, 2 if light else 1)
        jamb = x+1.18*s
        sheet(f, jamb-.037, jamb+.037, .51, 3.27, .14, STEEL, depth=.06)
        handle = x+.14*s
        sheet(f, handle-.023, handle+.023, 1.25, 2.03, .22, STEEL, depth=.11)
    sheet(f, x-1.12, x+1.12, 1.47, 1.51, .13, 0xA4B0AB)
    sheet(f, x-.023, x+.023, .62, 2.65, .12, 0x829599)
    sheet(f, x-1.19, x+1.19, 2.65, 2.70, .148, STEEL, depth=.04)
    sheet(f, x-1.24, x+1.24, .51, .56, .218, STEEL, depth=.21)


def shell():
    # The arcade is one smooth mesh, with a separate soffit behind its thick edge.
    x, z, r, height = -28.8, -.6, 16.4, 11.4
    half = pi / 10
    width = 13.5 * tan(half)
    for bay in range(10):
        angle = bay * 2 * half
        f = wall(x+13.5*sin(angle), z+13.5*cos(angle), angle)
        sheet(f, -width, width, .48, 5.96, 0, 0xD5D5CD)
        if bay:
            for j in (-1, 1):
                c = j * 1.43
                sheet(f, c-1, c+1, 1.45, 2.89, .052, EDGE, depth=.05)
                for side in (-1, 1):
                    u = c+.464*side
                    on = (bay + side + 2*j) % 4 == 0
                    sheet(f, u-.435, u+.435, 1.52, 2.83, .062, NIGHT if on else BLUE, 2 if on else 1)
                sheet(f, c-1.04, c+1.04, 1.38, 1.46, .155, 0xBBBDB7, depth=.15)
        else:
            portal(f, -1.5, True)
            portal(f, 1.22, False)
            sheet(f, -3.54, -2.97, 1, 1.53, .025, BLACK)
        rows = []
        segments = 10 if bay == 0 else 4
        for t in [-1.] + [.76 * sin(i*pi/(2*segments)) for i in range(-segments,segments+1)] + [1.]:
            a = angle + half*t
            q = sqrt(max(0, 1-(t/.76)**2))
            raised = q * (4.47 if bay == 0 else 3.68)

            def p(h, delta=0):
                radius = r*sqrt(max(0, 1-(h/height)**2)) + delta
                return x + radius*sin(a), .5+h, z + radius*cos(a)
            # Blend the projected barrel back into the dome above the entrance.
            front = 0 if bay else (18.2/cos(half*t)-r*sqrt(1-(raised/height)**2)) * min(1, (1-abs(t))/.24)
            lip = p(raised, front)
            row = [lip]
            for j in range(6):
                h = 5.16+(height-5.16)*sin(j*pi/10)
                row.append(p(h, front*.51 if not j else 0))
            rows.append(row)
            if len(rows) > 1:
                prev = rows[-2]
                for j in range(6):
                    face([prev[j], row[j], row[j+1], prev[j+1]], PLASTER, smooth=True)
            if abs(t) <= .76:
                bevel = p(raised, front-.22)
                drop = .24*q
                reveal = (bevel[0], bevel[1]-drop, bevel[2])
                inner = f(t/.76*3.59, .5 + raised-drop, -.04)
                if t > -.7599:
                    face([last_lip, lip, reveal, last_reveal], EDGE)
                    face([last_reveal, reveal, inner, last_inner], 0xC4C3BC)
                last_lip, last_reveal, last_inner = lip, reveal, inner
        if bay == 0:
            # The two outer springings project beyond the circular plinth.
            # Close the toe down to the quay, including the inner return.
            for s in (-1, 1):
                foot = [rows[i][0] for i in ((0, 1) if s < 0 else (-1, -2))]
                foot.append(f(s*3.59, .5, -.04))
                for a,b in zip(foot, foot[1:]):
                    face([a,b,(b[0],-.12,b[2]),(a[0],-.12,a[2])], 0xCBCAC5)
        if bay:
            lamp(*f(0, 3.88, .69), .115)
        else:
            for u in (-1.38, 1.38):
                lamp(*f(u, 4.29, 1.71))


def gallery():
    # Porch rings follow the adjacent landings. Fine joints stop at the walls.
    for i in range(40):
        a, b = i*pi/20, (i+1)*pi/20

        def ring(t, radius, h):
            return -28.8+radius*sin(t), h, -.6+radius*cos(t)
        for r0, r1, y0, y1, color in [(18.2, 16.6, -.28, .30, 0xB8ADA1),
                                      (16.6, 12.7, .30, .50, 0xCDC2B2)]:
            face([ring(a,r0,y0), ring(b,r0,y0), ring(b,r0,y1), ring(a,r0,y1)], STONE)
            face([ring(a,r0,y1), ring(b,r0,y1), ring(b,r1,y1), ring(a,r1,y1)], color)
    # Entrance floor seamlessly extends to the inside of both portals.
    for i in range(18):
        x = -32.73 + i*.46
        paving(x-.007, x+.007, 13.15, 16.98, .519, 0xA49B8E)
    for i in range(12):
        v = 13.26 + i*.32
        paving(-32.85, -24.75, v, v+.014, .518, 0xAAA093)
    for i in range(3):
        y = .51-i*.17
        p, q = [(12.84,17.1), (17.1,17.82), (17.82,18.56)][i]
        a, b = -32.85, -24.75
        paving(a, b, p, q, y, 0xC3B9A9 if i % 2 else 0xCCC1B2)
        sheet(wall(0,q), a, b, -.16, y, 0, STONE)
        for u in (a,b):
            face([(u,-.16,p), (u,-.16,q), (u,y,q), (u,y,p)], STONE)
        paving(a, b, q-.065, q-.012, y+.008, 0xD4CCB9, 2)


def station():
    # Main arch. Recessed lighting and masonry joints make the steps legible.
    for i in range(6):
        v = 18.32+i*.42
        y = 1.03 - .17*i
        paving(26, 40.4, v-.07, v-.01, y+.012, 0xD4CCB9, 2)
        for u in (28.88,31.76,34.64,37.52):
            paving(u, u+.025, v-.42, v-.08, y+.009, 0x706E68)
    for i in range(18):
        v = 15.8-i*.34
        paving(25.43, 27.07, v-.051, v-.01, 1.04+3.77/19*(i+1), 0xD4CCB9, 2)
    # Plastered stair tower with two-part windows, estimated from the
    # relative height of the roof court in VisitJeju's wide street view.
    for a, x, z, cols in [(0,-9.8,9,(-1.32,1.32)),(-pi/2,-12.6,5.5,(-1.49,1.49))]:
        tower = wall(x,z,a)
        for c in cols:
            sheet(tower,c-.66,c+.66,8.78,10.14,.09,EDGE,depth=.083)
            for d in (-.295,.295):
                sheet(tower,c+d-.277,c+d+.277,8.83,10.08,.10,BLUE,1)
            sheet(tower,c-.69,c+.69,8.75,8.83,.16,STEEL,depth=.15)
    for u in (33, 35.6):
        lamp(u, 5.20, 16.33, .16)
    f = wall(34.3, 15)
    for i in range(-3, 4):
        u = i*1.1
        sheet(f, u-.031, u+.031, 1.21, 3.87, .145, 0x637F7D, depth=.082)
    sheet(f, -3.32, 3.32, 3.44, 3.51, .147, STEEL, depth=.075)
    for k in (-1, 1):
        x = k*1.705
        sheet(f, x-1.524, x+1.524, 2.24, 2.30, .14, 0xA2ADB0)
        sheet(f, x-1.548, x+1.548, 3.85, 3.91, .154, 0xCCD0CB, depth=.093)
        sheet(f, x-.568, x+.568, 1.37, 1.39, .157, 0x82969A)
    sheet(f, -3.35, 3.35, 1.205, 1.26, .17, STEEL, depth=.15)
    for v in (15.82,16.64,17.46):
        paving(30.58,38.02,v,v+.023,1.21,0x776F66)
    for u in (.6, 9.8, 19):
        sheet(wall(u,19), -1.04, 1.04, 2.95, 3.02, .284, EDGE, depth=.28)
        lamp(u, 2.93, 19.18, .088)
    # The pitched banks are visible over the rounded eave. No logos or text.
    for i in range(8):
        v = 18.3 - 1.2*i
        y = 9.3+2.5*sin(i*pi/14)
        paving(-4,23.9,v-.031,v+.029,y+.021,STEEL)
    for i in range(7):
        z0 = 18.3-1.2*i
        z1 = z0-1.2
        h0 = 9.318+2.5*sin(i*pi/14)
        h1 = 9.318+2.5*sin((i+1)*pi/14)
        for j in range(15):
            a = -4 + 2*j - .09
            face([(a,h0,z0),(a+.058,h0,z0),(a+.058,h1,z1),(a,h1,z1)], STEEL)


def quay():
    # Transfer path, under the existing canvas and pitched berth canopies.
    for u, z in [(9,-36),(16,-36),(34,-27)]:
        f = wall(u,z,pi)
        sheet(f,-1.41,1.41,2.12,2.17,.256,STEEL,depth=.052)
        sheet(f,-1.45,1.45,.06,.17,.248,BLACK,depth=.048)
        for k in (-1,1):
            sheet(f,1.437*k-.038,1.437*k+.038,.065,2.62,.277,STEEL,depth=.19)
            sheet(f,.24*k-.024,.24*k+.024,.85,1.71,.307,STEEL,depth=.096)
            t = k*.713
            sheet(f,t-.657,t+.657,2.18,2.326,.247,BLUE,1)
        # Shallow thresholds on the existing paved apron. The eastern
        # one meets the curve of the rounded harbour porch.
        paving(u-1.67,u+1.67,z-.86,z+.02,.022,0xADA99E)
        paving(u-1.67,u+1.67,z-.87,z-.805,.032,0xD4CCB9,2)
    for u in (9, 16):
        lamp(u, 3.063, -36.94)
        sheet(wall(u,-36,pi), -1.51, 1.51, 2.69, 2.77, .255, STEEL, depth=.248)
    for u in (28.62, 35.78):
        sheet(wall(u,0,pi/2), 26.84, 46, 2.42, 2.58,.045,0x878490,depth=.09)
    for k in range(5):
        z = min(-27.05,-45.8+4.8*k)
        sheet(wall(0,z), 28.5, 35.9, 2.4, 2.57, .05, EDGE, depth=.10)
        lamp(32.2,2.38,z,.232)
    for z in (-46.01,-26.82):
        face([(28.4,2.5,z),(32.2,3.5,z),(36,2.5,z)], 0x847D9C)
        zz = z-.012 if z < -40 else z+.012
        for a,b,p,q in [(28.4,32.2,2.6,3.5),(32.2,36,3.5,2.6)]:
            face([(a,p-.076,zz),(b,q-.076,zz),(b,q,zz),(a,p,zz)],STEEL)
        sheet(wall(0,zz),28.4,36,2.46,2.54,0,STEEL)
        for i in range(-6,7):
            x = 32.2+i*.43
            sheet(wall(0,zz),x-.016,x+.016,2.57,3.386-.23*abs(x-32.2),0,0x685D7A)
    for x in (28.45,35.95):
        sheet(wall(x,0,pi/2),26.85,46,2.49,2.62,.032,0x847D9C,depth=.065)
    for u in (28.7, 35.7):
        for i in range(4):
            z = -45.8+i*4.8
            collar = wall(u,z+.124)
            sheet(collar,-.125,.125,-.055,.295,0,0x6D7379,depth=.248)
    for v in (-38.9, -34.9):
        sheet(wall(0,v), -59.6, -14.72, 2.11, 2.21, .044, STEEL, depth=.088)
    for i in range(8):
        u = -59.55 + i*6
        sheet(wall(u,0,pi/2), 34.85,38.95,2.09,2.21,.04,EDGE,depth=.08)
        lamp(u,2.069,-36.9,.105)


def write(path):
    mesh = bpy.data.meshes.new("Seongsanpo terminal")
    mesh.from_pydata(P, [], F)
    if mesh.validate():
        raise ValueError("invalid terminal mesh")
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for poly, (_, _, smooth) in zip(mesh.polygons, materials):
        poly.use_smooth = smooth
    mesh.calc_loop_triangles()
    groups = {}
    for tri in mesh.loop_triangles:
        color, kind, smooth = materials[tri.polygon_index]
        g = groups.setdefault((color, kind), [color,kind,[],[]])
        for i in tri.vertices:
            v = mesh.vertices[i]
            n = v.normal if smooth else tri.normal
            g[2].append([v.co.x,v.co.z,-v.co.y])
            g[3].append([n.x,n.z,-n.y])
    with open(path,"w",encoding="utf-8") as file:
        json.dump(list(groups.values()),file,separators=(",",":"))


shell()
gallery()
station()
quay()
write(sys.argv[sys.argv.index("--")+1])
