"""Street-level fronts, curtain walls and roofs of the Express Bus Terminal.

Local frame of gen_a72_express_bus_terminal, in metres. The Honam line coach
concourse occupies the west side of Central City, facing the coach yard whose
shelters are already in the chunk data (OpenStreetMap contributors, ODbL).
Door sills follow the displayed terrain, sampled along each wall. Bay counts,
canopy sizes, colours and roof equipment are estimates. Gate numbers are a
game convention. No tenant names or operator marks are included.
"""
import math

STEEL, DARK, PALE = 0x7d8488, 0x3a3f45, 0xc9cdca
PANES = (0x3c5262, 0x46606f, 0x33475a, 0x526a76, 0x2c3e4d)
INSIDE = (0x7e7a70, 0x6a6c6a, 0x8a8172)
STONE, STONE_DARK, BLUE = 0xcfc6b8, 0x8d857a, 0x1d4f70
SEGMENTS = ('abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg',
            'acdefg', 'abc', 'abcdefg', 'abcdfg')
STROKES = dict(a=(0, 1), b=(1, .5), c=(1, -.5), d=(0, -1),
               e=(-1, -.5), f=(-1, .5), g=(0, 0))
# Displayed terrain above the model datum, every 20 m from z = -80.
WEST_GROUND = (1.38, .30, .17, 1.02, 2.15, 3.17, 2.88, 2.98, 3.16, 3.16)


def west_ground(z):
    t = max(0, min(8.999, (z + 80) / 20))
    i = int(t)
    return WEST_GROUND[i] + (WEST_GROUND[i + 1] - WEST_GROUND[i]) * (t - i)


class Wall:
    """A vertical plane. u runs to the viewer's right, d towards the viewer."""

    def __init__(self, x, z, side):
        self.x, self.z, self.side = x, z, side
        self.ux, self.uz = {'w': (0, 1), 'e': (0, -1), 's': (1, 0), 'n': (-1, 0)}[side]

    def __call__(self, u, y, d=0.):
        # Outward is up x right reversed, which keeps the frame right-handed.
        return (self.x + u*self.ux - d*self.uz, y, self.z + u*self.uz + d*self.ux)

    def face(self, bucket, points, color, shade=1.):
        rgb = [((color >> s & 255) / 255) for s in (16, 8, 0)]
        rgb = [min(1, shade*(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4)) for c in rgb]
        bucket.bm.faces.new([bucket._v(self(*p), (*rgb, 1.)) for p in points])

    def pane(self, bucket, a, b, y, top, d, color, shade=1.):
        self.face(bucket, [(a, y, d), (b, y, d), (b, top, d), (a, top, d)], color, shade)

    def bar(self, bucket, a, b, y, top, back, d, color, shade=1.):
        """Five visible faces. The back always sits against something."""
        self.pane(bucket, a, b, y, top, d, color, shade)
        self.face(bucket, [(a, y, back), (a, y, d), (a, top, d), (a, top, back)], color, shade*.86)
        self.face(bucket, [(b, y, d), (b, y, back), (b, top, back), (b, top, d)], color, shade*.86)
        self.face(bucket, [(a, top, d), (b, top, d), (b, top, back), (a, top, back)], color, shade)
        self.face(bucket, [(a, y, back), (b, y, back), (b, y, d), (a, y, d)], color, shade*.7)

    def number(self, bucket, value, u, y, size, d, color=0xd3f2ff):
        for k, char in enumerate(str(value).zfill(2)):
            for name in SEGMENTS[int(char)]:
                a, b = STROKES[name]
                w, h = (size*.22, size*.045) if not a else (size*.045, size*.25)
                m, n = u + (k-.5)*size*.72 + a*size*.2, y + b*size*.47
                self.pane(bucket, m-w, m+w, n-h, n+h, d, color)


def doors(wall, glass, metal, glow, u, sill, width, d, height=2.55):
    """Double sliding doors with kick rails, pull bars and side lights."""
    half = width / 2
    for k, (a, b) in enumerate(((-half, -half/2), (-half/2, 0), (0, half/2), (half/2, half))):
        wall.pane(glass, u+a+.03, u+b-.03, sill+.16, sill+height, d, (0x55636a, 0x42535c)[k in (1, 2)])
        wall.bar(metal, u+a, u+b, sill-.02, sill+.16, d-.05, d+.05, PALE)
    for a in (-half, -half/2, 0, half/2, half):
        wall.bar(metal, u+a-.045, u+a+.045, sill, sill+height, d-.05, d+.07, PALE)
    for a in (-.17, .17):
        wall.bar(metal, u+a-.025, u+a+.025, sill+.85, sill+1.45, d+.05, d+.12, PALE)
    wall.bar(metal, u-half-.1, u+half+.1, sill+height, sill+height+.22, d-.05, d+.2, DARK)
    wall.pane(glow, u-half, u+half, sill+height+.03, sill+height+.08, d+.215, 0xffe1be)


def honam_concourse(lime, glass, metal, glow, blue, letters):
    west = Wall(-82.66, 0, 'w')
    pitch = 188 / 12
    piers = [-94 + i*pitch for i in range(13)]
    for i in range(2, 12):
        a, b = piers[i] + 1.1, piers[i+1] - 1.1
        if i == 2:
            a = -51.9
        mid, ground = (a+b)/2, west_ground((a+b)/2)
        low = min(west_ground(a), west_ground(b)) - .35
        sill = ground + .04
        n = 5 if i > 2 else 3
        step = (b-a)/n
        for k in range(n):
            u, v = a+k*step, a+(k+1)*step
            gate = k == n//2
            if gate:
                west.pane(glass, u, v, sill+2.7, 6.75, 0, PANES[i % 5])
            else:
                # Waiting rooms stay lit after dark, with a few closed counters.
                west.pane(glass if (i*3+k) % 7 == 0 else glow, u, v, low+.5, sill+2.7, 0,
                          INSIDE[(i+k) % 3], .62)
                west.pane(glass, u, v, sill+2.7, 6.75, 0, PANES[(i*3+k) % 5])
                west.bar(metal, u, v, low, low+.62, -.1, .05, DARK)
                # Benches and people-height film behind the waiting-room glass.
                west.bar(metal, u, v, sill+1.02, sill+1.09, -.05, .035, STEEL)
            west.pane(glass, u, v, 7.2, 11.4, 0, PANES[(i+2*k) % 5], .9)
        for k in range(n+1):
            u = a+k*step
            west.bar(metal, u-.05, u+.05, low, 11.4, -.1, .1, PALE if k % n else STEEL)
        west.bar(metal, a, b, sill+2.62, sill+2.78, -.1, .09, PALE)
        west.bar(metal, a, b, 9.3, 9.42, -.1, .07, STEEL)
        doors(west, glass, metal, glow, mid, sill, step-.12, .02)
        # Gate number box above the lintel, readable from the coach bays.
        west.bar(metal, mid-1.25, mid+1.25, sill+2.82, sill+3.72, 0, .32, BLUE)
        west.number(blue, i-1, mid, sill+3.27, .78, .335)
        # Pier plinth and a recessed light line facing the bay.
    for i in range(3, 13):
        z = piers[i]
        west.bar(lime, z-1.14, z+1.14, west_ground(z)-.5, 6.9, -.6, .36, STONE)
        west.bar(metal, z-1.18, z+1.18, west_ground(z)-.5, west_ground(z)+.55, -.6, .42, STONE_DARK)
        west.pane(glow, z-.05, z+.05, west_ground(z)+1.2, west_ground(z)+3.1, .375, 0xffedc4)
        # Tapered outriggers carry the canopy above coach height.
        for s in (-1, 1):
            pts = [(z+s*.1, 6.35, .3), (z+s*.1, 6.95, 3.9), (z+s*.1, 7.2, 3.9), (z+s*.1, 7.2, .3)]
            west.face(metal, pts[::-1] if s > 0 else pts, STEEL)
        west.face(metal, [(z-.1, 6.35, .3), (z+.1, 6.35, .3), (z+.1, 6.95, 3.9), (z-.1, 6.95, 3.9)], DARK)
    a, b = -52, 95.2
    west.face(metal, [(a, 7.16, 0), (b, 7.16, 0), (b, 7.16, 4), (a, 7.16, 4)], 0xb9bcb8)
    west.face(metal, [(a, 7.5, 4), (b, 7.5, 4), (b, 7.72, 0), (a, 7.72, 0)], 0x8f9698)
    west.bar(metal, a, b, 6.98, 7.62, 3.9, 4.06, PALE)
    for u in (a, b):
        pts = [(u, 7.16, 0), (u, 7.16, 4), (u, 7.5, 4), (u, 7.72, 0)]
        west.face(metal, pts[::-1] if u > 0 else pts, STEEL)
    for i in range(2, 12):
        u = piers[i]
        west.pane(metal, u-.02, u+.02, 6.99, 7.61, 4.07, STEEL)
        for d in (1.4, 2.9):
            west.face(glow, [(u+2, 7.14, d-.07), (u+13.6, 7.14, d-.07),
                             (u+13.6, 7.14, d+.07), (u+2, 7.14, d+.07)], 0xffecd0)
    # Standing letters on the canopy edge, facing the coach yard.
    frame = lambda u, y, d: (-86.55-d, y, 21+u)
    text = '센트럴시티터미널 호남선'
    u = -(len(text)-1)*.97
    for char in text:
        if char != ' ':
            letters.glyph(blue, frame, char, u, 8.62, 1.62, 1.72, .16,
                          color=0x347CAE if text.index(char) < 8 else 0xBE3D45)
        u += 1.94
    west.bar(metal, 9.6, 32.6, 7.55, 7.66, 3.75, 4.0, STEEL)


def curtain_walls(lime, glass, metal, glow):
    """Unitised glazing in the open bays of the department store podium."""
    pitch = 188 / 12
    rows = ((13.35, 20.65), (22.75, 30.05), (32.15, 39.65))
    for side in 'we':
        wall = Wall(-82.28 if side == 'w' else -23.32, 0, side)
        sign = 1 if side == 'w' else -1
        for i in range(2, 12):
            lo, hi = -94+i*pitch+1.1, -94+(i+1)*pitch-1.1
            if i == 2:
                lo = -51.9
            a, b = sorted((lo*sign, hi*sign))
            n = 6 if i > 2 else 4
            step = (b-a)/n
            for r, (y, top) in enumerate(rows):
                split = y + 2.2
                for k in range(n):
                    u, v = a+k*step, a+(k+1)*step
                    key = (i*7+k*3+r*5+(k*r)) % 5
                    wall.pane(glass, u, v, split, top, 0, PANES[key], (.92, 1.05, 1.18)[(i+k+r) % 3])
                    wall.pane(glass, u, v, y, split, 0, STONE_DARK if (i+r) % 3 else PANES[(key+2) % 5], .7)
                wall.bar(metal, a, b, split-.06, split+.06, -.05, .07, STEEL)
                wall.bar(metal, a, b, top-1.62, top-1.55, -.05, .06, STEEL)
            for k in range(n+1):
                # One mullion runs behind the stone bands of all three storeys.
                u = a+k*step
                wall.bar(metal, u-.055, u+.055, rows[0][0], rows[-1][1], -.05, .105, 0x9a9c98)


def terminal_ends(lime, glass, metal, stone, glow, blue):
    """Lobby screens for both short ends and the south pavilion."""
    def screen(wall, a, b, ground, top, n, gates, d=0.):
        sill, step = ground+.04, (b-a)/n
        for k in range(n):
            u, v = a+k*step, a+(k+1)*step
            if k not in gates:
                wall.pane(glow if k % 3 else glass, u, v, ground-.4, sill+2.6, d, INSIDE[k % 3], .6)
                wall.bar(metal, u, v, ground-.5, sill+.3, d-.1, d+.05, DARK)
            else:
                doors(wall, glass, metal, glow, (u+v)/2, sill, step-.1, d+.02)
            wall.pane(glass, u, v, sill+2.6, top, d, PANES[(k*3) % 5])
        for k in range(n+1):
            u = a+k*step
            wall.bar(metal, u-.05, u+.05, ground-.5, top, d-.1, d+.1, PALE)
        y = sill+2.7
        while y < top-.6:
            wall.bar(metal, a, b, y-.05, y+.05, d-.1, d+.08, STEEL)
            y += 2.35

    south = Wall(0, 63.05, 's')
    for a, b, ground, n, gates in ((41, 45.1, 2.45, 2, ()), (46.9, 54.4, 2.6, 3, (1,)),
                                   (72.4, 79.1, 3.2, 3, (1,)), (80.9, 85, 3.25, 2, ())):
        screen(south, a, b, ground, 13.7, n, gates)
    for a, b in ((40.4, 54.4), (72, 85.6)):
        south.bar(metal, a, b, 6.6, 6.85, .1, 2.2, STEEL)
        south.bar(metal, a, b, 6.48, 6.98, 2.1, 2.25, PALE)
        for d in (1.1,):
            south.face(glow, [(a+.6, 6.585, d-.06), (b-.6, 6.585, d-.06),
                              (b-.6, 6.585, d+.06), (a+.6, 6.585, d+.06)], 0xffecd0)
    pavilion = Wall(0, 79.5, 's')
    screen(pavilion, 55.2, 71.2, 3.05, 8.4, 8, (3, 4))
    pavilion.bar(metal, 54.4, 72, 7.0, 7.3, 0, 2.6, STEEL)
    pavilion.bar(metal, 54.4, 72, 6.84, 7.44, 2.5, 2.66, PALE)
    pavilion.face(glow, [(56, 6.985, 1.3), (70.4, 6.985, 1.3),
                         (70.4, 6.985, 1.45), (56, 6.985, 1.45)], 0xffecd0)
    # Both long sides of the pavilion: waiting-room glazing and a window band
    # that turns the corner at the height of the southern one.
    for side, x, ground in (('w', 54.42, 2.72), ('e', 71.98, 3.36)):
        wall = Wall(x, 0, side)
        a, b = (64.7, 78.1) if side == 'w' else (-78.1, -64.7)
        screen(wall, a, b, ground, 9.2, 6, (2,))
        wall.bar(metal, a-.3, b+.3, 9.2, 9.36, -.3, .16, STEEL)
        step = (b-a)/8
        for k in range(8):
            wall.pane(glass, a+k*step, a+(k+1)*step, 10.4, 15.8, -.1, PANES[(k*3) % 5], 1.1)
        for k in range(9):
            wall.bar(metal, a+k*step-.06, a+k*step+.06, 10.4, 15.8, -.2, 0, PALE)
        for y in (10.34, 12.6, 15.8):
            wall.bar(metal, a, b, y, y+.09, -.2, .02, STEEL)
    # Stone joints on the plain upper drum of the pavilion.
    for y in (9.2, 10.1, 16.6, 17.6):
        pavilion.bar(metal, 54.6, 71.8, y, y+.05, -.3, -.17, 0x9c988f)

    # North lobby either side of the sign tower: real glazing in place of a
    # single glowing plate, with doors beneath the entrance canopy.
    north = Wall(0, -92.78, 'n')
    screen(north, -86, -75.2, -.55, 13.7, 4, ())
    screen(north, -50.8, -40, .85, 13.7, 4, ())
    porch = Wall(0, -98.62, 'n')
    for u, ground in ((-70, -.2), (-56, .5)):
        doors(porch, glass, metal, glow, u, ground, 4.3, .06)


def roofs(lime, glass, metal, stone, glow):
    """Parapet, walks, planting and plant rooms on the bare podium roof."""
    w0, w1, z0, z1 = -81.6, -23.9, -97.2, 102.6
    top = 44.02
    # Parapet with a coping, inside the cornice line.
    for x in (w0, w1):
        lime.box(x, top, 2.7, .5, 1.25, z1-z0, STONE)
        metal.box(x, top+1.25, 2.7, .62, .09, z1-z0, STONE_DARK)
    for z in (z0, z1):
        lime.box(-52.75, top, z, w1-w0, 1.25, .5, STONE)
        metal.box(-52.75, top+1.25, z, w1-w0, .09, .62, STONE_DARK)
    # Cooling towers and air handlers south of the garden terrace.
    for k in range(6):
        x = -74+k*8.4
        metal.box(x, top, -12, 6.2, 3.1, 7.4, 0x9da2a3)
        for j in range(4):
            metal.box(x, top+.5+j*.62, -12, 6.34, .16, 7.54, 0x5b6063)
        for dz in (-1.8, 1.8):
            metal.frustum(x, -12+dz, 1.3, 1.45, top+3.1, top+3.75, 10, 0x70767a)
    for k in range(4):
        metal.box(-71+k*12, top, 6, 7, 2.2, 4.2, 0xb1b3ae)
        metal.box(-71+k*12, top+.6, 1.2, 1.1, .9, 6.4, 0x878d90)
    metal.box(-52.8, top, 14.8, 44, .12, 3, 0x80837f)
    lime.box(-77, top, 25, 6, 4.2, 9, STONE)
    lime.box(-28.5, top, 25, 6, 4.2, 9, STONE)
    # Planted beds and paving around the glazed pavilion on the terrace.
    for sx in (-1, 1):
        for k in range(5):
            z = -70+k*10.4
            lime.box(-52.8+sx*18.6, 46.4, z, 4.2, .55, 8.2, STONE_DARK)
            for j in range(3):
                stone.frustum(-52.8+sx*18.6, z-2.6+j*2.6, 1.45, .75,
                              46.9, 48.1+((k*5+j*3) % 4)*.35, 7,
                              (0x425a46, 0x657553, 0x536634, 0x43623d)[(k+j) % 4])
    for k in range(6):
        lime.box(-52.8, 46.41, -72.8+k*1.9, 30, .03, .8, 0xa9a297)
    # Terminal roof: lift overruns, a pipe run and an edge upstand.
    for x in (44.3, 81.7):
        stone.box(x, 46.75, -15.5, .3, .8, 134, 0xd9d5c8)
    for z in (-58, 32):
        stone.box(54, 46.75, z, 6, 3.1, 7, 0xd2ccba)
        metal.box(54, 48.2, z, 6.1, .9, 5, DARK)
    for x in (72.4, 73.2):
        metal.box(x, 47.0, -12, .28, .28, 90, 0x9ca2a4)


def cull(buckets, floor=-2.4):
    """Drop triangles that cannot be seen from any point above the street.

    Rays leave a grid on each triangle in 128 directions. The materials
    are two-sided, so both sides are tested and any surface blocks.
    """
    import bmesh
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    points, tris = [], []
    for bucket in buckets:
        bmesh.ops.triangulate(bucket.bm, faces=bucket.bm.faces[:])
        bucket.bm.verts.index_update()
        base = len(points)
        points += [v.co.copy() for v in bucket.bm.verts]
        tris += [tuple(base+v.index for v in f.verts) for f in bucket.bm.faces]
    tree = BVHTree.FromPolygons(points, tris, epsilon=0.)
    rays = []
    for i in range(128):
        z = 1-2*(i+.5)/128
        a = i*2.399963
        rays.append(Vector((math.cos(a)*math.sqrt(1-z*z), math.sin(a)*math.sqrt(1-z*z), z)))

    def visible(face):
        a, b, c = (v.co for v in face.verts)
        normal = (b-a).cross(c-a)
        area = normal.length/2
        if area < 1e-9:
            return False
        normal.normalize()
        n = max(2, min(9, int(max((b-a).length, (c-b).length, (a-c).length)/1.2)+1))
        for i in range(n):
            for j in range(n-i):
                u, v = (i+1/3)/n, (j+1/3)/n
                p = a+(b-a)*u+(c-a)*v
                if p.z < floor:
                    continue
                for ray in rays:
                    away = ray.dot(normal)
                    if abs(away) < .03:
                        continue
                    hit = tree.ray_cast(p+normal*(.004 if away > 0 else -.004), ray)[0]
                    if hit is None or (ray.z < 0 and hit.z < floor):
                        return True
        return False

    total = dropped = 0
    for bucket in buckets:
        faces = bucket.bm.faces[:]
        hidden = [f for f in faces if not visible(f)]
        total, dropped = total+len(faces), dropped+len(hidden)
        bmesh.ops.delete(bucket.bm, geom=hidden, context='FACES')
    print(f'[express-bus-terminal] {dropped} of {total} triangles are never visible')
