"""Cheongju Municipal Library. Local +Z points towards the street.

The main shell and Hangul are in cheongju.mjs. This file builds the entrance,
the screen wall and the open terrace. After the 2024 renovation the inclined
court meets the covered doors without stairs. The reading steps are inside.
The perspective through the blue glass is a shallow relief, not an interior.
"""
from contextlib import contextmanager
import json
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

k = Kit('Yongam Library', seed=2024)
box, beam, face = k.box, k.beam, k.face
stone, dark, trim = 'd2cfc4', '7f827f', 'adb0aa'
alum, steel, cloud = 'bac6cb', '536067', 'e2e6e2'
# Export walk surfaces and pier bounds from the dimensions used below.
floors, walls = [], []


@contextmanager
def close():
    """Use the second Blender mesh for details which disappear at a distance."""
    base, k.matte = k.matte, k.lamp
    try:
        yield
    finally:
        k.matte = base


def panel(x0, x1, y0, y1, z, rgb):
    face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], rgb)


def upward(poly, y, colour):
    face([(x, y, z) for x, z in poly], colour, (0, 1, 0))


def slabwall(z0, z1, y0, y1, x, colour):
    face([(x, y0, z1), (x, y0, z0), (x, y1, z0), (x, y1, z1)], colour)


def paving():
    # Three tangent planes on each side of the eaves line. The ends go
    # beneath the two sampled terrains short of the road. No change to DEM.
    for x0, x1, dx, u in ((-17.2, -4.9, .092, -4.9), (-4.9, 1.6, 0, 0), (1.6, 17.5, -.111, 1.6)):
        for z0, z1, dz in ((15.8, 20.05, 0), (20.05, 46.2, -.078)):
            # Cut back only the buried ends, within the recorded radius.
            def plan(x, z):
                return x, z if not (dz and dx) else z - (z - 20.05)*.016*abs(x - u)
            p = [plan(x, z) for x, z in ((x0,z0), (x0,z1), (x1,z1), (x1,z0))]
            floors.append([p, .35, dx, dz, u, 20.05])

            def quad(l, r, a, b, colour, lift=0):
                pts = [(x, .35 + dx * (x - u) + dz * (z - 20.05) + lift, z)
                       for x, z in (plan(l,a), plan(l,b), plan(r,b), plan(r,a))]
                face(pts, colour)

            xs = [x0, x1] if dx else [x0, -3.65, -1.75, .15, x1]
            zs = [z0, z1] if dx or not dz else [z0, 22, 24, 27.4, 34, z1]
            for l, r in zip(xs, xs[1:]):
                for a, b in zip(zs, zs[1:]):
                    quad(l, r, a, b, tint('bbb9b0' if not dx else 'acaeaa', k.rng.uniform(.955, 1.025)))
            with close():
                for i in range(1, 35):
                    z = z0 + .8*i
                    if z < z1 - .03:
                        quad(x0, x1, z, z + .018, '8c918c', .005)
                for i in range(1, 21):
                    x = x0 + .82*i
                    if x < x1 - .03:
                        quad(x, x + .018, z0, z1, '969993', .008)
                # Stagger light and dark courses in grey granite.
                if not dx:
                    for row in range(32 if dz else 5):
                        z = z0 + .8*row + .027
                        for j in (0, 2, 5):
                            x = x0 + .82*((j + row * 3) % 7) + .024
                            quad(x, x + .79, z, z + .765,
                                 k.rng.choice(('999e9d', 'a4a6a2', 'c9c8be')), .006)
            if dx == 0:
                start = z0 if dz else 17.014
                quad(-1.941, -1.559, start, z1, 'e7ad34', .011)
                with close():
                    for x in (-1.887, -1.794, -1.704, -1.613):
                        quad(x - .018, x + .018, start, z1, 'ffd262', .015)
    with close():
        for x in (-3.71, -2.81, -1.75, -.69, .21):
            box(x - .406, x + .406, .35, .36, 16.62, 17, 'd29a34', 'bnswe')
            for j in range(5):
                a = x - .34 + .17*j
                box(a - .029, a + .029, .36, .366, 16.68, 16.93, 'f5bf54', 'bnswe')


def screen():
    # The free wall is pierced all the way through. Its name is above
    # the void, on the +X side. Do not fill the opening with a collider.
    for a, b in ((15.8, 30.66), (39.62, 45)):
        box(-5.54, -4.9, -5.5, 13.79, a, b, stone, foot='969992')
        walls.append([-5.54, -4.9, a, b, 13.79])
    box(-5.54, -4.9, 10.96, 13.79, 30.66, 39.62, stone, 'ns')
    box(-5.58, -4.86, 13.79, 13.94, 15.8, 45, 'a2a29b')
    with close():
        for z0, z1, y0 in ((15.8, 30.66, -2.03), (30.66, 39.62, 10.96), (39.62, 45, -2.03)):
            for row in range(-3, 19):
                y = -.065 + row * .752
                if y > y0:
                    slabwall(z0, z1, y, y + .024, -4.89, '9b9c95')
                    face([(-5.55, y, z0), (-5.55, y, z1), (-5.55, y + .024, z1), (-5.55, y + .024, z0)], 'a2a39d')
            for n in range(29):
                z = 16.13 + n * 1.12
                if z0 + .01 < z < z1 - .05:
                    slabwall(z, z + .017, y0, 13.79, -4.886, 'b4b4a9')
        for y in range(-2, 19):
            h = -.065 + y * .752
            panel(-5.54, -4.9, h, h + .024, 45.007, '9b9c95')
        for z in (16.9, 18.93, 21.76):
            box(-4.9, -4.69, 4.01, 13.87, z - .273, z + .273, 'c4c3bc', 'w')
        for v in (30.65, 39.604):
            box(-5.55, -4.891, -.9, 10.96, v, v + .024, 'a5a298', 'bt')


def window_bay(p, q, y0, y1, n, rows=3):
    """A blue grey glazed corner with slim returns and transoms."""
    x, z = p
    X, Z = q
    w = ((X-x)**2 + (Z-z)**2)**.5
    du, dv = (X-x)/w, (Z-z)/w

    def at(t, y, depth):
        return x + du*t + dv*depth, y, z + dv*t - du*depth

    face([at(t, y, .036) for t, y in [(w, y0), (0, y0), (0, y1), (w, y1)]],
         ['2c4147', '263742', '7092a2', '5e8196'])
    with close():
        for i in range(n):
            a, b = i*w/n + .035, (i+1)*w/n - .035
            for j in range(rows):
                f, h = y0+j*(y1-y0)/rows, y0+(j+1)*(y1-y0)/rows
                colour = k.rng.choice(('57737f','4c6c82','426680','5d8090','56758a'))
                face([at(t, y, .052) for t,y in [(b, f), (a, f), (a, h), (b, h)]],
                     [tint(colour, .63), tint(colour, .73), tint(colour, 1.08), colour])
        for i in range(n+1):
            u = w*i/n
            beam(at(u, y0, .086), at(u, y1, .086), .078, .082, alum, ends=False)
        for j in range(2*rows+1):
            h = y0 + j*(y1-y0)/(2*rows)
            beam(at(0, h, .112), at(w, h, .112), .105, .082 if j%2 else .176, trim, ends=False)


def atrium():
    # Foot of the glazed gable. Three sliding bays and a transverse
    # clerestory. A glazed stair hall is suggested behind the upper panes.
    box(-4.92, 1.77, -5.4, 3.485, 10.96, 16.05, '455254', 'bn')
    walls.append([-4.92, 1.77, 10.96, 16.21, 15.11])
    box(1.42, 1.969, -5, 14.16, 10.979, 16.124, 'a5aaa8','bn')
    box(-5.09, -4.821, -4.9, 14.166, 10.938, 16.124, '989c9b','bn')
    panel(-4.81, 1.39, .35, 3.48, 16.084, ['253337']*2 + ['729293']*2)
    for x in (-4.82, -3.64, -1.72, .2, 1.42):
        box(x - .054, x + .054, .35, 3.48, 16.018, 16.181, alum, 'btn')
    box(-4.82, 1.42, 2.95, 3.065, 16.051, 16.185, 'cad7d1', 'n')
    with close():
        for x in (-4.751, 1.423):
            box(x, x+.116, .36, 3.44, 16.125,16.208,'abb7b4','bnt')
        for i, (l, r) in enumerate(((-4.78,-3.71), (-3.58,-1.79), (-1.645,.14), (.27,1.36))):
            panel(l, r, .42, 2.942, 16.118, ['253233','304441','658387','345356'])
            panel(l, r, 3.065, 3.43, 16.119, ['30403c','384749','53736f','536966'])
            for x in (l+.033, r-.033):
                box(x-.03,x+.03,.43,2.949,16.121,16.184,'a1a5a0','bnt')
            box(l, r, .35, .486, 16.06, 16.193, '989b94', 'bn')
            box(l, r, 2.833, 2.945, 16.116, 16.201, 'c2c6b9', 'n')
            # Muted reflections of the pines beneath the upper transom.
            panel(l + .059, r - .059, 1.415, 1.476, 16.131, '849892')
            if i in (1, 2):
                x = (l+r)*.5
                box(x - .019, x + .019, .456, 2.858, 16.119, 16.155, '80918c', 'bnt')
    # Brushed stainless soffit with inset lamps, a thin folded edge and
    # side ties. Its fascia is unlettered once the event banner comes down.
    box(-4.94, 1.73, 3.485, 3.85, 15.88, 21, 'b8bab7', 'n')
    box(-4.81, 1.44, 3.446, 3.502, 16.19, 20.96, 'eff0e3', 't')
    with close():
        box(-4.96, 1.6, 3.532, 3.775, 20.986, 21.029, 'd1d6d4', 'n')
        for i in range(7):
            x = -4.097 + .803*i
            box(x - .012, x + .012, 3.432, 3.45, 16.25, 20.92, '919291', 'tnew')
        for i in range(6):
            z = 16.39 + .81*i
            box(-4.76, 1.39, 3.427, 3.445, z, z+.015, '9a9d9f', 'tnew')
        for x in (-3.64, -1.7, .24):
            for z in (17.06, 18.65, 20.24):
                k.lathe([(.131, 3.413), (.131, 3.448)], '878882', 8, x, z)
                k.lathe([(0, 3.428), (.126, 3.414)], 'fff4d3', 8, x, z)
                k.lathe([(0, 3.41), (.113, 3.41)], 'fff4d3', 8, x, z)
    # Dark gaps between the two sliding leaves and a slim steel sill.
    with close():
        for x in (-2.685, -.745):
            for y in (.545, 2.742):
                panel(x-.842, x+.844, y, y+.02, 16.16, '97a897')
            # A cool reflection on one side of each rail.
            panel(x+.066,x+.204,.529,2.795,16.147,['395158','2c4145','5f7880','526d77'])
            panel(x-.094,x-.033,.529,2.795,16.149,['324347','29383c','425967','3d5866'])
            box(x-.135,x+.135,2.831,2.89,16.203,16.24,'323c3e','n')
        box(-4.793,1.357,.35,.371,16.196,16.285,trim,'bn')
    # The ridge above the entrance is distinct from the larger flat roofs.
    box(-4.84, 1.45, 3.847, 14.16, 10.91, 16.05, '314758', 'nbt')
    panel(-4.84, 1.45, 3.854, 14.16, 16.075, ['274452','436171','799fba','668ba6'])
    for z in (11,16.05):
        face([(-4.84,14.16,z), (1.45,14.16,z), (-1.695,15.63,z)], '6589a3', (0,0,1))
    for x in (-4.84,1.45):
        face([(x,14.16,11), (x,14.16,16.05), (-1.695,15.63,16.05),
              (-1.695,15.63,11)], '9db6bc', (0,1,0))
        beam((x,14.16,16.127), (-1.695,15.63,16.127), .123,.157, alum)
    for x in (-4.84,-1.695,1.45):
        box(x-.052,x+.052,3.85,15.61 if x==-1.695 else 14.16,16.008,16.202,'c0d0d4','bn')
    with close():
        for i in range(4):
            l = -4.84 + i * 1.5725
            for j in range(6):
                h = 3.868 + j*1.711
                lower, upper = tint('385974',.79 + .05*j),tint('7199ad',.85 + .051*j)
                face([(l,h,16.091), (l+1.57,h,16.091), (l+1.57,h+1.705,16.091), (l,h+1.705,16.091)],
                     [lower, tint(lower, .86), upper, tint(upper, 1.035)], vary=.058)
        for x in (-3.2675,-.1225):
            box(x-.036,x+.036,3.85,14.16,16.061,16.181,alum,'bn')
        for j in range(7):
            y = 3.868 + j*1.711
            box(-4.88, 1.49, y-.04, y+.04, 16.11, 16.214, 'b6c8d2', 'n')
        # The ridge has two sloping cover caps and a narrow sill.
        for z in (11.25, 12.5, 13.75, 15):
            for x in (-4.84, 1.45):
                beam((x,14.205,z),(-1.695,15.68,z),.11,.089,alum,ends=False)
        for i in range(3):
            box(1.257,1.44,4.04,14.01,11.99+i*1.337,12.073+i*1.337,alum,'bn')
        # Tinted glimpses of timber reading steps and shared shelves.
        # The real stairs are inside. They are not an outdoor walk surface.
        for i in range(10):
            x, y = -4.785+i*.299, 4.055+i*.403
            panel(x, x+.297, 3.901, y, 16.111, '314955')
            panel(x, x+.297, y, y+.095, 16.146, '85715a')
            panel(x, x+.297, y-.24, y-.18, 16.131, '6f5d52')
        for x0 in (-1.6,-.034):
            for j in range(4):
                y = 4.04 + j * .384
                panel(x0, x0+1.364, y, y+.048, 16.137, '8b8271')
                for i in range(8):
                    x = x0 + i*.17
                    panel(x, x + .138, y+.05, y+k.rng.uniform(.24,.37), 16.126,
                          k.rng.choice(('45657a','62777b','8a7461','7b7c75','48575e')))


def terrace():
    # Opening in the reading terrace roof. Cast the hole vertices out to
    # each parapet edge. Explicit corner angles keep straight corners sharp.
    outline = [(2,7.6), (1.5,20.8), (8.9,24.4), (18.4,7.6)]
    cx, cz, radius = 8.94, 13.64, 3.31
    deck, lip = 13.31, 13.97
    for p, q in zip(outline, outline[1:] + outline[:1]):
        x, z = p
        dx, dz = q[0]-x, q[1]-z
        count = max(4, round((dx*dx + dz*dz)**.5 / 1.72))
        prev = None
        for i in range(count+1):
            u, v = x+dx*i/count, z+dz*i/count
            r = radius/((u-cx)**2+(v-cz)**2)**.5
            inner, outer = (cx+(u-cx)*r, cz+(v-cz)*r), (u,v)
            if prev:
                a,b = prev
                upward([a,b,outer,inner], lip, 'cbcabe')
                face([(X,deck,Z) for X,Z in [a,b,outer,inner]], 'd0cbbc', (0,-1,0))
                face([(X,Y,Z) for (X,Z),Y in [(a,deck), (a,lip), (inner,lip), (inner,deck)]],
                     'dde2df',(cx-a[0],0,cz-a[1]))
            prev = inner,outer
        beam((x,13.642,z),(q[0],13.642,q[1]),.22,.675,trim,ends=False)
        if p == outline[-1]:
            continue
        for j in range(4):
            u, v = x+dx*j/4, z+dz*j/4
            box(u-.173,u+.173,9.1,deck,v-.173,v+.173,stone,'bt',glow=j%2==1)
        beam((x,10.284,z),(q[0],10.284,q[1]),.113,.083,steel,ends=False)
        with close():
            beam((x,9.36,z),(q[0],9.36,q[1]),.077,.08,dark,ends=False)
            beam((x,9.97,z),(q[0],9.97,q[1]),.058,.041,alum,ends=False)
            for j in range(count):
                u, v = x+dx*(j+.5)/count, z+dz*(j+.5)/count
                box(u-.026,u+.026,9.1,10.29,v-.026,v+.026,steel,'bt')
    window_bay((17.92,7.6),(2.24,7.6),9.24,13.24,8,2)
    with close():
        # The circular skylight has a turned lip above its stone fascia.
        k.lathe([(radius+.195,13.955), (radius+.195,14.087), (radius+.051,14.087),
                 (radius+.051,13.955)], '9ca8ad', 34, cx, cz)
        # Repeated roof lights below the projecting eaves, and a stone curb.
        for i in range(12):
            a = tau*i/12
            k.lathe([(0,13.289),(.117,13.289)], 'fff4d3', 6,
                    cx+4.27*cos(a), cz+4.27*sin(a))
        for x in (4.04, 14.68):
            for z in (9.6, 11.72):
                k.post(x,z,.515,9.81,9.862,'d4c2a3',n=8)
                k.post(x,z,.071,9.1,9.84,steel,n=5)
                for u in (x-.866,x+.866):
                    box(u-.19,u+.19,9.1,9.507,z-.211,z+.211,'987654',top='b69467')


def elevations():
    # Stepped projecting blades facing the approach, glazing across the
    # north-east return and the low wing above the landscaped edge.
    window_bay((-9.1,30), (-17.1,29), .67, 15.88, 5, 3)
    window_bay((-5.6,28), (-9.1,30), .67, 15.88, 3, 3)
    window_bay((21,3), (8.9,24.4), .63, 9.02, 14, 2)
    for z in (4.58,9.68):
        with k.at(-13.1, 29.5, -.124355):
            box(-4.13,4.13,z-.15,z+.15,.023,.28,'d1d6d3','n')
    with close():
        # Stone panel joints on the right return. Keep clear glass over
        # the tall corner, and leave the stone screen free of inscriptions.
        for i in range(12):
            h = .522 + .742*i
            for (x,z),(u,v) in [((1.5,20.8),(8.9,24.4)),((2,11),(1.5,20.8))]:
                beam((x,h,z),(u,h,v),.044,.019,'a19f99',ends=False)
        for i in range(8):
            x, z = 1.5+.925*i, 20.8+.45*i
            box(x-.014,x+.014,.015,9.1,z-.03,z+.046,trim,'bn')
        # Raised louver blades along the four structural bands at the side.
        for z in (-34.2, -26.4, -18.6, -10.8, -3, 4.8, 12.6, 20.4):
            for dy in (0, .29, .58):
                box(-18.97,-18.78,12.13+dy,12.25+dy,z,z+7.78,'c2c3bd','ns')
        # Mullions at the corner frame a deep shadow line between floors.
        for x, z, u, v in [(-5.61,27.998,-9.09,29.997),(-9.1,30,-17.1,29)]:
            for h in (4.73,9.82):
                beam((x,h,z),(u,h,v),.49,.23,'b9c1c0',ends=False)
        # Three shallow returns where the slender wall meets the taller bar.
        for z in (17.41,20.67,23.88):
            box(-5.6,-5.46,.781,15.22,z,z+.52,'c6c5bf','w')
    # Lighting and weather protection under the side roof.
    for z in (-26,-13,0,13,26):
        with close():
            box(-18.6,-17.44,12.951,13,z-.074,z+.074,'eee8c6','t')


def planting():
    # The 2024 photograph shows a bank of clipped evergreen shrubs and
    # staggered pine crowns beside the three poles, opposite the stone wall.
    slab = [(2.42,23.05), (9,25.1), (16,13.36), (16,37.4), (9.1,37.4),
            (6.18,36.2), (3.12,31.4)]
    # The clipped bank falls to a masonry curb. The retaining courses
    # continue below grade so the same work sits on either terrain tier.
    k.prism(slab,-4,.53,'5d7639',top='61743c',foot='33392b')
    walls.append({'pts':slab,'h':.53})
    floors.append([slab, .53])
    with close():
        for (x,z),(u,v) in zip(slab, slab[1:] + slab[:1]):
            a, b = u-x, v-z
            w = (a*a+b*b)**.5
            for lo, hi, dist, colour in [(-2.25,-.49,.041,'a09c8c'),
                                         (-.49,-.377,.082,'b6b4aa'),
                                         (-.98,-.96,.059,'817f75')]:
                beam((x+b*dist/w,(lo+hi)/2,z-a*dist/w),
                     (u+b*dist/w,(lo+hi)/2,v-a*dist/w),
                     dist*1.8,hi-lo,colour,ends=False)
        # Low, uneven cushion of leaves over the coping.
        for i in range(6):
            k.lathe([(.931,.136,'3a4b24'),(1.26,.477,'4b6422'),
                     (.87,.821,'637b37'), (0,.92,'859448')],
                    '61743c', 7, 4.1+.13*i+.6*max(0,i-3), 25.67+1.79*i, vary=.077)
    for x, z, h in ((5.73,25.91,5.4), (10.21,28.54,9.48), (13.83,22.16,8.12)):
        beam((x,.525,z),(x+.39,h*.57,z-.27),.24,.26,'645341')
        beam((x+.39,h*.57,z-.27),(x-.22,h*.89,z+.16),.197,.164,'685442')
        walls.append([x-.32,x+.52,z-.37,z+.29,h])
        for i in range(4):
            a = i*tau/3+x
            u = x + cos(a)*(1.54 if i<3 else 0)
            v = z + sin(a)*(1.62 if i<3 else 0)
            y = h*(.55+.112*i)
            if i<3:
                beam((x+.34,y-.88,z-.25),(u,y+.07,v),.123,.129,'524639',ends=False)
            k.lathe([(.042,y,'22382b'),(1.37,y+.28,'324e34'),(.97,y+.76,'476337'),
                     (0,y+1.09,'728141')], '486935', 6, u,v, vary=.14, glow=i<2)
            # Irregular pairs of smaller, flattened pine tufts on twig tips.
            with close():
                for j in (-1,1):
                    theta = a + j*.68 + k.rng.uniform(-.27,.27)
                    du, dv = 1.18*cos(theta), 1.18*sin(theta)
                    h1 = y + k.rng.uniform(.32,.69)
                    beam((u,y-.014,v),(u+du,h1+.084,v+dv),.081,.064,'604e3e',ends=False)
                    k.lathe([(0,h1-.07,'253a29'),(.744,h1+.08,'2f4e32'),
                             (.565,h1+.34,'46623a'),(0,h1+.51,'617c49')],
                            '406139', 6,u+du,v+dv,vary=.141)
    for x,z in ((4.02,26.7),(4.99,29.08),(6.47,31.66),(8.62,31.92),
                (11.1,31.2),(12.53,31.75),(14.04,30.89)):
        k.lathe([(1,.52,'273e27'),(1.48,.86,'4f702f'),(1.19,1.5,'607933'),(0,1.7,'768942')],
                '627f35',7,x,z,vary=.09,glow=True)
        walls.append([x-1,x+1,z-1,z+1,1.56])
    box(9.28,15.68,.53,.984,36.47,37.21,stone,foot=dark)
    walls.append([9.28,15.68,36.47,37.21,.984])
    for x in (10.38,12.48,14.58):
        k.post(x,36.82,.058,.98,10.19,alum,n=6,r1=.035,glow=True)
        walls.append([x-.08,x+.08,36.74,36.90,10.2])
        with close():
            k.post(x,36.82,.089,.98,1.68,trim,n=6)
            k.post(x,36.82,.078,10.2,10.33,steel,n=6)
    # Two court lamps flank the tactile strip, inboard of the curb.
    for x,z,top,side in ((2.6,32.94,4.27,-1), (-4.25,42.42,3.68,1)):
        k.post(x,z,.076,-3,top,'404850',n=6)
        with close():
            k.post(x,z,.135,-2.4,.61,'3f454a',n=6)
            beam((x,top-.41,z),(x+.391*side,top-.058,z),.041,.055,'393e49')
        w = x + .448*side
        box(w-.515,w+.515,top-.04,top+.09,z-.096,z+.096,'49535a','')
        w += side*.22
        box(w-.228,w+.228,top-.066,top-.034,z-.083,z+.083,'fff4d3','t')
        walls.append([x-.107, x+.107, z-.107, z+.107, top+.09])


def extract(surface):
    surface.build()
    mesh = bpy.data.objects[surface.name].data
    mesh.calc_loop_triangles()
    colours = mesh.color_attributes['Finish'].data
    rows = []
    for v in mesh.vertices:
        x, z, y = v.co
        i, j, h = v.normal
        rows.append([round(c, 6) for c in (x, y, -z, i, h, -j, *colours[v.index].color[:3])])
    return [rows, [i for t in mesh.loop_triangles for i in t.vertices]]


if __name__ == '__main__':
    paving()
    screen()
    atrium()
    terrace()
    elevations()
    planting()
    data = {'parts': [extract(k.matte), extract(k.lamp)], 'floors': floors, 'walls': walls}
    Path(sys.argv[sys.argv.index('--') + 1]).write_text(json.dumps(data, separators=(',', ':')))
