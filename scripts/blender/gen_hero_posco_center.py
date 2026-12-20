"""POSCO Center, Daechi-dong, Gangnam-gu. Teheran-ro fronts local negative Z.

Rebuild from the project root. Blender 4.3, Pillow, original game DEM and Node.
nice -n 16 env OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_hero_posco_center.py -- build/posco/raw.glb
cp build/posco/raw.glb build/posco/posco-center.glb
node scripts/compress-heroes.mjs build/posco/posco-center.glb

Visual and dimensional references consulted 2026-12-16
https://www.gansam.com/works/work.php?ptype=view&idx=2309
The architect's 1995 project, facade, vestibule and interior photographs.
Files dated 2021-04-26 on the host. Capture dates unknown.
https://www.gansam.com/admin/data/bbs/works/2104260543206_4.jpg
https://www.gansam.com/admin/data/bbs/works/2104260543206_5.jpg
https://www.gansam.com/admin/data/bbs/works/2104260543206_6.jpg
https://www.gansam.com/admin/data/bbs/works/2104260543206_7.jpg
https://www.aurum.re.kr/Bits/BuildingDoc.aspx?num=131&tb=A&page=1
AURUM 1995 architecture archive. Ground, third and upper floor plans, site
plan, sections and elevation. 9 by 12 m grid, two 3 by 5 bay office slabs,
24 m stagger, opposite rooftop landings, east screen and lower annexes.
Archive photos of the north curve, south entrance and west colonnade.
https://commons.wikimedia.org/wiki/File:Posco_intersection.JPG
https://commons.wikimedia.org/wiki/File:Posco_walkway.JPG
2007-09-11, rooftop brows, night office occupancy and plaza paving.
https://commons.wikimedia.org/wiki/File:Seoul_Posco_Building_-_panoramio.jpg
2009-09-22, northeast corner, curtain wall subdivision, inner blade.
https://newsroom.posco.com/kr/wp-content/uploads/2024/12/20241211_news_a_img01.jpg
2024-12-11, frontal view of the truss, slatted visor and soffit.
https://newsroom.posco.com/kr/wp-content/uploads/2025/12/UIOZ5309-1024x683.jpg
2025-12-02, plaza steps, tactile lines, lights and entrance doors.

Original geometry and generated surfaces only. The local 151 m landmark
height includes the mast. Floor divisions, present roof and equipment,
night lights and room depths, planting and street furniture are estimates.
Ground levels use this map's height_6_6.bin, rising about six metres between
north and south. Stairs, low rear wing and garden edges fit that grade
and keep circulation on the adjoining streets clear. The inner gallery,
shop bays and escalators suggest public spaces visible through the glass.
No subterranean space, private rooms, advertising, artworks or event decor.
"""
import math
from pathlib import Path
import random
import struct
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

ROOT = Path.cwd()
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts/blender'))
import gen_palaces as gp  # noqa: E402


# X toward Samseong, Y above the landmark anchor, Z toward the back street.
EASTING, SOUTHING, YAW = 6894.780685911302, 6732.778849999709, 0.34235
C, S = math.cos(YAW), math.sin(YAW)
TAU = math.tau
UP, DOWN = (0, 1, 0), (0, -1, 0)
N, E, STH, W = (0, 0, -1), (1, 0, 0), (0, 0, 1), (-1, 0, 0)
SILL, UPPER, PITCH = -2.04, 7.56, 4.15
INNER, OUTER = 10.65, 42.0
WHITE, PEARL, NICKEL, STEEL = 0xffffff, 0xe2e7e6, 0xb7c3c4, 0x86979c
LEAD, IRON, COAL, INK = 0x596a72, 0x37454c, 0x273538, 0x17292e
BRASS, STONE, SLATE, IVORY = 0xbb9c6f, 0xbbb8b0, 0x65747a, 0xe3ded1
TEAL, SEA, PINE, MIDNIGHT = 0x66989b, 0x7098a2, 0x374f40, 0x293e45
SOLID, LIT, CLEAR, PAVING = gp.Acc(), gp.Acc(), gp.Acc(), gp.Acc()

# Pixel bounds in a common upward-facing UV layout. Small polished panels
# and the office lights use the same atlas to keep four render batches.
# Exact 3:2 reduction leaves each office bay 12 by 32 texels. The blank
# strip at the edge keeps the UVs square without skewing the glazing.
WIDTH, HEIGHT = 1536, 1536
VOID = (1184, 1444, 1216, 1476)
FLASH = (868, 1444, 898, 1476)
WARM = (942, 1444, 972, 1476)
RED = (1016, 1444, 1046, 1476)
POOL = (1090, 1444, 1120, 1476)
VENT = (858, 14, 1266, 160)
TOP = (858, 174, 1266, 320)
FACADE = (858, 334, 1266, 554)
HALL = (858, 568, 1266, 788)
SLATS = (858, 802, 1266, 924)
SOFFIT = (858, 938, 1266, 1060)
TREAD = (858, 1074, 980, 1294)
PAD = (997, 1074, 1253, 1330)
SEAM = (858, 1344, 1266, 1418)
GILT = (8, 1468, 830, 1524)
THRESHOLD = (854, 1492, 1268, 1528)


def surfaces():
    """Generate opaque, night and tiled granite maps without image assets."""
    day = Image.new('RGB', (WIDTH, HEIGHT), 'white')
    night = Image.new('RGB', day.size, 'black')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(968331)

    def rect(canvas, x, y, w, h, color):
        canvas.rectangle((x, y, x+w-1, y+h-1), '#'+color)

    def fill(r, color, glow=None):
        x, y, xx, yy = r
        rect(d, x-2, y-2, xx-x+4, yy-y+4, color)
        if glow:
            rect(n, x-2, y-2, xx-x+4, yy-y+4, glow)

    # Silver-lined blue green curtain wall. Each 1.5 m module has an
    # opaque spandrel, thin transom, a vision light and a narrow top light.
    # Vacancy is grouped into adjoining work bays, with longer lit rows
    # beside dark cores. Palette and storey variation survive mipmapping.
    skyline = [rng.randint(1, 9) for _ in range(12)]
    glass = ('35535e', '41636d', '486e79', '4f7985', '588492', '628e9b',
             '6c98a7', '749dad', '7ca9b9', '88b4c0', '92b9c4')
    light = [('85b2b0', 'd6f4e8', '628e8c'), ('779fae', 'c2e4f4', '577d89'),
             ('799f95', 'c5eddf', '456663'), ('ba996c', 'ffe7af', '8d7657')]
    for row in range(30):
        y = 8+row*48
        room, on, shade = 0, False, 0
        busy = rng.random()
        for i in range(46):
            x = 8+i*18
            if not room:
                room = rng.randint(3, 10)
                on = rng.random() < (0.14 if busy < .45 else .47 if busy < .92 else .82)
                key = rng.choices(range(4), (9, 5, 6, 2))[0]
                shade = rng.choice((0, 0, 1, 2))
            room -= 1
            horizon = row < skyline[i//4]
            tone = int(4.8+row*.12)-shade+rng.choice((0, 0, 0, 1, -1))
            tone = max(1, min(8, tone-(2 if horizon else 0)))
            rect(d, x, y, 18, 48, '384b53')
            rect(d, x+1, y+1, 16, 12, glass[tone-1])
            rect(d, x+1, y+2, 16, 1, '798e92')
            rect(d, x+1, y+14, 16, 27, glass[tone])
            rect(d, x+1, y+15, 16, 7, glass[tone-1])
            rect(d, x+2, y+36, 15, 5, glass[tone+1])
            rect(d, x+1, y+42, 16, 5, glass[tone-1])
            rect(d, x, y, 1, 48, '859599')
            rect(d, x, y+13, 18, 1, 'a0acaa')
            rect(d, x+1, y+39, 1, 2, '394f57')
            if horizon:
                rect(d, x+5, y+19, 2, 21, '486574')
                rect(d, x+1, y+31, 16, 2, '3e5964')
            if i % 6 == 1 and row % 2 == 0:
                rect(d, x+4, y+44, 10, 2, '283e45')
            base, tube, interior = light[key]
            if on:
                rect(n, x+1, y+14, 16, 27, base)
                rect(n, x+1, y+14, 16, 9, interior)
                rect(n, x+1, y+42, 16, 4, interior)
                rect(n, x+1, y+36, 16, 4, tube)
                rect(n, x+1, y+31, 10, 2, tube)
                if rng.random() < .55:
                    rect(n, x+2, y+14, 7, rng.randint(5, 11), '334a50')
                    rect(n, x+10, y+14, 5, rng.randint(3, 7), '324349')
                if rng.random() < .1:
                    rect(n, x+1, y+32, 16, 9, interior)
            else:
                rect(n, x+1, y+14, 16, 27, rng.choice(('0d171c', '111e25', '16282e')))
                if rng.random() < .1:
                    rect(n, x+3, y+37, 13, 2, '395560')

    # Reflected glazing and warm inner walls below the offices.
    for r, warm in ((FACADE, False), (HALL, True)):
        x0, y0, _, _ = r
        fill(r, '2c4551', '142936')
        for j in range(6):
            x = x0+68*j
            base, lit = ('867763', 'bd9763') if warm else ('446b72', '598077')
            rect(d, x+2, y0+8, 64, 206, base)
            rect(n, x+2, y0+8, 64, 206, lit)
            for a, b, col, glow in (
                (8, 36, '3e555a', '374c47'), (44, 74, base, lit),
                (118, 51, 'b7b296' if warm else '729697', 'd5b379' if warm else '678e8c'),
                (170, 13, 'b6c8c1', 'ffefbd' if warm else 'd0f2de'),
                (186, 21, '968b76' if warm else '6a8e95', '9c815a' if warm else '427270')):
                rect(d, x+2, y0+a, 64, b, col)
                rect(n, x+2, y0+a, 64, b, glow)
            for a in (9, 37, 56):
                rect(d, x+a, y0+9, 3, 158, '4e625f')
                rect(n, x+a, y0+9, 3, 158, '314749')
            if j in (0, 3, 4):
                rect(d, x+12, y0+18, 46, 60, '405359')
                rect(n, x+12, y0+18, 46, 60, '3a4646')
                for z in range(22, 78, 9):
                    rect(d, x+13, y0+z, 43, 2, 'a0a599')
                    rect(n, x+13, y0+z, 43, 2, '9b8152')
            for a in (28, 112, 182):
                rect(d, x, y0+a, 68, 3, '293c42')
                rect(n, x, y0+a, 68, 3, '202d2c')
            rect(d, x+1, y0, 2, 220, 'a8b1ab')
            rect(d, x+44, y0+14, 9, 184, '627a79')

    for reg, base, gap, edge, step in (
            (VENT, '56646b', '2d3e43', '8d9799', 7),
            (TOP, '45606c', '354c57', '6f858b', 18),
            (SLATS, '7b8280', '29383d', 'b5b7ad', 5),
            (SOFFIT, 'c4c4b9', '7a817f', 'd8dace', 40),
            (TREAD, '475052', '212c31', 'a8aaa4', 8),
            (SEAM, 'a1a8a9', '686f71', 'bbc5c5', 36)):
        x0, y0, x1, y1 = reg
        fill(reg, base)
        for y in range(y0, y1, step):
            rect(d, x0, y, x1-x0, 2, gap)
            rect(d, x0, y+2, x1-x0, 1, edge)
        if reg != TREAD:
            for x in range(x0, x1, 51):
                rect(d, x, y0, 2, y1-y0, gap)
                rect(d, x+2, y0, 1, y1-y0, edge)
        if reg in (SOFFIT, SLATS):
            rect(n, x0, y0, x1-x0, y1-y0, '4c4336' if reg == SOFFIT else '312d26')
            for x in range(x0+25, x1-1, 51):
                for y in (y0+20, y0+100):
                    rect(d, x-3, y-3, 7, 7, 'f5f1cd')
                    rect(n, x-4, y-4, 9, 9, 'fff6d5')
    fill(PAD, '536b69')
    x, y, x1, y1 = PAD
    d.ellipse((x+24, y+24, x1-24, y1-24), outline='#d8dcd1', width=4)
    for a in (84, 152):
        rect(d, x+a, y+64, 18, 128, 'e4e8df')
    rect(d, x+98, y+119, 57, 18, 'e4e8df')
    rect(d, x+10, y+10, 236, 3, 'cead67')
    rect(d, x+10, y+243, 236, 3, 'cead67')
    for r, col, ci in ((FLASH, 'f4f5df', 'e0f2eb'), (WARM, 'f4e5bc', 'ffe4a6'),
                       (RED, 'e73930', 'fa3923'), (POOL, 'dadbc9', '776749')):
        rect(d, r[0]-12, r[1]-12, 54, 56, col)
        rect(n, r[0]-12, r[1]-12, 54, 56, ci)
    fill(THRESHOLD, 'c8c4bc', '544438')
    for i in range(23):
        x = 854+18*i
        v = max(19, 58-round(((i % 6)-2.5)**2*2))
        rect(d, x, 1492, 18, 1, 'eae7de')
        rect(n, x, 1492, 18, 36, f'{v+21:02x}{v+7:02x}{v:02x}')
        rect(d, x, 1492, 1, 36, '978f82')
        rect(d, x, 1510, 18, 1, '978f82')
    fill(GILT, 'c7b58a', 'bb8744')
    for k, col in enumerate(('7b572a', 'b37f3d', 'd49951', 'efb962', 'f7ce7e', 'ffdc9a')):
        rect(n, 8, 1468+5*k, 822, 5, col)
        rect(n, 8, 1519-5*k, 822, 5, col)

    granite = Image.new('RGB', (320, 320), '#747673')
    g = ImageDraw.Draw(granite)
    for i in range(16):
        for j in range(16):
            col = rng.choice(('c0bcb4', 'c9c6bc', 'c3c0b8', 'c8c6be'))
            if i % 8 == 0 or j % 8 == 0:
                col = '858989' if i % 8 or j % 8 else '5c6666'
            rect(g, i*20+1, j*20+1, 19, 19, col)
            rect(g, i*20+1, j*20+1, 19, 1, 'd3d2c9')
    # Draw the stainless blades above the output resolution, then filter
    # their edges once for the GPU. The smaller paving repeats on the ground.
    sheets = [im.resize((1024,1024),Image.Resampling.BOX) for im in (day,night)]
    sheets.append(granite.resize((256,256),Image.Resampling.BOX))
    return [im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).quantize(
        colors=128, dither=Image.Dither.NONE) for im in sheets]


def uv_rect(reg):
    a, b, c, d = reg
    return [(a/WIDTH, b/HEIGHT), (c/WIDTH, b/HEIGHT),
            (c/WIDTH, d/HEIGHT), (a/WIDTH, d/HEIGHT)]


def swatch(reg, n):
    # Nondegenerate UVs keep the anisotropic filter stable at grazing angles.
    a, b, c, d = reg
    x, y = .5*(a+c), .5*(b+d)
    if n == 4:
        return uv_rect((x-.036, y-.036, x+.036, y+.036))
    return [((x+.067*math.cos(TAU*i/n))/WIDTH, (y+.067*math.sin(TAU*i/n))/HEIGHT)
            for i in range(n)]


def poly(pts, hint, color, r=None, mesh=SOLID, uv=None, smooth=False):
    if uv is None:
        uv = uv_rect(r) if r else swatch(VOID, len(pts))
    mesh.poly(pts, color, uv, hint, smooth)


def wall(a, b, lo, hi, color, r=None, mesh=SOLID):
    """Outdoor normal to the left when walking clockwise around the site."""
    x, z = a
    u, v = b
    poly([(x, lo, z), (u, lo, v), (u, hi, v), (x, hi, z)],
         (v-z, 0, x-u), color, r, mesh)


def sheet(x0, x1, z0, z1, y, color, r=None, mesh=SOLID, normal=UP):
    poly([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], normal, color, r, mesh)


def sides(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def edges(points):
    return zip(points, points[1:]+points[:1])


def box(x0, x1, z0, z1, lo, hi, color, *, top=None, bottom=None,
        mesh=SOLID, reg=None, faces='nesw'):
    for i, (a, b) in zip('nesw', edges(sides(x0, x1, z0, z1))):
        if i in faces:
            wall(a, b, lo, hi, color, reg, mesh)
    if top is not False:
        sheet(x0, x1, z0, z1, hi, top or color, reg, mesh)
    if bottom is not False:
        sheet(x0, x1, z0, z1, lo, bottom or color, reg, mesh, DOWN)


def tube(p, q, radius, color, n=4, end=None, caps=False, smooth=False):
    """Use square sections for rolled angles and round sections for poles."""
    p, q = Vector(p), Vector(q)
    v = (q-p).normalized()
    h = v.cross(Vector(UP if abs(v.y) < .999 else E)).normalized()
    k = v.cross(h)
    if n == 4:
        ring = [h+k, k-h, -h-k, h-k]
    else:
        ring = [h*math.cos(i*TAU/n)+k*math.sin(i*TAU/n) for i in range(n)]
    a, b = [p+t*radius for t in ring], [q+t*(radius if end is None else end) for t in ring]
    # Alternate swatch orientation so adjacent faces on round sections
    # share vertices, normals and UVs through each polished cylindrical turn.
    uv = swatch(VOID, 4)
    for i in range(n):
        if smooth and i:
            uv = [uv[1], uv[0], uv[3], uv[2]]
        poly([a[i-1], a[i], b[i], b[i-1]], ring[i-1]+ring[i], color, uv=uv, smooth=smooth)
    if caps:
        poly(a, -v, color)
        poly(b, v, color)


def post(x, z, lo, hi, r, c, n=4):
    tube((x, lo, z), (x, hi, z), r, c, n, smooth=n > 4)


def disc(x, z, y, radius, color, n=10, mesh=SOLID, reg=None, down=False):
    points = [(x+radius*math.cos(TAU*i/n), y, z+radius*math.sin(TAU*i/n)) for i in range(n)]
    uv = None if reg is None else swatch(reg, n)
    poly(points, DOWN if down else UP, color, mesh=mesh, uv=uv)


def shaft(east):
    """Staggered slabs. Recess the blank spine on the atrium side of each."""
    if east:
        x0, x1, z0, z1, rows = INNER, OUTER, -19.50, 43.50, 28
    else:
        x0, x1, z0, z1, rows = -OUTER, -INNER, -43.50, 19.50, 18
    parapet = UPPER+PITCH*rows
    machine = parapet+6.65
    # The opaque core is a shadow caster behind the dynamic offices.
    box(x0+.22, x1-.22, z0+.22, z1-.22, UPPER+.08, machine-.06, MIDNIGHT)
    box(x0-.08, x1+.08, z0-.08, z1+.08, UPPER-.22, UPPER, IRON,
        bottom=NICKEL, top=LEAD)
    box(x0-.06, x1+.06, z0-.06, z1+.06, machine, machine+.18, STEEL, top=SLATE)
    for j, (a, b) in enumerate(edges(sides(x0, x1, z0, z1))):
        face(a, b, j, east, rows, parapet, machine)

    # West inner crown has two projecting ledges, each on a comb of struts.
    if not east:
        for y in (machine-.38, machine-4.40):
            box(-10.81, -8.19, z0+.45, z1-.45, y, y+.24, STEEL, top=PEARL, bottom=SLATE)
            for k in range(31):
                z = z0+1.50+2*k
                tube((-10.65, y-1.03, z), (-8.40, y, z), .056, NICKEL)
        post(-10.33, z0+.55, machine-5.53, machine+.19, .32, NICKEL)
    else:
        screen(machine)
    landing(east, machine)


def face(a, b, j, east, rows, top, roof):
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    length = math.hypot(dx, dz)
    nx, nz = dz/length, -dx/length
    count = 42 if j % 2 else 21

    def p(t, d=0):
        return (x+dx*t/count+nx*d, z+dz*t/count+nz*d)

    # Front of east and rear of west have two lights and a recessed slot
    # interrupting the short face where the two circulation cores emerge.
    cuts = (east and j == 0) or (not east and j == 2)
    inner = (east and j == 3) or (not east and j == 1)
    xoff = (0, 0, 21, 3)[j] if east else (14, 2, 4, 0)[j]
    yoff = (0, 2, 1, 0)[j] if east else (4, 9, 10, 1)[j]
    for i, k in ([(0, 2), (4.5, count)] if cuts else [(0, count)]):
        col = (0xf1ffff, 0xffffff, 0xe3eaf1, 0xe1edf1)[j]
        r = (8+18*(xoff+i), 8+48*yoff, 8+18*(xoff+k), 8+48*(yoff+rows))
        if not east:
            r = (r[2], r[1], r[0], r[3])
        wall(p(i), p(k), UPPER, top, col, r, LIT)
        # The east long face has a single opaque blue fascia over the glass.
        if east and j == 1:
            wall(p(i), p(k), top, roof, 0x7293a2, TOP)
        else:
            wall(p(i), p(k), top, roof, 0xb1c0ca if inner else WHITE, TOP)
        # Projecting silver arrises and paired floor bands catch the low sun.
        for colnum in range(math.ceil(i), int(k)):
            xx, zz = p(colnum, .022)
            post(xx, zz, UPPER, roof, .036 if colnum else .117,
                 STEEL if colnum else NICKEL)
        for level in range(1, rows+1):
            y = UPPER+level*PITCH
            wall(p(i, .067), p(k, .067), y-.098, y+.04, LEAD)
            wall(p(i, .078), p(k, .078), y+.04, y+.106, NICKEL)
    if cuts:
        wall(p(2, -.16), p(4.5, -.16), UPPER, roof, 0xd4d0ca, VENT)
        for i, k in ((2, -.16), (4.5, .0)):
            wall(p(i, -.16-k), p(i, k), UPPER, roof, IRON)
        for i in (2, 4.5):
            post(*p(i, .0), UPPER, roof, .115, LEAD)
        post(*p(3.25, -.112), UPPER, roof, .044, STEEL)
        for i in range(6):
            y0 = UPPER+(roof-UPPER)*i/6
            wall(p(2.05, -.132), p(4.45, -.132),
                 y0, y0+(roof-UPPER)/6, 0xdfdedf, VENT)


def screen(roof):
    """The thin inner corner screen, dishes and the mast above the east slab."""
    height = 147.2
    box(INNER, INNER+3.0, -19.5, -12.6, roof+.08, height, WHITE, reg=TOP)
    box(INNER-.11, INNER+3.11, -19.61, -12.49, height, height+.22, STEEL, top=PEARL)
    for x in (INNER, INNER+1.5, INNER+3.0):
        post(x, -19.534, roof+.19, height, .075, NICKEL)
    for i in range(4):
        y = roof+.1+(height-roof-.1)*i/4
        wall((INNER, -19.58), (INNER+3.0, -19.58), y, y+.12, NICKEL)
    for y in (roof+3, roof+8.3, roof+12.25):
        box(13.45, 17.8, -19.39, -14.12, y, y+.21, LEAD)
        for z in (-18.99, -14.57):
            tube((13.6, y-2.8, z), (17.2, y, z), .10, STEEL)
        tube((16.72, y+.81, -17.74), (17.93, y+.81, -18.14), .32,
             NICKEL, 10, end=1.24, caps=True)
    tube((15.61, roof, -16.15), (15.61, 150.65, -16.15), .26, STEEL, 7, end=.093)
    box(15.5, 15.72, -16.26, -16.04, 150.65, 151.0, WHITE, mesh=LIT, reg=RED)


def landing(east, roof):
    x, z = (27.2, 29.35) if east else (-27.2, -29.35)
    y = roof+5.78
    for i in (-7.65, 0, 7.65):
        for j in (-7.65, 0, 7.65):
            tube((x+i, roof+.13, z+j), (x+i, y-.6, z+j), .44, LEAD, 6, end=3.44)
    box(x-12, x+12, z-12, z+12, y-.71, y-.27, IRON, bottom=SLATE)
    box(x-12.45, x+12.45, z-12.45, z+12.45, y-.27, y, NICKEL, top=False)
    sheet(x-12.45, x+12.45, z-12.45, z+12.45, y, WHITE, PAD)
    for i, j in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        xx, zz = x+i*12.18, z+j*12.18
        box(xx-.105, xx+.105, zz-.105, zz+.105, y, y+.27, WHITE, mesh=LIT, reg=RED)
    # Recessed air handling banks with grilles, below the silhouette.
    for a in (-8.5, -1.8, 4.9):
        xx = x+a
        zz = z+(-30 if east else 30)
        box(xx-2.7, xx+2.7, zz-6.65, zz+6.65, roof+.16, roof+1.18, WHITE, reg=VENT)
        for k in (-4, 0, 4):
            disc(xx, zz+k, roof+1.245, 1.60, IRON, n=8)
            disc(xx, zz+k, roof+1.27, .30, NICKEL, n=6)


class Street:
    """Clip the paving to actual DEM triangles so the outer edge meets grade."""
    def __init__(self):
        raw = (ROOT/'public/chunks/height_6_6.bin').read_bytes()
        assert raw[:4] == b'HDEM'
        self.g, self.n, self.halo = struct.unpack_from('<HHH', raw, 10)
        self.samples = struct.unpack_from('<'+'h'*(self.n**2), raw, 16)
        # This site has no water cells. The game uses the B-C diagonal here.
        cover = raw[16+2*self.n**2:]
        assert all(cover[j*self.n+i] != 3 for i in range(82, 104) for j in range(65, 87))
        self.base = 0
        self.base = self.height(0, 0)
        assert abs(self.base-33.38) < .03

    def value(self, i, j):
        return self.samples[j*self.n+i]*.1-self.base

    def height(self, x, z):
        u = (EASTING+C*x+S*z-6000)/self.g+self.halo
        v = (SOUTHING-S*x+C*z-6000)/self.g+self.halo
        i, j = int(u), int(v)
        u, v = u-i, v-j
        a, b = self.value(i, j), self.value(i+1, j)
        c, d = self.value(i, j+1), self.value(i+1, j+1)
        if u+v < 1:
            return a+(b-a)*u+(c-a)*v
        return d+(c-d)*(1-u)+(b-d)*(1-v)

    def point(self, i, j):
        x = 6000+(i-self.halo)*self.g-EASTING
        z = 6000+(j-self.halo)*self.g-SOUTHING
        return C*x-S*z, S*x+C*z

    @staticmethod
    def clip(pts, axis, edge, sign):
        if not pts:
            return pts
        out = []
        for a, b in edges(pts):
            v, w = sign*(a[axis]-edge), sign*(b[axis]-edge)
            if v >= 0:
                out.append(a)
            if v*w < 0:
                out.append(tuple(p+(q-p)*v/(v-w) for p, q in zip(a, b)))
        return out

    def pave(self, x0, x1, z0, z1, color=WHITE, lift=.046):
        for i in range(82, 103):
            for j in range(65, 86):
                p, q = self.point(i, j), self.point(i+1, j)
                r, t = self.point(i, j+1), self.point(i+1, j+1)
                for pts in ([p, q, r], [q, t, r]):
                    for args in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
                        pts = self.clip(pts, *args)
                    if len(pts) < 3:
                        continue
                    coords = [(x, self.height(x, z)+lift, z) for x, z in pts]
                    poly(coords, UP, color, mesh=PAVING, uv=[(x/9.6, z/9.6) for x, z in pts])

    def deck(self):
        self.pave(-54, 50, -61.5, -41.2)
        self.pave(50, 54, -54, -41.2)
        self.pave(-54, -40, -41.2, 39)
        self.pave(41, 54, -41.2, 39)
        self.pave(10.65, 41, -41.2, -34.4)
        self.pave(-54, 54, 39, 49.75)
        self.pave(-40, -10.65, -41.2, -38)
        self.pave(-40, -10.65, 19, 39)
        # The north pavement is skew to the contours. Keep the same tread
        # count across the landing, varying each rise to meet local grade.
        for k in range(7):
            z = -47.40+.384*k
            for j in range(8):
                x = -9.635+19.27*j/8
                u = -9.635+19.27*(j+1)/8
                a, b = self.height(x, -47.4)+.046, self.height(u, -47.4)+.046
                t = (k+1)/7
                p, q = a+(SILL-a)*t, b+(SILL-b)*t
                poly([(x, -4.16, z), (u, -4.16, z), (u, q, z), (x, p, z)], N, STONE)
                reg = (854+51*j, 1492, 905+51*j, 1528)
                poly([(x, p, z), (u, q, z), (u, q, z+.384), (x, p, z+.384)],
                     UP, IVORY, reg, LIT)
                poly([(x, p-.052, z-.014), (u, q-.052, z-.014),
                      (u, q-.010, z-.014), (x, p-.010, z-.014)], N, IVORY)
        z = -47.40+.384*7
        box(-10.75, 10.65, z, -40.32, -4.35, SILL, STEEL, top=False, bottom=False)
        paving(-10.75, 10.65, z-.024, -40.32, SILL+.018, 0xfff7e5)
        sheet(-5.75, 5.75, z+.217, z+.519, SILL+.046, 0xe6b64d)
        self.pave(-5.75, 5.75, -47.95, -47.648, 0xffc64a, lift=.071)
        for x in (-5.75, 5.45):
            sheet(x, x+.30, z+.519, -43.40, SILL+.046, 0xe8b446)
        for sign in (-1, 1):
            x = sign*9.87
            toe = self.height(x, -47.45)+.34
            # Low splayed stair cheeks and two stainless handrail runs.
            for offset in (-.235, .235):
                xx = x+offset
                poly([(xx, -4.19, -47.45), (xx, -4.19, z), (xx, SILL+.13, z),
                      (xx, toe, -47.45)], (offset, 0, 0), STONE)
            poly([(x-.235, toe, -47.45), (x+.235, toe, -47.45),
                  (x+.235, SILL+.13, z), (x-.235, SILL+.13, z)], UP, IVORY)
            wall((x-.235, -47.45), (x+.235, -47.45), -4.19, toe, STONE)
            for k in range(3):
                h = toe+(SILL+.13-toe)*(.10+1.25*k)/(z+47.45)
                post(x, -47.35+1.25*k, h-.035, h+.80, .026, NICKEL)
            tube((x, toe+.80, -47.45), (x, -1.11, z), .036, PEARL)
            tube((x, -1.11, z), (x, -1.11, -43.71), .036, PEARL)
            post(x, -43.73, SILL, -1.10, .026, STEEL)


def paving(x0, x1, z0, z1, y, color):
    pts = sides(x0, x1, z0, z1)
    poly([(x, y, z) for x, z in pts], UP, color, mesh=PAVING,
         uv=[(x/9.6, z/9.6) for x, z in pts])


def retail(a, b, lo, hi, count, warm=False):
    x, z = a
    dx, dz = (b[0]-x)/count, (b[1]-z)/count
    for i in range(count):
        p, q = (x+dx*i, z+dz*i), (x+dx*(i+1), z+dz*(i+1))
        wall(p, q, lo, hi, WHITE, HALL if warm else FACADE, LIT)
        post(*p, lo, hi, .072, IRON)
        for k in (2, 4):
            post(p[0]+dx*k/6, p[1]+dz*k/6, lo, hi, .035, LEAD)


def podia():
    # Four free-standing steel piers in front of the setback west ground floor.
    for x in (-40.5, -31.5, -22.5, -13.5):
        post(x, -42, -4.25, UPPER-.21, .727, NICKEL, 12)
        for y in (-1.44, 1.32, 4.01, 6.65):
            post(x, -42, y, y+.033, .747, LEAD, 12)
        box(x-.89, x+.89, -42.83, -41.17, -4.28, -2.76, LEAD, bottom=False)
    sheet(-41.94, -10.69, -43.45, -38.50, UPPER-.234, WHITE, SOFFIT, LIT, DOWN)
    for x in (-37.52, -34.52, -28.52, -25.52, -19.52, -16.52):
        disc(x, -42.23, UPPER-.256, .169, WHITE, 8, LIT, FLASH, True)
    # Two bands of bronze-black granite under the stainless soffit.
    west = [(-41.3, -39.28), (-10.65, -39.28), (-10.65, 19.45), (-41.3, 19.45)]
    for j, (a, b) in enumerate(edges(west)):
        if j == 1:
            continue
        retail(a, b, -2.72, 2.31, (3, 0, 3, 6)[j])
        retail(a, b, 2.38, UPPER, (3, 0, 3, 6)[j])
        wall(a, b, -4.35, -2.72, SLATE, SEAM)
    box(-41.54, -10.69, -39.55, 19.58, 2.29, 2.47, IRON)
    for z in range(-30, 19, 12):
        post(-41.51, z, -4.27, UPPER-.18, .525, NICKEL, 8)
    for x in (-39.80, -30.73, -21.67):
        wall((x, -39.51), (x+6.54, -39.51), -.43, 1.31, 0x29373d, TOP)
        wall((x, -39.54), (x+6.54, -39.54), 1.31, 1.37, WHITE, WARM, LIT)
    # East base is visible behind the curve and on the return to the back.
    east = [(INNER, -26.87), (41.33, -26.87), (41.33, 42.84), (INNER, 42.84)]
    for j, (a, b) in enumerate(edges(east)):
        if j == 3:
            continue
        count = (3, 7, 3)[j]
        level = 2.72 if j == 2 else -1.68
        wall(a, b, -4.30, level, SLATE, SEAM)
        if j == 2:
            retail(a, b, level, UPPER, count)
        else:
            retail(a, b, level, 2.88, count, not j)
            retail(a, b, 2.88, UPPER, count)
    box(10.54, 41.54, -26.96, 42.94, 2.83, 2.98, IRON)
    box(10.59, 41.56, -27.06, -19.58, UPPER-.38, UPPER, LEAD, bottom=NICKEL)
    retail((10.65, 42.84), (10.65, 37.88), 2.72, UPPER, 1, True)
    wall((10.65, 42.84), (10.65, 37.88), -1.57, 2.72, LEAD, SEAM)
    for z in range(-18, 43, 12):
        post(41.54, z, -4.26, UPPER-.20, .54, NICKEL, 8)
    # Return below the west office corner, seen from the north walk.
    wall((-10.63, -39.28), (-10.63, -36.17), -4.19, UPPER, WHITE, FACADE, LIT)
    wall((-10.68, -41.2), (-10.68, -39.28), SILL, UPPER, TEAL, mesh=CLEAR)
    # The projecting west annex sits just below the central gallery roof.
    box(-49.28, -10.68, 19.52, 39.14, 7.29, 7.76, LEAD, bottom=NICKEL)
    box(-49.28, -10.68, 19.52, 39.14, 19.78, 20.31, STEEL, top=SLATE)
    for j, (a, b) in enumerate(edges(sides(-49.13, -10.72, 19.62, 38.99))):
        if j in (0, 1):
            continue
        count = 4 if j == 2 else 2
        retail(a, b, 7.76, 19.78, count)
    box(-49.13, -10.72, 19.62, 38.99, 7.76, 19.78, WHITE,
        reg=TOP, faces='ne', top=False, bottom=False)
    for z in (20.0, 29.5, 38.26):
        post(-48.55, z, -.55, 7.40, .525, PEARL, 8)
    retail((-42, 37.39), (-42, 19.37), 2.81, 7.39, 2)
    retail((-10.65, 37.39), (-42, 37.39), 2.81, 7.39, 3, True)
    box(-42, -10.65, 19.37, 37.39, -1.2, 2.81, SLATE, top=False, bottom=False)




def atrium_roof():
    """The raised inner glazed street runs behind the lower northern arc."""
    xs = [-10.62+2.655*i for i in range(9)]
    arc = [(x, 22.45-1.52*(x/10.62)**2) for x in xs]
    zs = (-29.72, -21.28, -12.8, -4.32, 4.16, 12.64, 21.12, 29.60, 38.08)
    for x, y in arc:
        tube((x, y, zs[0]), (x, y, zs[-1]), .101, STEEL)
    for i in range(8):
        (a, y), (b, h) = arc[i:i+2]
        poly([(a, y, zs[0]), (b, h, zs[0]), (b, h, zs[-1]), (a, y, zs[-1])],
             UP, 0x86aab0, mesh=CLEAR)
    for z in zs:
        for i in range(8):
            (a, y), (b, h) = arc[i:i+2]
            tube((a, y-.060, z), (b, h-.060, z), .124, NICKEL)
            tube((a, 18.63, z), (b, 18.63, z), .084, PEARL)
            tube((a, y-.21 if i % 2 else 18.63, z), (b, 18.63 if i % 2 else h-.21, z),
                 .059, IVORY, 5)
        for x in (-6.96, 6.96):
            box(x-.42, x+.42, z-.073, z+.073, 18.39, 18.50, WHITE, reg=WARM, mesh=LIT)
    for z, normal, base in ((zs[0], N, 12.53), (zs[-1], STH, 2.78)):
        for i in range(8):
            (a, y), (b, h) = arc[i:i+2]
            poly([(a, base, z), (b, base, z), (b, h, z), (a, y, z)], normal,
                 0x8ab4bd, mesh=CLEAR)
            post(a, z, base, y, .112, NICKEL)
        for k in range(16, 2 if base < 3 else 12, -3):
            tube((-10.62, k, z), (10.62, k, z), .102, STEEL)
    for x in (-10.49, 10.49):
        if x > 0:
            wall((x, -29.72), (x, -19.50), 12.60, 20.98, TEAL, mesh=CLEAR)
            for z in (-26.31, -22.9):
                post(x, z, 12.60, 20.92, .102, STEEL)
        else:
            wall((x, 38.08), (x, 19.50), 12.60, 20.98, TEAL, mesh=CLEAR)
        for z in zs:
            post(x, z, 7.23, 20.98, .142, NICKEL)
        tube((x, 19.70, zs[0]), (x, 19.70, zs[-1]), .092, STEEL)


def gallery():
    """A shallow foreground, occupied mezzanine and deeper rising light well."""
    for i in range(5):
        z = -40.32+4.854*i
        sheet(-10.65, 10.65, z, z+4.854, SILL, WHITE, THRESHOLD, LIT)
    paving(-10.65, 10.65, -10.05, 37.99, 2.77, 0xfcf3df)
    # Escalators glimpsed between the upper and lower entries.
    for sign in (-1, 1):
        x0, x1 = sorted((2.84*sign, 4.47*sign))
        poly([(x0, SILL, -30.0), (x1, SILL, -30.0), (x1, 3.11, -19.65),
              (x0, 3.11, -19.65)], UP, WHITE, TREAD)
        for x in (x0, x1):
            tube((x, SILL+.05, -30.15), (x, 3.24, -19.65), .116, NICKEL)
            wall((x-.061, -30.14), (x+.061, -30.14), SILL, SILL+.96, WHITE, WARM, LIT)
            sheet(x-.071, x+.071, -30.14, -29.84, SILL+.96, WHITE, WARM, LIT)
            tube((x, SILL+.89, -30.15), (x, 4.08, -19.65), .078, IRON)
            poly([(x, SILL, -30.15), (x, 3.12, -19.65), (x, 4.08, -19.65),
                  (x, SILL+.89, -30.15)], E if x == x1 else W, TEAL, mesh=CLEAR)
        x = sign*10.43
        a, b = ((x, -38.98), (x, 37.94)) if sign < 0 else ((x, 37.94), (x, -26.97))
        retail(a, b, SILL, 2.58, 8, True)
        retail(a, b, 2.61, 7.40, 8, False)
        for z in (-31.22, -22.46, -13.70, -4.94, 3.82, 12.58, 21.34, 30.10):
            post(sign*8.91, z, SILL, 7.38, .405, PEARL, 8)
        xx, uu = sorted((sign*10.37, sign*7.91))
        box(xx, uu, -38.98, 37.92, 2.48, 3.12, IVORY)
        xx, uu = sorted((sign*7.89, sign*8.03))
        box(xx, uu, -38.98, 37.92, 4.12, 4.22, NICKEL)
        sheet(xx, uu, -38.98, 37.92, 2.42, WHITE, WARM, LIT, DOWN)
    retail((-10.65, -16.04), (10.65, -16.04), SILL, 2.78, 3, True)
    for i in range(-1, 2):
        x = i*5.13
        wall((x-2.43, -9.99), (x+2.43, -9.99), 2.87, 8.26, WHITE, FACADE, LIT)
        box(x-2.53, x+2.53, -10.43, -9.65, 8.26, 8.55, NICKEL)
        wall((x-2.52, -10.45), (x+2.52, -10.45), 8.28, 8.41, WHITE, WARM, LIT)
        for j in (-1, 1):
            post(x+2.45*j, -10.23, 2.78, 8.32, .112, PEARL)
    # A backlit ceiling spine and the reflected horizontal gallery lights.
    for x in (-5.53, -2.76, 0., 2.76, 5.53):
        sheet(x-.094, x+.094, -29.28, 37.21, 18.462, WHITE, WARM, LIT, DOWN)
    for i in range(6):
        z = -26.77+11.37*i
        box(-7.91, 7.91, z, z+.265, 17.89, 18.60, PEARL, bottom=False)
        sheet(-7.91, 7.91, z, z+.265, 17.89, WHITE, WARM, LIT, DOWN)
        wall((-7.90, z-.018), (7.90, z-.018), 17.94, 18.25, WHITE, GILT, LIT)
    sheet(-10.65, 10.65, -16.04, -10.05, 2.78, IVORY, SOFFIT)
    # Transverse gallery bridge, bright coffers and fine balustrade.
    box(-10.62, 10.62, -36.45, -31.88, 2.59, 3.11, IVORY, top=PEARL, bottom=False)
    sheet(-10.62, 10.62, -36.45, -31.88, 2.59, WHITE, SOFFIT, LIT, DOWN)
    wall((-10.62, -36.47), (10.62, -36.47), 2.62, 2.77, WHITE, WARM, LIT)
    wall((-10.62, -36.47), (10.62, -36.47), 2.77, 3.09, WHITE, POOL, LIT)
    wall((-10.62, -36.49), (10.62, -36.49), 3.11, 4.20, TEAL, mesh=CLEAR)
    tube((-10.60, 4.20, -36.49), (10.60, 4.20, -36.49), .053, NICKEL)
    for x in (-7.92, -5.54, 5.54, 7.92):
        post(x, -35.27, SILL, 2.67, .221, IVORY, 8)
        wall((x-.217, -35.51), (x+.217, -35.51), SILL+.13, 2.53, WHITE, POOL, LIT)
    for i in range(13):
        post(-10.39+i*1.73, -36.49, 3.10, 4.21, .026, STEEL)
    for i in range(-3, 4):
        sheet(i*2.67-1.05, i*2.67+1.05, -36.01, -33.03, 2.56, WHITE, FLASH, LIT, DOWN)
    # Rear facade and sill face the service street.
    box(-10.68, 10.68, 37.96, 38.17, -1.36, 2.751, SLATE, bottom=False)
    for x in (-4.20, -2.10, 0, 2.10, 4.20):
        post(x, 38.27, 2.77, 5.61, .049, IRON)
    box(-6.68, 6.68, 38.11, 41.75, 5.73, 5.96, STEEL, bottom=NICKEL)
    sheet(-6.51, 6.51, 38.26, 41.63, 5.68, WHITE, SOFFIT, LIT, DOWN)
    box(-10.65, 10.65, 38.19, 41.17, 1.25, 2.78, STONE, top=IVORY, bottom=False)
    for i in range(2):
        box(-10.58, 10.58, 41.17+.37*i, 41.54+.37*i, 1.26, 2.63-.15*i,
            STONE, top=IVORY, bottom=False, faces='esw')


def north_curve():
    """Tangent front, widening into an arc over the northeast corner."""
    def arc(x):
        return -41.20+6.56*(max(x-13.5, 0)/37.0)**2

    xs = [-10.65+24.15*i/12 for i in range(12)]+[13.50+37*i/18 for i in range(19)]
    for i, x in enumerate(xs):
        z = arc(x)
        if i % 3 == 0:
            post(x, z-1.05, 7.49 if i in (3, 6, 9) else -4.15, 12.68, .112, NICKEL, 8)
            tube((x, 10.55, z-1.05), (x, 10.55, z+.76), .088, NICKEL)
        if i in (0, 12) or i > 12:
            post(x, z, -2.06, 10.88, .044, STEEL)
        else:
            post(x, z, 1.0, 10.62, .038, NICKEL)
        if i == len(xs)-1:
            break
        u = xs[i+1]
        v = arc(u)
        if i < 12:
            base = 1.01
            wall((x, z), (u, v), base, 10.63, 0x8bc3c3, mesh=CLEAR)
        else:
            wall((x, z), (u, v), -1.86, 10.64, 0x82abab, mesh=CLEAR)
            wall((x, z), (u, v), -4.41, -1.86, LEAD, SEAM)
            poly([(x, -1.86, z), (u, -1.86, v), (u, -1.86, -26.92), (x, -1.86, -26.92)],
                 UP, IVORY, SEAM)
            for h in (.98, 3.22, 5.69, 8.24):
                tube((x, h, z-.018), (u, h, v-.018), .041, NICKEL)
        for h in (10.56, 12.48):
            tube((x, h, z-1.05), (u, h, v-1.05), .108, NICKEL)
        # Two planes of Warren members in front of the luminous fascia.
        tube((x, 10.58, z-1.05), (x, 12.49, z-1.05), .036, STEEL)
        for sign, offset in ((1, -1.05), (-1, -.57)):
            a, b = (10.57, 12.47) if i % 2 else (12.47, 10.57)
            if sign < 0:
                a, b = b, a
            tube((x, a, z+offset), (u, b, v+offset), .066, NICKEL, 5)
        wall((x, z+.11), (u, v+.11), 10.53, 12.57, WHITE, GILT, LIT)
        end = -29.71 if i < 11 else -27.00
        poly([(x, 12.57, z-1.08), (u, 12.57, v-1.08),
              (u, 12.57, end), (x, 12.57, end)], UP, WHITE, TOP)
        poly([(x, 10.61, z+.1), (u, 10.61, v+.1), (u, 10.61, end), (x, 10.61, end)],
             DOWN, WHITE, SOFFIT, LIT)
        tube((x, 10.49, z-.93), (x, 10.49, end), .075, PEARL)
    box(10.65, 13.51, -41.21, -26.85, -4.19, SILL+.015, LEAD, top=IVORY, bottom=False)
    box(10.65, 14, -29.72, -19.60, 7.58, 12.52, STEEL, reg=TOP, faces='es')
    retail((50.50, -27.00), (41.14, -27.00), -1.86, 10.60, 1, True)
    wall((50.50, arc(50.5)), (50.50, -27.00), -1.86, 10.6, TEAL, mesh=CLEAR)
    wall((50.50, arc(50.5)), (50.50, -27.00), -4.40, -1.86, LEAD)
    wall((50.50, arc(50.5)-1.08), (50.50, -27.00), 10.60, 12.56, WHITE, TOP)
    wall((50.50, -27.0), (10.72, -27.0), 10.625, 12.56, WHITE, TOP)
    for x in (19, 25, 31, 37, 43, 49):
        post(x, -29.49, -1.86, 10.61, .234, PEARL, 8)
        tube((x, -1.86, -30.84), (x+1.26, 10.5, -30.84), .058, NICKEL)
    for y in (2.62, 7.31):
        box(14.60, 49.94, -31.28, -27.01, y, y+.32, NICKEL, top=STEEL)
        wall((14.61, -31.31), (49.93, -31.31), y+.04, y+.17, WHITE, WARM, LIT)
        wall((14.61, -31.29), (49.93, -31.29), y+.32, y+1.38, TEAL, mesh=CLEAR)
        tube((14.61, y+1.37, -31.30), (49.93, y+1.37, -31.30), .048, NICKEL)
    # Narrow maintenance reveals split the sloped roof from the towers.
    for x in (14.57, 24.80, 35.11):
        box(x, x+8.78, -26.57, -19.98, 7.54, 7.86, LEAD, top=False, bottom=False)
        sheet(x, x+8.78, -26.57, -19.98, 7.86, WHITE, SLATS)
    for a in (-46.52, -39.20, -31.88):
        box(a, a+5.07, 24.18, 34.21, 20.31, 20.56, STEEL, top=False, bottom=False)
        sheet(a, a+5.07, 24.18, 34.21, 20.56, WHITE, VENT)
    # Treads in the museum wing and the bright underside of their stringers.
    for x in (16.9, 19.31):
        tube((x, -1.86, -37.26), (x, 2.96, -29.47), .115, NICKEL)
        tube((x, -.84, -37.26), (x, 3.98, -29.47), .062, IRON)
    poly([(16.9, -1.86, -37.26), (19.31, -1.86, -37.26), (19.31, 2.96, -29.47),
          (16.9, 2.96, -29.47)], UP, WHITE, TREAD)


def vestibule():
    # The low hinged visor tilts up toward the street, below the truss.
    p, q = (-44.23, 8.74), (-41.13, 6.88)
    for i in range(16):
        a, b = -10.64+1.33*i, -9.31+1.33*i
        panel = [(a, p[1], p[0]), (b, p[1], p[0]), (b, q[1], q[0]), (a, q[1], q[0])]
        poly(panel, (0, -1, -.6), PEARL, SLATS, LIT)
        poly([(x, y+.088, z) for x, y, z in panel], UP, NICKEL, SLATS)
        tube((a, p[1], p[0]), (a, q[1], q[0]), .118, PEARL)
    tube((10.64, p[1], p[0]), (10.64, q[1], q[0]), .096, PEARL)
    for x in (-8.37, -6.1, -3.01, -.98, 1.16, 3.39, 5.98, 8.27):
        box(x-.069, x+.069, -42.83, -42.70, 7.726, 7.866, WHITE, reg=WARM, mesh=LIT)
    for z, y in (p, q):
        tube((-10.64, y, z), (10.64, y, z), .143, PEARL)
    for x in (-4.19, 4.19):
        for z in (-44.04, -42.75):
            post(x, z, SILL, 8.59 if z < -43 else 7.82, .127, NICKEL, 10)
        for y in (-1.59, -.64, 2.63, 5.91, 7.47):
            tube((x, y, -44.04), (x, y, -42.75), .058, NICKEL)
        tube((x, -.63, -44.04), (x, -1.59, -42.75), .038, STEEL)
        tube((x, 2.64, -44.04), (x, 5.91, -42.75), .038, STEEL)
    for h in (1.14, 3.18, 5.46, 7.95):
        tube((-10.65, h, -41.23), (13.50, h, -41.23), .032, NICKEL)
    post(13.50, -42.00, -4.22, 10.58, .705, NICKEL, 14)
    for y in (-1.43, 1.32, 4.01, 6.66, 9.32):
        post(13.50, -42.00, y, y+.045, .722, LEAD, 14)
    for a, b in ((-10.65, -7.21), (-4.66, -3.72), (3.72, 4.66), (7.21, 13.5)):
        wall((a, -41.20), (b, -41.20), SILL, 1.01, 0x719b9c, mesh=CLEAR)
        for x in (a, b):
            if x != 13.5:
                post(x, -41.2, SILL, 1.01, .056, STEEL)
    for x in (-9.49, -8.33, 8.61, 10.19, 11.76):
        post(x, -41.20, SILL, 1.02, .044, NICKEL)
    # Fine LED rails at the two vestibule piers.
    for x in (-7.25, 7.25):
        wall((x-.04, -41.311), (x+.04, -41.311), SILL+.10, .93, WHITE, POOL, LIT)
    # Twin revolving bays, central pair of sliding doors and outer sidelight.
    for sign in (-1, 1):
        x, z, radius = sign*5.92, -41.20, 1.23
        sheet(x-1.03, x+1.03, -43.32, -42.42, SILL+.045, IRON)
        disc(x, z, 1.04, radius, NICKEL, 16)
        disc(x, z, .873, radius, IVORY, 16, LIT, WARM, True)
        ring = [(x+radius*math.cos(i*TAU/16), z+radius*math.sin(i*TAU/16))
                for i in range(16)]
        for i, (a, b) in enumerate(edges(ring)):
            wall(a, b, .88, 1.04, NICKEL)
            if i in (2, 3, 4, 5, 10, 11, 12, 13):
                continue
            wall(a, b, SILL+.09, .88, TEAL, mesh=CLEAR)
            wall(a, b, SILL, SILL+.09, STEEL)
            if i not in (0, 8) and i % 2 == 0:
                post(*a, SILL, .91, .022, NICKEL)
        post(x, z, SILL, .95, .066, NICKEL, 8)
        for i in range(0, 16, 4):
            a, b = ring[i+1]
            wall((x, z), (a, b), SILL, .88, 0x598d8f, mesh=CLEAR)
            post(a, b, SILL, .88, .041, STEEL)
            tube((x, -.93, z), (a, -.93, b), .033, NICKEL)
    box(-3.85, 3.85, -42.40, -41.18, .90, 1.095, BRASS, top=NICKEL, bottom=PEARL)
    wall((-3.72, -42.41), (3.72, -42.41), .94, 1.01, WHITE, WARM, LIT)
    sheet(-3.65, 3.65, -43.35, -42.34, SILL+.045, COAL)
    for x in (-3.72, -1.89, 0, 1.89, 3.72):
        post(x, -42.33, SILL, .94, .052, STEEL)
        if abs(x) == 3.72:
            wall((x, -41.19), (x, -42.33), SILL, .94, TEAL, mesh=CLEAR)
    for a, b in ((-3.72, -1.89), (-1.89, 0), (0, 1.89), (1.89, 3.72)):
        wall((a, -42.33), (b, -42.33), SILL, .90, 0x6a9694, mesh=CLEAR)
        wall((a, -42.37), (b, -42.37), SILL, SILL+.12, NICKEL)
        wall((a, -42.40), (b, -42.40), -.86, -.80, IVORY)
    for x in (-.25, .25):
        tube((x, -1.31, -42.43), (x, -.47, -42.43), .033, NICKEL, 6, caps=True)




def shade_tree(x, z, y, scale, rng):
    """Low pine crowns on a leaning trunk. Flat shaded tips catch side light."""
    dx = rng.uniform(-.54, .54)*scale
    u = x+dx
    tube((x, y-.12, z), (u, y+4.37*scale, z+.33), .172*scale,
         0x675145, 7, end=.084*scale)
    for i in range(6):
        angle = i*2.42+x
        r = (1.43-.046*i)*scale if i != 5 else .22
        xx, zz = u+math.cos(angle)*r, z+.33+math.sin(angle)*r
        h = y+(3.36+.46*i)*scale
        fork = (2.45+.31*i)*scale
        t = (fork+.12)/(4.37*scale+.12)
        tube((x+dx*t, y+fork, z+.33*t), (xx, h, zz),
             .086*scale, 0x604c3d, 5, end=.042*scale)
        foliage(xx, zz, h, scale*rng.uniform(1.31, 1.88), scale*.92, rng)
        if i in (1, 3):
            foliage(xx+.73*math.cos(angle+1.1), zz+.73*math.sin(angle+1.1),
                    h-.15, scale*.924, scale*.62, rng, 6)


def foliage(x, z, y, radius, h, rng, n=7):
    tint, sun = rng.choice(((0x405a43, 0x63845a), (0x436048, 0x738552),
                            (0x435845, 0x72885b), (0x496342, 0x7b8f55)))
    a, b = [], []
    for i in range(n):
        v = TAU*i/n
        r = radius*rng.uniform(.83, 1.16)
        dx, dz = math.cos(v)*r, math.sin(v)*r
        a.append((x+dx, y+(.12-rng.random()*.54)*h, z+dz))
        b.append((x+dx*.67, y+(.38+rng.random()*.53)*h, z+dz*.67))
    for i in range(n):
        radial = (a[i][0]-x, 0., a[i][2]-z)
        poly([a[i-1], a[i], b[i], b[i-1]], radial, rng.choice((tint, sun)))
        poly([b[i-1], b[i], (x+.04, y+h, z)], UP, sun)
        poly([a[i-1], a[i], (x, y-.55*h, z)], DOWN, PINE)


def planter(x, z, lo, top, rx, rz, rim, n=18):
    """An oval planter with a rolled cap, a shadow reveal and a planted core."""
    rings = []
    for y, inset in ((lo, .10), (top-.20, .10), (top-.11, 0), (top, .035), (top, rim)):
        rings.append([(x+(rx-inset)*math.cos(TAU*i/n), y,
                       z+(rz-inset)*math.sin(TAU*i/n)) for i in range(n)])
    for j in range(4):
        a, b = rings[j:j+2]
        for i in range(n):
            hint = (a[i][0]-x, 0, a[i][2]-z) if j < 3 else UP
            poly([a[i-1], a[i], b[i], b[i-1]], hint, (SLATE, STONE, IVORY, PEARL)[j])
    poly(rings[-1], UP, PINE)
    for i in range(0, n, 3):
        a, b = rings[1][i-1], rings[1][i]
        u = math.cos(TAU*(i-.5)/n)*.03
        v = math.sin(TAU*(i-.5)/n)*.03
        wall((a[0]+u, a[2]+v), (b[0]+u, b[2]+v), top-.245, top-.213, WHITE, POOL, LIT)


def lantern(x, z, h):
    # The street lights use outward facing paired heads on a dark shaft.
    post(x, z, h-.24, h+5.02, .126, IRON, 8)
    box(x-.24, x+.24, z-.24, z+.24, h-.34, h+.22, LEAD, bottom=False)
    box(x-.145, x+.145, z-.145, z+.145, h+4.979, h+5.094, LEAD)
    for i in range(4):
        dx, dz = ((1, 0), (0, 1), (-1, 0), (0, -1))[i]
        xx, zz = x+.35*dx, z+.35*dz
        y = h+(4.95 if dz else 4.13)
        tube((x, y-.093, z), (xx, y, zz), .067, IRON)
        box(xx-.183, xx+.183, zz-.183, zz+.183, y-.16, y+.07, IRON, top=LEAD)
        box(xx-.150, xx+.150, zz-.150, zz+.150, y-.232, y-.16,
            WHITE, reg=WARM if dz else FLASH, mesh=LIT, top=False)


def landscape(street):
    rng = random.Random(306114)
    # Place tree pits outside the doorway approach and away from the street.
    for x, z, rx, rz, tree_h in (
            (-13.91, -54.7, 4.30, 2.02, .90), (14.42, -54.6, 4.30, 2.02, 1.04),
            (-32.51, -51.62, 9.52, 2.57, 1.13), (32.95, -49.20, 9.46, 3.59, 1.20),
            (-48.06, -20.68, 2.55, 6.86, .97), (48.21, -12.26, 2.32, 6.31, 1.0),
            (-47.92, 7.54, 2.41, 6.34, .97), (48.83, 19.72, 2.34, 7.07, 1.08)):
        g = street.height(x, z)
        top = max(street.height(x+rx*math.cos(i*TAU/12),
                                z+rz*math.sin(i*TAU/12)) for i in range(12))+.37
        planter(x, z, g-2.01, top, rx, rz, .38)
        for p in ((0,) if max(rx, rz) < 5 else (-.52, .52)):
            u, v = x+rx*p, z+rz*p
            shade_tree(u, v, top, tree_h*rng.uniform(.90, 1.10), rng)
            for sign in (-1, 1):
                dx, dz = (1.24*sign, 0) if rx > rz else (0, 1.24*sign)
                foliage(u+dx, v+dz, top+.15, .84, .65, rng, 6)
            disc(u, v-.70, top+.026, .168, WHITE, 8, LIT, WARM)
    for x, z in ((-11.67, -48.10), (11.72, -48.11), (-23.43, -55.12),
                 (22.56, -54.04), (45.42, -42.13), (-44.65, -46.47)):
        lantern(x, z, street.height(x, z))
    # Stainless sloping lectern beside the outer door and inset night lights.
    box(7.92, 8.39, -43.56, -43.07, SILL, SILL+1.01, COAL, bottom=False)
    tube((8.156, SILL+.99, -43.74), (8.156, SILL+1.12, -43.00), .187, IRON, caps=True)
    for x in (-8.48, -3.14, 3.14, 8.48):
        disc(x, -44.12, SILL+.041, .17, WHITE, 8, LIT, WARM)
    # Small indoor planters on the bridge and inside the outer vestibules.
    for x, z, level in ((-6.49, -35, 3.11), (6.49, -35, 3.11),
                        (-8.03, -39.36, SILL), (8.24, -39.36, SILL),
                        (22.32, -36.77, -1.86), (30.24, -35.45, -1.86),
                        (39.11, -33.43, -1.86)):
        tube((x, level, z), (x, level+.53, z), .305, COAL, 8, end=.367)
        post(x, z, level+.35, level+1.13, .058, 0x614737)
        foliage(x, z, level+1.12, .746, .765, rng)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    out.parent.mkdir(exist_ok=True, parents=True)
    street = Street()
    shaft(True)
    shaft(False)
    street.deck()
    podia()
    atrium_roof()
    gallery()
    north_curve()
    vestibule()
    landscape(street)
    print('Pre-weld triangles', [sum(len(f)-2 for f in m.f) for m in (SOLID, LIT, CLEAR, PAVING)])
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        images = []
        for key, img in zip(('Stainless and glass', 'Office and gallery', 'Plaza paving'), surfaces()):
            path = Path(folder)/(key+'.png')
            img.save(path, optimize=True)
            print(path.name, path.stat().st_size)
            images.append(bpy.data.images.load(str(path)))
        day, night, granite = images
        cladding = gp.material('Brushed steel and stone', day, .49)
        cladding.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .13
        facade = gp.material('Curtain wall and lighting', day, .246)
        tree = facade.node_tree
        light = tree.nodes.new('ShaderNodeTexImage')
        light.image = night
        bsdf = tree.nodes['Principled BSDF']
        tree.links.new(light.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 1
        bsdf.inputs['Metallic'].default_value = .21
        clear = gp.material('Laminated glass', None, .14)
        clear.surface_render_method = 'BLENDED'
        clear.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .225
        plaza = gp.material('Granite paving', granite, .72)
        gp.make_obj('POSCO steel', SOLID, cladding)
        gp.make_obj('POSCO offices', LIT, facade)
        gp.make_obj('POSCO atrium', CLEAR, clear)
        gp.make_obj('POSCO plaza', PAVING, plaza)
        bpy.ops.export_scene.gltf(
            filepath=str(out), export_format='GLB', export_yup=True,
            export_vertex_color='ACTIVE', export_all_vertex_colors=False,
            export_image_format='AUTO', export_animations=False,
            export_cameras=False, export_lights=False)


if __name__ == '__main__':
    from hero_output import export_hero
    export_hero(export, 'posco-center')
