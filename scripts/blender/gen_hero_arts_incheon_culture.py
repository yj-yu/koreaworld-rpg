"""Incheon Culture and Arts Center, Guwol-dong. Metres, main front +X (east).

A granite-clad block on a slope, opened in 1994. Two halls push wedge roofs
and stage towers through one flat podium. The upper foyer opens east under a
deep roof, the exhibition level opens on the lower ground to the south.
Outline is from open map data. Massing, bays and heights are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/arts-incheon-culture.glb'
X, Y, BASE, LOW, ROOF, TOWER = 32, 47, -16, -10.2, 13, 26.8
GRANITE, WARM, JOINT, DARK = 'c9c3b7', 'b5a998', '8d867b', '36434a'
rng = Random(1994)


def cladding(plan, lo, hi, color=GRANITE, module=3.2, course=1.6, top=None, skip=()):
    """Stone volume with drawn joints and slightly different courses."""
    solid(stone, top or '8b8c88', plan, lo, hi)
    for k, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        if k in skip:
            continue
        bay = Bay(a, b)
        shown = max(lo, LOW-1)
        n = max(1, int((hi-shown)/course))
        for i in range(n):
            z = shown+i*(hi-shown)/n
            shade = bytes(max(0, min(255, v+d)) for v, d in zip(bytes.fromhex(color), [rng.choice((-5, -2, 1, 4))]*3)).hex()
            bay.panel(stone, shade, 0, bay.width, z+.05, z+(hi-shown)/n, .03)
            bay.panel(stone, JOINT, 0, bay.width, z, z+.05, .03)
        m = round(bay.width/module)
        for i in range(1, m):
            bay.panel(stone, JOINT, i*bay.width/m-.025, .05, shown, hi, .045)
        yield bay


def cap(x, y, w, d, z, h=.7, out=.35, color='d8d4ca'):
    """Parapet band and recessed gravel roof."""
    for s in (-1, 1):
        stone.box(color, x, y+s*(d/2+out-.4), w+2*out, .8, z-.2, z+h)
        stone.box(color, x+s*(w/2+out-.4), y, .8, d+2*out-1.6, z-.2, z+h)


def wedge(x0, x1, y0, y1, lo, z0, z1, color):
    """Hall roof that climbs from z0 at x1 (street) to z1 at x0 (stage)."""
    p = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    h = [z1, z0, z0, z1]
    for i in range(4):
        j = (i+1) % 4
        stone.face([JOINT, JOINT, color, color], [(*p[i], lo), (*p[j], lo), (*p[j], h[j]), (*p[i], h[i])])
    stone.face('7f8f8d', [(*q, z) for q, z in zip(p, h)])
    n = 12
    for i in range(n+1):       # standing seams
        y = y0+(y1-y0)*i/n
        a, b = (x0, z1), (x1, z0)
        w = .5 if i in (0, n) else .12
        y = min(max(y-w/2, y0), y1-w)
        stone.face('93a19e' if w < .2 else 'd8d4ca',
                   [(a[0], y, a[1]+.12), (b[0], y, b[1]+.12), (b[0], y+w, b[1]+.12), (a[0], y+w, a[1]+.12)])
    stone.box('d8d4ca', x1, (y0+y1)/2, .6, y1-y0, z0-.9, z0+.15)


def body():
    # Lower level south of the slope and podium above it.
    for bay in cladding(rect(0, 0, 2*X, 2*Y), BASE, 0, WARM):
        pass
    # Podium set back on the east for the foyer.
    west = [(-X, -Y), (X, -Y), (X, -24), (22, -24), (22, 30), (X, 30), (X, Y), (-X, Y)]
    for k, bay in enumerate(cladding(west, 0, ROOF, skip=(3,))):
        w = bay.width
        if w > 80:                          # west, service side
            for i in range(9):
                u = 6+i*9.6
                bay.panel(glass, '4c5f69', u, 5.6, 7.6, 9.4, .06)
                bay.panel(stone, GRANITE, u+2.7, .2, 7.6, 9.4, .09)
                bay.panel(glass, '43545e', u, 5.6, 2, 3.6, .06)
            for u in (22, 30):
                bay.ledge(stone, '7d8386', u, 6, -5, -.4, .1)
                bay.ledge(stone, JOINT, u-.3, 6.6, -.4, -.1, 2.4)
        elif w > 40:                        # south and north ends
            for i in range(5):
                u = w/2-14+i*5.6
                for z in (1.2, 5.3, 9.4):
                    glass_or_lit(bay, u+.5, 4.6, z, z+2.7, .15)
                bay.ledge(stone, 'd8d4ca', u-.1, .5, .6, 12.6, .7)
            bay.ledge(stone, 'd8d4ca', w/2+13.9, .5, .6, 12.6, .7)
        elif w > 15:
            bay.panel(glass, DARK, 3, w-6, 9.4, 11.2, .06)
    cap(0, 0, 2*X, 2*Y, ROOF)


def glass_or_lit(bay, x, w, lo, hi, chance, tint=None):
    m = glow if rng.random() < chance else glass
    c = tint or rng.choice(['4c626d', '566e79', '435a65', '617783'])
    m.face([c, c, DARK, DARK], [bay.at(a, h, .06) for a, h in [(x, lo), (x+w, lo), (x+w, hi), (x, hi)]])
    bay.panel(stone, '9ba2a2', x+w/2-.04, .08, lo, hi, .1)


def halls():
    # Main hall with its stage tower at the north, smaller hall at the south.
    wedge(-6, 24, 0, 34, ROOF, 15.5, 22.5, GRANITE)
    for bay in cladding(rect(-17, 17, 22, 36), ROOF, TOWER, 'd2ccc0'):
        n = 5 if bay.width > 30 else 3
        for i in range(n):                  # tall blind recesses
            u = (i+.5)*bay.width/n
            bay.panel(stone, 'a29a8d', u-1.1, 2.2, ROOF+2.5, TOWER-2.2, .06)
            bay.panel(glass, DARK, u-.8, 1.6, TOWER-4.6, TOWER-2.6, .09)
    cap(-17, 17, 22, 36, TOWER, .8)
    wedge(-4, 22, -40, -18, ROOF, 14.6, 18.6, GRANITE)
    for bay in cladding(rect(-13, -29, 18, 24), ROOF, 20.4, 'd2ccc0'):
        bay.panel(stone, 'a29a8d', bay.width/2-3, 6, ROOF+1.6, 18.6, .06)
    cap(-13, -29, 18, 24, 20.4)
    # Roof plant.
    for x, y in [(-27, -44), (-27, -38), (14, -11), (20, -11), (8, 41), (14, 41), (20, 41)]:
        stone.box('a7adad', x, y, 4, 3.2, ROOF, ROOF+2.1)
        glass.box('3b464b', x, y, 3, 2.2, ROOF+2.1, ROOF+2.2)
    for x in (-24, -10):
        stone.box('b9bebe', x, 27, 3, 5, TOWER, TOWER+1.6)


def foyer():
    """Three-storey glass wall behind a row of round-looking columns."""
    bay = Bay((22, -24), (22, 30))
    w = bay.width
    for i in range(18):
        u = i*w/18
        for z, h in ((0, 4.2), (4.2, 8.2), (8.2, 12)):
            on = z == 0 or rng.random() < .35
            c = 'b39d74' if on else rng.choice(['54707c', '5f7c88', '4a636e'])
            (glow if on else glass).face([c, c, '3a4950', '3a4950'], [bay.at(a, t, .12) for a, t in
                                         [(u, z), (u+w/18, z), (u+w/18, h), (u, h)]])
        bay.ledge(stone, 'b9bebd', u-.05, .1, 0, 12, .3)
    for z in (3.0, 4.2, 8.2):
        bay.ledge(stone, 'c6c8c5', 0, w, z-.1, z+(.1 if z == 3 else .35), .34)
    # Deep roof with a lit coffered soffit.
    stone.box('d8d4ca', 29.2, 3, 15.4, 56, 12, 14.4)
    stone.box('8e877b', 29.2, 3, 14.6, 55, 11.94, 12.02)
    for i in range(9):
        y = -21+6*i
        for x in (26, 30.2, 34.4):
            glow.box('efdcb0', x, y, 2.2, .5, 11.86, 11.96)
    for i in range(8):
        y = -23+i*52/7
        plan = rect(33.6, y, 1.5, 1.5, .42)
        solid(stone, 'd9d4c9', plan, -.1, 12)
        solid(stone, JOINT, rect(33.6, y, 1.9, 1.9, .5), 0, .5)
    # Doors with a low porch.
    for y in (-9, 3, 15):
        stone.box('4a5458', 23.6, y, 3, 6.4, 0, 3.2)
        for s in (-2.1, -.7, .7, 2.1):
            glow.box('c4ac80', 25.14, y+s, .08, 1.25, .1, 2.7)
            stone.box('d5d8d6', 25.24, y+s+.45, .1, .07, .8, 1.8)
        stone.box('d8d4ca', 24.9, y, 5, 7.6, 3.2, 3.55)
    # Terrace and wide steps to the street plaza.
    stone.box('a8a296', 34.5, 3, 9, 60, BASE, -.02)
    for k in range(28):
        stone.box('bab4a8' if k % 2 else 'aca599', 39.2+.35*k, 3, .36, 45.7, BASE, -.17*(k+1))
    for y in (-21, 27):
        stone.box(GRANITE, 43.6, y, 9.8, 2.4, BASE, .5)
        for x in (40, 47):
            stone.box('565f62', x, y, .3, .3, .5, 3.6)
            glow.box('f3e2b8', x, y, .6, .6, 3.6, 4.2)
    for y in (-11, -3, 9, 17):
        for k in range(6):
            stone.box('7c8486', 39.1+1.88*k, y, .06, .06, -.913*k-.3, .85-.913*k)
        for dz in (.45, .85):
            a = [(39.1, dz), (48.5, dz-4.565)]
            for s in (-1, 1):
                q = [(a[0][0], y+.03*s, a[0][1]), (a[1][0], y+.03*s, a[1][1]), (a[1][0], y+.03*s, a[1][1]+.06), (a[0][0], y+.03*s, a[0][1]+.06)]
                stone.face('7c8486', q if s < 0 else q[::-1])


def exhibition():
    """Lower south entrance facing the outdoor theatre."""
    bay = Bay((-X, -Y), (X, -Y))
    for i in range(12):
        u = 8+i*4
        on = i % 3 != 1
        (glow if on else glass).face(['ad9870' if on else '566d78']*2+[DARK]*2, [bay.at(a, h, .1) for a, h in
            [(u+.35, LOW), (u+3.65, LOW), (u+3.65, LOW+4.2), (u+.35, LOW+4.2)]])
        bay.ledge(stone, GRANITE, u-.25, .5, LOW-1, LOW+4.6, .8)
        bay.panel(stone, '9ba2a2', u+1.96, .08, LOW, LOW+4.2, .14)
        bay.panel(stone, '9ba2a2', u+.35, 3.3, LOW+2.6, LOW+2.7, .14)
    bay.ledge(stone, GRANITE, 55.75, .5, LOW-1, LOW+4.6, .8)
    bay.ledge(stone, 'd8d4ca', 6, 52, LOW+4.5, LOW+5.5, 4.2)
    for i in range(7):
        bay.ledge(stone, 'd9d4c9', 7+i*8.2, .7, BASE, LOW+4.5, 4)
        bay.ledge(stone, GRANITE, 7.1+i*8.2, .5, LOW+4.3, LOW+4.55, 4)
    stone.box('a8a296', 0, -Y-3, 58, 6, BASE, LOW)
    for k in range(6):
        stone.box('b4aea2', 0, -Y-6.2-.4*k, 58, .41, BASE, LOW-.17*(k+1))


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Granite cladding and roofs', .78, .03)
    glass = Finish('Foyer glazing', .28, .25)
    glow = Finish('Foyer and stair glow', .4, .05, (.76, .56, .31))
    body()
    halls()
    foyer()
    exhibition()
    for mat in (stone, glass, glow):
        mat.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
