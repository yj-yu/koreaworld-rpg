"""Jeongok Prehistory Museum, Yeoncheon: a mirror steel body between two hills.

Run node scripts/regional-landmarks/build-bespoke.mjs yeoncheon-prehistory-museum.
Metres, +X east, Blender -Y south. The plan is the Overture outline in true
orientation. The dark tiled top, the curved path sunk into the roof, the cut
glass end in the east and the flat terrace in the west follow satellite
pictures. Published descriptions give the seamless double skin of polished
steel with varied perforation, the reflecting belly over the chasm, panoramic
windows and one entrance reached through the chasm. Shell height, section,
window extents, vestibule and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/yeoncheon-prehistory-museum.glb'
# x east, z south of the chosen centre, clockwise seen from above.
OUTLINE = [(-28.2, -25.2), (-35.3, -23.1), (-39, -19.4), (-40.8, -13.5), (-39.4, -8.8), (-36.4, -4.5),
           (-28.1, 5.6), (-26.8, 10), (-31.1, 14.2), (-40, 15.8), (-48, 16.7), (-48.9, 17.4), (-49.2, 20.5),
           (-48.9, 23.8), (-48, 24.6), (-37.7, 24.6), (-26.1, 22.4), (-9.8, 16.1), (4.7, 13.6), (20.8, 13.6),
           (30.1, 14.2), (44.8, 11.9), (56.9, 7.9), (58.8, 4.4), (54.2, .7), (47.8, -6.2), (43, -12.1),
           (39.9, -18.4), (38.6, -24.7), (32.2, -24.7), (25.4, -21.6), (15.2, -14.2), (5, -6.5), (-2.3, .5),
           (-7.8, .1), (-11.9, -2), (-15.4, -11.1), (-16.5, -18.8), (-21, -23.6)]
# Section of the shell: share of the height and inset from the widest line.
SECTION = [(0, 4.3), (.03, 3.0), (.09, 1.8), (.18, .85), (.29, .3), (.4, 0), (.51, 0), (.62, .2), (.73, .65),
           (.83, 1.4), (.92, 2.6), (.975, 4.0), (1, 5.6)]
N = 210
STEEL = ['a9b1b6', 'b0b7bb', 'a2abb1', 'b5bbbe', '9ca5ab']
TOPS = ['6d7882', '707b85', '6a757f', '737e87']
TERRACE = [(-67.6, 17.8), (-48.6, 15.9), (-48.4, 24.2), (-54.4, 25.6), (-67.9, 24.4)]
PATH = [(-35, -11.9), (-31.3, -7.5), (-25, -1.9), (-17.5, 2.5), (-10, 5.6), (0, 7.1), (10, 6.5), (20, 3.8),
        (31.3, 0), (40, -3.8), (45, -5.9)]
rng = Random(1978)


def smooth(points, n):
    """Even stations on a closed Catmull-Rom curve, counterclockwise in Blender axes."""
    pts = [Vector((x, -z)) for x, z in points]
    dense = []
    for i in range(len(pts)):
        a, b, c, d = (pts[(i+k) % len(pts)] for k in (-1, 0, 1, 2))
        for s in range(12):
            t = s/12
            dense.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    size = [(q-p).length for p, q in zip(dense, dense[1:]+dense[:1])]
    total, out, k, run = sum(size), [], 0, 0
    for i in range(n):
        goal = total*i/n
        while run+size[k] < goal:
            run += size[k]
            k += 1
        t = (goal-run)/size[k]
        out.append(dense[k].lerp(dense[(k+1) % len(dense)], t))
    area = sum(p.cross(q) for p, q in zip(out, out[1:]+out[:1]))
    return out if area > 0 else out[::-1]


def relax(values, turns):
    for _ in range(turns):
        values = [(values[i-1]+values[i]*2+values[(i+1) % N])/4 for i in range(N)]
    return values


def ramp(v, a, b):
    t = min(1, max(0, (v-a)/(b-a)))
    return t*t*(3-2*t)


def floor(x, y):
    """Belly height. The body clears the chasm and settles on both hills."""
    return 4.3-5.2*ramp(-x, 34, 58)-3.6*ramp(x, 40, 57)-1.2*ramp(y, 8, 20)


def crown(x, y):
    return 13.6-5.6*ramp(-x, 34, 66)-2.2*ramp(x, 38, 58)+.7*sin(x*.09+.6)-.6*ramp(y, 6, 22)


BASE = smooth(OUTLINE, N)


def rings():
    tangent = [(BASE[(i+2) % N]-BASE[i-2]).normalized() for i in range(N)]
    inward = relax([Vector((-t.y, t.x)) for t in tangent], 6)
    inward = [v.normalized() for v in inward]
    room = []
    for i, p in enumerate(BASE):
        # Distance across the body, so the slender tail gets a tighter section.
        best = 40
        for j in range(N):
            q = BASE[j]
            if min((i-j) % N, (j-i) % N) > 6:
                d = q-p
                ahead = d.dot(inward[i])
                if ahead > .5 and abs(d.dot(tangent[i])) < 1.2:
                    best = min(best, ahead)
        room.append(best/2)
    scale = relax([min(1, r*.6/5.6) for r in room], 8)
    out = []
    for share, inset in SECTION:
        ring = []
        for p, v, s in zip(BASE, inward, scale):
            q = p+v*inset*s
            lo, hi = floor(*q), crown(*q)
            ring.append((q.x, q.y, lo+(hi-lo)*share))
        out.append(ring)
    return out


def window(p, row):
    """Panoramic glazing over the chasm and at the two hill ends."""
    x, y = p
    if x > 39.3 and y > -1.5 and 2 <= row <= 9:
        return True
    if 4 <= row <= 7:
        if y < 0 and -9 < x < 15:
            return True
        if y > 15 and -34 < x < -22 and row < 7:
            return True
    return False


def shell(shapes):
    for row, (low, high) in enumerate(zip(shapes, shapes[1:])):
        for i in range(N):
            j = (i+1) % N
            quad = [low[i], low[j], high[j], high[i]]
            mid = (low[i][0], low[i][1])
            if window(mid, row):
                glow.face(['4b5f69', '4b5f69', '7f959e', '7f959e'], quad)
                if i % 3 == 0:
                    a, b = Vector(low[i]), Vector(high[i])
                    side = (Vector(low[j])-a).normalized()*.12
                    out = Vector((side.y, -side.x, 0)).normalized()*.06
                    steel.face('8b9499', [a+out, a+side+out, b+side+out, b+out])
                continue
            steel.face(rng.choice(TOPS if row > 8 else STEEL), quad)
            if not 2 <= row <= 8:
                continue
            # Perforation comes in drifting bands, like scales on a skin.
            a, b, c, d = map(Vector, quad)
            normal = (b-a).cross(d-a).normalized()*.03
            wave = sin(i*.19+row*.55)+.7*sin(i*.071-row*.8)
            size = .1+.12*wave
            if size < .09:
                continue
            for u, v in ((.27, .3), (.73, .7)):
                def at(du, dv):
                    s, t = u+du, v+dv
                    return tuple(a*(1-s)*(1-t)+b*s*(1-t)+c*s*t+d*(1-s)*t+normal)
                glow.face('525c62', [at(0, -size), at(size*.7, 0), at(0, size), at(-size*.7, 0)])
    for ring, mat, color, up, level in ((shapes[0], matte, '6d767b', False, floor), (shapes[-1], steel, TOPS, True, crown)):
        flat = [Vector(p[:2]) for p in ring]
        if up:
            # Inner points keep the top close to its curved surface.
            grid = [Vector((x, y)) for x in range(-46, 56, 6) for y in range(-22, 26, 6)]
            flat += [p for p in grid if inside(p, ring) and min((Vector(q[:2])-p).length for q in ring) > 2]
        mesh = delaunay_2d_cdt(flat, [], [list(range(N))], 1, 1e-4)
        for tri in mesh[2]:
            a, b, c = (Vector((*mesh[0][k], level(*mesh[0][k]))) for k in tri)
            if ((b-a).cross(c-a).z > 0) != up:
                b, c = c, b
            mat.face(color[1] if up else color, [tuple(a), tuple(b), tuple(c)])


def inside(p, ring):
    hit = False
    for a, b in zip(ring, ring[1:]+ring[:1]):
        if (a[1] > p.y) != (b[1] > p.y) and p.x < a[0]+(p.y-a[1])*(b[0]-a[0])/(b[1]-a[1]):
            hit = not hit
    return hit


def base_storeys(shapes):
    """Dark storage and lobby levels cut into each hill, open between them."""
    plan = [(p[0], p[1]) for p in shapes[1]]
    for side in (-1, 1):
        edge = 13.5
        out = []
        for p, q in zip(plan, plan[1:]+plan[:1]):
            a, b = side*p[0]-edge, side*q[0]-edge
            if a >= 0:
                out.append(p)
            if (a < 0) != (b < 0):
                t = a/(a-b)
                out.append((p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t))
        for a, b in zip(out, out[1:]+out[:1]):
            bay = Bay(a, b)
            if bay.width < .05:
                continue
            mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2
            top = floor(mx, my)+.7
            n = max(1, round(bay.width/2.4))
            for k in range(n):
                tone = rng.choice(('6f6a62', '77716a', '69645d'))
                bay.panel(matte, tone, bay.width*k/n, bay.width/n, -7, top)
            if n > 3:
                # Straight wall facing the chasm, with glazed openings.
                for k in range(n):
                    if k % 3 == 2:
                        continue
                    u = bay.width*k/n+.2
                    bay.panel(glow, '5c6a6c', u, bay.width/n-.4, 1.2, 3.7, .04)
                    bay.panel(steel, '8b9499', u-.1, .1, 1.1, 3.8, .09)
                    bay.panel(steel, '8b9499', u, bay.width/n-.4, 2.9, 2.98, .09)


def chasm():
    """Way through the gap: a boardwalk from the north, then a wide paved square."""
    line = [(-34, 3.2, 11.2, 1.6), (-24, 2.2, 10.9, 1.6), (-16, 1.2, 9.6, 1.8), (-9, .5, 6, 2.2), (-3, .1, 1, 2.8), (4, -.2, -.6, 3.4),
            (12, -1.0, .6, 5.6), (20, -2.2, 1.4, 7), (28, -3.4, 2, 7.6)]
    for (z0, h0, c0, w0), (z1, h1, c1, w1) in zip(line, line[1:]):
        wood, n = z1 < 0, 6 if z1 < 0 else 3
        for k in range(n):
            t0, t1 = k/n, (k+1)/n-.02
            row = [(z0+(z1-z0)*t, h0+(h1-h0)*t+.12, c0+(c1-c0)*t, w0+(w1-w0)*t) for t in (t0, t1)]
            m = 1 if wood else 4
            for j in range(m):
                u0, u1 = -1+2*j/m, -1+2*(j+1)/m-.015
                (za, ha, ca, wa), (zb, hb, cb, wb) = row
                tone = rng.choice(('7c6248', '74593f', '836a50') if wood else ('c3b6a5', 'b9ac9b', 'cabdad'))
                matte.face(tone, [(cb+wb*u0, -zb, hb), (cb+wb*u1, -zb, hb), (ca+wa*u1, -za, ha), (ca+wa*u0, -za, ha)])
        for s in (-1, 1):
            edge = [(c1+w1*s, -z1, h1-1), (c0+w0*s, -z0, h0-1), (c0+w0*s, -z0, h0+.12), (c1+w1*s, -z1, h1+.12)]
            matte.face('7d766b', edge if s > 0 else edge[::-1])
    # Glass vestibule on the east side of the way, under the belly.
    plan = [(6.2, -8.5), (13.4, -8.5), (13.4, 3.5), (6.2, 3.5)]
    for bay in [Bay(p, q) for p, q in zip(plan, plan[1:]+plan[:1])]:
        n = max(2, round(bay.width/1.6))
        for k in range(n):
            bay.panel(glow, rng.choice(('5d7078', '66797f')), bay.width*k/n, bay.width/n, -1.5, 5.4)
            bay.panel(steel, 'c0c5c7', bay.width*k/n, .09, -1.5, 5.4, .06)
        for h in (.3, 2.7):
            bay.panel(steel, 'c0c5c7', 0, bay.width, h, h+.09, .07)
    solid(steel, 'c9cdce', [(3.4, -5.4), (6.2, -5.4), (6.2, .4), (3.4, .4)], 2.95, 3.12, bottom=True)
    for y in (-5.1, .1):
        solid(steel, '9aa2a6', [(3.6, y-.06), (3.72, y-.06), (3.72, y+.06), (3.6, y+.06)], -1.5, 2.95)
    solid(matte, '8f8778', [(3.4, -5.4), (6.2, -5.4), (6.2, .4), (3.4, .4)], -1.6, .3)
    for x, y, r in ((-3, -5, 1.3), (2.5, -9.5, 1.0), (-8.5, -9, .8), (-1.5, -11, .7)):
        z = 4.3-.04
        ring = [(x+r*cos(2*pi*i/16), y+r*sin(2*pi*i/16), z) for i in range(16)]
        glow.face('8d9a9d', ring[::-1])
        outer = [(x+(r+.2)*cos(2*pi*i/16), y+(r+.2)*sin(2*pi*i/16), z+.01) for i in range(16)]
        steel.face('d2d5d5', outer[::-1])


def smooth_open(points, per=5):
    p = [points[0]]+points+[points[-1]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(per):
            t = i/per
            out.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in (0, 1)))
    return out+[points[-1]]


def roof(shapes):
    """Curved path in the roof, bright seams between the plates, end rims."""
    line = smooth_open([(x, -z) for x, z in PATH])
    side = []
    for i, p in enumerate(line):
        a, b = Vector(line[max(0, i-1)]), Vector(line[min(len(line)-1, i+1)])
        u = (b-a).normalized()
        side.append((Vector(p), Vector((-u.y, u.x))))
    n = len(line)-1

    def strip(mat, color, d0, d1, up, i0=0, i1=n):
        for i in range(i0, i1):
            (p, v), (q, w) = side[i], side[i+1]
            pts = [p+v*d0, q+w*d0, q+w*d1, p+v*d1]
            mat.face(color, [(c.x, c.y, crown(c.x, c.y)+up) for c in pts])
    strip(matte, '716a58', -1, 1, .1)
    strip(steel, '59636c', -1.25, -1, .16)
    strip(steel, '59636c', 1, 1.25, .16)
    strip(steel, 'dfe3e4', -1.6, -1.25, .15, n*6//10, n)
    # Stair hatch at the west end of the path.
    x, y = -33.2, 9.6
    solid(matte, '5b3f34', [(x-1.9, y+1), (x+1, y-2.2), (x+2, y-1.3), (x-.9, y+1.9)], crown(x, y)-.5, crown(x, y)+.35)
    top = shapes[-1]
    for _ in range(170):
        x, y = rng.uniform(-38, 52), rng.uniform(-14, 22)
        p = Vector((x, y))
        if not inside(p, top) or min((Vector(q[:2])-p).length for q in top) < 2.2:
            continue
        if min((q-p).length for q, _ in side) < 2.2:
            continue
        t = .6 if x > 0 else .35
        u = Vector((cos(t), sin(t))) if rng.random() < .75 else Vector((-sin(t), cos(t)))
        w, l = Vector((-u.y, u.x))*.05, rng.uniform(.7, 1.9)
        pts = [p-u*l-w, p+u*l-w, p+u*l+w, p-u*l+w]
        steel.face(rng.choice(('9aa5ae', 'b0b8be')), [(q.x, q.y, crown(q.x, q.y)+.09) for q in pts])
    # Bright rim above the glass end in the east.
    ring = shapes[-3]
    for i in range(N):
        a, b = ring[i], ring[(i+1) % N]
        if a[0] > 39.3 and a[1] > -1.5:
            out = Vector((b[1]-a[1], a[0]-b[0])).normalized()*.35
            lo = [(a[0]+out.x, a[1]+out.y, a[2]-.3), (b[0]+out.x, b[1]+out.y, b[2]-.3)]
            hi = [(b[0]+out.x, b[1]+out.y, b[2]+.35), (a[0]+out.x, a[1]+out.y, a[2]+.35)]
            steel.face('dcdfdf', lo+hi)
            steel.face('dcdfdf', [hi[1], hi[0], (b[0]-out.x, b[1]-out.y, b[2]+.35), (a[0]-out.x, a[1]-out.y, a[2]+.35)])


def terrace():
    """Flat roofed west end with a parapet, a strip of glass and a rooflight."""
    top = 7.4
    plan = [(x, -z) for x, z in TERRACE][::-1]
    if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(plan, plan[1:]+plan[:1])) < 0:
        plan.reverse()
    solid(matte, 'b3b3ab', plan, -7, top)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        bay = Bay(a, b)
        if a[0] > -50 and b[0] > -50:
            continue
        bay.ledge(steel, '8f989d', 0, bay.width, top-.5, top+.4, .12)
        n = max(2, round(bay.width/1.5))
        for i in range(n):
            bay.panel(glow, rng.choice(('43535b', '4b5c64')), i*bay.width/n+.05, bay.width/n-.1, 3.4, 6.4, .03)
            bay.panel(steel, '8f989d', i*bay.width/n-.04, .08, 3.3, 6.5, .06)
    solid(steel, '7f8a90', [(-60.5, -18.8), (-55, -18.3), (-55, -16.9), (-60.5, -17.4)], top, top+.5)
    solid(steel, 'a8b0b3', [(-60.3, -18.6), (-55.2, -18.1), (-55.2, -17.1), (-60.3, -17.6)], top+.5, top+.6)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    steel = Finish('Polished steel skin', .3, .6)
    matte = Finish('Concrete and stone', .85, 0)
    glow = Finish('Perforation and glazing glow', .3, .1, (.45, .38, .27))
    shapes = rings()
    shell(shapes)
    base_storeys(shapes)
    chasm()
    roof(shapes)
    terrace()
    for material in (steel, matte, glow):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_texcoords=False, export_animations=False,
                              export_vertex_color='MATERIAL')
