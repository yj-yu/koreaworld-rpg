"""Seoul, Jungnim-dong Yakhyeon Catholic Church. Blender 4.3, metres.

blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/walk_yak.py -- build/yak
cp build/yak/raw.glb build/yak/church-yakhyeon.glb
node scripts/compress-heroes.mjs build/yak/church-yakhyeon.glb

Geometry and all texture pixels are generated here. Sources for visual comparison only:
* Korea Heritage Service, Historic Site 252, approx. 32 m x 12 m, profile and
  photographs https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1331102520000
  2015-09-25 rear and side https://www.heritage.go.kr/unisearch/images/history_site/2021042115451700.JPG
  Apse https://www.heritage.go.kr/unisearch/images/history_site/2021042115451701.JPG
  East entrance https://www.heritage.go.kr/unisearch/images/history_site/2021042115451901.JPG
  Belfry https://www.heritage.go.kr/unisearch/images/history_site/2021042115451904.JPG
  Side porch https://www.heritage.go.kr/unisearch/images/history_site/2021042115451905.JPG
  Window bays https://www.heritage.go.kr/unisearch/images/history_site/2021042115451907.JPG
* Parish, undated architectural account of seven congregation bays, rose,
  corbels, broached spire and dormers. http://www.yakhyeon.or.kr/app/intro/information.html
* Wikimedia Commons, 2024-09-21 east front and return, undated long elevation.
  https://commons.wikimedia.org/wiki/File:약현성당_외부.jpg
  https://commons.wikimedia.org/wiki/File:Yakhyeon_Catholic_Church_02.png
* The 22 m historical spire figure has no stated vertical datum.
  https://ko.wikipedia.org/wiki/약현성당

The Overture Maps 2026-11-18.0 nave in data/palaces/overture-churches.json
(OpenStreetMap contributors, ODbL) and the separate tower outline in chunk
c_-2_1 set the plan. +X is the entrance before the map yaw, +Z south.
Modelled walls span 32.78 m x 12.24 m, including the 5.21 m square tower
and western apse. The cross reaches 22.88 m above the game terrain at the
origin. Apse, porch depths, heights, colours and leadwork are estimates. The
live terrain drops towards the east. Thresholds and masonry footings follow
the local DEM there, not a surveyed forecourt. Closed exterior only.
"""
import math
from pathlib import Path
import sys

import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_palaces as gp  # noqa: E402


W, H = 144, 896
BOND, COURSE = 1.35, 0.075
YAW = 0.0248
MASON, LIGHT = gp.Acc(), gp.Acc()
WHITE, SHADE, DEPTH = 0xffffff, 0xd3beb1, 0x8d7770
SLATE, SEAM, EDGE = 0x686460, 0x514b49, 0x3a3331
OAK, FRAME_OAK, GOLD = 0x9b5c35, 0x593727, 0xb28151
STONE, STEP = 0xb7b0a0, 0xa19b91
L, R, EAVES, RIDGE = 12.52, 6.12, 5.13, 9.13
TX, HALF = 15.125, 2.605
PORCH = L * 2 / 7
LOW = -3.36


def surfaces():
    """English bond with alternating header and stretcher courses, dressed
    granite, folded sheets and a strip for the radial brickwork of arches."""
    rng = np.random.default_rng(1892)
    img = np.ones((H, W, 3), np.float32) * 255
    y, x = np.indices((512, W))
    header = y // 8 % 2
    width = 24 - header * 12
    u, v = x + header * 6, y % 8
    j = (u // width) % (W // width)
    bake = rng.normal(0, 1, (64, W//12, 3))[y//8, j]
    tone = bake[..., 0] * 9 + rng.normal(0, 3, x.shape)
    clay = np.array([158, 74, 55]) + tone[..., None] + bake * [5, 3, 3]
    mortar = np.array([195, 167, 145]) + tone[..., None] * 0.4
    edge = u % width
    brick = np.where(((v == 0) | (edge == 0))[..., None], mortar, clay)
    brick[(edge == 1) | (v == 7)] *= 0.86
    brick[v == 1] *= 1.07
    img[:512] = brick
    y, x = np.indices((64, W))
    stone = rng.normal(0, 8, (64, W)) + rng.normal(0, 5, (2, 8))[y//32, x//48]
    stone[(y % 32 < 1) | (x % 48 < 1)] -= 61
    stone[(y % 32 == 1) | (x % 48 == 1)] += 14
    img[512:576] = 218 + stone[..., None]
    # Arc texture coordinates follow the curved centre line.
    joints = rng.normal(0, 9, W//8)[x//8] + rng.normal(0, 3, x.shape)
    img[576:640] = np.where((x % 8 == 0)[..., None], mortar[:64],
                            [158, 74, 55] + joints[..., None])
    tin = 225 + 5*np.cos(x*np.pi/24.) + rng.normal(0, 1.6, x.shape)
    tin[:, ::48] -= 20
    tin[::16] -= 12
    img[640:704] = tin[..., None]
    grain = rng.normal(0, 9, W)[None, :] + 4*np.sin(x*2.1 + y*0.13) + 4*np.cos(x*0.4 + y*0.05)
    img[704:736] = (223 + grain[:32])[..., None]
    turf = rng.normal(205, 20, (48, W)) + 9*np.sin(x[:48]*.17)
    img[772:820] = turf[..., None]
    leaf = rng.normal(0, 28, (32,W//3))[y//2,x//3] + rng.normal(0, 26, x.shape)
    img[824:888] = (192+leaf)[..., None]
    return np.clip(img, 0, 255)/255


# Day and night use the same tracery coordinates. Only the glazing batch
# emits, leaving the nave, tower and mullions in the game's shadow pass.
GLASS = {
    'bay': (0, 0, 140, 246), 'rose': (144, 0, 368, 224),
    'fan': (0, 250, 184, 380), 'apse': (260, 232, 318, 507),
    'altar': (322, 232, 380, 507),
    'small': (190, 250, 256, 358), 'lantern': (190, 367, 256, 505),
    'cusps': (0, 386, 184, 504),
}
GW, GH = 384, 512


def panes():
    """Original leaded glass. The sanctuary uses abstract tesserae and a
    pale lattice in place of copying the artwork on the actual windows."""
    day = np.full((GH, GW, 3), [39., 46., 49.])
    night = np.zeros_like(day)
    rng = np.random.default_rng(1905)
    for name, (x0, y0, x1, y1) in GLASS.items():
        h, w = y1-y0, x1-x0
        y, x = np.indices((h, w))
        a, b = (x+0.5)*2/w-1, (y+0.5)/h
        ra = np.hypot(a, 2*b-1)
        theta = np.arctan2(a, b*2-1)
        vignette = np.minimum(1, np.maximum(0, (1-abs(a))*3.8)) * (0.7+0.3*np.sin(np.pi*b))
        m = np.zeros_like(a, dtype=bool)
        mosaic = np.zeros_like(a)
        if name == 'bay':
            # One diamond lattice panel, shared across four lights in each bay.
            z, f = abs(a), abs(b-0.5)
            m = ((abs(z-0.443)<0.037) |
                 ((abs(z-1.96*abs(f-0.225))<0.043) & (z<0.48)) |
                 ((abs(f-0.315)<0.016) & (z>0.43)))
        elif name == 'cusps':
            # Two pointed lights beneath the semicircular head.
            j, q = (abs(a)-0.5)/0.35, b/0.58
            crown = np.sqrt(np.maximum(0, 0.72-(abs(j)+0.18)**2))
            m = ((abs(q-crown)<0.067) & (abs(j)<0.68) & (q>0))
            m |= (abs(abs(j)-abs(0.74-q)*1.14)<0.061) & (q>0.28) & (q<1.16)
        elif name == 'rose':
            u = (theta / (math.pi/6) + 0.5) % 1 - 0.5
            f = np.sqrt(np.maximum(0, 1-4*u*u))
            m = (abs(ra-0.177)<0.023) | (abs(ra-0.937)<0.012)
            m |= (ra>0.18) & (ra<0.66) & ((0.5-abs(u))*ra < 0.030)
            m |= (ra>=0.66) & (abs(ra-0.66-0.14*f)<0.020)
            m |= (ra>0.79) & (abs(u)<0.028)
            mosaic = np.sin(6*theta)**2 * (ra>0.29)
            vignette = 1-0.35*ra
        elif name == 'fan':
            ang = np.abs(np.arctan2(a, 1.25*b))
            rad = np.hypot(a, 1.25*b)
            u = (ang/(math.pi/7)+0.5)%1-0.5
            m = (abs(rad-0.27)<0.022) | ((0.50-abs(u))*rad<0.027) & (rad<0.64)
            m |= (abs(rad-0.65-0.30*(1-2*abs(u)))<0.023) & (rad>0.61)
            m |= ((abs(u)*rad<0.025) & (rad>0.93))
        elif name in ('apse', 'altar'):
            # Small irregular cells broken by thin lead lines.
            cell = np.full(a.shape, 100.)
            for k in range(5):
                dx = ((x-1.6*np.cos(y*0.3)+k*3.1)%7-3.5)
                dy = ((y+2*np.sin(x*0.2)+k*5.3)%9-4.5)
                cell = np.minimum(cell, dx*dx+dy*dy)
            m = (cell < 0.62) | (abs(a) > 0.79) | ((y % 55)<3)
            m |= (abs(a)>0.61) & (abs(a)<0.76) & ((y//7)%2==1)
            m |= abs(abs(a)-0.42-0.20*np.sin(b*49))<0.091
            if name == 'altar':
                m |= ((b>0.17) & (b<0.865) & (abs(a)<0.36))
                m |= (abs(b-0.656)<0.076) & (abs(a)<0.73)
                m &= ~(((abs(a)<0.142) & (b>0.21) & (b<0.833)) |
                       ((abs(b-0.656)<0.027) & (abs(a)<0.64)))
            else:
                m |= abs(a-0.145*np.cos(b*50))<0.075
            mosaic = (0.5+0.5*np.cos(21*b+3*a))*(abs(a)<0.78)
        else:
            m = (abs(a)<0.038) | (abs(b-0.48)<0.024)
        t = rng.normal(0, 1, (h//8+1, w//6+1))[y//8, x//6]
        d0, n0 = (46, 56, 62), (164, 119, 71)
        if name in ('apse', 'altar'):
            d0, n0 = (45, 52, 44), (125, 105, 48)
        if name in ('small', 'lantern'):
            d0, n0 = (59, 62, 61), (105, 77, 48)
        if name == 'rose':
            d0, n0 = (55, 87, 94), (115, 116, 116)
        d = np.array(d0) * (0.83 + b[..., None]*0.20 + t[..., None]*0.06)
        n = np.array(n0) * (0.53 + vignette[..., None]*0.51 + t[..., None]*0.10)
        d += mosaic[..., None]*[37, -3, -11]
        n += mosaic[..., None]*[81, -12, -38]
        day[y0:y1, x0:x1] = np.where(m[..., None], (188, 135, 73) if name not in ('apse', 'altar') else (224, 214, 179), d)
        night[y0:y1, x0:x1] = np.where(m[..., None], [18, 12, 9], n)
    return [np.clip(i, 0, 255)/255 for i in (day, night)]


def uv_glass(kind, s, t):
    x, y, r, h = GLASS[kind]
    return ((x+1+s*(r-x-2))/GW, (y+1+t*(h-y-2))/GH)


def tile(name, u, v):
    if name == 'stone':
        return (u/1.95, (516+v*54)/H)
    if name == 'wedge':
        return (u/BOND, (584+v*48)/H)
    if name == 'tin':
        return (u/1.44, (644+v*56)/H)
    if name == 'wood':
        return (u/2.1, (706+v*28)/H)
    return (0.5, 752/H)


def face(points, c=WHITE, uv=None, outward=None, batch=MASON, smooth=False):
    if uv is None:
        uv = [tile('', 0, 0)]*len(points)
    batch.poly(points, c, uv, outward, smooth=smooth)


def box(x0, x1, z0, z1, lo, hi, c, base=False):
    """Small solid details in plan coordinates."""
    for w in [Wall(x0, z0, -1, 0), Wall(x1, z1, 1, 0),
              Wall(x1, z0, 0, -1), Wall(x0, z1, 0, 1)]:
        w.panel(0, z1-z0 if w.nx else x1-x0, lo, hi, c=c, kind='')
    for y in ([lo, hi] if base else [hi]):
        face([(x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0)],
             c, outward=(0, 1 if y == hi else -1, 0))


def split(poly, level, above):
    part = []
    for a, b in zip(poly[-1:]+poly[:-1], poly):
        if (a[1] < level < b[1]) or (b[1] < level < a[1]):
            f = (level-a[1])/(b[1]-a[1])
            part.append(tuple(i+(j-i)*f for i, j in zip(a, b)))
        if (b[1] >= level if above else b[1] <= level):
            part.append(b)
    return part


class Wall:
    """Coordinates on a facade, positive horizontal to the viewer's right."""
    def __init__(self, x, z, nx, nz):
        self.x, self.z, self.nx, self.nz = x, z, nx, nz

    def p(self, u, y, d=0):
        return self.x+u*self.nz+d*self.nx, y, self.z-u*self.nx+d*self.nz

    def move(self, u=0, d=0):
        x, _, z = self.p(u, 0, d)
        return Wall(x, z, self.nx, self.nz)

    def sides(self, u, d, sign):
        x, _, z = self.p(u, 0, d)
        return Wall(x, z, sign*self.nz, -sign*self.nx)

    def surface(self, pts, c=WHITE, kind='brick', uv=None, normal=(0, 0, 1), batch=MASON, smooth=False):
        a, b, k = normal
        n = (self.nz*a+self.nx*k, b, -self.nx*a+self.nz*k)
        if kind == 'brick' and uv is None:
            # A tile spans sixty courses. Clip at course boundaries so the
            # mortar stays aligned across piers, jambs and the gable.
            low, high = min(p[1] for p in pts), max(p[1] for p in pts)
            start = math.floor((low-0.329999)/4.5)*4.5+0.33
            if high > start+4.50001:
                for above in (False, True):
                    sub = split(pts, start+4.5, above)
                    if len(sub) > 2:
                        self.surface(sub, c, normal=normal)
                return
            offset = self.x*self.nz - self.z*self.nx
            uv = [((p[0]+offset)/BOND, (16+8*(p[1]-start)/COURSE)/H) for p in pts]
        face([self.p(*p) for p in pts], c, uv, n, batch, smooth)

    def panel(self, l, r, lo, hi, d=0, c=WHITE, kind='brick'):
        if r-l < 0.0001 or hi-lo < 0.0001:
            return
        uv = None if kind == 'brick' else [tile(kind, u, v) for u, v in [(l, 0), (r, 0), (r, 1), (l, 1)]]
        self.surface([(l, lo, d), (r, lo, d), (r, hi, d), (l, hi, d)], c, kind, uv)

    def cap(self, l, r, back, front, y, c, up=1):
        self.surface([(l, y, back), (l, y, front), (r, y, front), (r, y, back)],
                     c, '', normal=(0, up, 0))

    def slab(self, l, r, back, front, lo, hi, c, kind='', underside=False):
        self.panel(l, r, lo, hi, front, c, kind)
        for s, u in ((-1, l), (1, r)):
            self.sides(u, 0, s).panel(*sorted((-s*back, -s*front)), lo, hi, 0, c, kind)
        self.cap(l, r, back, front, hi, c)
        if underside:
            self.cap(l, r, back, front, lo, c, -1)


def arc(radius, spring, rise, n=10):
    """Two-centre pointed arch or semicircle, left to right."""
    k = (rise*rise-radius*radius)/(2*radius)
    sweep = math.atan2(rise, k)
    result = []
    for i in range(n+1):
        a = sweep*(1-abs(i*2/n-1))
        x = (radius+k)*math.cos(a)-k
        result.append((x if i*2>=n else -x, spring+(radius+k)*math.sin(a)))
    return result


def ribbon(w, inner, outer, a, b, c=WHITE, radial=False):
    """Ring, bevel or arched reveal. Map soldier joints along the curve."""
    u = 0
    for (x, y), (X, Y), (r, h), (R2, H2) in zip(inner, inner[1:], outer, outer[1:]):
        t = u + 0.5*(math.hypot(x-X, y-Y)+math.hypot(r-R2, h-H2))
        uv = [tile('wedge', v, j) for v, j in ((u, 0), (t, 0), (t, 1), (u, 1))] if radial else None
        w.surface([(x, y, a), (X, Y, a), (R2, H2, b), (r, h, b)], c, '', uv,
                  (Y-y, x-X, abs(r-x)+abs(h-y)) if b>a else (y-Y, X-x, abs(r-x)+abs(h-y)),
                  smooth=inner is outer)
        u = t


def cover(w, curve, d, mapping, c=WHITE, lo=None):
    """Glazing follows the real opening silhouette, including the spring."""
    r = abs(curve[0][0])
    sill = curve[0][1] if lo is None else lo
    height = max(y for x, y in curve)-sill
    def pane(points):
        uv = [uv_glass(mapping, 0.5+x/(2*r), (y-sill)/height) for x, y in points]
        w.surface([(x, y, d) for x, y in points], c, '', uv, batch=LIGHT)
    if lo is not None:
        pane([(-r, sill), (r, sill), curve[-1], curve[0]])
    pane(curve)


def opening(w, width, low, high, sill, spring, r, rise, depth, n=10, wall=WHITE,
            trim=0.21, glazed=True):
    """Build a hole in the wall, the inner returns and a stepped brick hood."""
    curve = arc(r, spring, rise, n)
    for l, b in ((-width, -r), (r, width)):
        w.panel(l, b, low, high, c=wall)
    w.panel(-r, r, low, sill, c=wall)
    for a, b in zip(curve, curve[1:]):
        w.surface([a, b, (b[0], high), (a[0], high)], wall)
    ribbon(w, curve, curve, -depth, 0, DEPTH)
    for sign in (-1, 1):
        w.sides(sign*r, 0, -sign).panel(*sorted((-sign*depth, 0)), sill, spring, c=SHADE)
    if glazed:
        w.cap(-r, r, -depth, 0, sill, STONE)
    outer = arc(r+trim, spring, rise+trim, n)
    lip = arc(r+trim+0.047, spring, rise+trim+0.047, n)
    ribbon(w, curve, outer, 0, 0.045, WHITE, True)
    ribbon(w, outer, lip, 0.045, 0.097, SHADE, True)
    ribbon(w, lip, lip, 0.097, -0.005, DEPTH, True)
    for s in (-1, 1):
        w.panel(*sorted([s*(r+trim-0.03), s*(r+trim+0.055)]), spring-0.071, spring+0.015, 0.101, 0x93543e, '')
    return curve


def framed(w, r, sill, spring, rise, depth, kind='bay'):
    """Oak frame follows the reveal. Paired lancets sit under a semicircle."""
    broad = kind == 'bay'
    width = min(0.09, r*0.12)
    c = FRAME_OAK if kind not in ('apse', 'altar') else 0xc1ad8a
    n = 10 if r>0.5 else 8
    head = arc(r, spring, rise, n)
    inner = arc(r-width, spring, rise-width, n)
    ribbon(w, inner, head, -depth+0.045, -depth+0.025, c)
    for sign in (-1, 1):
        u = sign*(r-width*0.5)
        w.panel(u-width*0.5, u+width*0.5, sill, spring, -depth+0.036, c, 'wood')
    w.panel(-r, r, sill, sill+width, -depth+0.036, c, 'wood')
    if broad:
        cover(w, head, -depth, 'cusps')
        mid = 0.5*(spring+sill)
        uv = [uv_glass('bay', u, v) for u, v in [(0, 0), (1, 0), (1, 1), (0, 1)]]
        for left, right in ((-r, 0), (0, r)):
            for bottom, top in ((sill, mid), (mid, spring)):
                w.surface([(left, bottom, -depth), (right, bottom, -depth),
                           (right, top, -depth), (left, top, -depth)], WHITE, '', uv, batch=LIGHT)
        w.slab(-0.042, 0.042, -depth, -depth+0.086, sill, spring+0.012, c, 'wood')
        for y, half in ((spring, 0.053), ((sill+spring)/2, 0.025)):
            w.slab(-r, r, -depth, -depth+0.071, y-half, y+half, c, 'wood', True)
        for sign in (-1, 1):
            centre = w.move(u=sign*r*0.5)
            ribbon(centre, arc(r*0.5-0.082, spring, r*0.78-0.068, 8),
                   arc(r*0.5, spring, r*0.78, 8), -depth+0.065, -depth+0.034, c)
    else:
        cover(w, head, -depth, kind, lo=sill)
    if kind not in ('apse', 'altar'):
        w.slab(-r-0.03, r+0.03, -0.04, 0.064, sill-0.089, sill, 0xa26651, 'wedge', True)


def window(w, width, low, high, sill, spring, r=0.81, rise=None, kind='bay', depth=0.17):
    rise = rise or r
    opening(w, width, low, high, sill, spring, r, rise, depth, 10 if r>0.50 else 8,
            trim=0.20 if r>0.50 else 0.115)
    framed(w, r, sill, spring, rise, depth, kind)


def panel_door(w, r, base, height, d, cols, rows, wood):
    """Raised and fielded timber panels, meeting stile and two brass pulls."""
    w.panel(-r, r, base, base+height, d, wood, 'wood')
    for i in range(cols):
        for j in range(rows):
            a, b = -r+2*r*i/cols, -r+2*r*(i+1)/cols
            y0, y1 = base+j*height/rows, base+(j+1)*height/rows
            l, h = a+0.048, b-0.048
            bot, top = y0+0.048, y1-0.048
            w.panel(l, h, bot, top, d+0.009, 0x553124, '')
            off = 0.025
            inner = [(l+off, bot+off), (h-off, bot+off), (h-off, top-off), (l+off, top-off)]
            outer = [(l, bot), (h, bot), (h, top), (l, top)]
            for k, tint in enumerate((0xc88a57, 0x814322, 0x5a311e, 0xb47546)):
                w.surface([(*outer[k-1], d+0.011), (*outer[k], d+0.011),
                           (*inner[k], d+0.028), (*inner[k-1], d+0.028)], tint, '')
            w.panel(l+off, h-off, bot+off, top-off, d+0.028, wood, 'wood')
    w.slab(-0.013, 0.013, d, d+0.034, base, base+height, FRAME_OAK)
    for s in (-1, 1):
        a = s*0.063
        w.slab(a-0.019, a+0.019, d, d+0.080, base+0.905, base+1.11, GOLD, underside=True)
        w.slab(a-0.026, a+0.026, d+0.076, d+0.103, base+0.88, base+1.14, 0xe0b262, underside=True)


def portal(w, width, base, top, main):
    r, length, rise = (0.899, 2.68, 1.114) if main else (0.774, 2.22, 0.88)
    depth = 0.165 if main else 0.205
    spring = base+length
    head = opening(w, width, LOW, top, base, spring, r, rise, depth, 16, trim=0.265 if main else 0.193)
    cover(w, head, -depth, 'fan')
    ribbon(w, arc(r-0.073, spring, rise-0.073, 16), head, -depth+0.061, -depth+0.021, FRAME_OAK)
    ribbon(w, arc(r-0.018, spring, rise-0.018, 16), head, -depth+0.087, -depth+0.021, 0x805236)
    for s in (-1, 1):
        u = s*(r-0.033)
        w.slab(u-0.035, u+0.035, -depth, -depth+0.076, base, spring, FRAME_OAK, 'wood')
    w.slab(-r, r, -depth, -depth+0.085, spring-0.046, spring+0.052, FRAME_OAK, 'wood', True)
    panel_door(w, r-0.066, base, length-0.04, -depth+0.012, 4, 7 if main else 2, OAK if main else 0xaf7444)


def steps(w, width, top, run=0.22, landing=0.111):
    for i in range(3):
        high = top-i*0.144
        c = STEP if i%2 == 0 else STONE
        end = landing+i*run
        w.slab(-width, width, -0.22, end, high-0.155 if i<2 else LOW, high, c, 'stone')
        w.slab(-width-0.008, width+0.008, end-0.017, end+0.015, high-0.036, high, 0x706965)


def plinth(w, l, r, top, front=0.076, vents=()):
    """Footing course and two small foundation vents per typical bay."""
    w.slab(l, r, -0.027, front, LOW, top-0.231, STONE, 'stone')
    w.slab(l, r, -0.02, front-0.019, top-0.234, top, 0xc4bbac, 'stone')
    for u in vents:
        pts = [(u+0.089*math.cos(i*math.pi/4), top-0.123+0.089*math.sin(i*math.pi/4), front-0.014)
               for i in range(8)]
        w.surface(pts, 0x342e29, '')


def pier(w, top, foot, slim=False):
    """A shallow battered buttress with a pitched brick coping."""
    h = 0.175 if slim else 0.197
    middle = foot+(top-foot)*0.613
    w.slab(-h-0.023, h+0.023, -0.03, 0.35, LOW, foot, STONE, 'stone')
    w.slab(-h, h, -0.02, 0.312, foot, middle, WHITE, 'brick')
    w.slab(-h, h, -0.02, 0.206, middle, top, WHITE, 'brick')
    for base, d in ((middle, 0.327), (top, 0.218)):
        w.surface([(-h-0.012, base-0.055, d), (h+0.012, base-0.055, d),
                   (h+0.012, base+0.074, 0.015), (-h-0.012, base+0.074, 0.015)],
                  0xbd785d, '', normal=(0, 1, 0))
        for sign in (-1, 1):
            u = sign*(h+0.012)
            w.surface([(u, base-0.082, d), (u, base+0.074, 0.015), (u, base-0.082, 0.015)],
                      0x9e5843, '', normal=(sign, 0, 0))


def trimline(w, l, r, y, projection=0.092):
    w.slab(l, r, 0.001, projection*0.6, y-0.073, y+0.065, 0xd9b5a1, 'wedge', True)
    w.slab(l, r, -0.01, projection, y+0.054, y+0.109, 0xae664c, '', True)


def cross(x, z, y, nx, nz, scale=1):
    """Trefoil finials on the small gables, slender ironwork on the spire."""
    w = Wall(x, z, nx, nz)
    stem = 0.057*scale**0.55
    c = 0x493b32 if scale == 1 else 0x393538
    w.slab(-stem, stem, -stem, stem, y-0.045, y+0.635*scale, c, underside=True)
    level = y+0.436*scale
    w.slab(-0.237*scale, 0.237*scale, -stem*0.94, stem*0.94, level-stem, level+stem, c, underside=True)
    for u, v in [(-0.245, 0.436), (0.245, 0.436), (0, 0.664)]:
        for signed in (1, -1):
            r = 0.072*scale**0.7
            pts = [(u*scale+r*math.cos(i*math.pi/4), y+v*scale+r*math.sin(i*math.pi/4), signed*(stem+0.011))
                   for i in range(8)]
            w.surface(pts, c, '', normal=(0, 0, signed))
    if scale>1:
        for s in (-1, 1):
            for t in (-1, 1):
                pts = [(s*u*scale, level+t*v*scale, 0.01) for u, v in
                       ((0.045, 0.035), (0.128, 0.036), (0.045, 0.131), (0.045, 0.093), (0.091, 0.049))]
                for sign in (-1, 1):
                    w.surface(pts, c, '', normal=(0, 0, sign))


def metal(w, half, back, front, low, high, rib=0.48):
    """Gabled sheet-metal roof. Ridge runs along the wall normal."""
    for sign in (-1, 1):
        edge = half*sign
        upper = [(edge, low, back), (edge, low, front), (0, high, front), (0, high, back)]
        lower = [(u, h-0.074, d) for u, h, d in upper]
        tint = [tile('tin', d, v) for d, v in [(back, 0), (front, 0), (front, 1), (back, 1)]]
        w.surface(upper, SLATE, '', tint, normal=(0, 1, 0))
        w.surface(lower, EDGE, '', normal=(0, -1, 0))
        for i, k, n in ((0, 1, (sign, 0, 0)), (1, 2, (0, 0, 1)), (3, 0, (0, 0, -1))):
            w.surface([upper[i], lower[i], lower[k], upper[k]], SEAM, '', normal=n)
        count = max(1, round((front-back)/rib))
        for i in range(count+1):
            d = back+i*(front-back)/count
            for s in (-1, 1):
                pts = [(edge, low, d+0.023*s), (edge, low+0.052, d), (0, high+0.052, d), (0, high, d+0.023*s)]
                w.surface(pts, SEAM if s<0 else 0x807971, '', normal=(0, 1, 0))
    for s in (-1, 1):
        u0, u1 = 0.059*s, 0
        w.surface([(u0, high+0.012, back), (u0, high+0.012, front), (u1, high+0.109, front), (u1, high+0.109, back)],
                  0x716960, '', normal=(0, 1, 0))


def bar(w, a, b, width, d, c):
    """A raised front strip, used for glazing bars and gable flashings."""
    dx, dy = b[0]-a[0], b[1]-a[1]
    q = width*0.5/math.hypot(dx, dy)
    k, h = dy*q, -dx*q
    w.surface([(a[0]-k, a[1]-h, d), (a[0]+k, a[1]+h, d),
               (b[0]+k, b[1]+h, d), (b[0]-k, b[1]-h, d)], c, '')


def dormer(w, base, half=0.98, rise=1.14, lantern=False):
    """The nave has triangular roof lights. The spire has four gabled dormers."""
    shoulder = base + (0.84 if lantern else 0.111)
    top = shoulder+rise
    depth = 0.97 if lantern else 2.17
    for s in (-1, 1):
        u = s*half
        w.surface([(u, base, 0), (u, shoulder, 0), (u, shoulder, -depth), (u, base, -depth)],
                  EDGE, '', normal=(s, 0, 0))
    metal(w, half+0.098, -depth, 0.109, shoulder, top, 0.41)
    w.surface([(-half, shoulder, 0), (half, shoulder, 0), (0, top, 0)], FRAME_OAK, '')
    w.slab(-half-0.04, half+0.04, -0.12, 0.061, base-0.083, base+0.061, SEAM, underside=True)
    if lantern:
        w.panel(-half, half, base, shoulder, c=EDGE, kind='')
        pts = [(-half*0.63, base+0.096, 0.008), (half*0.63, base+0.096, 0.008),
               (half*0.63, shoulder-0.052, 0.008), (-half*0.63, shoulder-0.052, 0.008)]
        uv = [uv_glass('lantern', x, y) for x, y in [(0, 0), (1, 0), (1, 1), (0, 1)]]
        w.surface(pts, WHITE, '', uv, batch=LIGHT)
        w.slab(-half*0.79, half*0.79, -0.02, 0.053, shoulder-0.061, shoulder+0.02, SEAM)
    else:
        w.panel(-half, half, base, shoulder, c=SEAM, kind='')
        coords = [(-half*0.784, shoulder), (half*0.784, shoulder), (0, top-0.18)]
        uv = [uv_glass('small', s, t) for s, t in [(0, 0), (1, 0), (0.5, 1)]]
        w.surface([(x, z, 0.008) for x, z in coords], WHITE, '', uv, batch=LIGHT)
        w.slab(-0.042, 0.042, 0.01, 0.05, shoulder, top-0.185, FRAME_OAK)
        for s in (-1, 1):
            bar(w, (s*half*0.784, shoulder), (0, top-0.18), 0.066, 0.023, EDGE)
            bar(w, (s*half*0.329, shoulder), (s*half*0.329, shoulder+rise*0.44), 0.033, 0.022, EDGE)
    for s in (-1, 1):
        bar(w, (s*(half+0.083), shoulder-0.028), (0, top-0.01), 0.10, 0.115, SEAM)


def porch(side):
    """Recessed pointed portal set within a much larger arched recess."""
    w = Wall(PORCH, side*7.54, 0, side)
    foot = -0.072 if side<0 else -0.143
    span, spring, crown = 1.667, 3.024, 6.067
    # Small lancets set into each return.
    for s in (-1, 1):
        ret = w.sides(span*s, -0.715, s)
        window(ret, 0.715, LOW, 4.79, 1.70, 2.20, 0.276, 0.31, 'small', 0.107)
        trimline(ret, -0.715, 0.715, 4.581)
        plinth(ret, -0.716, 0.716, foot+0.027)
    inner = w.move(d=-0.36)
    portal(inner, 1.455, foot, 4.99, False)
    steps(inner, 0.973, foot, 0.232)
    for s in (-1, 1):
        u = s*1.495
        w.slab(u-0.17, u+0.17, -0.39, 0.011, LOW, spring, WHITE, 'brick')
        w.slab(u-0.184, u+0.184, -0.4, 0.044, LOW, foot, STONE, 'stone')
        inner.slab(*sorted([s*0.864, s*1.358]), -0.01, 0.381, LOW, foot-0.061, STONE, 'stone')
    # Spring the arch high above the smaller fanlight.
    a = arc(1.327, spring, 1.599, 16)
    for p, q in zip(a, a[1:]):
        w.surface([p, q, (q[0], 4.94), (p[0], 4.94)])
    w.panel(-span, -1.327, spring, 4.94)
    w.panel(1.327, span, spring, 4.94)
    ribbon(w, a, a, -0.36, 0.001, DEPTH, True)
    b = arc(1.459, spring, 1.721, 16)
    ribbon(w, a, b, 0, 0.045, SHADE, True)
    ribbon(w, b, arc(1.555, spring, 1.819, 16), 0.045, 0, WHITE, True)
    w.surface([(-span, 4.94), (span, 4.94), (0, crown)])
    metal(w, span+0.116, -1.456, 0.119, 4.77, crown, 0.421)
    # The second gable, behind the cross, intersects the main roof.
    gable = w.move(d=-1.346)
    gable.surface([(-span, 4.914), (span, 4.914), (0, 6.464)])
    metal(gable, span+0.131, -2.401, 0.101, 4.994, 6.490, 0.494)
    for s in (-1, 1):
        bar(gable, (s*span, 4.916), (0, 6.31), 0.102, 0.015, 0x9b5343)
    cross(PORCH, side*7.50, crown+0.061, 0, side)
    for s in (-1, 1):
        bar(w, (s*span, 4.69), (0, crown-0.185), 0.078, 0.031, 0xb77556)


def nave():
    pitch = 2*L/7
    for side in (-1, 1):
        wall = Wall(0, side*R, 0, side)
        # Two bays from the entrance, a projecting porch, then four bays.
        # The plinth steps at the piers, while the roof stays level.
        bases = [1.078, 0.901, 0.748, 0.305, -0.207, -0.922, -1.31]
        for i, base in enumerate(bases):
            w = wall.move(side*(i-3)*pitch)
            half = pitch*0.5
            if i == 4:
                w.panel(-half, half, LOW, EAVES)
                porch(side)
                continue
            window(w, half, LOW, EAVES, 1.51, 3.486)
            plinth(w, -half, half, base, vents=(-0.474, 0.474))
        for i in range(8):
            x = (i-3.5)*pitch
            end = i in (0, 7)
            w = wall.move(side*(x*0.986 if end else x))
            pier(w, 4.83 if i==7 else 4.70, bases[max(0, i-1)], not end)
        trimline(wall, -L, L, 4.777, 0.129)
        wall.slab(-L-0.055, L+0.055, 0.087, 0.223, 4.945, 5.063, EDGE, underside=True)
        for x in (-5.351, 9.05):
            dormer(wall.move(side*x, -1.018), 5.721)
        # Rainwater pipes flank the end piers.
        for x in (-L+0.47, L-0.47):
            w = wall.move(side*x)
            w.slab(-0.041, 0.041, 0.041, 0.135, bases[0 if x<0 else -1], 5.027, SEAM)
    metal(Wall(0, 0, 1, 0), R+0.22, -L-0.122, L+0.116, 5.09, RIDGE)
    for sign in (-1, 1):
        w = Wall(sign*L, 0, sign, 0)
        w.surface([(-R, EAVES), (R, EAVES), (0, RIDGE-0.002)])
        if sign>0:
            for s in (-1, 1):
                f = w.move(s*(HALF+R)*0.5)
                span = (R-HALF)*0.5
                window(f, span, LOW, EAVES, -0.672, 1.336, 0.793)
                plinth(f, -span, span, -1.36, vents=(-0.461, 0.461))
                trimline(f, -span, span, 2.679)
                for u in (s*(R-0.124), s*(HALF+0.171)):
                    q = w.move(u)
                    q.slab(-0.175, 0.175, -0.046, 0.217, LOW, -1.36, STONE, 'stone')
                    tip = 5.464 if abs(u)>4 else 7.589
                    q.slab(-0.16, 0.16, -0.015, 0.196, -1.36, tip, WHITE, 'brick')
                    q.slab(-0.203, 0.203, -0.08, 0.216, tip-0.016, tip+0.072, 0x9b5343)
                    for j in (-1, 1):
                        q.surface([(j*0.215, tip+0.07, -0.119), (j*0.215, tip+0.07, 0.237),
                                   (0, tip+0.21, 0.237), (0, tip+0.21, -0.119)],
                                  0xb66d51, '', normal=(0, 1, 0))
                    q.surface([(-0.215, tip+0.07, 0.237), (0.215, tip+0.07, 0.237),
                               (0, tip+0.21, 0.237)], 0x8e4838, '')
                    trimline(q, -0.177, 0.177, 1.411, 0.234)
        else:
            # The two low rear doors have shallow segmental brick lintels.
            for s in (-1, 1):
                a, b = 3.10, R
                f, span = w.move(s*(a+b)*0.5), (b-a)*0.5
                f.panel(-span, span, LOW, EAVES)
                foot = 1.254 if s<0 else 1.172
                plinth(f, -span, span, foot-0.043)
                f.slab(-0.492, 0.492, -0.018, 0.059, foot, foot+1.954, FRAME_OAK)
                panel_door(f, 0.398, foot, 1.84, 0.062, 2, 2, OAK)
                steps(f, 0.625, foot, 0.207)
                curve = [(i*0.061, foot+2.22-0.61*(i*0.061)**2) for i in range(-10, 11)]
                ribbon(f, curve, [(u*1.19, y+0.15) for u, y in curve], 0.002, 0.089, WHITE, True)
                pier(w.move(s*(R-0.156)), 4.693, foot, True)


def apse():
    points = [(-L, -3.10), (-15.05, -1.25), (-15.05, 1.25), (-L, 3.10)]
    apex = (-L, 9.15, 0)
    for (x, z), (a, b) in zip(points, points[1:]):
        length = math.hypot(x-a, z-b)
        w = Wall((x+a)*0.5, (z+b)*0.5, (z-b)/length, (a-x)/length)
        half = length*0.5
        window(w, half, LOW, 7.244, 2.058, 5.94, 0.603, 0.824, 'altar' if a==x else 'apse', 0.143)
        plinth(w, -half, half, 1.174)
        trimline(w, -half, half, 6.991)
        w.slab(-half, half, -0.03, 0.159, 7.178, 7.289, SEAM, underside=True)
        p0, p1 = w.p(-half-0.076, 7.27, 0.156), w.p(half+0.076, 7.27, 0.156)
        face([p0, p1, apex], SLATE, [tile('tin', u, v) for u, v in [(-half, 0), (half, 0), (0, 1)]], (0, 1, 0))
        for i in range(7):
            u = -half+i*length/6
            face([w.p(u-0.043, 7.268, 0.152), w.p(u+0.012, 7.307, 0.152),
                  (apex[0], apex[1]+0.021, 0)], SEAM, outward=(0, 1, 0))
            face([w.p(u+0.047, 7.268, 0.152), w.p(u+0.012, 7.307, 0.152),
                  (apex[0], apex[1]+0.021, 0)], 0x888078, outward=(0, 1, 0))
    for s in (-1, 1):
        for x, z, y in ((-15.05, 1.25, 7.133), (-12.54, 3.067, 7.066)):
            w = Wall(x, z*s, -0.838, 0.546*s)
            w.slab(-0.141, 0.141, -0.061, 0.117, LOW, y, WHITE, 'brick')
            trimline(w, -0.167, 0.167, 3.323, 0.171)
        box(-15.212, -15.126, s*1.25-0.049, s*1.25+0.049, 1.16, 7.21, SEAM)
    cross(-L, 0, 9.189, -1, 0)


def rose(w, lo, hi):
    """A circular opening with a recessed rosette and projecting hood."""
    cy, n = (lo+hi)*0.5, 40

    def circle(r):
        return [(r*math.sin(i*math.tau/n), cy+r*math.cos(i*math.tau/n)) for i in range(n+1)]
    ring = circle(1.18)
    rect = []
    for u, y in ring:
        scale = min(HALF/(abs(u)+1e-10), (hi-lo)*0.5/(abs(y-cy)+1e-10))
        rect.append((u*scale, cy+(y-cy)*scale))
    for i, (a, b) in enumerate(zip(rect, rect[1:])):
        outer = [a]
        if (abs(a[0]-b[0])>1e-5 and abs(a[1]-b[1])>1e-5):
            outer.append((math.copysign(HALF, a[0]), hi if a[1]>cy else lo))
        w.surface([ring[i], ring[i+1], b, *reversed(outer)])
    ribbon(w, ring, ring, -0.174, 0, DEPTH)
    ribbon(w, circle(1.085), ring, -0.131, -0.092, FRAME_OAK)
    ribbon(w, ring, circle(1.33), 0, 0.031, WHITE, True)
    hood = [arc(r, cy, r, 20) for r in (1.33, 1.53, 1.585)]
    ribbon(w, hood[0], hood[1], 0.031, 0.072, WHITE, True)
    ribbon(w, hood[1], hood[2], 0.072, 0.133, SHADE, True)
    ribbon(w, hood[2], hood[2], 0.133, -0.013, DEPTH, True)
    uv = [uv_glass('rose', 0.5+x/2.36, 0.5+(y-cy)/2.36) for x, y in ring[:-1]]
    w.surface([(x, y, -0.174) for x, y in ring[:-1]], WHITE, '', uv, batch=LIGHT)
    for j in range(12):
        t = math.tau*j/12
        def pt(r, a):
            return (r*math.sin(t+a), cy+r*math.cos(t+a))
        bar(w, pt(0.205, math.pi/12), pt(0.783, math.pi/12), 0.034, -0.13, 0x9a6c45)
        bar(w, pt(0.916, 0), pt(1.09, 0), 0.031, -0.13, 0x9a6c45)
    ribbon(w, circle(0.188), circle(0.221), -0.13, -0.13, FRAME_OAK)


def belfry(w):
    """Two sound openings per face, inset and fitted with pitched slats."""
    for s in (-1, 1):
        # Offset the pair together, then complete the wall beside it.
        h = 0.618
        v = w.move(s*0.623)
        # A wider return on each outside edge leaves a narrow central pier.
        opening(v, 0.623, 6.847, 11.29, 7.097, 9.52, 0.481, 0.829, 0.27, 10, trim=0.144)
        w.panel(*sorted((s*1.246, s*2.487)), 6.847, 11.29)
        p = arc(0.481, 9.52, 0.829, 10)
        v.panel(-0.481, 0.481, 7.097, 9.52, -0.26, 0x211b1b, '')
        v.surface([(u, y, -0.26) for u, y in p], 0x211b1b, '')
        for i in range(21):
            y = 7.11+0.151*i
            d = max(0, y+0.097-9.52)
            width = math.sqrt(max(0, 0.95**2-d*d))-0.475
            if width<0.045:
                continue
            v.surface([(-width, y, -0.067), (width, y, -0.067), (width, y+0.107, -0.147),
                       (-width, y+0.107, -0.147)], 0x4d4440, '')
        v.slab(-h+0.071, h-0.071, -0.084, 0.047, 7.043, 7.102, 0x775349, underside=True)
    w.panel(-2.487, 2.487, 11.29, 12.79)
    trimline(w, -2.554, 2.554, 11.298, 0.134)
    # The corbel arcade has eight narrow recesses and projecting capitals.
    for i in range(9):
        u = (i-4)*0.586
        w.slab(u-0.084, u+0.084, -0.02, 0.096, 11.443, 12.183, 0x80685a, 'brick')
        w.panel(u-0.135, u+0.135, 11.939, 12.121, 0.141, 0xb39c88, 'brick')
        w.panel(u-0.159, u+0.159, 12.119, 12.234, 0.176, 0x746359, '')
        w.cap(u-0.159, u+0.159, -0.01, 0.176, 12.119, 0x5c453c, -1)
    trimline(w, -2.568, 2.568, 12.396, 0.151)
    w.slab(-2.668, 2.668, -0.074, 0.181, 12.594, 12.738, 0x643d31, 'wedge', True)
    w.slab(-2.751, 2.751, -0.119, 0.264, 12.743, 12.895, EDGE, underside=True)


def tower():
    # Full-height walls enclose the map's separate low tower footprint.
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        w = Wall(TX+HALF*nx, HALF*nz, nx, nz)
        foot = -1.901
        if nx==1:
            portal(w, HALF, foot, 2.728, True)
            steps(w, 1.521, foot, 0.191, 0.037)
            rose(w, 2.728, 6.847)
        elif nz:
            w.panel(-HALF, HALF, LOW, 2.728)
            plinth(w, -HALF, HALF, foot)
            window(w, HALF, 2.728, 6.847, 3.493, 4.942, 0.392, 0.459, 'small', 0.118)
        else:
            # Gable conceals the lower return behind the belfry.
            w.panel(-HALF, HALF, 4.898, 6.847)
        if nx==1:
            for s in (-1, 1):
                plinth(w, *sorted((s*1.531, s*HALF)), foot)
        for s in (-1, 1):
            u = s*(HALF-0.351)
            w.slab(u-0.307, u+0.307, -0.022, 0.142, LOW, foot, STEP, 'stone')
            w.slab(u-0.261, u+0.261, -0.024, 0.117, foot, 2.757, WHITE, 'brick')
            w.slab(u-0.261, u+0.261, -0.029, 0.079, 2.757, 6.934, WHITE, 'brick')
            trimline(w, u-0.28, u+0.28, 2.759, 0.157)
            w.slab(u-0.288, u+0.288, -0.021, 0.127, 6.904, 6.992, 0x99604c)
        trimline(w, -HALF, HALF, 2.679)
        w.slab(-HALF, HALF, -0.145, 0.083, 6.847, 6.971, 0x874832, 'wedge', True)
        belfry(w.move(d=2.487-HALF))


def spire():
    """Four square skirts intersect an octagon, with folded corner seams."""
    base, knee, top = 12.881, 14.855, 21.259
    d, v = 1.431, 1.431*(math.sqrt(2)-1)
    apex = (TX, top+0.041, 0)
    octagon = [(TX+x, knee, z) for x, z in [(d, -v), (d, v), (v, d), (-v, d), (-d, v), (-d, -v), (-v, -d), (v, -d)]]
    for p, q in zip(octagon, octagon[1:]+octagon[:1]):
        face([p, q, apex], SLATE, [tile('tin', u, h) for u, h in ((-0.60, 0), (0.60, 0), (0, 1))],
             (p[0]+q[0]-2*TX, 0.3, p[2]+q[2]))
        x, _, z = p
        for sign in (-1, 1):
            face([(x+(x-TX)*0.031, knee, z*1.031), (x-sign*z*0.041, knee, z+sign*(x-TX)*0.041),
                  apex], SEAM, outward=(x-TX, 0.15, z))
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        w = Wall(TX, 0, nx, nz)
        a = 2.82
        w.surface([(-a, base, a), (a, base, a), (v, knee, d), (-v, knee, d)], SLATE, '',
                  [tile('tin', u, j) for u, j in [(-a, 0), (a, 0), (v, 1), (-v, 1)]], normal=(0, 1, 0))
        w.surface([(a, base, a), (v, knee, d), (d, knee, v)], SEAM, '', normal=(0, 1, 0))
        dormer(w.move(d=2.125), 13.86, 0.489, 0.56, True)
    box(TX-0.156, TX+0.156, -0.156, 0.156, 21.17, 21.366, EDGE, True)
    cross(TX, 0, 21.29, 1, 0, 2.20)


def garden():
    """Low evergreen planting along the brick wall, with a break at each door.

    Beds and shrubs are estimated from the 2015 and 2024 views. The east
    drive, side porches and the rear doors stay clear. Sample the actual
    slope offline, once for the whole yard. No new material or animation.
    """
    import json
    import subprocess

    beds = []
    for side in (-1, 1):
        edge = 7.51 if side < 0 else 8.42
        for a, b in ((-12.36, 1.56), (5.63, 12.23)):
            beds.append((a, b, side*6.17, side*edge))
        beds.append((12.58, 15.64, side*2.88, side*6.18))
        beds.append((-18.96, -15.11, side*1.02, side*3.51))
        beds.append((-18.96, -13.68, side*5.96, side*7.86))
    points, cells = {}, []

    def point(x, z):
        return points.setdefault((x, z), len(points))

    rng = np.random.default_rng(1892)
    shrubs = []
    for l, r, start, end in beds:
        w, d = r-l, abs(end-start)
        nx, nz = math.ceil(w/.72), math.ceil(d/.75)
        for i in range(nx):
            for j in range(nz):
                cells.append([point(l+w*u/nx, start+(end-start)*v/nz)
                              for u,v in ((i,j), (i+1,j), (i+1,j+1), (i,j+1))])
        count = int(w/.84)
        for i in range(count):
            if l == 5.63 and i%4 == 1:
                continue
            x = l+w*(i+.5)/count
            z = end+math.copysign(rng.uniform(.39, .61), start-end)
            shrubs.append((point(x, z), x, z, min(.52, w/count*.59),
                           rng.uniform(.31, .59) if w>6 else rng.uniform(.48, .75)))

    origin = json.loads(Path('public/chunks/manifest.json').read_text())['origin']
    ox = (126.9674763-origin['lon'])*origin['kx']
    oz = (origin['lat']-37.5591572)*origin['kz']
    c, s = math.cos(YAW), math.sin(YAW)
    samples = [[ox, oz]] + [[ox+x*c+z*s, oz+z*c-x*s] for x,z in points]
    heights = json.loads(subprocess.check_output(
        ['node', 'scripts/palaces/sample-dem.mjs'], input=json.dumps(samples).encode()))
    levels = [h-heights[0] for h in heights[1:]]
    deck = [(x, levels[i]+.062, z) for (x,z), i in points.items()]
    edge = {}
    for cell in cells:
        p = [deck[i] for i in cell]
        uv = [(x/2.8, (780+34*(z % 1.0))/H) for x,y,z in p]
        face(p, 0xaca469, uv, (0,1,0))
        for a,b in zip(cell, cell[1:]+cell[:1]):
            if (b,a) in edge:
                del edge[b,a]
            else:
                edge[a,b] = True
    for a,b in edge:
        u,v = deck[a],deck[b]
        lower = [(x,y-.19,z) for x,y,z in (v,u)]
        dz,dx = v[2]-u[2], v[0]-u[0]
        turn = math.copysign(1, u[2])
        face([u,v,*lower], 0x878271, outward=(turn*dz,0,-turn*dx))

    # Irregular, clipped crowns. The lower half is shaded by the leaves above.
    for i,x,z,r,h in shrubs:
        phase = rng.random()*math.tau
        rings = []
        for dy,scale in ((-.10, .72), (.5*h, 1), (.88*h, .69)):
            ring = []
            for j in range(7):
                t = phase+j*math.tau/7
                size = scale*r*rng.uniform(.9,1.1)
                ring.append((x+size*math.cos(t), levels[i]+dy+rng.uniform(-.037,.037),
                             z+.83*size*math.sin(t)))
            rings.append(ring)
        shade = int(rng.choice((0x87924d,0x909655,0x788747,0x7d8848,0x999a61)))
        for j in range(7):
            k = (j+1)%7
            normal = math.cos(phase+(j+.5)*math.tau/7),.32,math.sin(phase+(j+.5)*math.tau/7)
            for n,tint in enumerate((0x586231,shade)):
                a,b = rings[n:n+2]
                face([a[j],a[k],b[k],b[j]], tint, [(0,829/H),(.46,829/H),(.46,886/H),(0,886/H)], normal)
            face([rings[2][j],rings[2][k],(x,levels[i]+h+.036,z)], shade,
                 [(0,830/H),(.44,830/H),(.22,885/H)], (0,1,0))


def run(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    out.mkdir(parents=True, exist_ok=True)
    gp.BUILD = str(out)
    def paint(label, rgb):
        rgba = np.dstack((rgb, np.ones(rgb.shape[:2])))
        return gp.save_png(label, rgba.astype(np.float32))
    day, night = panes()
    def half(tex):
        return tex.reshape(GH//2, 2, GW//2, 2, 3).mean(axis=(1, 3))
    wall = gp.material('Yakhyeon brick and tin', paint('Kiln', surfaces()), 0.79)
    glass = gp.material('Yakhyeon lights', paint('Leaded glass', half(day)), 0.34)
    net = glass.node_tree
    light = net.nodes.new('ShaderNodeTexImage')
    light.image = paint('Window light', half(night))
    bsdf = net.nodes['Principled BSDF']
    net.links.new(light.outputs['Color'], bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value=1.0
    for fn in (nave, apse, tower, spire, garden):
        fn()
    print('Yakhyeon triangles before weld', sum(len(f)-2 for f in MASON.f + LIGHT.f))
    # Keep repeating coordinates in [0, 1] for sixteen-bit meshopt UVs.
    # Only the wrap axis needs a transform.
    MASON.uv = [((u+16)/32, v) for u, v in MASON.uv]
    assert all(0<=u<=1 and 0<=v<=1 for u, v in MASON.uv)
    tree = wall.node_tree
    mapping = tree.nodes.new('ShaderNodeMapping')
    coord = tree.nodes.new('ShaderNodeTexCoord')
    tex = next(node for node in tree.nodes if node.type == 'TEX_IMAGE')
    mapping.inputs['Scale'].default_value = (32., 1., 1.)
    mapping.inputs['Location'].default_value = (-16., 0., 0.)
    tree.links.new(coord.outputs['UV'], mapping.inputs['Vector'])
    tree.links.new(mapping.outputs['Vector'], tex.inputs['Vector'])
    for label, batch, m in [('Yakhyeon', MASON, wall), ('Yakhyeon windows', LIGHT, glass)]:
        # Keep the plan orthogonal for meshopt. Both object transforms carry
        # the same map bearing, so the loader needs no extra rotation.
        gp.make_obj(label, batch, m).rotation_euler.z = YAW
    bpy.ops.export_scene.gltf(filepath=str(out/'raw.glb'), export_format='GLB',
        export_yup=True, export_apply=True, export_normals=True, export_texcoords=True,
        export_materials='EXPORT', export_image_format='JPEG', export_image_quality=75,
        export_jpeg_quality=75, export_vertex_color='ACTIVE', export_all_vertex_colors=False)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    run(Path(args[0] if args else 'build/yak').resolve())
