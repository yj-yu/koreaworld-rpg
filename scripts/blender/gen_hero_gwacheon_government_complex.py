"""Government Complex Gwacheon, blocks 1 to 5. Run build-bespoke.mjs gwacheon-government-complex.

Metres, +X east, Blender +Y north. Five slabs of one design, each on its mapped
outline and at its own ground height. Eight storeys above ground, the first one
tall. Pier spacing, storey heights, cornice and porches are estimates. The roof gardens
and the long green plant floors follow a satellite picture.
"""
from math import atan2, cos, hypot, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gwacheon-government-complex.glb'
# Block, two ends of one long side, depth, floor level, lowest ground.
BLOCKS = [
    (1, (-68.2, 65.5), (-132.2, -18.6), 37.4, 8.1, 3.8),
    (2, (80.2, 102.7), (20.8, 27.4), 37.7, 4.6, -2.8),
    (3, (-61.5, -83.3), (-116.7, -157.0), 36.4, 5.8, 3.2),
    (4, (-.7, -124.1), (-56.4, -199.4), 38.8, .9, -3.2),
    (5, (80.8, 194.1), (149.9, 146.3), 37.4, .1, -2.4)]
IVORY, PALE, STONE, JOINT = 'd6cfc0', 'e2dccf', 'a9a398', '8f8a80'
INK, BRONZE = '2c353b', '5a5046'
GROUND, STOREY, FLOORS = 5.6, 3.65, 7
EAVE = GROUND + STOREY*FLOORS
TOP = EAVE + 2.7


class Block:
    """Local plan: u along the long side, v into the block, z from its floor."""
    def __init__(self, a, b, depth, floor, low):
        self.w, self.d = hypot(b[0]-a[0], b[1]-a[1]), depth
        t = atan2(b[1]-a[1], b[0]-a[0])
        self.a, self.c, self.s, self.z, self.low = a, cos(t), sin(t), floor, low

    def at(self, u, v):
        return self.a[0]+u*self.c-v*self.s, self.a[1]+u*self.s+v*self.c

    def rect(self, u0, u1, v0, v1):
        return [self.at(*p) for p in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]

    def box(self, mat, color, u0, u1, v0, v1, lo, hi, under=False):
        plan = self.rect(u0, u1, v0, v1)
        for side in bays(plan):
            side.panel(mat, color, 0, side.width, self.z+lo, self.z+hi)
        mat.face(color, [(*p, self.z+hi) for p in plan])
        if under:
            mat.face(JOINT, [(*p, self.z+lo) for p in reversed(plan)])

    def ring(self, r0, z0, r1, z1, color):
        """Band round the whole block between two offsets from the wall line."""
        p, q = [self.rect(-r, self.w+r, -r, self.d+r) for r in (r0, r1)]
        for i in range(4):
            wall.face(color, [(*p[i-1], self.z+z0), (*p[i], self.z+z0), (*q[i], self.z+z1), (*q[i-1], self.z+z1)])


def windows(face, z, rng, long):
    """Full-height piers with two windows and a spandrel in every bay."""
    n = round(face.width/7)
    bay = face.width/n
    solid_end = set() if long else {0, n-1}
    for level in range(FLOORS):
        h = z+GROUND+level*STOREY
        face.panel(wall, ['bdb6a8', 'bdb6a8', IVORY, IVORY], 0, face.width, h, h+1.2, .3)
        wall.face([PALE]*4, [face.at(0, h+1.2, .3), face.at(face.width, h+1.2, .3),
                             face.at(face.width, h+1.2, 0), face.at(0, h+1.2, 0)])
        for i in range(n):
            if i in solid_end:
                continue
            lit = rng.random() < .24
            tint = rng.choice(['4d6068', '566a72', '465860', '5f7178'])
            (lamps if lit else glass).face([tint, tint, INK, INK], [
                face.at(u, y, .02) for u, y in ((i*bay, h+1.2), ((i+1)*bay, h+1.2), ((i+1)*bay, h+STOREY), (i*bay, h+STOREY))])
            face.panel(wall, BRONZE, (i+.5)*bay-.07, .14, h+1.2, h+STOREY, .07)
    for i in solid_end:
        face.panel(wall, IVORY, i*bay, bay, z+GROUND, z+EAVE, .32)
        face.panel(glass, INK, (i+.5)*bay-.35, .7, z+GROUND+1, z+EAVE-1, .34)
    for i in range(n+1):
        u = min(max(i*bay, .45), face.width-.45)
        p = [face.at(u+x, 0, y)[:2] for x, y in ((-.45, 1.15), (.45, 1.15), (.45, 0), (-.45, 0))]
        for a, b in ((3, 0), (0, 1), (1, 2)):
            wall.face([STONE, STONE, PALE, PALE], [(*p[a], z), (*p[b], z), (*p[b], z+EAVE), (*p[a], z+EAVE)])


def ground_floor(b, face, long):
    z = b.z
    n = round(face.width/7)
    bay = face.width/n
    # The glass line stands back behind the piers.
    for i in range(n):
        door = long and abs(i-(n-1)/2) < 1.6
        u0, u1 = max(3.2, i*bay), min(face.width-3.2, (i+1)*bay)     # corners stay open
        mat, color = (lamps, '8d8064') if door else (glass, '3b4a51')
        mat.face([color, color, INK, INK], [face.at(u, z+h, -3.2) for u, h in
                 ((u0, 0), (u1, 0), (u1, GROUND), (u0, GROUND))])
        if not door:
            face.panel(wall, STONE, u0, u1-u0, z, z+.9, -3.1)
        for k in range(2):
            face.panel(wall, BRONZE, max(u0, (i+k/2)*bay), .12, z, z+GROUND, -3.08)
        face.panel(wall, BRONZE, u0, u1-u0, z+3, z+3.14, -3.06)
        if i % 2:
            u = (i+.5)*bay
            lamps.face('d9c79d', [face.at(x, z+GROUND-.03, y) for x, y in ((u-1.2, -1.8), (u+1.2, -1.8), (u+1.2, -1.5), (u-1.2, -1.5))][::-1])


def porch(b, back):
    """Flat canopy on four square piers, with broad steps to the ground."""
    c, z = b.w/2, b.z
    def box(mat, color, u0, u1, v0, v1, lo, hi, under=False):
        if back:
            v0, v1 = b.d-v1, b.d-v0
        b.box(mat, color, u0, u1, v0, v1, lo, hi, under)
    box(wall, PALE, c-10.5, c+10.5, -7.6, -1.1, 4.5, 5.5, True)
    box(wall, STONE, c-10.2, c+10.2, -7.3, -1.1, 4.3, 4.5, True)
    for u in (c-9.2, c-3.2, c+3.2, c+9.2):
        box(wall, PALE, u-.45, u+.45, -6.9, -6, 0, 4.3)
    for u in (c-6.2, c, c+6.2):
        box(lamps, 'e3cfa2', u-1.6, u+1.6, -4.4, -4, 4.22, 4.31, True)
    drop = min(b.z-b.low, 2.4)
    for i in range(round(drop/.3)):
        # Each step is only as deep as the part that shows.
        box(wall, STONE if i % 2 else 'b6b0a5', c-11, c+11, -8.2-.42*i, -8.2-.42*(i-1) if i else 0, -.3*(i+1), -.3*i)
    n = round(drop/.3)
    box(wall, STONE, c-11, c+11, -8.2-.42*(n-1), 0, b.low-b.z-3, -.3*n)


def roof(b, rng):
    """Roof garden round a long plant floor with a green deck and end grilles."""
    z0 = TOP-.9
    def sheet(color, pts, h):
        wall.face(color, [(*b.at(u, v), b.z+z0+h) for u, v in pts])
    def disc(color, u, v, r, h, n=14):
        sheet(color, [(u+r*cos(6.2832*i/n), v+r*sin(6.2832*i/n)) for i in range(n)], h)
    b.box(wall, 'b39a7c', -.6, b.w+.6, -.6, b.d+.6, EAVE, z0)
    c, m, half = b.w/2, b.d/2+1.5, b.w*.285
    b.box(wall, IVORY, c-half+9, c+half-9, m-6, m+6, z0, TOP+3)
    b.box(wall, PALE, c-half+8.7, c+half-8.7, m-6.3, m+6.3, TOP+3, TOP+3.5, True)
    sheet('63b38f', [(c-half+9.2, m-5.8), (c+half-9.2, m-5.8), (c+half-9.2, m+5.8), (c-half+9.2, m+5.8)], 4.45)
    for k in range(9):
        u = c-half+12+k*(2*half-24)/8
        b.box(wall, '7c8285', u-1.1, u+1.1, m-6.08, m-6, z0+1, TOP+2)
    for s in (-1, 1):                              # cooler yard below open beams
        o = c+s*(half-4.5)
        b.box(wall, '6d736f', o-4.2, o+4.2, m-4.5, m+4.5, z0, TOP+1.6)
        for v in (m-5.8, m+5.5):
            b.box(wall, PALE, o-4.6, o+4.6, v, v+.3, TOP+2.6, TOP+3.2, True)
        for u in (o+s*4.3-.15, o-.15):
            for v in (m-5.8, m+5.5):
                b.box(wall, PALE, u, u+.3, v, v+.3, z0, TOP+2.6)
        for k in range(8):
            b.box(wall, PALE, o-4.4+k*1.2, o-4.15+k*1.2, m-5.8, m+5.8, TOP+3.2, TOP+3.45)
    # Paths, ring shaped beds, darker soil and shrubs.
    for q in ([(3, 3.2), (b.w-3, 3.2), (b.w-3, 4.4), (3, 4.4)], [(3, b.d-4.4), (b.w-3, b.d-4.4), (b.w-3, b.d-3.2), (3, b.d-3.2)]):
        sheet('c9bba4', q, .06)
    for u, v, r in ((9.5, b.d*.36, 4.6), (b.w-10, b.d*.62, 4.2)):
        for color, k, h in (('8d7f63', r, .08), ('c4ab8b', r*.76, .11), ('7a7f55', r*.5, .14)):
            disc(color, u, v, k, h)
    sheet('7d6a52', [(b.w-17, 5.5), (b.w-6, 5.5), (b.w-6, 11), (b.w-17, 11)], .08)
    sheet('7d6a52', [(6, b.d-12), (17, b.d-12), (17, b.d-6), (6, b.d-6)], .08)
    for k in range(20):
        u, v = rng.uniform(5, b.w-5), rng.choice([rng.uniform(5.5, m-8), rng.uniform(m+8, b.d-5)])
        if v < 5 or v > b.d-4:
            continue
        r = rng.uniform(.6, 1.2)
        p = [(u-r, v), (u, v-r), (u+r, v), (u, v+r)]
        for i in range(4):
            wall.face(rng.choice(['5f6b45', '75774f', '86774f']), [(*b.at(*p[i-1]), b.z+z0), (*b.at(*p[i]), b.z+z0), (*b.at(u, v), b.z+z0+r*1.7)])
    # Pale shed roof across one end.
    b.box(wall, 'd9d3d6', b.w-4.6, b.w-1.8, b.d*.3, b.d*.3+17, z0+1.7, z0+1.9, True)
    for v in (.31, .74):
        b.box(wall, BRONZE, b.w-3.4, b.w-3.1, b.d*v, b.d*v+.25, z0, z0+1.7)


def build():
    global wall, glass, lamps
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wall = Finish('Ivory precast and granite', .78, .02)
    glass = Finish('Office glazing', .3, .25)
    lamps = Finish('Office glow', .35, .1, (.8, .6, .35))
    for number, a, e, depth, floor, low in BLOCKS:
        b, rng = Block(a, e, depth, floor, low), Random(40+number)
        b.box(wall, STONE, -1.6, b.w+1.6, -1.6, b.d+1.6, low-b.z-3, 0)
        wall.face(JOINT, [(*p, b.z+GROUND) for p in reversed(b.rect(0, b.w, 0, b.d))])
        for i, face in enumerate(bays(b.rect(0, b.w, 0, b.d))):
            windows(face, b.z, rng, i % 2 == 0)
            ground_floor(b, face, i % 2 == 0)
        for q in (False, True):
            porch(b, q)
        # Deep cornice: dark reveal, sloping soffit, tall pale fascia.
        b.ring(1.2, EAVE-.5, 1.2, EAVE, JOINT)
        b.ring(1.2, EAVE, 2.7, EAVE+.7, STONE)
        b.ring(2.7, EAVE+.7, 2.7, TOP, PALE)
        b.ring(2.7, TOP, 2, TOP, IVORY)
        b.ring(2, TOP, .6, TOP-.9, STONE)
        roof(b, rng)
    for finish in (wall, glass, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_extras=True, export_animations=False)
