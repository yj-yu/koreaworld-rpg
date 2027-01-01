"""Seoul Forest skyline. Run from the repo root with
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_seongsu.py

Facade references (viewed only, no photographic textures)
https://www.acro.co.kr/Posm_main.action?commonMap.CD_BIZ_LND=170263
  49 floors, 280 homes. Completion gallery frames 5/6/9 show the ivory
  grid, projecting lower bays, common lounge and offset office pattern.
https://www.hwenc.co.kr/business/masterpiece/galleria-foret.do
  45 floors, 230 homes. Curved ribbon elevations, bridge and wave crown.
https://commons.wikimedia.org/wiki/File:Seoul_Forest_seen_from_Dongho_Bridge.jpg
  Relative skyline, darker Galleria glass and tall Acro crown openings.

OpenStreetMap contributors (ODbL), Geofabrik Korea 2026-12-14, ways
473812530/1/2 and 871884980/1/2/3 suggest splayed mirrored wings and
T-shaped flats. They differ in centres and heights from the current map,
especially Acro A and D Tower. Keep the game anchors, datum, heights and
collision footprints. Curves, floor pitches, entrance and museum details,
decorative lights and the room patterns below are visual estimates.
"""
import json
from math import cos, hypot, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy

sys.dont_write_bytecode = True
ROOT = Path.cwd()
sys.path.insert(0, str(ROOT/'scripts/blender'))
from station_gangnam import Batch, Tower, Wall, mix, walls

SPEC = json.loads((ROOT/'public/data/landmarks-meta.json').read_text())['specs']['SEONGSU_TOWERS_SPEC']
IVORY = 0xE0DCD0
SHALE = 0x343E49
SILVER = 0xABBCC0
AQUA = 0x528B98


def turn(x, z, angle):
    return x*cos(angle)+z*sin(angle), z*cos(angle)-x*sin(angle)


def perimeter(points):
    """Follow an upward-facing roof polygon, also for non-orthogonal glass."""
    for i, (x, z) in enumerate(points):
        a, b = points[i-1]
        length = hypot(x-a, z-b)
        wall = Wall((x+a)/2, (z+b)/2, 'S', length)
        wall.dx, wall.dz = (b-z)/length, (x-a)/length
        yield wall


def ring(mat, points, lo, hi, colour, cap=True):
    for wall in perimeter(points):
        wall.panel(mat, -wall.width/2, wall.width/2, lo, hi, colour)
    if cap:
        mat.face([(x, hi, z) for x, z in points], colour)
        mat.face([(x, lo, z) for x, z in reversed(points)], colour)


def room(t, rng, wall, a, b, lo, hi, colour, light):
    """One pane or a split shade above a lit window. No transparent overlays."""
    if light is None:
        wall.panel(t.glass, a, b, lo, hi, colour, tuple(c*.75 for c in colour[:3])+(1.,))
    else:
        sill = lo+(hi-lo)*rng.choice((.18, .25, .42, .58))
        wall.panel(t.glass, a, b, lo, sill, colour)
        wall.panel(light, a, b, sill, hi, colour)


def acro(t, x, z, number):
    # T-shaped plan. Vertical piers run uninterrupted through the tall,
    # darker penthouse openings. The faces below receive individual sills.
    outline = [(14, -10), (-14, -10), (-14, .5), (-5.35, .5),
               (-5.35, 15), (5.35, 15), (5.35, .5), (14, .5)]
    def plan(scale):
        return [(x+u*scale, z+v*scale) for u, v in outline]

    rng = Random(871884980+number)
    ring(t.metal, plan(.988), 10.6, 198.3, SHALE)
    for lo, hi, floors in [(10.65, 111.3, 26), (117.35, 183.6, 18)]:
        rise = (hi-lo)/floors
        for side, wall in enumerate(perimeter(plan(1))):
            n = round(wall.width/2.7)
            pitch, left = wall.width/n, -wall.width/2
            for i in range(floors):
                y = lo+i*rise
                wall.panel(t.stone, left, -left, y, y+.82, 0xADA99E, IVORY)
                for j in range(n):
                    a = left+j*pitch
                    glass = mix(0x0E2029, 0x55849C, (.16+y/265)*rng.uniform(.42, 1.03))
                    lamp = rng.choice((t.dim, t.dim, t.cool, t.warm)) if rng.random() < .2 else None
                    room(t, rng, wall, a, a+pitch, y+.82, y+rise, glass, lamp)
            for j in range(n+1):
                wall.fin(t.stone, left+j*pitch, .305, lo, hi, .21, IVORY)
            if lo < 100 and side in [0, 2, 4, 6]:
                # Staggered living room extensions with recessed balcony
                # guards one storey up. The two stacks are out of phase.
                for i in range(2+(number+side)%4, 21, 6):
                    y = lo+i*rise
                    u = (left+pitch) * (-1 if i % 4 < 2 else 1)
                    wall.block(t.glass, u, 2*pitch, y, y+rise, -.12, 1.1, 0x245463)
                    for h in [y, y+rise]:
                        wall.block(t.stone, u, 2*pitch+.34, h, h+.56, -.07, 1.29, IVORY)
                    wall.panel(t.glass, u-pitch, u+pitch, y+rise+.56, y+rise+1.44, 0x648893, off=1.16)
                    wall.block(t.metal, u, .09, y+.55, y+rise, 1.08, 1.18, SHALE)

    for lo, hi, scale in [(111.27, 112.5, 1.097), (116.28, 117.38, 1.097),
                          (183.55, 184.28, 1.02), (198.25, 198.76, 1.027)]:
        ring(t.stone, plan(scale), lo, hi, IVORY)
    for wall in perimeter(plan(1.01)):
        a = -wall.width/2
        n = round(wall.width/2.68)
        wall.panel(t.glass, a, -a, 112.5, 116.28, 0x122E3B, 0x52727E)
        wall.panel(t.warm, a, -a, 115.69, 116., 0x8198A6, off=.035)
        wall.panel(t.glass, a, -a, 184.28, 198.25, 0x101D27, 0x163349)
        for j in range(n+1):
            u = a+j*wall.width/n
            wall.fin(t.metal, u, .075, 112.5, 116.28, .16, SHALE)
            wall.fin(t.stone, u, .32, 184.2, 198.3, .32, IVORY)
            if j < n and j % 3 == number:
                wall.panel(t.dim, u+.37, u+wall.width/n-.37, 196.66, 197.44, 0x23475E, off=.055)
    t.metal.box(x, z-4., 11., 5., 198.75, 199.38, 0x777F81)
    t.warm.box(x, z-4., .38, .38, 199.36, 199.7, 0xCE7154)


def galleria(t, x, z, number):
    # One concave wing faces the park, the other turns inwards toward
    # its twin. The opposite tower has a mirrored, not translated, plan.
    edge = [(-17.5, 3.8), (-13.5, 4.05), (-10.15, 5.06), (-7.8, 7.73),
            (-6.65, 11.4), (-6.6, 16.8), (4.1, 16.8), (4.1, 11.5),
            (4.8, 7.2), (6.7, 3.6), (9.6, 1.06), (13.2, -1.1),
            (17.7, -3.4), (13.9, -12.), (9.3, -9.63), (5.8, -8.55),
            (2.5, -9.47), (.3, -12.55), (-3., -15.), (-6.5, -14.5),
            (-9.4, -11.65), (-10.4, -8.55), (-17.5, -8.4)]
    def plan(scale):
        return [(x+(-1 if number else 1)*u*scale, z+v*scale) for u, v in edge]

    rng = Random(473812532-number*2)
    inside = plan(.987)
    ring(t.metal, inside[::-1] if number else inside, 9.05, 154., SHALE)
    w = list(perimeter(plan(1.)))
    # A mirrored polygon has reversed face winding. Keep the rim indexing
    # for the concave strips and reverse the wall basis instead.
    if number:
        for wall in w:
            wall.dx *= -1
            wall.dz *= -1
    heights = [164, 162, 160, 157.5, 156.5, 156, 156, 156.5, 157.7, 159.6,
               162, 165, 168.9, 168.9, 165.5, 162.5, 160.6, 159.7, 159, 160, 162, 164, 164]
    for k, wall in enumerate(w):
        a = -wall.width/2
        vertical = k in (0, 6, 13)
        n = 3 if vertical else 1
        # Use broader dark returns at the ends. Narrow silver floor edges
        # reveal the curve on the flanking apartment faces.
        for i in range(42):
            lo, hi = 9.1+i*3.45, 9.1+(i+1)*3.45
            sill = .17 if vertical else .83
            t0 = (.12+lo/205)*rng.uniform(.76, 1.)
            wall.panel(t.glass if vertical else t.metal, a, -a, lo, lo+sill,
                       0x233741 if vertical else 0x6D7980, 0x355666 if vertical else SILVER)
            for j in range(n):
                u = a+j*wall.width/n
                glass = mix(0x092831, 0x328899 if vertical else 0x6A9FA9, t0)
                lamp = rng.choice((t.dim, t.dim, t.warm, t.cool)) if rng.random() < (.06 if vertical else .165) else None
                room(t, rng, wall, u, u+wall.width/n, lo+sill, hi, glass, lamp)
        for j in range(7 if vertical else 2):
            u = a+j*wall.width/(7 if vertical else 2)
            wall.panel(t.metal, u-.042, u+.042, 9.15, 154., 0x376575, off=.075)
        # Sloped, faceted glass parapet and intermittent night uplights.
        yl, yr = heights[k-1], heights[k]
        if number:
            yl, yr = yr, yl
        def ytop(u):
            return yl+(yr-yl)*u
        def section(u, y, d=0):
            return wall.at(a+u*wall.width, y, d)
        if k == 13:
            for u in [a+.39, -a-.39]:
                wall.fin(t.metal, u, .39, 154., yr, .24, AQUA)
            for y in [154., 158.9, 163.8, yr-.45]:
                wall.fin(t.metal, 0, -a, y, y+.44, .22, AQUA, horizontal=True)
            continue
        t.glass.face([section(0, 154.), section(1, 154.), section(1, yr), section(0, yl)],
                     0x193742, AQUA)
        n = max(2, round(wall.width/.84))
        for j in range(n):
            u, v = j/n, (j+.53)/n
            colour = t.cool if max(yl, yr) > 162 else t.metal
            colour.face([section(u, 154.45, .125), section(v, 154.45, .125),
                         section(v, ytop(v)-.18, .125), section(u, ytop(u)-.18, .125)], 0x466779)
        t.metal.rod(section(0, yl), section(1, yr), .135, SILVER)
    # Round service deck just visible above the rising edge.
    deck = Wall(x, z-4., 'S', 11.)
    deck.cylinder(t.metal, 0, 0., 5.7, 153.9, 166.4, 0x627883, 16)
    deck.cylinder(t.warm, 0, 0., 5.91, 166.38, 166.59, SILVER, 16)
    deck.cylinder(t.metal, 0, 0., 7.4, 166.58, 167.31, 0x84969A, 20)
    t.metal.box(x, z-4., .17, .17, 167.3, 170.27, SILVER)


def office(t, x, z):
    # The staggered silver uprights change module at different heights
    # on adjacent vertical stacks. No texture or runtime shader required.
    rng = Random(871884982)
    t.glass.box(x, z, 40.6, 36.6, 11.6, 151.45, 0x1A3442)
    for i, wall in enumerate(walls(x, z, 41., 37.)):
        n = 19 if wall.dz else 17
        pitch = wall.width/n
        for row in range(33):
            lo = 11.65+row*4.22
            hi = lo+4.22
            wall.panel(t.glass, -wall.width/2, wall.width/2, lo, lo+.17, 0x132C39)
            for j in range(n):
                u = j*pitch-wall.width/2
                offset = 3 if j/n < .47 else -2
                upper = row >= 17+offset
                dark = (j+row//2+i) % 2
                glass = mix(0x092132, 0x7BB9D4, (.26+row*.021)*(.15 if dark else 1.))
                end = u+pitch
                if upper:
                    end -= .31
                lamp = t.cool if rng.random() < .126 and row < 31 else None
                room(t, rng, wall, u, end, lo+.17, hi, glass, lamp)
            if row >= 16 and row in (16, 21):
                half = wall.width/2
                a, b = (0, half) if row == 16 else (-half, 0)
                wall.fin(t.metal, (a+b)/2, half/2, lo, lo+1.07, .27, SHALE, horizontal=True)
        for j in range(n):
            u = j*pitch-wall.width/2
            split = 20 if j/n < .47 else 15
            wall.panel(t.metal, u+pitch-.31, u+pitch, 11.65+split*4.22, 150.88,
                       0x68889A, SILVER, off=.07)
            wall.panel(t.metal, u-.04, u+.04, 11.65, 150.72, SHALE, off=.055)
        wall.panel(t.cool, -wall.width/2, wall.width/2, 150.91, 151.19, SILVER, off=.025)
    t.metal.box(x, z, 41.3, 37.3, 151.16, 151.75, 0x496475)
    t.metal.box(x, z, 14., 10., 151.74, 152.6, SHALE)


def entry(t, wall, u, floor):
    # Recessed double doors and handles. No street-level additions
    # outside the original base rectangle, even at the separate museum.
    for j in (-1, 1):
        x = u+j*.88
        wall.panel(t.glass, x-.84, x+.84, floor+.06, floor+2.81, 0x16303A, 0x588698, .105)
        wall.block(t.metal, x, 1.7, floor+.07, floor+.22, .14, .21, 0x889694)
        wall.block(t.metal, u+j*.19, .07, floor+.79, floor+1.68, .14, .3, SILVER)
        wall.block(t.stone, u+j*2., .33, floor, floor+3.6, 0., .36, 0x676765)
    wall.panel(t.warm, u-1.75, u+1.75, floor+2.83, floor+3.14, 0x839088, off=.13)
    wall.block(t.metal, u, 7., floor+3.51, floor+3.7, -.1, .71, SHALE)
    wall.block(t.dim, u, 6.4, floor+3.42, floor+3.52, .43, .68, 0x929893)


# Rounded centre-of-portal ground relative to landmarkDemY, sampled
# in height_5_2.bin. Sides follow the wall order north, east, south, west.
THRESHOLDS = {
    'foret': (-.76, -2.20, -3.72, -4.52),
    'acro': (-1.20, -3.20, -4.23, -3.20),
    'office': (-2.22, -.98, -.96, -2.32),
    'art': (-.91, -3.13, -1.92, -2.22),
}


def foundation(t, kind, x, z, w, d, width, depth, base, floor, colour):
    # Preserve the rectangular foundation around each opening. A recessed
    # vestibule reaches the local sidewalk even at the sloping west corner.
    t.stone.box(x, z, width-.06, depth-.06, base, base+.1, colour)
    t.stone.box(x, z, w-.3, d-.3, base+.05, floor, 0x5D6363)
    for j, wall in enumerate(walls(x, z, w, d)):
        length, inset = (width, (depth-d)/2) if wall.dz else (depth, (width-w)/2)
        entries = [(0., THRESHOLDS[kind][j])]
        if kind == 'foret' and wall.side == 'S':
            entries = [(-40.5, -7.22), (40.5, -.71)]
        left = -length/2
        def cladding(a, b):
            wall.panel(t.stone, a, b, base, floor, 0x5F635F, colour, inset)
            # Close the ledge only on solid wall, leaving the door clear.
            wall.block(t.stone, (a+b)/2, b-a, floor-.16, floor, -.1, inset-.01, colour)
        for u, ground in entries:
            door = ground+.09
            cladding(left, u-2.29)
            wall.panel(t.stone, u-2.29, u+2.29, base, door, SHALE, off=inset)
            if floor > door+3.72:
                wall.panel(t.stone, u-2.29, u+2.29, door+3.72, floor, SHALE, colour, inset)
            for hand in (-1, 1):
                wall.block(t.stone, u+hand*2.22, .16, door, floor, 0., inset, SILVER)
            entry(t, wall, u, door)
            left = u+2.29
        cladding(left, length/2)


def podium(t, spec, kind):
    stone, glass, fascia = spec
    _, x, base, z, width, height, depth, colour, *_ = stone
    _, _, floor, _, w, h, d, *_ = glass
    _, _, roof, _, rw, rh, rd, *_ = fascia
    if kind == 'foret':
        # height_5_2.bin, local (-192.668,-47.1) drops to -7.267 m
        # from the 19.42 m datum. Only this footing needs a longer skirt.
        base = -7.65
    foundation(t, kind, x, z, w, d, width, depth, base, floor, colour)
    t.glass.box(x, z, w-.24, d-.24, floor, roof, 0x10262F)
    t.metal.box(x, z, rw, rd, roof, roof+rh, SILVER if kind == 'office' else 0x727B7A)
    for wall in walls(x, z, w, d):
        n = max(4, 2*round(wall.width/7.4))
        pitch = wall.width/n
        for j in range(n):
            a = j*pitch-wall.width/2
            wall.panel(t.glass, a, a+pitch, floor, roof, 0x132731, 0x405E6B if j % 4 else 0x5C7884)
            wall.fin(t.metal, a, .071, floor, roof, .12, SILVER)
            wall.panel(t.dim if j % 6 else t.warm, a+.18, a+pitch-.18,
                       roof-.85, roof-.53, SILVER, off=.018)
            if j % 4 == 1 and abs(a) > 2.5:
                wall.block(t.stone, a, .57, floor, roof, -.04, .65, IVORY if kind == 'acro' else 0x717575)
        for y in (floor+3.18, roof-.47):
            wall.fin(t.metal, 0., wall.width/2, y, y+.17, .28, SHALE, horizontal=True)
        if kind == 'foret' and wall.side == 'S':
            # Lower-level windows visible from the park on the downhill side.
            for i in range(15):
                a = -70.+i*4
                if abs(a+42.5) < 5.:
                    continue
                wall.panel(t.glass, a+.24, a+3.74, -5.91, -.25, 0x17303C, AQUA, .78)
                wall.panel(t.dim, a+.28, a+3.69, -.86, -.57, 0x71888E, off=.80)


def passage(t):
    # Glazed bridge follows the bow of the two facing apartment wings.
    # Adapted to the narrower game spacing between the tower origins.
    path = [(-153.5+37.5*sin(i*.127), -89.+27.8*(1.-cos(i*.127))) for i in range(-6, 7)]
    for (x, z), (p, q) in zip(path, path[1:]):
        for d, y, h, mat, col in [(2.47, 11.21, 3.36, t.glass, 0x234955),
                                 (2.59, 10.8, .41, t.metal, SHALE),
                                 (2.65, 14.57, .45, t.metal, SILVER)]:
            mat.face([(x, y, z+d), (p, y, q+d), (p, y+h, q+d), (x, y+h, z+d)], col)
            mat.face([(p, y, q-d), (x, y, z-d), (x, y+h, z-d), (p, y+h, q-d)], col)
            if y > 14.:
                mat.face([(x, y+h, z+d), (p, y+h, q+d), (p, y+h, q-d), (x, y+h, z-d)], col)
            if y < 11.:
                mat.face([(x, y, z-d), (p, y, q-d), (p, y, q+d), (x, y, z+d)], col)
        t.metal.box(x, z, .17, 5.2, 11.15, 14.65, SILVER)
        if abs(x+153.5) > 12:
            t.stone.box(x, z, .44, 1.5, 9., 10.83, SHALE)
    # Elevated sloping elliptical skylight above the pool of the atrium.
    def pt(i, r, h):
        a = tau*i/28
        return (-153.5+13.2*r*sin(a), h-3.21*r*cos(a), -68.+17.2*r*cos(a))
    for i in range(28):
        a, b = pt(i, 1., 15.5), pt(i+1, 1., 15.5)
        c, d = pt(i, 1., 9.), pt(i+1, 1., 9.)
        t.glass.face([(c[0], 9., c[2]), (d[0], 9., d[2]), b, a], 0x112F32, 0x437675)
        t.glass.face([a, b, pt(0, 0, 15.5)], 0x74A6B0)
        t.metal.rod(a, b, .22, SILVER)
        t.metal.rod(a, pt(0, 0, 15.5), .07, 0x486B73)


def museum(t):
    foundation(t, 'art', 0, 0, 32., 16., 35., 19., SPEC['skirt'], 1.4, 0xCDC6BA)
    t.glass.box(0, 0, 31.94, 15.94, 1.4, 7.6, 0x2B4349)
    for wall in walls(0., 0., 32., 16.):
        for i in range(round(wall.width/2)):
            wall.fin(t.metal, i*2-wall.width/2, .07, 1.4, 7.6, .13, SHALE)
    t.metal.box(0., 0., 36.4, 19.6, 7.6, 17.4, 0x35404B)
    for w in walls(0., 0., 36.4, 19.6):
        for j in range(round(w.width/.77)):
            w.fin(t.metal, j*.77-w.width/2, .065, 7.6, 17.4, .20, 0x66717A)
        w.fin(t.warm, 0, w.width/2, 7.47, 7.61, .15, 0x8F999B, horizontal=True)
    t.glass.box(0, 9.96, 26., .48, 10.4, 14.8, 0x52788E)
    t.metal.box(0, 0, 37., 20.2, 17.4, 18.05, 0x6C7580)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    model = Tower()
    model.dim = Batch('Interior_Glow', .26, .21, (.31, .22, .13))
    groups = (model.stone, model.glass, model.metal, model.dim, model.cool, model.warm)
    for start, kind in ((0, 'foret'), (4, 'acro'), (8, 'office')):
        podium(model, SPEC['podiums'][start:start+3], kind)
    _, x, base, z, w, h, d, colour = SPEC['podiums'][-1]
    model.stone.box(x, z, w, d, base, base+h, colour)
    for i, (x, z) in enumerate(SPEC['acroRes']):
        acro(model, x, z, i)
    for i, (x, z) in enumerate(SPEC['galleria']):
        galleria(model, x, z, i)
    office(model, *SPEC['dtower'])
    passage(model)

    # Bake both localFrame rotations. Runtime GLB placement has no extra ry.
    art = SPEC['art']
    offsets = [len(batch.vertices) for batch in groups]
    museum(model)
    for batch, offset in zip(groups, offsets):
        for i, (x, minus_z, y) in enumerate(batch.vertices):
            z = -minus_z
            if i >= offset:
                x, z = turn(x, z, art['ry']-SPEC['ry'])
                x, z = x+art['lx'], z+art['lz']
            x, z = turn(x, z, SPEC['ry'])
            batch.vertices[i] = (x, -z, y)
        batch.emit()
    path = ROOT/'public/models/heroes/seongsu-towers.glb'
    if '--' in sys.argv:
        path = Path(sys.argv[sys.argv.index('--')+1]).resolve()
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True,
                              export_apply=True, export_normals=True, export_attributes=True,
                              export_materials='EXPORT', export_texcoords=False, export_tangents=False,
                              export_lights=False, export_cameras=False, export_animations=False)


if __name__ == '__main__':
    main()
