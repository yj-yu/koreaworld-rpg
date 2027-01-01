"""G-Tower, Songdo. Run node scripts/regional-landmarks/build-modern.mjs incheon-g-tower.

Metres, +X east-northeast, Blender -Y toward Central Park. The four
six-storey atria rotate around the tower, each behind a diagonal reveal.
The southeast undercroft and southwest sky terrace cut into the volume
itself. Storey datums, bay spacing, canopy, core and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-g-tower.glb'
A, B = 19.75, 19
BASE, LOBBY, GARDEN, ROOF, TOP = -.75, 20.5, 116.8, 141.4, 145.8
SW, SE, NE, NW = range(4)
PLAN = rect(0, 0, A*2, B*2)
SILVER, PEARL, SHADOW = 'acb5ba', 'd8d9d5', '35495d'


def clipped(box, diagonal):
    """Clip a planar rectangle to the positive side of one line."""
    out = []
    for start, end in zip(box[-1:]+box[:-1], box):
        a, b = diagonal(*start), diagonal(*end)
        if (a < 0) != (b < 0):
            out.append(tuple(x+(y-x)*a/(a-b) for x, y in zip(start, end)))
        if b >= 0:
            out.append(end)
    return [q for i, q in enumerate(out) if sum(abs(x-y) for x, y in zip(out[i-1], q)) > .004]


def mix(c0, c1, t):
    return bytes(round(a+(b-a)*t) for a, b in zip(bytes.fromhex(c0), bytes.fromhex(c1))).hex()


def offices(side, corner, low, high, levels, rng):
    """Clip the curtain wall, sun blades and vertical joints to the same fold."""
    bay = Bay(PLAN[side], PLAN[(side+1) % 4])
    w, rise = bay.width, high-low
    step, module = rise/levels, w/28
    left = side == corner
    cut = left or (side+1) % 4 == corner

    def outside(x, h):
        return (x if left else w-x) / w + (h-low)/rise - 1

    def panel(mat, c, z, top, depth=0, start=0, end=w, return_depth=None):
        pts = [(start, z), (end, z), (end, top), (start, top)]
        if cut:
            pts = clipped(pts, outside)
        if len(pts) >= 3:
            colors = c if isinstance(c, str) else [mix(*c, (h-z)/(top-z)) for x, h in pts]
            front = [bay.at(x, h, depth) for x, h in pts]
            mat.face(colors, front)
            if return_depth is not None:
                back = [bay.at(x, h, return_depth) for x, h in pts]
                for k, p in enumerate(front):
                    mat.face('788492', [back[k-1], back[k], p, front[k-1]])

    for i in range(levels):
        z, h = low+i*step, low+(i+1)*step
        sill = z+step*.53
        # Charcoal shadow gap over a bright anodised belt.
        panel(trim, PEARL, z, z+.14)
        panel(trim, ('cdd1cf', '94a2b1'), z+.14, sill-.15)
        panel(trim, '536578', sill-.15, sill)
        # Adjacent panels share a plane without overlapping. This keeps
        # the ribbon of transom lights stable for long views over the park.
        panel(lamps, '526c83', h-.43, h-.08)
        panel(trim, '304251', h-.08, h)
        for j in range(14):
            r = rng.random()
            u, v = 2*module*j, 2*module*(j+1)
            if r < .36:
                panel(glass, ('577993', '364c64'), sill, h-1.05, 0, u, v)
                panel(lamps, ('405971', '53697c'), h-1.05, h-.43, 0, u, v)
            else:
                tint = ('658599', '354f68') if r < .69 else ('577993', '233a54')
                panel(glass, tint, sill, h-.43, 0, u, v)
        # Blade runs stop short in staggered groups, exposing the spandrel.
        n = round(6+21*(.5+.5*sin(side*2.8+z*.115)))
        x = .35 if side % 2 == 0 else w-n*module-.35
        for offset in (step*.17, step*.34):
            t = z+offset
            panel(trim, '697888', t-.16, t+.02, .073, x, x+n*module)
            panel(trim, PEARL, t, t+.13, .27, x, x+n*module, return_depth=0)
    for j in range(29):
        x = (w-.08)*j/28
        panel(trim, '8697a7' if j % 7 else SILVER, low, high, .04, x, x+.08)
    if cut:
        # Two seams beside each diagonal, to stand off the curtain wall.
        for dz, width, color in [(0, .78, PEARL), (.78, .21, '556679')]:
            a, b = (0, w) if left else (w, 0)
            seam = [(a+(b-a)*v/rise, high-v+offset) for v, offset in
                    [(dz, dz), (rise, dz), (rise, dz+width), (dz+width, dz+width)]]
            if not left:
                seam.reverse()
            (trim if dz else lamps).face(color, [bay.at(u, h, .105) for u, h in seam])


def atrium(corner, low, high):
    """Two recessed triangular glass faces meet behind the projecting offices."""
    inner = rect(0, 0, 2*A-2.16, 2*B-2.16)
    for side in ((corner-1) % 4, corner):
        j = (side+1) % 4
        bay = Bay(inner[side], inner[j])
        w = bay.width
        left = side == corner
        base = [(*inner[side], low), (*inner[j], low)]
        tip = (*inner[corner], high)
        # Recess floor faces upward. Reveal faces downward.
        trim.face('8794a0', [(*PLAN[side], low), (*PLAN[j], low), *reversed(base)])
        i = j if left else side
        soffit = [(*PLAN[i], low), (*PLAN[corner], high), tip, (*inner[i], low)]
        trim.face(['bbc2c3', SILVER, '455663', '445566'], soffit if left else soffit[::-1])

        def inside(u, h):
            return (high-h)/(high-low) - (u if left else w-u)/w

        def pane(mat, color, a, b, lo, hi, depth):
            pts = clipped([(a, lo), (b, lo), (b, hi), (a, hi)], inside)
            if len(pts) >= 3:
                mat.face(color, [bay.at(x, z, depth) for x, z in pts])

        glass.face(['578ba3', '629ab3', '284b67'], base + [tip])
        for i in range(12):
            z = low+i*(high-low)/12
            pane(trim, '395469', 0, w, z, z+.126, .08)
            if i % 2 == 1:
                pane(lamps, '829da7', 0, w, z+.13, z+.65, .06)
                pane(trim, SILVER, 0, w, z+.65, z+.74, .09)
        for i in range(25):
            x = i*(w-.095)/24
            pane(trim, '97a7ab' if i % 4 == 0 else '375066', x, x+.095, low, high, .12)
            if i % 4 == 0:
                pane(trim, SHADOW, max(0, x-.08), x+.095, low, high, .09)
            if 0 < i < 24 and i % 3 == 0:
                pane(lamps, '7193a8', x-.24, x-.095, low, high, .05)


def canopy(corner, low, high):
    """Glazed soffit from a triangular grid, with real depth above the player."""
    x, y = PLAN[corner]
    n = 16
    rise = high-low

    def at(u, v, drop):
        return x*(1-2*u/n), y*(1-2*v/n), high-rise*(u+v)/n-drop

    def tile(mat, c, i, j, width, length, drop):
        pts = clipped([(i, j), (i+width, j), (i+width, j+length), (i, j+length)],
                      lambda u, v: n-u-v)
        if len(pts) >= 3:
            if x*y > 0:
                pts.reverse()
            mat.face(c, [at(u, v, drop) for u, v in pts])

    for i in range(n):
        for j in range(n-i):
            tile(glass, mix('7b9eae', '233747', (i+j)/n), i, j, 1, 1, 0)
        tile(trim, '283744', i, 0, .063, n, .058)
        tile(trim, '273949', 0, i, n, .063, .058)
        tile(trim, '92a1a8', i, 0, .018, n, .076)
        tile(trim, 'a4aeb2', 0, i, n, .018, .076)
        if i % 4 == 1:
            tile(lamps, 'd4d1bc', 0, i+.12, n, .045, .08)


def lift_core(corner, bottom, ceiling):
    """Tall seamed stone lobby and glazed doors opening under the canopy."""
    plan = rect(0, 0, 16.8, 16.8)
    solid(stone, 'c6cbca', plan, bottom, ceiling)
    for side in ((corner-1) % 4, corner):
        bay = Bay(plan[side], plan[(side+1) % 4])
        for j in range(1, 14):
            bay.panel(trim, '8a9198', 1.2*j, .028, bottom, ceiling, .015)
        for j in range(1, int((ceiling-bottom)/1.55)):
            h = bottom+1.55*j
            bay.panel(trim, '9ca1a4', 0, bay.width, h, h+.028, .018)
        u = 1.3 if side == corner else 10.1
        bay.ledge(trim, SHADOW, u, 5.4, bottom, bottom+4.1, .155)
        bay.ledge(trim, SILVER, u-.08, 5.56, bottom+4.1, bottom+4.24, .26)
        bay.ledge(trim, '475159', u-.2, 5.8, bottom, bottom+.07, .27)
        for k in range(4):
            p = u+.12+k*1.31
            bay.panel(glass, ['637e8c']*2+['2d4554']*2, p, 1.23, bottom+.03, bottom+3.25, .185)
            bay.panel(trim, SILVER, p, 1.23, bottom+1.29, bottom+1.36, .2)
            bay.panel(lamps, 'b7ad94', p, 1.23, bottom+3.34, bottom+3.93, .185)
            if k in (1, 2):
                t = p+(1.11 if k == 1 else .12)
                bay.ledge(trim, 'bba878', t, .068, bottom+.73, bottom+1.65, .27)


def portico():
    solid(stone, '767a7c', [PLAN[SW], PLAN[NE], PLAN[NW]], BASE, 0)
    canopy(SE, 0, LOBBY)
    lift_core(SE, 0, LOBBY)
    solid(stone, '888c90', rect(0, 0, 16.8, 16.8), BASE, 0)
    # Five faceted piers. Each head meets its own part of the sloping roof.
    for x, y in [(17.5, -16.75), (6, -16.75), (-5.5, -16.75), (17.5, -5.75), (17.5, 5.25)]:
        base = rect(x, y, 1.8, 1.8, .22)
        top = rect(x, y, 1.52, 1.52, .46)
        solid(trim, '677177', base, BASE, .29)
        for j in range(len(base)):
            low = [(*base[k], .29) for k in (j-1, j)]
            high = [(u, v, .5*LOBBY*(u/A-v/B)+.07) for u, v in (top[j], top[j-1])]
            stone.face(['a8a9a8', 'b9b9b7', 'dbdcd9', 'd8d9d6'], low+high)


def terrace():
    canopy(SW, GARDEN, ROOF)
    lift_core(SW, GARDEN, ROOF)
    stone.face('7e7063', [(*p, GARDEN) for p in PLAN])
    wood = Random(29)
    for i in range(122):
        x = -A+.9+i*.3
        edge = -B*x/A
        color = wood.choice(['a58b73', '9b7f67', 'ad917a', '907961'])
        stone.face(color, [(x, -B+.6, GARDEN+.03), (x+.284, -B+.6, GARDEN+.03),
                           (x+.284, edge, GARDEN+.03), (x, edge, GARDEN+.03)])
    for s in (SW, NW):
        rail = Bay(PLAN[s], PLAN[(s+1) % 4])
        for side in (rail, Bay(PLAN[(s+1) % 4], PLAN[s])):
            side.panel(glass, ['507289']*2+['a7bdc9']*2, 0, side.width, GARDEN, GARDEN+1.24, .032)
        rail.ledge(trim, '485767', 0, rail.width, GARDEN+1.24, GARDEN+1.32, .08)
        for j in range(24):
            rail.ledge(trim, '394b54', j*rail.width/24, .1, GARDEN, GARDEN+1.24, .083)


def roof():
    # Plant screen below the projecting landing platform.
    solid(trim, '667885', PLAN, ROOF, ROOF+.21)
    solid(trim, '4e606d', rect(0, 0, 18, 17), ROOF+.2, TOP-.21)
    for k in range(7):
        z = ROOF+.36+.44*k
        trim.box(SILVER, 0, 0, 18.16, 17.16, z, z+.135)
    for i, a in enumerate(PLAN):
        b = PLAN[(i+1) % 4]
        bay = Bay(a, b)
        bay.panel(lamps, '65a9ae', .12, bay.width-.24, ROOF-.3, ROOF-.17, .31)
        bay.ledge(trim, SILVER, 0, bay.width, ROOF-.13, ROOF+.33, .12)
        for t in (.2, .5, .8):
            x, y = [a[k]+t*(b[k]-a[k]) for k in (0, 1)]
            foot, head = rect(x*.43, y*.43, .42, .42), rect(x*.73, y*.73, .42, .42)
            for k in range(4):
                trim.face('99a6ad', [(*foot[k-1], ROOF+.2), (*foot[k], ROOF+.2),
                                    (*head[k], TOP-.42), (*head[k-1], TOP-.42)])
            x, y, _ = bay.at(t*bay.width, ROOF, -2.2)
            lamps.box('a6b498', x, y, .2, .2, ROOF+.22, ROOF+.52)
    solid(trim, SILVER, rect(0, 0, 29.5, 29.5, 1.5), TOP-.53, TOP-.1, bottom=True)
    solid(stone, '5e7977', rect(0, 0, 29.2, 29.2, 1.45), TOP-.1, TOP-.06)
    for j in range(48):
        ring = [(r*cos(2*pi*i/48), r*sin(2*pi*i/48), TOP)
                for r, i in [(10.2, j), (10.2, j+1), (9.73, j+1), (9.73, j)]]
        stone.face('eddb9e', ring)
    for x, w, d in [(-2, 1, 6.9), (2, 1, 6.9), (0, 3, 1)]:
        stone.face('eee6cb', [(*p, TOP) for p in rect(x, 0, w, d)])


def build():
    global glass, trim, lamps, stone
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    glass = Finish('Songdo low-e glazing', .295, .24)
    trim = Finish('Anodised spandrels and fins', .445, .36)
    stone = Finish('Limestone core and decking', .74, .035)
    lamps = Finish('Atrium and office lights', .35, .16, (.157, .15, .13))
    lamps.mat['receiveShadow'] = True
    rng = Random(117)
    for side in range(4):
        offices(side, SE, 0, LOBBY, 4, rng)
        offices(side, SW, GARDEN, ROOF, 5, rng)
    for corner in (SW, SE, NE, NW):
        lo = LOBBY+corner*(GARDEN-LOBBY)/4
        hi = LOBBY+(corner+1)*(GARDEN-LOBBY)/4
        atrium(corner, lo, hi)
        for side in range(4):
            offices(side, corner, lo, hi, 6, rng)
    portico()
    terrace()
    roof()
    for finish in (glass, trim, lamps, stone):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
