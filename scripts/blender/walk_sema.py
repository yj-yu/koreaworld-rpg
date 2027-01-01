"""서울시립미술관 서소문본관, SeMA Seosomun, Blender 4.3, glTF metres, north = -Z.

blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/walk_sema.py -- build/sema
cp build/sema/raw.glb build/sema/sema-seosomun.glb
node scripts/compress-heroes.mjs build/sema/sema-seosomun.glb

Korea Heritage Service register, 2006-03-02. The entry lists only the
historic fabric, portico 14.6 x 8.7 x 5 m and brick front 60 x .25 m,
15.1 to 16.1 m high. The endpoints of those heights are not specified.
https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4411102370000&pageNo=1_1_1_1

The heritage guide identifies granite and brown tile over masonry.
2005-03-03, portico, window, side arch and fanlight details, images 1667041,
1667042, 1667043, 1667045 on the register page.
https://www.heritage.go.kr/DATA1/heritage/hub_img/html/cul_4411102370000.html

Visual checks only, no copied pixels, art, logotypes or exhibition graphics.
2011-05-28, west office end, north flank and recessed pairs of windows
https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_Art-2.jpg
2013-06-01, northwest view of the arch return, east stair and glass light well
https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_Art_(2013).jpg
2014-09-27, north, entrance masonry, four fanlights and two rows of steps
https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_Art_(2014).jpg
2016-03-19, north, roof edges, glass stair, roof monitor and office junction
https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_Art_(SeMA).jpg
2019-09-03, municipal tour, oblique entrance and glass link, 00:08 and 02:21
https://videos.seoul.go.kr/seoul_player.jsp?ocode=25637
Museum guide, undated. Dusk facade (842765), office, lobby and gallery plans.
https://sema.seoul.go.kr/kr/visit/seosomun
https://sema.seoul.go.kr/common/imgFileView?FILE_ID=842765

Existing sema-seosomun coll and exclusionOutline set the buildable limits.
No baked-in rotation. The loader supplies +.02 rad, and replaces 44.81 m
with terrain at the pivot (44.486 m on height_-1_0). Visual estimates
include grade, mouldings above the listed masonry, colour, night lighting,
south and hidden wall details, roof plans and the use of the raised link.
The portico is centred on the existing entry collider, 1.1 m west of
the masonry midpoint to clear the access lane. The landing sits on the
collision edge and the lowest step extends .67 m onto the old path.
"""
import sys
from math import cos, sin, pi, hypot
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from gen_seoul_city_hall import Batch, TILES, UP, EAST, FRONT, UV  # noqa: E402


NORTH, SOUTH = (0, 0, -1), FRONT
WEST, DOWN = (-1, 0, 0), (0, -1, 0)
C = 11.5
ENTRY = -25.4
WALL = -16.2
FLOOR = -.095
EXTENT = {}
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'


class Surface(Batch):
    """Use the city hall material exporter with differently sized atlas regions."""
    def face(self, pts, key, normal, uv=UV):
        w, h = EXTENT[key]
        super().face(pts, key, normal, [(u*w, v*h) for u, v in uv])


stone = Surface('Seosomun masonry', .82, .025, False)
metal = Surface('Seosomun frames', .42, .43, False)
glass = Surface('Seosomun glazing', .23, .28, True)


def atlas(path):
    """Make the two matching maps, storing narrow pilasters and tall windows vertically."""
    day = np.ones((512, 512, 4), np.float32)
    night = day.copy()
    day[:, :, :3] = (.40, .40, .40)
    night[:, :, :3] = 0
    rng = np.random.default_rng(1928)

    def coords(key, x, y, w=1, h=1):
        nonlocal dst
        x, y, w, h = x*64, y*64, w*64, h*64
        dst = np.s_[y:y+h, x:x+w, :3]
        assert key not in TILES
        TILES[key] = x+3.5, y+3.5
        EXTENT[key] = (w-7)/57, (h-7)/57
        j, i = np.mgrid[:h, :w]
        return np.clip((i-3)/(w-7), 0, 1), np.clip((j-3)/(h-7), 0, 1)

    def rgb(color, shade):
        return np.asarray(color)*np.asarray(shade)[..., None]

    def put(col, glow=0):
        day[dst] = np.clip(col, 0, 255)/255
        night[dst] = np.clip(glow, 0, 255)/255

    dst = None
    u, v = coords('brick', 0, 0, 4, 3)
    # Brown facing tile in running bond, warm umber in overcast light, fine recessed joints.
    r = 56*v
    a = 19*u+.5*(np.floor(r) % 2)
    part = np.sin(1.489*np.floor(a)+2.853*np.floor(r))
    f = 1+.037*part+.021*np.cos(np.floor(a)*16+np.floor(r)*3.2)
    f *= np.where((r % 1 < .21) | (a % 1 < .072), .80, 1)
    f += rng.normal(0, .013, f.shape)
    put(rgb((152, 116, 95), f))

    u, v = coords('ashlar', 4, 0, 4, 3)
    # One repeat covers the full height of the stone porch up to its frieze.
    row = 13*v+.02
    col = 14*u+.5*(np.floor(row) % 2)
    joint = (row % 1 < .055) | (col % 1 < .054)
    grain = np.sin(np.floor(col)*2.55+np.floor(row)*8.11)
    f = 1+.047*grain+.013*np.cos(117*u+23*v)+rng.normal(0, .021, u.shape)
    f *= np.where(joint, .815, np.where(row % 1 < .13, 1.042, 1))
    put(rgb((194, 193, 186), f)+rgb((2, 3, 5), -grain))

    u, v = coords('panel', 0, 3, 2, 2)
    y = v*5
    x = u*3
    seam = np.minimum(y % 1, x % 1)
    f = np.where(seam < .044, .69, np.where(seam < .075, 1.055, 1))
    f += .022*np.sin(25*np.floor(x)+6*np.floor(y))+.012*np.cos(17*u)
    put(rgb((190, 192, 187), f))

    u, v = coords('blind', 2, 3, 2)
    x, y = (u*6 % 1)-.5, v*1.48-.34
    d = np.hypot(x, np.maximum(y, 0))
    f = np.where(d < .302, .57+.33*(.5-v), np.where(d < .40, 1.12, .98))
    f *= np.where((v > .76) & ((u*12) % 1 < .52), .48, 1)
    put(rgb((140, 103, 81), f))

    u, v = coords('foundation', 2, 4, 2)
    r = 2*v+.035
    c = 4*u+.5*(np.floor(r) % 2)
    border = np.minimum(abs(c % 1-.5)*-1+.5, abs(r % 1-.5)*-1+.5)
    f = .82+.17*np.clip(border*8, 0, 1)+.065*np.cos(np.floor(c)+4*np.floor(r))
    put(rgb((151, 142, 129), f+rng.normal(0, .05, u.shape)))

    # The four upper windows have narrow rectangular panes around a central roundel.
    u, v = coords('fan', 4, 3, 2, 3)
    x, y = u-.5, (v-.794)*2.42
    d = np.hypot(x, y)
    outer = np.hypot(x, np.maximum(0, y))
    bar = (abs(x) > .427) | (outer > .433) | (v < .023)
    bar |= (abs(x) < .010) & (y < -.126)
    bar |= (abs(abs(x)-.304) < .011) & (y < 0)
    bar |= (abs(y+.70) < .022) | ((abs(y) < .013) & (abs(x) > .13))
    bar |= (abs(d-.138) < .011) & (y > -.18)
    bar |= (abs(outer-.316) < .011) & (y > -.005)
    bar |= ((np.sin(8*np.arctan2(y, x))**2 < .055) & (y > 0) & (d > .14))
    bar |= ((abs(y*5 % 1-.5) < .04) & (y < -.19))
    bar |= (abs(x) > .31) & (abs(y*11 % 1-.5) < .085)
    # Daytime tint comes from the glass itself. The game turns the second map off by day.
    put(rgb((148, 167, 172), np.where(bar, .225, .71+.25*v)),
        rgb((215, 201, 170), np.where(bar, .042, .53+.38*v)))

    for i in range(8):
        u, v = coords(f'glass{i}', 6+i % 2, 3+i//2)
        border = np.minimum.reduce([u, 1-u, v, 1-v])
        grad = .68+.33*v+.08*np.sin(4*u+i*3)+.036*np.cos(v*16)
        warm = [(93, 71, 46), (252, 209, 144), (225, 197, 155), (157, 183, 212),
                (57, 61, 62), (88, 127, 155), (255, 213, 156), (50, 76, 93)][i]
        bars = np.zeros_like(v, dtype=bool)
        if i < 5:
            bars = (abs(u-.50) < .017) | (border < .040)
            bars |= (abs(v-.37) < .022) | (abs(v-.76) < .02)
            bars |= (abs(v-.19) < .009) | (abs(v-.575) < .008)
        elif i != 6:
            bars = (border < .024) | (abs(v-.73) < .016)
        tint = (85, 112, 121) if i >= 5 else (100, 115, 117)
        if i == 6:
            tint = (56, 67, 66)
        daylight = np.where(bars[..., None], (46, 43, 42), rgb(tint, grad))
        lamp = (.54+.36*v)*np.where(bars, .08, 1)
        if i >= 5:
            lamp *= np.where((v > .64) & (v < .745), 1.21, .85)
        put(daylight, rgb(warm, lamp))

    # Each constant tile is padded so that mipmaps do not bleed into the stone.
    colors = [
        ('sand', (197, 190, 179)), ('dressed', (205, 201, 191)),
        ('soffit', (126, 114, 102)), ('joint', (90, 78, 70)),
        ('reveal', (85, 62, 50)), ('brickcap', (122, 85, 66)),
        ('rib', (164, 118, 92)), ('dark', (42, 41, 40)),
        ('iron', (64, 69, 70)), ('steel', (142, 154, 156)),
        ('alloy', (195, 202, 199)), ('slate', (68, 83, 93)),
        ('paving', (177, 173, 162)), ('lead', (118, 122, 120)),
        ('roof', (143, 150, 149)), ('soldier', (119, 91, 71)),
        ('letter', (252, 245, 230)), ('tooth', (193, 184, 169)),
    ]
    slots = [(x, y) for y, width in ((5, 4), (6, 6), (7, 8)) for x in range(width)]
    for (key, col), (x, y) in zip(colors, slots, strict=True):
        u, v = coords(key, x, y)
        if key == 'soldier':
            put(rgb(col, np.where(u*4 % 1 < .13, 1.48, .92+.05*np.sin(13*u))))
        elif key == 'tooth':
            # A shallow triangular dentil on the stone roll, repeated along the arc.
            ridge = 1-abs((u*5 % 1)-.5)*2
            put(rgb(col, .61+.51*ridge-.18*(v > ridge)+.13*(v < .13)))
        else:
            put(col, (255, 192, 109) if key == 'letter' else 0)

    def image(name, array, jpeg=False):
        data = bpy.data.images.new(name, width=512, height=512, alpha=False)
        data.pixels.foreach_set(array.ravel())
        data.filepath_raw = str(path/(name+('.jpg' if jpeg else '.png')))
        data.file_format = 'JPEG' if jpeg else 'PNG'
        data.save()
        return data

    return image('Seosomun masonry and glazing', day, jpeg=True), image('Seosomun night', night)


class Facade:
    """Horizontal distance u, height y, depth into the facade d."""
    def __init__(self, x, z, normal=NORTH):
        self.x, self.z, self.n = x, z, normal
        self.t = (-normal[2], 0, normal[0])

    def p(self, u, y, d=0):
        return self.x+u*self.t[0]-d*self.n[0], y, self.z+u*self.t[2]-d*self.n[2]

    def panel(self, batch, lo, hi, y0, y1, d, key):
        batch.face([self.p(lo+(hi-lo)*u, y0+(y1-y0)*v, d) for u, v in UV], key, self.n)

    def box(self, batch, cx, y, w, h, d0, d1, key):
        x, _, z = self.p(cx, y, (d0+d1)/2)
        sx, sz = (w, d1-d0) if self.n[2] else (d1-d0, w)
        batch.block(x, y, z, sx, h, sz, key)

    def arch(self, u, spring, r, angle, d):
        return self.p(u+r*cos(angle), spring+r*sin(angle), d)

    def moulding(self, cx, spring, profile, n):
        """A lathed archivolt. Profile runs up and out of the opening."""
        for i in range(n):
            a, b = i*pi/n, (i+1)*pi/n
            for (r, d, key), (s, e, _) in zip(profile, profile[1:]):
                pts = [self.arch(cx, spring, rad, t, depth)
                       for t, rad, depth in [(a, r, d), (b, r, d), (b, s, e), (a, s, e)]]
                normal = self.n
                if r == s:
                    normal = ((e-d)*self.t[0]*cos(a), (e-d)*sin(a), (e-d)*self.t[2]*cos(a))
                stone.face(pts, key, normal)

    def opening(self, lo, hi, y0, y1, cx, sill, radius, top, wall, shadow,
                depth=.24, window=None, arc=0, bounds=None, reveal='dark'):
        """Split the wall around a rectangular or arched opening, then return its reveals."""
        a, b = cx-radius, cx+radius
        spring = top-radius if arc else top
        l, r, base, crown = bounds or (lo, hi, y0, y1)

        def face(pts):
            uv = [((x-l)/(r-l), (y-base)/(crown-base)) for x, y in pts]
            stone.face([self.p(x, y) for x, y in pts], wall, self.n, uv)

        def rect(x, u, y, v):
            if u-x > .0001 and v-y > .0001:
                face([(x, y), (u, y), (u, v), (x, v)])

        rect(lo, a, y0, y1)
        rect(b, hi, y0, y1)
        rect(a, b, y0, sill)
        if not arc:
            rect(a, b, top, y1)
        for x, side in ((a, 1), (b, -1)):
            stone.face([self.p(x, sill+v*(spring-sill), depth*u) for u, v in UV],
                       shadow, tuple(k*side for k in self.t))
        if window:
            stone.face([self.p(a+u*2*radius, sill, v*depth) for u, v in UV], shadow, UP)
            # Meshopt quantizes glass and masonry separately. Leave a hidden 4 mm rebate.
            glass.face([self.p(a-.004+u*(radius*2+.008), sill-.004+v*(top-sill+.008), depth)
                        for u, v in UV],
                       window, self.n)
        if arc:
            for i in range(arc):
                t, q = i*pi/arc, (i+1)*pi/arc
                x, y = cx+radius*cos(t), spring+radius*sin(t)
                j, k = cx+radius*cos(q), spring+radius*sin(q)
                face([(x, y), (j, k), (j, y1), (x, y1)])
            self.moulding(cx, spring, [(radius, depth, shadow), (radius, 0, None)], arc)
        else:
            stone.face([self.p(a+u*2*radius, top, v*depth) for u, v in UV], reveal, DOWN)


def sign(label, face, u, y, width, depth, lit=True, vertical=False):
    """Plain text from an OFL font. Keep the Korean and Latin on a common baseline."""
    curve = bpy.data.curves.new('Name', 'FONT')
    curve.font = bpy.data.fonts.load(FONT, check_existing=True)
    curve.body = '\n'.join(label) if vertical else label
    curve.space_character, curve.space_line, curve.resolution_u = 1.10, 1.15, 3
    obj = bpy.data.objects.new('Name', curve)
    bpy.context.collection.objects.link(obj)
    tmp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = tmp.to_mesh()
    xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
    scale = width/(max(xs)-min(xs))
    if vertical:
        scale = min(scale, 7.51/(max(ys)-min(ys)))
    mx, my = (min(xs)+max(xs))*.5, min(ys)
    batch, tile = (glass, 'letter') if lit else (metal, 'alloy' if vertical else 'dark')
    for f in mesh.polygons:
        # Skip collinear filler triangles generated along straight glyph contours.
        if f.area < 1e-8:
            continue
        batch.face([face.p(u-(xs[i]-mx)*scale, y+(ys[i]-my)*scale, depth)
                    for i in f.vertices], tile, face.n)
    tmp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def cornice(face, width, y, n):
    """Blind brick arcades on a continuous stepped string course."""
    for i in range(n):
        a = width*(i/n-.5)
        face.panel(stone, a, a+width/n, y+.08, y+.92, -.045, 'blind')
    for h, b, d, key in [(0, .085, .108, 'brickcap'), (.083, .048, .126, 'rib'),
                         (.815, .092, .151, 'brickcap'), (.906, .068, .198, 'rib'),
                         (.972, .086, .235, 'lead')]:
        face.box(stone, 0, y+h, width+.09, b, -d, .23, key)


def flanks():
    """Two groups of five paired windows, registered width 60 m, 25 cm returns."""
    middle = 7.88
    near = C-middle, C+middle
    for side, l, r in ((-1, -17.4, near[0]), (1, near[1], 42.6)):
        span = (r-l)/5
        f = Facade((r+l)/2, WALL)
        # Behind the openings there is an atrium. Its glazing sits back from the brick.
        f.box(stone, 0, -3.3, r-l, 3.49, -.023, 1.1, 'lead')
        for i in range(7):
            a = (r-l)*(i/7-.5)
            f.panel(stone, a, a+(r-l)/7, -.443, .155, -.035, 'foundation')
        f.box(stone, 0, .125, r-l, .075, -.09, .32, 'paving')
        levels = ([[0, 0, 1, 0, 1], [2, 1, 2, 2, 3], [3, 2, 3, 3, 3]] if side == 1 else
                  [[4, 4, 2, 0, 4], [2, 2, 2, 1, 4], [3, 3, 3, 2, 1]])
        for i in range(5):
            start, end = (i-2.5)*span, (i-1.5)*span
            center = .5*(start+end)
            for j, (bot, top, sill, head) in enumerate([
                    (.2, 4.65, .79, 3.97), (4.65, 9.27, 5.44, 8.54),
                    (9.27, 14.28, 10.20, 13.25)]):
                for s in (-1, 1):
                    x = center+s*.858
                    lo, hi = (start, center) if s == -1 else (center, end)
                    f.opening(lo, hi, bot, top, x, sill, .454, head, 'brick', 'reveal',
                              .25, f'glass{levels[j][i]}', 10 if j == 0 else 0,
                              (start, end, bot, top))
                    if j == 0:
                        f.moulding(x, head-.454, [(.454, -.017, 'soldier'),
                                                   (.644, -.017, None)], 10)
                    for k in range(3):
                        dx = x-.49+k*.327
                        f.panel(stone, dx, dx+.327, sill-.14, sill, -.015, 'soldier')
                    # Sash members sit in front of the reflected panes.
                    for h in (.37, .76):
                        k = sill+(head-sill)*h
                        f.panel(metal, x-.45, x+.45, k-.03, k+.03, .218, 'dark')
            f.panel(stone, start, end, 14.28, 15.3, .006, 'brickcap')
        f.box(stone, 0, 4.607, r-l, .13, -.117, .21, 'brickcap')
        f.box(stone, 0, 4.73, r-l, .048, -.143, .21, 'rib')
        cornice(f, r-l, 14.285, 7)
        x = l if side < 0 else r
        stone.face([(x, .2, WALL), (x, .2, WALL+.25), (x, 15.3, WALL+.25),
                    (x, 15.3, WALL)], 'brickcap', (side, 0, 0))
    # The long angled basement light well sits against the east wing. Compress its
    # depth into the collision margin so walkers keep their existing grade.
    for j in range(9):
        x = 29.52+1.296*j
        glass.face([(x+u*1.296, -.41+.51*v, -16.53+.31*v) for u, v in UV],
                   'glass5' if j % 3 else 'glass7', UP)
        metal.face([(x+u*.036, -.40+.51*v, -16.54+.31*v) for u, v in UV], 'alloy', UP)
    stone.block(35.35, -1.46, -16.344, 11.69, 1.067, .353, 'lead')
    metal.block(35.35, -.42, -16.511, 11.69, .054, .052, 'alloy')
    metal.block(35.35, .053, -16.237, 11.69, .074, .056, 'alloy')
    for s in (-1, 1):
        shoulder = Facade(C+s*6.995, -16.45)
        shoulder.box(stone, 0, -3.2, 1.77, 18.03, 0, .65, 'brickcap')
        for i in range(4):
            shoulder.panel(stone, -.885, .885, .2+i*3.66, 3.86+i*3.66, -.008, 'brick')
        cornice(shoulder, 1.77, 14.92, 1)


def colonnette(f, x, sill, spring, scale=1):
    """Engaged shafts with a stepped foot, bell and stone abacus."""
    profile = [(sill, .215), (sill+.13*scale, .215), (sill+.19*scale, .169),
               (spring-.30*scale, .161), (spring-.12*scale, .229)]
    for i in range(6):
        def p(y, r, j):
            angle = pi*j/6
            return f.p(x+r*scale*cos(angle), y, -.035-r*scale*sin(angle))
        for (y, r), (k, s) in zip(profile, profile[1:]):
            stone.face([p(y, r, i), p(y, r, i+1), p(k, s, i+1), p(k, s, i)],
                       'dressed' if k < spring-.14*scale else 'sand', f.n)
    # Short flared leaves below the projecting cap. Each plane turns inwards at its base.
    for i in (-1, 0, 1):
        left = x+.131*scale*i
        stone.face([f.p(left-.068*scale, spring-.136*scale, -.266*scale),
                    f.p(left+.068*scale, spring-.136*scale, -.266*scale),
                    f.p(x+.094*scale*i, spring-.291*scale, -.218*scale)], 'tooth', f.n)
    for level in (.34, .67):
        y = sill+(spring-sill)*level
        f.panel(stone, x-.151*scale, x+.151*scale, y, y+.012, -.039-.168*scale, 'soffit')
    f.box(stone, x, spring-.125*scale, .506*scale, .125*scale,
          -.312*scale, .04, 'dressed')


def centerpiece():
    """The raised flat centre, four lower casements and four projecting fanlights."""
    f = Facade(C, ENTRY+8.7)
    half = 6.11
    f.box(stone, 0, -.5, half*2, 5.03, .87, 1.11, 'paving')
    f.box(stone, 0, 4.47, half*2, 11.81, .73, 1.18, 'brickcap')
    for signum in (-1, 1):
        f.box(stone, signum*(half-.065), 4.52, .13, 11.76, .002, .74, 'brickcap')
    for i in range(4):
        x = (i-1.5)*2.27
        lo, hi = (-half if i == 0 else x-1.135), (half if i == 3 else x+1.135)
        f.opening(lo, hi, 4.5, 9.57, x, 5.46, .803, 8.39,
                  'brick', 'reveal', .37, 'glass0')
        f.box(stone, x, 8.395, 1.863, .1, -.088, .15, 'rib')
        for s in (-1, 1):
            f.panel(stone, x+s*.883-.05, x+s*.883+.05, 5.4, 8.39, -.03, 'brickcap')
        sill, spring = 10.34, 12.55
        f.opening(lo, hi, 9.57, 15.63, x, sill, .658, spring+.658,
                  'brick', 'reveal', .34, 'fan', 14)
        # Alternating rolls of pale stone with a deeply shadowed fillet.
        f.moulding(x, spring, [(.658, .085, 'sand'), (.658, -.135, 'dressed'),
                                (.722, -.16, 'joint'), (.777, -.055, 'sand'),
                                (1.048, -.27, 'dressed'), (1.113, -.274, 'joint'),
                                (1.113, 0, None)], 14)
        for j in range(1, 7):
            a = j*pi/7
            stone.face([f.arch(x, spring, radius, angle, depth) for radius, depth, angle in
                        [(.779, -.076, a-.009), (.779, -.076, a+.009),
                         (1.098, -.293, a+.009), (1.098, -.293, a-.009)]], 'soffit', f.n)
        for s in (-1, 1):
            colonnette(f, x+s*.805, sill, spring, .69)
        f.box(stone, x, sill-.08, 1.99, .095, -.418, .07, 'dressed')
        f.box(stone, x, sill-.392, 1.89, .311, -.378, .03, 'soffit')
        f.box(stone, x, sill-.465, 1.85, .076, -.417, .04, 'sand')
        for j in range(5):
            k = x+(j-2)*.355
            f.panel(stone, k-.038, k+.038, sill-.36, sill-.104, -.403, 'dressed')
        for s in (-1, 1):
            f.box(stone, x+s*.614, sill-.56, .185, .12, -.341, .05, 'joint')
    # Parapet face extends above the original brick leaf. No triangular pediment.
    f.box(stone, 0, 15.63, 2*half, .683, -.007, 1.14, 'brickcap')
    cornice(f, 2*half, 15.93, 4)


def arcade(f, length, count, depth=1.1):
    """Cut the outer and inner faces of the porch. Side arches open into the same space."""
    h0, h1 = FLOOR+.35, FLOOR+5.35
    spring, rad = 2.21, 1.312
    centers = [(i-(count-1)*.5)*3.94 for i in range(count)]
    for i, x in enumerate(centers):
        lo = -length*.5 if not i else x-1.97
        hi = length*.5 if i == count-1 else x+1.97
        f.opening(lo, hi, h0, h1, x, h0, rad, spring+rad, 'ashlar', 'soffit',
                  depth, arc=20, bounds=(-length*.5, 14.6-length*.5, h0, h1))
        # Stone blocks remain visible around the whole curve and at the spring line.
        f.moulding(x, spring,
                   [(rad, .14, 'sand'), (rad, -.047, 'dressed'), (1.387, -.128, 'joint'),
                    (1.452, -.045, 'sand'), (1.574, -.152, 'dressed'), (1.636, -.17, 'joint'),
                    (1.671, -.089, 'tooth'), (1.742, -.112, 'sand'), (1.883, -.033, 'dressed'),
                    (1.94, -.084, 'soffit'), (1.94, 0, None)], 20)
        for n in range(1, 10):
            t = n*pi/10
            for a, b, d in [(1.458, 1.64, -.172), (1.68, 1.939, -.104)]:
                stone.face([f.arch(x, spring, r, angle, d)
                            for r, angle in [(a, t-.006), (a, t+.006), (b, t+.006), (b, t-.006)]],
                           'soffit', f.n)
        for s in (-1, 1):
            colonnette(f, x+s*1.468, h0, spring)
            f.box(stone, x+s*1.785, spring-.038, .317, .091, -.114, .014, 'dressed')
            edge = x+s*rad
            heel = lo if s == -1 else hi
            f.box(stone, (heel+edge)/2, FLOOR, abs(heel-edge), .352,
                  -.047, depth, 'paving')
            # The thin front was cut through. Close the now exposed rear of each pier.
            stone.face([f.p(edge+(heel-edge)*u, h0+(h1-h0)*v, depth) for u, v in UV],
                       'paving', tuple(-k for k in f.n))
        for j in range(20):
            a, b = pi*j/20, pi*(j+1)/20
            stone.face([f.arch(x, spring, rad, a, depth), f.arch(x, spring, rad, b, depth),
                        f.p(x+rad*cos(b), h1, depth), f.p(x+rad*cos(a), h1, depth)],
                       'paving', tuple(-k for k in f.n))


def porch_cornice(f, length, count):
    """The archlets in relief beneath the porch coping."""
    pitch = (length-.70)/count
    f.box(stone, 0, 5.255, length, .871, -.008, .40, 'sand')
    f.panel(stone, -length*.5+.32, length*.5-.32, 5.47, 5.95, -.024, 'soffit')
    f.box(stone, 0, 5.94, length+.1, .111, -.148, .42, 'sand')
    f.box(stone, 0, 6.039, length+.193, .095, -.19, .48, 'dressed')
    f.box(stone, 0, 6.135, length+.252, .064, -.247, .5, 'paving')
    for i in range(count):
        x = (i+.5-count/2)*pitch
        f.moulding(x, 5.60, [(.158, -.025, 'joint'), (.158, -.18, 'dressed'),
                              (pitch*.498, -.145, None)], 6)
        k = x+.5*pitch
        f.box(stone, k, 5.522, .131, .093, -.183, -.02, 'dressed')


def entrance():
    f = Facade(C, ENTRY)
    w, d = 14.6, 8.7
    arcade(f, w, 3)
    porch_cornice(f, w, 34)
    for s in (-1, 1):
        # At grade the porch can be seen through on either side.
        edge = Facade(C+s*w/2, ENTRY+(d+1.1)*.5, (s, 0, 0))
        arcade(edge, d-1.1, 1, depth=.75)
        corn = Facade(C+s*w/2, ENTRY+d*.5, (s, 0, 0))
        porch_cornice(corn, d, 17)
        # Return at the corner up to the first bed joint, then the exposed ashlar.
        stone.face([corn.p(s*(-d/2+1.1*u), FLOOR+5.35*v)
                    for u, v in UV], 'ashlar', corn.n, [(u*1.1/14.6, v) for u, v in UV])
    f.box(stone, 0, 4.73, w-.08, .557, 1.099, d, 'paving')
    f.box(stone, 0, 5.26, w-.22, .873, .394, d, 'lead')
    f.box(stone, 0, 6.134, w-.22, .054, .48, d, 'roof')
    # The lowest tread reaches the path. Keep the upper two within the walking radius.
    f.box(stone, 0, -3.3, w, FLOOR+3.3, -.001, d, 'paving')
    for front, back, top in [(-.66, -.335, -.462), (-.335, -.169, -.345), (-.169, 0, -.22)]:
        f.box(stone, 0, -1.4, 12.42, top+1.363, front, back, 'lead')
        f.box(stone, 0, top-.037, 12.42, .037, front-.01, back, 'sand')
    for s in (-1, 1):
        f.box(stone, s*6.75, -3.3, 1.1, FLOOR+3.3, -.335, .001, 'sand')
    # Recessed entrance screens and curved revolving door. The museum interior isn't accessible.
    for i in range(12):
        u = (i-6)*1.02
        f.panel(glass, u, u+1.02, FLOOR, 4.735, 6.9, 'glass6' if 1 <= i <= 10 else 'glass0')
        f.box(metal, u, FLOOR, .071, 4.80, 6.774, 6.91, 'iron')
    for y, h in [(2.61, .17), (3.69, .083), (1.02, .05), (0, .153)]:
        f.box(metal, 0, y, 12.24, h, 6.73, 6.94, 'steel')
    for s in (-1, 1):
        f.box(stone, s*5.91, FLOOR, .47, 4.82, 6.54, d, 'sand')
        for x in (1.5, 3.53):
            f.box(metal, s*x, FLOOR, .099, 2.76, 6.66, 6.8, 'steel')
    for i in range(12):
        a, b = i*pi/12, (i+1)*pi/12
        for base, high, key in [(.008, 2.64, 'glass6'), (2.64, 3.13, 'steel'), (1.11, 1.17, 'iron')]:
            # The open door edges are kept dark even when the lobby lights are on.
            batch = glass if key == 'glass6' else metal
            radius = 1.547 if key == 'iron' else 1.53
            batch.face([f.p(radius*cos(t), y, 6.653-radius*sin(t))
                        for t, y in ((a, base), (b, base), (b, high), (a, high))],
                       key, (cos(a), 0, -sin(a)))
        if i % 3 == 0:
            f.box(metal, 1.53*cos(a), FLOOR, .062, 2.765,
                  6.595-1.53*sin(a), 6.69-1.53*sin(a), 'iron')
    for i in (-1, 0, 1):
        f.box(metal, i*3.86, 4.662, 3.61, .08, 2.82, 4.65, 'steel')
        for side in (-1, 1):
            f.box(glass, i*3.86+side*.858, 4.649, 1.598, .02, 2.94, 4.53, 'glass3')
    for side in (-1, 1):
        f.box(metal, side*.577, .832, .034, .769, 5.163, 5.235, 'alloy')
    f.box(metal, 0, FLOOR, 3.18, .122, 5.082, 6.72, 'iron')
    f.box(metal, 2.57, 6.205, 8.81, .043, -.119, -.021, 'lead')
    sign('서울시립미술관 SEOUL MUSEUM OF ART', f, 2.57, 6.254, 8.66, -.079)


def curtain(f, length, y0, y1, cols, rows, variant=0):
    """Fine mullions, heavier transoms, occasional lights set behind the steel."""
    h = (y1-y0)/rows
    for j in range(rows):
        y = y0+h*j
        for i in range(cols):
            a, b = length*(i/cols-.5), length*((i+1)/cols-.5)
            k = (i*7+j*3+variant) % 11
            tile = 'glass5' if k < 7 else 'glass7'
            if variant == 1 and k == 10:
                tile = 'glass2'
            f.panel(glass, a, b, y, y+h, 0, tile)
        if j and j % 3 == 0:
            f.box(metal, 0, y-.046, length+.04, .092, -.072, .045, 'steel')
        else:
            f.panel(metal, -length/2, length/2, y-.025, y+.025, -.024, 'steel')
    for i in range(cols+1):
        x = length*(i/cols-.5)
        f.box(metal, x, y0, .05, y1-y0, -.045, .025, 'steel')
    f.box(metal, 0, y1-.09, length+.09, .15, -.069, .085, 'alloy')


def atrium():
    """Glazed gap behind the old wall, leaning back toward the high galleries."""
    for x, n in [(-17.37, WEST), (42.55, EAST)]:
        frame = Facade(x, -12.12, n)
        frame.box(stone, 0, -3.5, 7.67, 3.35, -.022, .38, 'lead')
        curtain(frame, 7.67, -.16, 15.18, 5, 10)
        glass.face([(x, 15.18, -15.95), (x, 15.18, -8.29), (x, 17.36, -8.29)],
                   'glass7', n)
        if n == WEST:
            frame.box(metal, 0, -.13, 2.7, 2.88, -.105, .058, 'iron')
            for i in range(2):
                frame.panel(glass, -1.26+i*1.29, -.03+i*1.29, -.08, 2.56, -.115, 'glass5')
            frame.box(metal, 0, 2.73, 3.3, .117, -.24, .07, 'alloy')
    for i in range(18):
        x = -17.37+i*3.33
        glass.face([(x+u*3.33, 15.18+v*2.18, -15.95+v*7.66) for u, v in UV],
                   'glass5' if i % 3 else 'glass7', UP)
        metal.face([(x+u*.084, 15.21+v*2.18, -15.95+v*7.66) for u, v in UV],
                   'alloy', UP)
    for j in range(5):
        metal.block(12.59, 15.156+j*.545, -15.95+7.66*j/4, 59.96, .094, .093, 'steel')

    # Freestanding eastern stair, fully glazed on the north and east.
    stone.block(45.6, -3.15, -12.25, 5.98, 2.62, 7.82, 'lead')
    for x, z, n, width in [(45.60, -16.19, NORTH, 5.96), (48.58, -12.25, EAST, 7.89),
                           (45.60, -8.31, SOUTH, 5.96), (42.62, -12.25, WEST, 7.89)]:
        curtain(Facade(x, z, n), width, -.545, 18.69, 4 if n[2] else 5, 13, 2)
    f = Facade(45.60, -16.19)
    f.box(metal, -.92, -.61, 2.98, 3.24, -.086, .05, 'slate')
    for i in (-1, 1):
        f.panel(glass, -.92+i*.69-.65, -.92+i*.69+.65, -.52, 2.51, -.097, 'glass7')
    f.box(metal, -.92, 2.64, 3.54, .111, -1.39, .025, 'alloy')
    metal.block(45.6, 18.68, -12.25, 6.03, .159, 7.93, 'lead')
    metal.block(45.78, 18.815, -11.51, 2.65, 2.89, 3.33, 'panel')
    metal.block(45.54, 21.67, -11.72, 3.53, .142, 4.12, 'alloy')
    # The light open frame projects above the enclosed shaft.
    for x in [44.54, 47.16]:
        for z in [-14.38, -9.23]:
            metal.block(x, 18.81, z, .103, 3.15, .103, 'steel')
        metal.block(x, 21.93, -11.805, .102, .11, 5.25, 'steel')
    for z in [-14.38, -9.23]:
        metal.block(45.85, 21.93, z, 2.62, .11, .102, 'steel')
    for x in (42.77, 48.43):
        metal.block(x, 19.57, -12.25, .062, .064, 7.55, 'steel')
        for z in (-16.02, -12.25, -8.48):
            metal.block(x, 18.79, z, .058, .814, .058, 'steel')
    for z in (-16.02, -8.48):
        metal.block(45.6, 19.57, z, 5.67, .064, .062, 'steel')


def gallery():
    """Solid panel-clad galleries around a south-facing glazed projection."""
    stone.block(12.84, -3.5, 7.33, 60.47, 22.09, 31.31, 'panel')
    # Keep the ground footprint closed where the eastern collision returns.
    stone.block(45.754, -3.55, 7.35, 5.64, 8.28, 31.29, 'lead')
    metal.block(45.764, 4.71, 7.35, 5.66, .153, 31.29, 'roof')
    for z in (-7.88, 21.89):
        stone.block(45.79, 4.815, z, 5.61, .53, .146, 'panel')
    stone.block(48.49, 4.815, 7.005, .176, .53, 29.91, 'panel')
    for n, x in [(EAST, 43.095), (WEST, -17.414)]:
        f = Facade(x, 7.33, n)
        for j in range(4):
            for i in range(5):
                a = -15.654+i*6.26
                f.panel(stone, a, a+6.26, -.54+j*4.784, -.54+(j+1)*4.784, 0, 'panel')
        for u in (-13.6, 10.94):
            f.box(metal, u, 1.82, 2.635, 14.79, -.06, .07, 'slate')
            for j in range(9):
                f.panel(glass, u-1.23, u+1.23, 1.9+j*1.625, 3.46+j*1.625, -.079, 'glass7')
            f.panel(metal, u-.028, u+.028, 1.88, 16.5, -.094, 'alloy')
        for y in (5.20, 10.58):
            f.panel(stone, -15.66, 15.66, y, y+.091, -.024, 'lead')
    for n, z in [(SOUTH, 22.996), (NORTH, -8.334)]:
        f = Facade(12.84, z, n)
        for j in range(4):
            for i in range(10):
                a = -30.234+i*6.047
                f.panel(stone, a, a+6.047, -.64+j*4.80, -.64+(j+1)*4.80, 0, 'panel')
    metal.block(12.835, 18.58, 7.345, 60.66, .235, 31.52, 'roof')
    for x in (-17.31, 42.99):
        stone.block(x, 18.78, 7.35, .24, .44, 31.23, 'panel')
    for z in (-8.26, 22.88):
        stone.block(12.84, 18.78, z, 60.51, .44, .214, 'panel')
    # A faceted setback follows the short angled edges on the mapped rear outline.
    xs = [(3.2, 22.96), (4.68, 29.2), (20.85, 29.2), (23, 22.96)]
    for (x, z), (q, r) in zip(xs, xs[1:]):
        normal = (z-r, 0, q-x)
        for a, b, key in [(-3.1, .32, 'lead'), (.32, 1.24, 'panel'), (1.24, 17.83, 'glass7'),
                          (17.83, 19.56, 'panel'), (19.56, 19.8, 'lead')]:
            num = round(hypot(q-x, r-z)/1.5) if key == 'glass7' else 1
            rows = 9 if key == 'glass7' else 1
            for i in range(num):
                for j in range(rows):
                    pts = [(x+(q-x)*(i+u)/num, a+(b-a)*(j+v)/rows, z+(r-z)*(i+u)/num)
                           for u, v in UV]
                    tile = 'glass5' if key == 'glass7' and (i+5*j) % 6 < 4 else key
                    (glass if key == 'glass7' else stone).face(pts, tile, normal)
                if key == 'glass7':
                    metal.block(x+(q-x)*i/num, 1.19, z+(r-z)*i/num, .091, 16.68, .091, 'steel')
    metal.face([(x, 19.8, z) for x, z in xs], 'roof', UP)
    for s in (-1, 1):
        x = 12.84+s*20.25
        f = Facade(x, 23, SOUTH)
        f.box(metal, 0, -.53, 5.11, 3.3, -.019, .079, 'iron')
        for i in range(4):
            f.panel(glass, -2.43+i*1.21, -1.26+i*1.21, -.43, 2.64, -.041, 'glass7')
        f.box(metal, 0, 2.757, 5.76, .143, -1.07, .03, 'alloy')

    # Front monitor slopes down toward the west, above the retained arcade.
    stone.block(19.1, 18.79, -4.88, 7.3, 1.74, 6.59, 'panel')
    for i in range(11):
        a = 15.45+i*7.30/11
        b = a+7.30/11
        metal.face([(a, 19.3, -8.19), (b-.078, 19.3, -8.19),
                    (b-.078, 20.93+.137*(b-15.45), -8.19), (a, 20.93+.137*(a-15.45), -8.19)],
                   'slate', NORTH)
        metal.block(a-.035, 19.3, -8.193, .082, 1.67+.137*(a-15.45), .131, 'alloy')
    metal.block(19.1, 20.15, -8.22, 7.32, .135, .17, 'panel')
    for x in (15.45, 22.75):
        metal.face([(x, 20.51, -8.17), (x, 20.51, -1.55),
                    (x, 20.93+.137*(x-15.45), -1.55), (x, 20.93+.137*(x-15.45), -8.17)],
                   'alloy', EAST if x > 19 else WEST)
    metal.face([(15.45, 20.51, -1.548), (22.75, 20.51, -1.548),
                (22.75, 21.93, -1.548), (15.45, 20.93, -1.548)], 'panel', SOUTH)
    metal.face([(15.37, 20.93, -8.32), (22.88, 21.96, -8.32),
                (22.88, 21.96, -1.5), (15.37, 20.93, -1.5)], 'roof', UP)
    name = Facade(2.98, -8.39)
    name.box(metal, 0, 19.219, 5.16, .057, -.02, .22, 'steel')
    sign('서울시립미술관', name, 0, 19.281, 4.87, .043, lit=False)
    # The museum describes a pyramidal skylight over its upper west gallery.
    x, z = -3.15, 8.18
    metal.block(x, 18.77, z, 12.47, .39, 12.47, 'lead')
    for i in range(4):
        a = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
        p, q = a[i], a[(i+1) % 4]
        def peak(t, v):
            return (x+6.11*(p[0]*(1-t)+q[0]*t)*v, 21.31-2.15*v,
                    z+6.11*(p[1]*(1-t)+q[1]*t)*v)
        for j in range(8):
            glass.face([peak(j/8, 1), peak((j+1)/8, 1), peak(.5, 0)], 'glass7', UP)
            metal.face([peak(j/8+.002, 1.002), peak(j/8-.002, 1.002),
                        (x, 21.41, z)], 'steel', UP)


def office():
    """Separate administrative block, four pairs of slots along the north side."""
    # The short west face carries a tall screened field and a narrow glass name panel.
    # The lane turns across the NW corner of the old collision box. Give its edge
    # room by setting the northern wall back 38 cm, keeping the south wall fixed.
    x, z = -39.4, -3.11
    stone.block(x, -3.4, z, 25.2, 3.1, 16.554, 'lead')
    stone.block(x, -.31, z, 25.17, 15.176, 16, 'lead')
    for n, edge in [(NORTH, -11.41), (SOUTH, 5.19)]:
        f = Facade(x, edge, n)
        for i in range(4):
            a = (i-2)*6.3
            for j in range(3):
                b = -.29+j*5.046
                for k in range(2):
                    l = a+k*3.15
                    u = l+(2.18 if k == 0 else .97)
                    if n == NORTH:
                        f.opening(l, l+3.15, b, b+5.046, u, b+.758, .454,
                                  b+3.825, 'panel', 'lead', .212,
                                  'glass'+str((j*3+i*2+k) % 5), 0, (a, a+6.3, b, b+5.046))
                        f.box(stone, u, b+.677, 1.03, .085, -.055, .216, 'paving')
                    else:
                        f.panel(stone, l, l+3.15, b, b+5.046, 0, 'panel')
                        f.panel(glass, u-.436, u+.436, b+.758, b+3.825, -.032,
                                'glass'+str((j*3+i*2+k) % 5))
    stone.block(x, 14.842, z, 25.24, .235, 16.618, 'roof')
    f = Facade(-53.55, z, WEST)
    f.box(stone, 0, -3.4, 16.61, 4.01, .012, 1.86, 'slate')
    f.box(metal, 0, .603, 16.61, .075, -.034, 1.19, 'iron')
    f.box(stone, 0, .268, 16.56, 14.616, .932, 1.863, 'panel')
    for j in range(3):
        for i in range(3):
            f.panel(metal, i*5.5-8.25, i*5.5-2.75, .23+j*4.86, 5.09+j*4.86, .914, 'panel')
    # Blank slate screen. Temporary banners, trademarks and parking notices are omitted.
    f.box(metal, -3.48, 2.46, 8.93, 12.838, .013, .44, 'slate')
    for a in range(4):
        f.panel(metal, -7.847+a*2.83, -7.808+a*2.83, 2.58, 15.28, 0, 'iron')
    for j in range(7):
        y = 2.573+j*1.84
        f.panel(metal, -7.927, .974, y, y+.031, -.019, 'iron')
    for j in range(3):
        y = 3.7+j*4.58
        f.box(metal, 4.41, y, 6.88, .134, -.016, .267, 'alloy')
        f.box(metal, 8.13, y, .139, .134, .18, 1.04, 'alloy')
    f.box(metal, 7.30, 3.24, 1.90, 10.61, .076, .889, 'steel')
    f.box(metal, 5.23, 13.76, 6.11, .461, .015, 1.21, 'alloy')
    f.box(metal, 5.23, 13.69, 6.08, .08, .082, 1.16, 'slate')
    # Inner corner text column faces the west approach.
    for j in range(5):
        f.panel(glass, 6.36, 8.24, 4.263+j*1.874, 6.10+j*1.874, .048, 'glass5')
    f.box(metal, 7.30, 2.947, 2.03, 1.44, -.045, .91, 'alloy')
    sign('서울시립미술관', f, 7.30, 4.86, .843, .009, lit=False, vertical=True)
    for u in (1.035, 8.20):
        f.box(metal, u, 4.02, .117, 11.73, -.013, .144, 'steel')
        f.box(metal, u, 14.68, .117, .102, .002, 1.92, 'steel')
    for y in (14.59, 15.62):
        f.box(metal, 4.64, y, 7.3, .131, .003, .205, 'alloy')
    # Return panels around the raised link.
    f = Facade(-26.83, z, EAST)
    f.box(stone, 0, .1, 16.55, 14.78, -.029, .16, 'panel')
    for a in (-6.26, 6.26):
        for y in (1.1, 6.18, 11.21):
            f.panel(glass, a-.56, a+.56, y, y+2.9, -.068, 'glass4')
    # Keep the underside above the carriageway, which is clear at grade.
    stone.block(-22.11, 5.22, -2.83, 9.51, .299, 5.83, 'lead')
    metal.block(-22.11, 10.31, -2.83, 9.56, .31, 5.86, 'alloy')
    for n, edge in [(NORTH, -5.629), (SOUTH, -.031)]:
        f = Facade(-22.11, edge, n)
        curtain(f, 9.48, 5.48, 10.34, 6, 3, 1)
        f.box(metal, 0, 5.45, 9.53, .165, -.09, .14, 'alloy')
        f.panel(metal, -4.66, 4.66, 6.7, 6.765, -.055, 'steel')


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.image_settings.quality = 92
    out = Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'build/sema')
    out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=out) as temp:
        images = atlas(Path(temp))
        for fn in (flanks, centerpiece, entrance, atrium, gallery, office):
            fn()
            print(fn.__name__, [sum(len(p)-2 for p in m.polygons) for m in (stone, metal, glass)])
        for group in (stone, metal, glass):
            group.finish(images)
        bpy.ops.export_scene.gltf(filepath=str(out/'raw.glb'), export_format='GLB',
                                  export_image_quality=92, export_yup=True, export_animations=False,
                                  export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export()
